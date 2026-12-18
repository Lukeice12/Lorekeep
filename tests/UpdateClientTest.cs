using System;
using System.IO;
using System.Linq;
using System.Net;
using System.Net.Http;
using System.Reflection;
using System.Security.Cryptography;
using System.Threading;
using System.Threading.Tasks;

[assembly: AssemblyVersion("1.2.2.0")]

// The Node test runs this executable in a fresh directory with synthetic fixtures.
internal static class UpdateClientTest {
    private const string Token = "offline-test-token";
    private const string Api = "https://api.github.com/repos/Lukeice12/Lorekeep-Downloads/releases/";
    private const string Storage = "https://release-assets.githubusercontent.com/download?ticket=temporary";
    private const string SignatureStorage = "https://objects.githubusercontent.com/signature?ticket=temporary";
    private const string Name = "Lorekeep-1.2.3-win-x64.msi";
    private static readonly Version Next = new Version("1.2.3");
    private static readonly Version Current = UpdatePackage.Parse(Assembly.GetExecutingAssembly().GetName().Version.ToString(3));

    private static void Assert(bool condition, string message) {
        if (!condition) throw new Exception(message);
    }

    private static void Reject<T>(Action action) where T : Exception {
        try { action(); }
        catch (T) { return; }
        throw new Exception("Expected " + typeof(T).Name);
    }

    // Exercise the streaming byte limit even when the response has no
    // Content-Length available to the initial header check.
    private sealed class Streaming : HttpContent {
        private readonly byte[] data;
        internal Streaming(byte[] bytes) { data = bytes; }
        protected override bool TryComputeLength(out long length) { length = 0; return false; }
        protected override Task<Stream> CreateContentReadStreamAsync() {
            return Task.FromResult<Stream>(new MemoryStream(data, false));
        }
        protected override Task SerializeToStreamAsync(Stream stream, TransportContext context) {
            return stream.WriteAsync(data, 0, data.Length);
        }
    }

    private sealed class GitHub : HttpMessageHandler {
        internal HttpStatusCode Status = HttpStatusCode.OK;
        internal string FailAt = "latest";
        internal string Remaining;
        internal string RetryAfter;
        internal string Metadata = "release.json";
        internal string Signature = "valid.sig";
        internal byte[] Payload = File.ReadAllBytes("payload.bin");
        internal string Credential = Token;
        internal string ReleaseRedirect;
        internal string SignatureRedirect;
        internal string Redirect;
        internal string StorageRedirect;
        internal bool NoLength;
        internal int Calls;

        protected override Task<HttpResponseMessage> SendAsync(HttpRequestMessage request, CancellationToken cancel) {
            Calls++;
            Assert(request.Method == HttpMethod.Get, "Expected GET");
            Assert(!request.Headers.Contains("Cookie"), "No cookies expected");
            Assert(request.Headers.UserAgent.ToString() == "Lorekeep-Windows/1", "Unexpected client identity");
            string url = request.RequestUri.AbsoluteUri;
            if (url == Storage || url == SignatureStorage) {
                Assert(request.Headers.Authorization == null && !request.ToString().Contains(Token), "Token leaked to storage");
                Assert(request.Headers.Accept.Count == 0, "API headers leaked to storage");
                if (StorageRedirect != null) return Found(StorageRedirect);
                return Bytes(url == Storage ? Payload : File.ReadAllBytes(Signature));
            }
            Assert(url.StartsWith(Api, StringComparison.Ordinal), "Unexpected destination " + url);
            Assert(request.Headers.Authorization != null && request.Headers.Authorization.ToString() == "Bearer " + Token, "Missing private download access");
            if (Status != HttpStatusCode.OK && url == Api + FailAt) {
                var error = new HttpResponseMessage(Status);
                if (Remaining != null) error.Headers.Add("X-RateLimit-Remaining", Remaining);
                if (RetryAfter != null) error.Headers.Add("Retry-After", RetryAfter);
                return Task.FromResult(error);
            }
            if (url == Api + "latest") {
                Assert(request.Headers.Accept.ToString() == "application/vnd.github+json", "Expected GitHub release JSON");
                if (ReleaseRedirect != null) return Found(ReleaseRedirect);
                return Bytes(File.ReadAllBytes(Metadata));
            }
            Assert(request.Headers.Accept.ToString() == "application/octet-stream", "Expected raw asset bytes");
            if (url == Api + "assets/4294967308")
                return SignatureRedirect == null ? Bytes(File.ReadAllBytes(Signature)) : Found(SignatureRedirect);
            Assert(url == Api + "assets/4294967307", "Unexpected asset " + url);
            return Redirect == null ? Bytes(Payload) : Found(Redirect);
        }

