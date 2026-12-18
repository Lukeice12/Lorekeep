// Manual release check on an authorized Windows desktop. Exercise the same
// private download and verification path as the installed app. No installer is
// launched, no credentials are logged, and this never uses the live MSI cache.
using System;
using System.IO;
using System.Security.Cryptography;
using System.Threading;

internal static class PrivateUpdateSmoke {
    public static int Main(string[] args) {
        try {
            if (args.Length != 1) return 2;
            var expected = UpdatePackage.Parse(args[0]);
            string dir = Path.Combine(AppDomain.CurrentDomain.BaseDirectory, "verified-" + expected.ToString(3));
            using (var limit = new CancellationTokenSource(TimeSpan.FromMinutes(10)))
            using (var releases = new GitHubUpdates()) {
                string token = GitHubAccess.Read();
                Version latest = releases.Check(token, new Version(0,0,0), dir, (v, percent) => {
                    if (percent == 0) Console.WriteLine("Downloading signed private release " + v);
                }, limit.Token).GetAwaiter().GetResult();
                if (latest != expected) throw new InvalidDataException();
                using (var installer = UpdatePackage.OpenVerified(dir, latest))
                using (var sha = SHA256.Create()) {
                    installer.Position = 0;
                    Console.WriteLine("Verified " + latest + ", " + installer.Length + " bytes, SHA-256 " +
                        BitConverter.ToString(sha.ComputeHash(installer)).Replace("-", "").ToLowerInvariant());
                }
                if (releases.Check(token, latest, dir, delegate {}, limit.Token).GetAwaiter().GetResult() != null)
                    throw new InvalidDataException();
                Console.WriteLine("Current release does not offer a reinstall.");
                return 0;
            }
        } catch (Exception ex) {
            // HTTP and credential exceptions may contain temporary URLs.
            Console.Error.WriteLine("Private update check failed: " + ex.GetType().Name);
            return 1;
        }
    }
}
