using System;
using System.Diagnostics;
using System.Drawing;
using System.IO;
using System.Reflection;
using System.Text;
using System.Text.RegularExpressions;
using System.Threading;
using System.Threading.Tasks;
using System.Windows.Forms;
using System.Web.Script.Serialization;
using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.WinForms;

[assembly: AssemblyTitle("Lorekeep")]
[assembly: AssemblyProduct("Lorekeep")]
[assembly: AssemblyDescription("Campaign workspace for Windows")]
[assembly: AssemblyVersion("0.1.13.0")]
[assembly: AssemblyFileVersion("0.1.13.0")]

internal static class Program {
    [STAThread]
    public static void Main() {
        Application.EnableVisualStyles();
        Application.SetCompatibleTextRenderingDefault(false);
        try {
            if (UpdatePackage.IsInstallation(Application.ExecutablePath) && UpdatePackage.DeferLaunch()) return;
            string home = Environment.GetEnvironmentVariable("LOREKEEP_HOME");
            if (string.IsNullOrEmpty(home))
                home = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "Lorekeep");
            home = Path.GetFullPath(home);
            Directory.CreateDirectory(home);
            string name;
            using (var sha = System.Security.Cryptography.SHA256.Create())
                name = @"Local\Lorekeep-" + BitConverter.ToString(sha.ComputeHash(Encoding.UTF8.GetBytes(home.ToUpperInvariant())));
            bool owner;
            using (var signal = new EventWaitHandle(false, EventResetMode.AutoReset, name, out owner)) {
                if (!owner) { signal.Set(); return; }
                using (var host = new Backend(home))
                using (var window = new Workspace(host)) {
                    var redirect = ThreadPool.RegisterWaitForSingleObject(signal, delegate {
                        if (window.IsHandleCreated && !window.IsDisposed)
                            window.BeginInvoke(new Action(window.RestoreWindow));
                    }, null, -1, false);
                    try { Application.Run(window); } finally { redirect.Unregister(null); }
                }
            }
        } catch (Exception ex) { Fail(ex.Message); }
    }

    public static void Fail(string message) {
        MessageBox.Show(message, "Lorekeep", MessageBoxButtons.OK, MessageBoxIcon.Error);
    }

    public static void Open(string target) {
        Process.Start(new ProcessStartInfo(target) { UseShellExecute = true });
    }
}

internal sealed class Backend : IDisposable {
    internal readonly string Home;
    internal string Library;
    internal string Origin;
    internal string Key;
    internal CoreWebView2Environment EnvironmentView;
    internal string Preference { get { return Path.Combine(Home, "library.txt"); } }
    internal event Action Exited;
    private Process child;
    private volatile bool stopping;
    internal Backend(string home) { Home = home; }

    internal async Task Start() {
        bool selected = File.Exists(Preference);
        Library = selected ? File.ReadAllText(Preference).Trim() : Path.Combine(Home, "data", "campaigns.sqlite");
        if (selected && !File.Exists(Library)) {
            if (MessageBox.Show("The selected campaign library is unavailable.\n\n" + Library +
                "\n\nReconnect its drive and retry, or click OK to locate the existing file.",
                "Select a campaign library", MessageBoxButtons.OKCancel) != DialogResult.OK || !ChooseFile(false))
                throw new OperationCanceledException();
            Library = File.ReadAllText(Preference).Trim();
        }
        var root = AppDomain.CurrentDomain.BaseDirectory;
        var start = new ProcessStartInfo(Path.Combine(root, "runtime", "node.exe"), "--disable-warning=ExperimentalWarning desktop/host.mjs") {
            WorkingDirectory = Path.Combine(root, "app"), UseShellExecute = false, CreateNoWindow = true,
            RedirectStandardInput = true, RedirectStandardOutput = true, RedirectStandardError = true
        };
        start.EnvironmentVariables["DND_DB_PATH"] = Library;
        start.EnvironmentVariables.Remove("NODE_OPTIONS");
        start.EnvironmentVariables.Remove("NODE_PATH");
        child = new Process { StartInfo = start, EnableRaisingEvents = true };
        child.Exited += delegate {
            var handler = Exited;
            if (!stopping && handler != null) handler();
        };
        child.Start();
        child.BeginErrorReadLine();
        var hello = child.StandardOutput.ReadLineAsync();
        if (await Task.WhenAny(hello, Task.Delay(20000)) != hello)
            throw new TimeoutException("The private campaign server took too long to start.");
        var match = Regex.Match(await hello ?? "", @"^READY ([0-9]{1,5}) ([a-f0-9]{64})$");
        if (!match.Success) throw new Exception("Could not open the library at " + Library +
            ". Check that it is a Lorekeep database and that you have write access to its folder.");
        Origin = "http://127.0.0.1:" + match.Groups[1].Value;
        Key = match.Groups[2].Value;
    }

