using System;
using System.Diagnostics;
using System.Globalization;
using System.IO;
using System.Linq;
using System.Net;
using System.Net.Http;
using System.Net.Http.Headers;
using System.Runtime.Serialization;
using System.Runtime.Serialization.Json;
using System.Security.Cryptography;
using System.Text;
using System.Threading;
using System.Threading.Tasks;

internal sealed class UpdateAccessException : Exception {}

internal static class GitHubAccess {
    private static readonly string Token = Path.Combine(UpdatePackage.DirectoryPath, "downloads.dpapi");
    internal static bool HasSavedToken { get { return File.Exists(Token); } }
    private static readonly byte[] Purpose = Encoding.UTF8.GetBytes("Lukeice12/Lorekeep-Downloads releases");

    internal static void Set(string input) {
        if (input.Length == 0) { File.Delete(Token); return; }
        if (input.Length > 512 || input.Any(c => c <= 32 || c >= 127)) throw new UpdateAccessException();
        Directory.CreateDirectory(UpdatePackage.DirectoryPath);
        var bytes = Encoding.UTF8.GetBytes(input);
        try { File.WriteAllBytes(Token, ProtectedData.Protect(bytes, Purpose, DataProtectionScope.CurrentUser)); }
        finally { Array.Clear(bytes, 0, bytes.Length); }
    }

    internal static string Read() {
        if (HasSavedToken) {
            try {
                if (new FileInfo(Token).Length > 4096) throw new UpdateAccessException();
                var bytes = ProtectedData.Unprotect(File.ReadAllBytes(Token), Purpose, DataProtectionScope.CurrentUser);
                try { return Encoding.UTF8.GetString(bytes); }
                finally { Array.Clear(bytes, 0, bytes.Length); }
            } catch (CryptographicException) { throw new UpdateAccessException(); }
        }
        // Only use the installed Git for Windows helper. Never run a
        // credential helper specified by a checkout, the shell or PATH.
        string root = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.ProgramFiles), "Git");
        string helper = Path.Combine(root, "mingw64", "bin", "git-credential-manager.exe");
        if (!File.Exists(helper)) throw new UpdateAccessException();
        var psi = new ProcessStartInfo(helper, "get") {
            WorkingDirectory = root, UseShellExecute = false, CreateNoWindow = true,
            RedirectStandardInput = true, RedirectStandardOutput = true, RedirectStandardError = true
        };
        psi.EnvironmentVariables.Clear();
        foreach (var name in new [] { "APPDATA","LOCALAPPDATA","USERPROFILE","TEMP","TMP","SystemRoot","ProgramData" })
            psi.EnvironmentVariables[name] = Environment.GetEnvironmentVariable(name);
        psi.EnvironmentVariables["PATH"] = Path.Combine(root, "cmd") + ";" + Environment.SystemDirectory;
        psi.EnvironmentVariables["GIT_CONFIG_NOSYSTEM"] = "1";
        psi.EnvironmentVariables["GIT_CONFIG_GLOBAL"] = "NUL";
        psi.EnvironmentVariables["GCM_INTERACTIVE"] = "0";
        psi.EnvironmentVariables["GIT_TERMINAL_PROMPT"] = "0";
        using (var proc = Process.Start(psi)) {
            proc.BeginErrorReadLine();
            var output = proc.StandardOutput.ReadToEndAsync();
            proc.StandardInput.Write("protocol=https\nhost=github.com\n\n");
            proc.StandardInput.Close();
            if (!proc.WaitForExit(15000)) { proc.Kill(); throw new UpdateAccessException(); }
            if (proc.ExitCode == 0) {
                foreach (string line in output.GetAwaiter().GetResult().Split('\n'))
                    if (line.StartsWith("password=", StringComparison.Ordinal) && line.Trim().Length > 9)
                        return line.Substring(9).Trim();
            }
        }
        throw new UpdateAccessException();
    }
}