        private static Task<HttpResponseMessage> Found(string target) {
            var response = new HttpResponseMessage(HttpStatusCode.Found);
            response.Headers.Location = new Uri(target, UriKind.RelativeOrAbsolute);
            return Task.FromResult(response);
        }

        private Task<HttpResponseMessage> Bytes(byte[] data) {
            HttpContent body = NoLength ? (HttpContent)new Streaming(data) : new ByteArrayContent(data);
            return Task.FromResult(new HttpResponseMessage(HttpStatusCode.OK) { Content = body });
        }

        internal Version Check(string folder, Version current, Action<Version, int> progress = null,
            CancellationToken cancel = default(CancellationToken)) {
            using (var updates = new GitHubUpdates(this)) {
                return updates.Check(Credential, current, folder, progress ?? delegate {}, cancel)
                    .GetAwaiter().GetResult();
            }
        }
    }

    private static void DownloadAndRecheck() {
        var github = new GitHub { SignatureRedirect = SignatureStorage, Redirect = Storage, NoLength = true };
        string file = Path.Combine("success", Name);
        int previous = -1;
        var found = github.Check("success", Current, (version, percent) => {
            Assert(version == Next && percent > previous && percent <= 100, "Invalid progress");
            Assert(previous != -1 || percent == 0, "Missing initial progress");
            Assert(!File.Exists(file), "Published partially downloaded installer");
            previous = percent;
        });
        Assert(found == Next && previous == 100 && github.Calls == 5, "Incomplete redirected download");
        Assert(File.ReadAllBytes(file).SequenceEqual(github.Payload), "Wrong staged installer");
        Assert(File.ReadAllBytes(file + ".sig").SequenceEqual(File.ReadAllBytes("valid.sig")), "Wrong signature");
        Assert(Directory.GetFiles("success").Length == 2, "Left temporary files");
        using (var verified = UpdatePackage.OpenVerified("success", Next)) {
            Assert(verified.Length == github.Payload.Length, "Cached installer failed verification");
            Reject<IOException>(() => File.OpenWrite(file).Dispose());
        }
        // The helper must reject a stale sidecar even after a successful stage.
        // A new check can recover it from the signed manifest without another MSI.
        File.WriteAllBytes(file + ".sig", File.ReadAllBytes("wrong-version.sig"));
        Reject<CryptographicException>(() => UpdatePackage.OpenVerified("success", Next).Dispose());
        var reuse = new GitHub();
        Assert(reuse.Check("success", Current, (v, p) => { throw new Exception("Redownloaded valid MSI"); }) == Next &&
            reuse.Calls == 2, "Did not verify and reuse a staged package");
        using (var restored = UpdatePackage.OpenVerified("success", Next))
            Assert(restored.Length == github.Payload.Length, "Did not restore the signed sidecar");
        Reject<CryptographicException>(() => new GitHub { Metadata = "wrong-digest.json" }.Check("success", Current));
        using (var preserved = UpdatePackage.OpenVerified("success", Next))
            Assert(preserved.Length == github.Payload.Length, "Invalid release damaged the verified cache");
        github.Payload[0] ^= 1;
        File.WriteAllBytes(file, github.Payload);
        Reject<CryptographicException>(() => UpdatePackage.OpenVerified("success", Next).Dispose());

        // Cancel on the first write, without racing a timer or touching the existing cache.
        using (var stop = new CancellationTokenSource()) {
            Reject<OperationCanceledException>(() => new GitHub().Check("success", Current,
                (v, percent) => { if (percent > 0) stop.Cancel(); }, stop.Token));
            Assert(stop.IsCancellationRequested && Directory.GetFiles("success").Length == 2,
                "Canceled download left temporary files");
            Assert(File.ReadAllBytes(file).SequenceEqual(github.Payload), "Cancellation replaced the cached file");
        }
        var retry = new GitHub();
        Assert(retry.Check("success", Current) == Next && File.ReadAllBytes(file).SequenceEqual(retry.Payload),
            "Retry failed to replace the damaged cache");
    }

    private static void RejectRelease<T>(GitHub github, int calls) where T : Exception {
        Reject<T>(() => github.Check("rejected", Current));
        Assert(github.Calls == calls, "Unexpected requests for rejected release");
        Assert(!Directory.Exists("rejected") || Directory.GetFiles("rejected").Length == 0,
            "Rejected release left files behind");
    }

