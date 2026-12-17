using System;
using System.Diagnostics;
using System.IO;
using System.Threading;

// This is built separately, embedded in Lorekeep and extracted outside the
// installation folder so the MSI can replace every program file safely.
internal static class ApplyUpdate {
    private static bool WaitForExit(int pid) {
        if (pid == 0) return true;
        Process app;
        try { app = Process.GetProcessById(pid); }
        catch (ArgumentException) { return true; }
        using (app) {
            if (app.HasExited) return true;
            if (!String.Equals(app.MainModule.FileName, UpdatePackage.ApplicationPath, StringComparison.OrdinalIgnoreCase))
                return false;
            app.WaitForExit();
        }
        return true;
    }

    private static bool Running() {
        foreach (Process app in Process.GetProcessesByName("Lorekeep")) {
            using (app) {
                try {
                    if (app.SessionId == Process.GetCurrentProcess().SessionId &&
                        string.Equals(app.MainModule.FileName, UpdatePackage.ApplicationPath, StringComparison.OrdinalIgnoreCase))
                        return true;
                } catch (InvalidOperationException) {}
            }
        }
        return false;
    }

    internal static int Install(Version target) {
        if (Running()) return 1618;
        var version = UpdatePackage.Installed();
        if (version == null || version >= target) return 1638;
        var folder = UpdatePackage.DirectoryPath;
        int code;
        using (var file = UpdatePackage.OpenVerified(folder, target)) {
            var launch = new ProcessStartInfo(Path.Combine(Environment.SystemDirectory, "msiexec.exe"),
                "/i \"" + file.Name + "\" /qn /norestart MSIRESTARTMANAGERCONTROL=DisableShutdown") {
                CreateNoWindow = true, UseShellExecute = false, WorkingDirectory = Environment.SystemDirectory
            };
            using (var installer = Process.Start(launch)) {
                installer.WaitForExit();
                code = installer.ExitCode;
            }
        }
        if ((code == 0 || code == 3010) && UpdatePackage.Installed() == target) {
            UpdatePackage.Remove(Path.Combine(folder, UpdatePackage.Name(target)));
            UpdatePackage.Remove(Path.Combine(folder, UpdatePackage.Name(target) + ".sig"));
            return 0;
        }
        return code == 0 ? 1603 : code;
    }

    public static int Main(string[] args) {
        try {
            int pid;
            if (args.Length != 2 || !Int32.TryParse(args[1], out pid) || pid < 0) return 2;
            var target = UpdatePackage.Parse(args[0]);
            bool owner, reopen;
            int result;
            using (var gate = new EventWaitHandle(false, EventResetMode.ManualReset, UpdatePackage.Gate, out owner)) {
                if (!owner || !WaitForExit(pid)) return 3;
                string status = Path.Combine(UpdatePackage.DirectoryPath, "install-failed.txt");
                try { result = Install(target); }
                catch { result = 1; }
                if (result == 0) UpdatePackage.Remove(status);
                else File.WriteAllText(status, target + "\n" + result);
                reopen = gate.WaitOne(0);
            }
            if (reopen && File.Exists(UpdatePackage.ApplicationPath))
                Process.Start(new ProcessStartInfo(UpdatePackage.ApplicationPath) { UseShellExecute = false });
            return result;
        } catch { return 1; }
    }
}