    internal bool ChooseFile(bool nextLaunch) {
        using (var pick = new OpenFileDialog { Title = "Choose a trusted Lorekeep library", Filter = "Campaign database (*.sqlite)|*.sqlite",
                FileName = "campaigns.sqlite", CheckFileExists = true, RestoreDirectory = true }) {
            if (pick.ShowDialog() != DialogResult.OK) return false;
            string file = Path.GetFullPath(pick.FileName);
            string note = nextLaunch ? "Close and reopen Lorekeep to switch. " : "";
            if (MessageBox.Show("Use this library in its current folder?\n\n" + file + "\n\n" + note +
                "Your existing libraries stay in place. Choose only files you trust.", "Use existing library",
                MessageBoxButtons.OKCancel, MessageBoxIcon.Question) != DialogResult.OK) return false;
            File.WriteAllText(Preference, file);
            return true;
        }
    }

    public void Dispose() {
        stopping = true;
        if (child == null) return;
        try {
            if (!child.HasExited) {
                child.StandardInput.Close();
                if (!child.WaitForExit(5500)) child.Kill();
            }
        } catch (InvalidOperationException) {} finally { child.Dispose(); }
    }
}

internal sealed class Workspace : Form {
    private readonly Backend host;
    private readonly bool main;
    private readonly WebView2 view;
    private Updates updates;
    private TableWindow guest;
    private readonly string popupUrl;
    private readonly bool sheet;
    private bool ready, full;
    private FormWindowState previousState;
    private Rectangle previousBounds;
    private readonly Color dark = Color.FromArgb(18,23,21);
    internal Workspace(Backend backend, string target = null, bool characterSheet = false) {
        host = backend;
        main = target == null;
        popupUrl = target;
        sheet = characterSheet;
        Icon = Icon.ExtractAssociatedIcon(Application.ExecutablePath);
        Text = main ? "Lorekeep" : sheet ? "Character sheet · Lorekeep" : "Lorekeep  ·  Player view";
        BackColor = dark;
        StartPosition = FormStartPosition.CenterScreen;
        MinimumSize = new Size(640, 450);
        ClientSize = new Size(1200, 800);
        if (main) WindowState = FormWindowState.Maximized;
        var status = new Label { ForeColor = Color.FromArgb(229,192,132), Dock = DockStyle.Fill,
            Text = main ? "Opening Lorekeep…" : sheet ? "Opening character sheet…" : "Opening player view…", Font = new Font("Georgia", 18),
            TextAlign = ContentAlignment.MiddleCenter };
        Controls.Add(status);
        view = new WebView2 { Dock = DockStyle.Fill, DefaultBackgroundColor = dark, Visible = false, AllowExternalDrop = false };
        Controls.Add(view);
        view.BringToFront();
        if (main) {
            Shown += Start;
            FormClosed += (s,e) => {
                if (guest != null && !guest.IsDisposed) guest.Close();
                if (updates != null) updates.Finish(ready && e.CloseReason == CloseReason.UserClosing);
            };
        }
    }

    private async void Start(object sender, EventArgs e) {
        try {
            var created = CoreWebView2Environment.CreateAsync(null, Path.Combine(host.Home, "WebView2"));
            await host.Start();
            if (IsDisposed) return;
            host.Exited += delegate {
                if (IsHandleCreated && !IsDisposed) BeginInvoke(new Action(delegate {
                    if (IsDisposed) return;
                    Program.Fail("The local campaign server stopped. Reopen Lorekeep to reconnect.");
                    Close();
                }));
            };
            host.EnvironmentView = await created;
            if (IsDisposed) return;
            await Prepare();
            updates = new Updates(this, json => view.CoreWebView2.PostWebMessageAsJson(json));
            view.CoreWebView2.Navigate(host.Origin + "/");
            updates.Start();
        } catch (OperationCanceledException) { Close(); }
          catch (WebView2RuntimeNotFoundException) {
            if (MessageBox.Show("Lorekeep needs Microsoft Edge WebView2. Open Microsoft's download page?",
                    "Lorekeep",MessageBoxButtons.YesNo) == DialogResult.Yes)
                Program.Open("https://developer.microsoft.com/microsoft-edge/webview2/");
            Close();
          } catch (Exception ex) { if (!IsDisposed) { Program.Fail(ex.Message); Close(); } }
    }