internal sealed class UpdateLimitException : Exception {}

internal sealed class GitHubUpdates : IDisposable {
    private const string Root = "https://api.github.com/repos/Lukeice12/Lorekeep-Downloads/releases/";
    private const string Installer = "Lorekeep-Setup-x64.msi";
    private readonly HttpClient client;
    [DataContract] internal sealed class Asset {
        [DataMember(IsRequired=true)] public string name { get; set; }
        [DataMember(IsRequired=true)] public string state { get; set; }
        [DataMember(IsRequired=true)] public long id { get; set; }
        [DataMember(IsRequired=true)] public long size { get; set; }
        [DataMember] public string digest { get; set; }
    }
    [DataContract] internal sealed class Release {
        [DataMember(IsRequired=true)] public string tag_name { get; set; }
        [DataMember(IsRequired=true)] public bool draft { get; set; }
        [DataMember(IsRequired=true)] public bool prerelease { get; set; }
        [DataMember(IsRequired=true)] public Asset[] assets { get; set; }
    }

    internal GitHubUpdates(HttpMessageHandler handler = null) {
        ServicePointManager.SecurityProtocol |= SecurityProtocolType.Tls12;
        client = new HttpClient(handler ?? new HttpClientHandler { AllowAutoRedirect = false, UseCookies = false });
        client.DefaultRequestHeaders.UserAgent.ParseAdd("Lorekeep-Windows/1");
        client.Timeout = TimeSpan.FromSeconds(45);
    }
    public void Dispose() { client.Dispose(); }

    private async Task<HttpResponseMessage> Get(string path, string token, bool asset, CancellationToken cancel) {
        using (var request = new HttpRequestMessage(HttpMethod.Get, Root + path)) {
            request.Headers.Authorization = new AuthenticationHeaderValue("Bearer", token);
            request.Headers.Accept.ParseAdd(asset ? "application/octet-stream" : "application/vnd.github+json");
            var result = await client.SendAsync(request, HttpCompletionOption.ResponseHeadersRead, cancel);
            if (result.StatusCode == HttpStatusCode.OK) return result;
            using (result) {
                if (result.StatusCode == HttpStatusCode.Unauthorized || result.StatusCode == HttpStatusCode.NotFound)
                    throw new UpdateAccessException();
                if ((int)result.StatusCode == 429) throw new UpdateLimitException();
                if (result.StatusCode == HttpStatusCode.Forbidden) {
                    // Private repositories may refuse a valid credential whose
                    // account or token lacks access. Only advise waiting when
                    // GitHub actually reports a limit.
                    System.Collections.Generic.IEnumerable<string> remaining;
                    if (result.Headers.RetryAfter != null ||
                        (result.Headers.TryGetValues("X-RateLimit-Remaining", out remaining) &&
                         remaining.Any(value => value.Trim() == "0"))) throw new UpdateLimitException();
                    throw new UpdateAccessException();
                }
                var to = result.Headers.Location;
                if (!asset || result.StatusCode != HttpStatusCode.Found || to == null || !to.IsAbsoluteUri ||
                    to.Scheme != "https" || !to.IsDefaultPort || to.UserInfo.Length != 0 ||
                    (to.Host != "release-assets.githubusercontent.com" && to.Host != "objects.githubusercontent.com"))
                    throw new InvalidDataException("Unexpected release response.");
                // Use a clean request for the signed, short-lived storage URL.
                var download = await client.GetAsync(to, HttpCompletionOption.ResponseHeadersRead, cancel);
                if (download.StatusCode == HttpStatusCode.OK) return download;
                download.Dispose();
                throw new InvalidDataException("Unable to download asset.");
            }
        }
    }

