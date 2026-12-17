using System;
using System.Diagnostics;
using System.Globalization;
using System.IO;
using System.Reflection;
using System.Security.Cryptography;
using System.Security.Principal;
using System.Text;
using System.Text.RegularExpressions;
using System.Threading;
using Microsoft.Win32;

// Shared by the app and the small, independent after-exit installer. Neither
// accepts a download URL, local executable path or command line from the view.
internal static class UpdatePackage {
    internal const int SignatureBytes = 384;
    internal const long MaxBytes = 512L * 1024 * 1024;
    private static readonly string Local = Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData);
    internal static readonly string DirectoryPath = Path.Combine(Local, "Lorekeep", "updates");
    internal static readonly string ApplicationPath = Path.Combine(Local, "Programs", "Lorekeep", "Lorekeep.exe");
    internal static readonly string Gate = @"Local\Lorekeep-Updating-" + WindowsIdentity.GetCurrent().User.Value;

    internal static Version Parse(string value) {
        Version v;
        if (value == null || value.Length > 13 || !Regex.IsMatch(value, @"\A[0-9]+\.[0-9]+\.[0-9]+\z") ||
            !Version.TryParse(value, out v) || v.ToString(3) != value ||
            v.Major > 255 || v.Minor > 255 || v.Build > 65535)
            throw new InvalidDataException("Invalid Windows release version.");
        return v;
    }

    internal static Version Installed() {
        string recorded = Registry.GetValue(@"HKEY_CURRENT_USER\Software\Lorekeep", "Installed", null) as string;
        if (recorded == null || !File.Exists(ApplicationPath)) return null;
        var found = new Version(FileVersionInfo.GetVersionInfo(ApplicationPath).FileVersion);
        return found.ToString(3) == recorded ? Parse(recorded) : null;
    }

    internal static bool IsInstallation(string path) {
        return string.IsNullOrEmpty(Environment.GetEnvironmentVariable("LOREKEEP_HOME")) &&
            string.Equals(path, ApplicationPath, StringComparison.OrdinalIgnoreCase);
    }

    internal static bool DeferLaunch() {
        EventWaitHandle gate;
        if (!EventWaitHandle.TryOpenExisting(Gate, out gate)) return false;
        using (gate) gate.Set();
        return true;
    }

    internal static string Name(Version v) { return "Lorekeep-" + v.ToString(3) + "-win-x64.msi"; }

    internal static void VerifySignature(Version v, long size, string digest, byte[] signature) {
        if (size <= 0 || size > MaxBytes || !Regex.IsMatch(digest ?? "", @"\A[a-f0-9]{64}\z") ||
            signature == null || signature.Length != SignatureBytes)
            throw new InvalidDataException("Invalid package metadata.");
        var payload = Encoding.UTF8.GetBytes("Lorekeep-windows-x64\n" + v.ToString(3) + "\n" +
            size.ToString(CultureInfo.InvariantCulture) + "\n" + digest + "\n");
        using (var key = new RSACryptoServiceProvider(new CspParameters(24) {
            Flags = CspProviderFlags.CreateEphemeralKey
        }))
        using (var text = new StreamReader(Assembly.GetExecutingAssembly().GetManifestResourceStream("Lorekeep.UpdateKey"))) {
            key.FromXmlString(text.ReadToEnd());
            if (key.KeySize != 3072 || !key.VerifyData(payload, CryptoConfig.MapNameToOID("SHA256"), signature))
                throw new CryptographicException("Untrusted update.");
        }
    }

    internal static void VerifyFile(Stream file, Version v, byte[] signature) {
        if (file.Length <= 0 || file.Length > MaxBytes) throw new InvalidDataException();
        file.Position = 0;
        using (var sha = SHA256.Create()) {
            string digest = BitConverter.ToString(sha.ComputeHash(file)).Replace("-", "").ToLowerInvariant();
            VerifySignature(v, file.Length, digest, signature);
        }
    }

    // Keep this handle open while Windows Installer reads the file. The updater
    // must re-verify the actual bytes even if a previous app session verified them.
    internal static FileStream OpenVerified(string directory, Version version) {
        var path = Path.Combine(directory, Name(version));
        if (new FileInfo(path + ".sig").Length != SignatureBytes) throw new InvalidDataException();
        byte[] signature = File.ReadAllBytes(path + ".sig");
        var file = new FileStream(path, FileMode.Open, FileAccess.Read, FileShare.Read);
        try { VerifyFile(file, version, signature); return file; }
        catch { file.Dispose(); throw; }
    }

    internal static void Remove(string path) {
        try { File.Delete(path); } catch (IOException) {} catch (UnauthorizedAccessException) {}
    }
}