    internal void RestoreWindow() {
        if (WindowState == FormWindowState.Minimized) WindowState = FormWindowState.Normal;
        Show(); Activate(); view.Focus();
    }

    private bool Local(string url) {
        return url != null && url.StartsWith(host.Origin + "/", StringComparison.Ordinal);
    }

    private void TableState(string state, string origin) {
        if (IsDisposed || !main || !Local(view.CoreWebView2.Source)) return;
        var message = new JavaScriptSerializer().Serialize(new { type = "lorekeep-guest", state, origin });
        view.CoreWebView2.PostWebMessageAsJson(message);
    }

    private void JoinGame(string request) {
        var launch = TableLaunch.Parse(request, host.Origin);
        if (launch == null) { TableState("error",""); return; }
        if (guest != null && !guest.IsDisposed) {
            if (launch.Origin == guest.Origin && launch.Start == "{}") { guest.FocusTable(); return; }
            if (MessageBox.Show(this, "Close the current guest window and open this table? Any unsaved edits there will be lost.",
                    "Join a game", MessageBoxButtons.YesNo, MessageBoxIcon.Question, MessageBoxDefaultButton.Button2) != DialogResult.Yes)
                return;
            guest.Close();
        }
        var table = new TableWindow(host.EnvironmentView, launch, TableState);
        guest = table;
        table.FormClosed += (s,e) => {
            if (guest == table) guest = null;
        };
        table.Show();
    }

    private async Task Prepare(CoreWebView2NewWindowRequestedEventArgs request = null) {
        await view.EnsureCoreWebView2Async(host.EnvironmentView);
        if (IsDisposed) return;
        var core = view.CoreWebView2;
        var settings = core.Settings;
        settings.AreHostObjectsAllowed = false;
        settings.AreDevToolsEnabled = false;
        settings.IsPasswordAutosaveEnabled = false;
        settings.IsGeneralAutofillEnabled = false;
        settings.IsStatusBarEnabled = false;
        settings.IsWebMessageEnabled = main;
        // WebView2 applies settings before the handoff and request filters to the new contents after it.
        if (request != null) request.NewWindow = core;
        core.AddWebResourceRequestedFilter(host.Origin+"/*", CoreWebView2WebResourceContext.All,
            CoreWebView2WebResourceRequestSourceKinds.All);
        core.WebResourceRequested += (s,e) => {
            if (Local(e.Request.Uri)) e.Request.Headers.SetHeader("X-Lorekeep-Window", host.Key);
        };
        core.NavigationStarting += (s,e) => {
            if (!main && e.Uri != popupUrl && e.Uri != "about:blank") e.Cancel = true;
            if (!Local(e.Uri) && e.Uri != "about:blank" && !e.Uri.StartsWith("blob:" + host.Origin + "/")) e.Cancel = true;
        };
        core.FrameNavigationStarting += (s,e) => { if (!Local(e.Uri)) e.Cancel = true; };
        core.NavigationCompleted += (s,e) => {
            if (IsDisposed || core.Source == "about:blank") return;
            if (!e.IsSuccess && !ready) { Program.Fail("Lorekeep was unable to load the workspace. " + e.WebErrorStatus); Close(); return; }
            ready = true; view.Visible = true; view.Focus();
        };
        if (sheet) core.DocumentTitleChanged += (s,e) => {
            if (!string.IsNullOrWhiteSpace(core.DocumentTitle)) Text = core.DocumentTitle;
        };
        core.WindowCloseRequested += (s,e) => { if (!main) Close(); };
        core.NewWindowRequested += Popup;
        core.PermissionRequested += (s,e) => {
            e.State = CoreWebView2PermissionState.Deny;
        };
        core.WebMessageReceived += (s,e) => {
            if (!main || !Local(e.Source)) return;
            string action;
            try { action = e.TryGetWebMessageAsString(); } catch (ArgumentException) { return; }
            if (String.IsNullOrEmpty(action)) return;
            if (action.StartsWith("join-game:", StringComparison.Ordinal)) {
                if (e.Source != view.CoreWebView2.Source || e.Source.Split('#')[0] != host.Origin + "/") return;
                BeginInvoke(new Action(delegate {
                    if (IsDisposed) return;
                    try { JoinGame(action.Substring("join-game:".Length)); } catch { TableState("error",""); }
                }));
                return;
            }
            BeginInvoke(new Action(delegate {
                try {
                    if (action == "data-folder") Program.Open(Path.GetDirectoryName(host.Library));
                    if (action == "choose-library") host.ChooseFile(true);
                    if (updates != null && action.StartsWith("updates-", StringComparison.Ordinal)) updates.Command(action);
                } catch (Exception ex) { Program.Fail(ex.Message); }
            }));
        };
        view.KeyDown += (s,e) => {
            if (e.KeyCode == Keys.F11) {
                e.Handled = true;
                BeginInvoke(new Action(FullScreen));
            }
        };
    }