    private async Task Copy(string token, Asset asset, Stream output, Action<int> progress, CancellationToken cancel) {
        long limit = asset == null ? 1024 * 1024 : asset.size;
        string path = asset == null ? "latest" : "assets/" + asset.id.ToString(CultureInfo.InvariantCulture);
        using (var reply = await Get(path, token, asset != null, cancel))
        using (cancel.Register(reply.Dispose))
        using (var body = await reply.Content.ReadAsStreamAsync()) {
            if (reply.Content.Headers.ContentLength > limit) throw new InvalidDataException();
            byte[] buffer = new byte[81920];
            long total = 0;
            int count, last = 0;
            while ((count = await body.ReadAsync(buffer, 0, buffer.Length, cancel)) > 0) {
                total += count;
                if (total > limit) throw new InvalidDataException();
                await output.WriteAsync(buffer, 0, count, cancel);
                int percent = (int)(100L * total / limit);
                if (progress != null && percent > last) { last = percent; progress(percent); }
            }
            if (asset != null && total != limit) throw new InvalidDataException("Truncated download.");
        }
    }

    private static Asset Find(Release release, string name) {
        var item = release.assets.SingleOrDefault(a => a != null && a.name == name);
        if (item == null || item.id <= 0 || item.state != "uploaded" || item.size < 1 || item.size > UpdatePackage.MaxBytes)
            throw new InvalidDataException("Missing release asset.");
        return item;
    }

    internal async Task<Version> Check(string token, Version current, string folder, Action<Version,int> progress, CancellationToken cancel) {
        if (String.IsNullOrWhiteSpace(token)) throw new UpdateAccessException();
        Release release;
        using (var memory = new MemoryStream()) {
            await Copy(token, null, memory, null, cancel);
            memory.Position = 0;
            release = (Release)new DataContractJsonSerializer(typeof(Release)).ReadObject(memory);
        }
        if (release == null || release.assets == null || release.draft || release.prerelease || release.tag_name == null || !release.tag_name.StartsWith("v", StringComparison.Ordinal))
            throw new InvalidDataException();
        var next = UpdatePackage.Parse(release.tag_name.Substring(1));
        if (next <= current) return null;
        var name = UpdatePackage.Name(next);
        var installer = Find(release, Installer);
        var signature = Find(release, Installer + ".sig");
        if (installer.digest == null || !installer.digest.StartsWith("sha256:", StringComparison.Ordinal) ||
            signature.size != UpdatePackage.SignatureBytes) throw new InvalidDataException();
        byte[] sig;
        using (var memory = new MemoryStream()) {
            await Copy(token, signature, memory, null, cancel);
            sig = memory.ToArray();
        }
        UpdatePackage.VerifySignature(next, installer.size, installer.digest.Substring(7), sig);
        string dest = Path.Combine(folder, name);
        // An interrupted shutdown can leave a complete download behind. Bind
        // reuse to the signature for this exact release, not its filename.
        if (File.Exists(dest)) {
            try {
                using (var existing = File.OpenRead(dest)) UpdatePackage.VerifyFile(existing, next, sig);
                cancel.ThrowIfCancellationRequested();
                File.WriteAllBytes(dest + ".sig", sig);
                return next;
            } catch (CryptographicException) {} catch (InvalidDataException) {}
        }
        string temp = dest + "." + Guid.NewGuid().ToString("N") + ".part";
        Directory.CreateDirectory(folder);
        try {
            progress(next, 0);
            using (var file = new FileStream(temp, FileMode.CreateNew, FileAccess.ReadWrite, FileShare.None, 81920, true)) {
                await Copy(token, installer, file, value => progress(next, value), cancel);
                await file.FlushAsync(cancel);
                UpdatePackage.VerifyFile(file, next, sig);
            }
            cancel.ThrowIfCancellationRequested();
            File.WriteAllBytes(dest + ".sig", sig);
            if (File.Exists(dest)) File.Replace(temp, dest, null);
            else File.Move(temp, dest);
            return next;
        } finally { UpdatePackage.Remove(temp); }
    }
}
