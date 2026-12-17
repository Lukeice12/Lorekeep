using System;
using System.IO;
using System.Linq;
using System.Net;
using System.Net.Http;
using System.Security.Cryptography;
using System.Threading;
using System.Threading.Tasks;

// The Node test runs this executable in a fresh directory with synthetic fixtures.
internal static class UpdateClientTest {
    private const string Api = "https://api.github.com/repos/Lukeice12/Lorekeep/releases/";
    private const string Storage = "https://release-assets.githubusercontent.com/download?ticket=temporary";
    private const string Token = "offline-test-token";
    private const string Name = "Lorekeep-1.2.3-win-x64.msi";
    private static readonly Version Next = new Version("1.2.3");
    private static readonly Version Current = new Version("1.2.2");

    private static void Assert(bool condition, string message) {
        if (!condition) throw new Exception(message);
    }

    private static void Reject<T>(Action action) where T : Exception {
        try { action(); }
        catch (T) { return; }
        throw new Exception("Expected " + typeof(T).Name);
    }

    private sealed class GitHub : HttpMessageHandler {
        internal HttpStatusCode Status = HttpStatusCode.OK;
        internal string Metadata = "release.json";
        internal string Signature = "valid.sig";
        internal byte[] Payload = File.ReadAllBytes("payload.bin");
        internal string Redirect;
        internal int Calls;

        protected override Task<HttpResponseMessage> SendAsync(HttpRequestMessage request, CancellationToken cancel) {
            Calls++;
            Assert(request.Method == HttpMethod.Get, "Expected GET");
            string url = request.RequestUri.AbsoluteUri;
            if (url == Storage) {
                Assert(request.Headers.Authorization == null && !request.ToString().Contains(Token),
                    "GitHub token exposed to asset storage");
                return Bytes(Payload);
            }
            Assert(url.StartsWith(Api, StringComparison.Ordinal), "Unexpected destination " + url);
            Assert(request.Headers.Authorization != null && request.Headers.Authorization.ToString() == "Bearer " + Token,
                "Missing API authorization");
            if (url == Api + "latest") {
                if (Status != HttpStatusCode.OK) return Task.FromResult(new HttpResponseMessage(Status));
                return Bytes(File.ReadAllBytes(Metadata));
            }
            Assert(request.Headers.Accept.ToString() == "application/octet-stream", "Expected raw asset bytes");
            if (url == Api + "assets/12") return Bytes(File.ReadAllBytes(Signature));
            Assert(url == Api + "assets/11", "Unexpected asset " + url);
            if (Redirect == null) return Bytes(Payload);
            var response = new HttpResponseMessage(HttpStatusCode.Found);
            response.Headers.Location = new Uri(Redirect);
            return Task.FromResult(response);
        }

        private static Task<HttpResponseMessage> Bytes(byte[] data) {
            return Task.FromResult(new HttpResponseMessage(HttpStatusCode.OK) { Content = new ByteArrayContent(data) });
        }

        internal Version Check(string folder, Version current, Action<Version, int> progress = null,
            CancellationToken cancel = default(CancellationToken)) {
            using (var updates = new GitHubUpdates(this)) {
                return updates.Check(Token, current, folder, progress ?? delegate {}, cancel)
                    .GetAwaiter().GetResult();
            }
        }
    }

    private static void DownloadAndRecheck() {
        var github = new GitHub { Redirect = Storage };
        string file = Path.Combine("success", Name);
        int previous = -1;
        var found = github.Check("success", Current, (version, percent) => {
            Assert(version == Next && percent > previous && percent <= 100, "Invalid progress");
            Assert(previous != -1 || percent == 0, "Missing initial progress");
            Assert(!File.Exists(file), "Published partially downloaded installer");
            previous = percent;
        });
        Assert(found == Next && previous == 100 && github.Calls == 4, "Incomplete redirected download");
        Assert(File.ReadAllBytes(file).SequenceEqual(github.Payload), "Wrong staged installer");
        Assert(File.ReadAllBytes(file + ".sig").SequenceEqual(File.ReadAllBytes("valid.sig")), "Wrong signature");
        Assert(Directory.GetFiles("success").Length == 2, "Left temporary files");
        using (var verified = UpdatePackage.OpenVerified("success", Next)) {
            Assert(verified.Length == github.Payload.Length, "Cached installer failed verification");
            Reject<IOException>(() => File.OpenWrite(file).Dispose());
        }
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
        DownloadAndRecheck();
        foreach (var installed in new [] { Next, new Version("2.0.0") }) {
            var github = new GitHub();
            Assert(github.Check("unchanged", installed) == null && github.Calls == 1, "Attempted downgrade or reinstall");
            Assert(!Directory.Exists("unchanged"), "Staged an unnecessary update");
        }
        foreach (var status in new [] { HttpStatusCode.Unauthorized, HttpStatusCode.Forbidden, HttpStatusCode.NotFound })
            RejectRelease<UpdateAccessException>(new GitHub { Status = status }, 1);
        RejectRelease<InvalidDataException>(new GitHub { Metadata = "unsigned.json" }, 1);
        RejectRelease<CryptographicException>(new GitHub { Signature = "wrong-version.sig" }, 2);
        foreach (var redirect in new [] {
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
    }

    public static int Main() {
        try { Run(); return 0; }
        catch (Exception error) { Console.Error.WriteLine(error); return 1; }
    }
}