    private static void Run() {
        Assert(Environment.Is64BitProcess && Current == new Version("1.2.2"), "Unexpected native version or architecture");
        Assert(!UpdatePackage.IsInstallation(Assembly.GetExecutingAssembly().Location), "Fixture must remain portable");
        RejectRelease<UpdateAccessException>(new GitHub { Credential = null }, 0);
        RejectRelease<UpdateAccessException>(new GitHub { Credential = "   " }, 0);
        DownloadAndRecheck();
        foreach (var installed in new [] { Next, new Version("2.0.0") }) {
            var github = new GitHub();
            Assert(github.Check("unchanged", installed) == null && github.Calls == 1, "Attempted downgrade or reinstall");
            Assert(!Directory.Exists("unchanged"), "Staged an unnecessary update");
        }
        foreach (var status in new [] { HttpStatusCode.Unauthorized, HttpStatusCode.NotFound, HttpStatusCode.Forbidden })
            RejectRelease<UpdateAccessException>(new GitHub { Status = status }, 1);
        RejectRelease<UpdateAccessException>(new GitHub { Status = HttpStatusCode.Forbidden, Remaining = "42" }, 1);
        RejectRelease<UpdateAccessException>(new GitHub { FailAt = "assets/4294967308", Status = HttpStatusCode.NotFound }, 2);
        RejectRelease<UpdateAccessException>(new GitHub { FailAt = "assets/4294967307", Status = HttpStatusCode.Unauthorized }, 3);
        RejectRelease<UpdateLimitException>(new GitHub { FailAt = "assets/4294967307", Status = HttpStatusCode.Forbidden, Remaining = "0" }, 3);
        RejectRelease<UpdateLimitException>(new GitHub { Status = (HttpStatusCode)429 }, 1);
        RejectRelease<UpdateLimitException>(new GitHub { Status = HttpStatusCode.Forbidden, Remaining = "0" }, 1);
        RejectRelease<UpdateLimitException>(new GitHub { Status = HttpStatusCode.Forbidden, RetryAfter = "60", Remaining = "42" }, 1);
        foreach (var manifest in new [] { "unsigned", "draft", "prerelease", "invalid-version", "noncanonical",
            "pending", "invalid-id", "oversize", "invalid-signature-size", "digest-missing", "large" })
            RejectRelease<InvalidDataException>(new GitHub { Metadata = manifest + ".json" }, 1);
        RejectRelease<InvalidDataException>(new GitHub { Metadata = "large.json", NoLength = true }, 1);
        RejectRelease<InvalidOperationException>(new GitHub { Metadata = "ambiguous.json" }, 1);
        RejectRelease<CryptographicException>(new GitHub { Metadata = "wrong-size.json" }, 2);
        RejectRelease<CryptographicException>(new GitHub { Metadata = "wrong-digest.json" }, 2);
        RejectRelease<CryptographicException>(new GitHub { Signature = "wrong-version.sig" }, 2);
        RejectRelease<InvalidDataException>(new GitHub { ReleaseRedirect = Storage }, 1);
        RejectRelease<InvalidDataException>(new GitHub { SignatureRedirect = "https://other.invalid/signature" }, 2);
        RejectRelease<InvalidDataException>(new GitHub { Redirect = Storage, StorageRedirect = SignatureStorage }, 4);
        foreach (var redirect in new [] {
            "/relative/download",
            "https://release-assets.githubusercontent.com.example.org/download",
            "http://objects.githubusercontent.com/download",
            "https://user@objects.githubusercontent.com/download",
            "https://objects.githubusercontent.com:8443/download"
        }) RejectRelease<InvalidDataException>(new GitHub { Redirect = redirect }, 3);
        var corrupt = new GitHub();
        corrupt.Payload[0] ^= 1;
        RejectRelease<CryptographicException>(corrupt, 3);
        var truncated = new GitHub();
        Array.Resize(ref truncated.Payload, truncated.Payload.Length - 1);
        RejectRelease<InvalidDataException>(truncated, 3);
        var overflow = new GitHub { NoLength = true };
        Array.Resize(ref overflow.Payload, overflow.Payload.Length + 1);
        RejectRelease<InvalidDataException>(overflow, 3);
    }

    public static int Main() {
        try { Run(); return 0; }
        catch (Exception error) { Console.Error.WriteLine(error); return 1; }
    }
}