    // lib/state.mjs IDs after encodeURIComponent. Only a colon needs escaping.
    private const string SheetId = @"[A-Za-z0-9_](?:[A-Za-z0-9_.-]|%3[Aa]){0,127}";
    private bool SheetRequest(CoreWebView2NewWindowRequestedEventArgs e) {
        string prefix = host.Origin + "/#sheet/";
        if (!e.IsUserInitiated || !e.Uri.StartsWith(prefix, StringComparison.Ordinal)) return false;
        var source = e.OriginalSourceFrameInfo;
        return source != null && source.Source == view.CoreWebView2.Source &&
            source.Source.Split('#')[0] == host.Origin + "/" &&
            Regex.IsMatch(e.Uri.Substring(prefix.Length), @"\A" + SheetId + "/" + SheetId + @"\z");
    }

    private void PlaceSheet(Rectangle area) {
        StartPosition = FormStartPosition.Manual;
        MinimumSize = new Size(Math.Min(480, area.Width), Math.Min(420, area.Height));
        int width = Math.Min(1200, area.Width), height = Math.Min(880, area.Height);
        Bounds = new Rectangle(area.Left + (area.Width - width) / 2, area.Top + (area.Height - height) / 2, width, height);
    }

    private async void Popup(object sender, CoreWebView2NewWindowRequestedEventArgs e) {
        e.Handled = true;
        var target = e.Uri;
        bool openSheet = main && SheetRequest(e);
        if (main && (openSheet || target.StartsWith(host.Origin + "/#table/", StringComparison.Ordinal) ||
                     target.StartsWith(host.Origin + "/join.html#preview=", StringComparison.Ordinal))) {
            var pending = e.GetDeferral();
            Workspace popup = null;
            try {
                popup = new Workspace(host, target, openSheet);
                if (openSheet) popup.PlaceSheet(Screen.FromControl(this).WorkingArea);
                // An owned form would stay above the DM window and minimize with it.
                FormClosedEventHandler close = (s,args) => popup.Close();
                FormClosed += close;
                popup.FormClosed += (s,args) => FormClosed -= close;
                popup.Show();
                await popup.Prepare(e);
            } catch (Exception ex) {
                if (!IsDisposed && (popup == null || !popup.IsDisposed)) {
                    if (popup != null) popup.Close();
                    Program.Fail(ex.Message);
                }
            }
            finally { pending.Complete(); }
            return;
        }
        Uri url;
        if (e.IsUserInitiated && Uri.TryCreate(target, UriKind.Absolute, out url) && url.Scheme == "https" &&
            string.IsNullOrEmpty(url.UserInfo) && url.IsDefaultPort) {
            try { Program.Open(url.AbsoluteUri); } catch (Exception ex) { Program.Fail(ex.Message); }
        }
    }

    private void FullScreen() {
        if (!full) {
            previousState = WindowState; previousBounds = RestoreBounds;
            WindowState = FormWindowState.Normal;
            FormBorderStyle = FormBorderStyle.None;
            WindowState = FormWindowState.Maximized;
        } else {
            WindowState = FormWindowState.Normal;
            FormBorderStyle = FormBorderStyle.Sizable;
            Bounds = previousBounds; WindowState = previousState;
        }
        full = !full;
    }
}
