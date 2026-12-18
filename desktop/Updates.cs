using System;
using System.Diagnostics;
using System.IO;
using System.Reflection;
using System.Text.RegularExpressions;
using System.Threading;
using System.Threading.Tasks;
using System.Web.Script.Serialization;
using System.Windows.Forms;

// UI-thread state. Only fixed commands/status fields cross the WebView boundary.
// No API token, signed download URL or campaign data is sent over that bridge.
internal sealed class Updates {
    private readonly Form owner;
    private readonly Action<string> post;
    private readonly string folder = UpdatePackage.DirectoryPath;
    private readonly string[] oldTokens = { Path.Combine(UpdatePackage.DirectoryPath, "github.dpapi"), Path.Combine(UpdatePackage.DirectoryPath, "downloads.dpapi") };
    private readonly Version current = UpdatePackage.Parse(Assembly.GetExecutingAssembly().GetName().Version.ToString(3));
    private readonly System.Windows.Forms.Timer timer = new System.Windows.Forms.Timer { Interval = 4 * 60 * 60 * 1000 };
    private CancellationTokenSource active;
    private bool automatic, stopped, installed;
    private string state = "portable";
    private Version next;
    private int percent;

    internal Updates(Form window, Action<string> send) {
        owner = window;
        post = send;
        timer.Tick += delegate { if (automatic) Check(); };
    }

    internal void Start() {
        try {
            installed = UpdatePackage.IsInstallation(Application.ExecutablePath) && UpdatePackage.Installed() == current;
            if (!installed) return;
            Directory.CreateDirectory(folder);
            CleanCache();
            automatic = !File.Exists(Path.Combine(folder, "automatic.off"));
            timer.Start();
            if (!automatic) Set("disabled");
            else if (File.Exists(Path.Combine(folder, "install-failed.txt"))) {
                UpdatePackage.Remove(Path.Combine(folder, "install-failed.txt"));
                Set("error");
            }
            else Check();
        } catch { Set("error"); }
    }

    private void CleanCache() {
        foreach (var file in Directory.EnumerateFiles(folder)) {
            var name = Path.GetFileName(file);
            if (Regex.IsMatch(name, @"\A(Apply-[a-f0-9]{32}\.exe|Lorekeep-[0-9.]+-win-x64\.msi\.[a-f0-9]{32}\.part)\z"))
                UpdatePackage.Remove(file);
            var match = Regex.Match(name, @"\ALorekeep-([0-9]+\.[0-9]+\.[0-9]+)-win-x64\.msi(\.sig)?\z");
            Version version;
            if (match.Success && Version.TryParse(match.Groups[1].Value, out version) && version <= current)
                UpdatePackage.Remove(file);
        }
    }

    private void Set(string value) {
        state = value;
        if (stopped || owner.IsDisposed) return;
        try {
            post(new JavaScriptSerializer().Serialize(new {
                type = "lorekeep-updates", version = current.ToString(), automatic, state,
                legacyAccess = installed && Array.Exists(oldTokens, File.Exists),
                next = next == null ? "" : next.ToString(), percent
            }));
        } catch (InvalidOperationException) {}
    }

    internal void Command(string command) {
        if (stopped) return;
        if (command == "updates-status") { Set(state); return; }
        if (!installed) return;
        try {
            string flag = Path.Combine(folder, "automatic.off");
            switch (command) {
                case "updates-check": Check(); break;
                case "updates-forget":
                    if (Array.Exists(oldTokens, File.Exists) && MessageBox.Show(owner,
                        "Remove any old GitHub tokens saved by Lorekeep on this PC? Public updates no longer use them. Your GitHub account and Git for Windows will be unchanged.",
                        "Remove saved update token", MessageBoxButtons.YesNo, MessageBoxIcon.Question,
                        MessageBoxDefaultButton.Button2) == DialogResult.Yes) {
                        foreach (var token in oldTokens) File.Delete(token);
                        Set(state);
                    }
                    break;
                case "updates-enable":
                    File.Delete(flag);
                    automatic = true;
                    if (active == null && state != "ready") Check();
                    else Set(state);
                    break;
                case "updates-disable":
                    File.WriteAllText(flag, "");
                    automatic = false;
                    Cancel();
                    next = null;
                    Set("disabled");
                    break;
            }
        } catch { Set("error"); }
    }

    private void Cancel() {
        var old = active;
        active = null;
        if (old != null) old.Cancel();
    }

    private async void Check() {
        if (active != null || state == "ready" || stopped) return;
        var attempt = new CancellationTokenSource(TimeSpan.FromMinutes(15));
        var cancel = attempt.Token;
        active = attempt;
        next = null;
        percent = 0;
        Set("checking");
        try {
            var progress = new Progress<Tuple<Version,int>>(pair => {
                if (active != attempt || stopped) return;
                next = pair.Item1;
                percent = pair.Item2;
                Set("downloading");
            });
            var target = await Task.Run(async delegate {
                using (var releases = new GitHubUpdates()) {
                    return await releases.Check(current, folder,
                        (v, p) => ((IProgress<Tuple<Version,int>>)progress).Report(Tuple.Create(v,p)), cancel);
                }
            }, cancel);
            if (active != attempt || stopped) return;
            UpdatePackage.Remove(Path.Combine(folder, "install-failed.txt"));
            next = target;
            Set(next == null ? "current" : "ready");
        } catch (UpdateLimitException) { if (active == attempt) Set("limited"); }
          catch { if (active == attempt) Set("error"); }
        finally {
            if (active == attempt) active = null;
            attempt.Dispose();
        }
    }

    internal void Finish(bool normal) {
        if (stopped) return;
        stopped = true;
        timer.Dispose();
        Cancel();
        if (!normal || !installed || state != "ready" || next == null || next <= current) return;
        try {
            string path = Path.Combine(folder, "Apply-" + Guid.NewGuid().ToString("N") + ".exe");
            using (var bytes = Assembly.GetExecutingAssembly().GetManifestResourceStream("Lorekeep.Installer"))
            using (var exe = new FileStream(path, FileMode.CreateNew, FileAccess.Write, FileShare.None))
                bytes.CopyTo(exe);
            using (var self = Process.GetCurrentProcess())
            using (Process.Start(new ProcessStartInfo(path, next + " " + self.Id) {
                UseShellExecute = false, CreateNoWindow = true, WorkingDirectory = folder
            })) {}
        } catch {
            try { File.WriteAllText(Path.Combine(folder, "install-failed.txt"), "Unable to start installer."); } catch {}
        }
    }
}
