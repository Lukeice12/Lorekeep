# Building Lorekeep for Windows

Run these commands from the repository root in PowerShell on x64 Windows with Node.js 24.18.0, .NET Framework 4.8, the Windows Installer service and the [Evergreen WebView2 runtime](https://developer.microsoft.com/microsoft-edge/webview2/).

```powershell
npm ci --prefix desktop --ignore-scripts --no-audit --no-fund
powershell.exe -NoProfile -ExecutionPolicy Bypass -File desktop/prepare.ps1
node desktop/build.mjs
node desktop/package.mjs
```

Preparation verifies the pinned downloads for the WebView2 SDK, WiX, runtime, hosting helper and notices. Build tools stay in `.build-assets` and `desktop/node_modules`. The app uses the Windows C# compiler, a private Node process and the existing SQLite store. It serves the bundled DM interface from a separate directory. Guest hosting keeps its own listener and permission checks.

Each build creates a fresh staging directory in `dist`. Packaging takes the stage referenced by `dist/latest.txt`, validates the per-user MSI and creates the ZIP and SHA-256 file. Only package files go into a release. Never publish your working directory or a user profile.

## Checks

Run `npm test` for the unit suite, including the private server and guest isolation checks. With Playwright available to Node and Chrome installed, run `npm run test:ui` for the browser suite and `node tests/map-performance-browser.mjs` for the dense-map renderer benchmark. Run `node tests/desktop-browser.mjs` to test the staged app, or give it the path to an extracted Lorekeep.exe. This uses a new temporary profile and synthetic campaigns. Run it only on a trusted local machine because the test enables a temporary WebView2 debugging port.

Run `node tests/desktop-join.mjs` after building to exercise two separate Windows app profiles on loopback. This covers host review, player privacy, native sheet pop-outs, rejoining after restart, personal links and live role changes. The optional `--online` flag opens a temporary Cloudflare tunnel to the synthetic guest table and checks the same join path over HTTPS. Both modes use disposable profiles with local debugging ports.

For distribution, update the version in the desktop package manifest and lock, assembly, Windows manifest and release notes together. Keep the WiX UpgradeCode and per-file component identifiers stable. Use [the release notes](RELEASE.md) as the installation guide.

## Publishing an update

This checkout uses local Git hooks on the Windows signing PC. Each app change committed to `main` bumps the patch version and runs unit, browser, dice and Windows Installer checks. The hook builds and signs the app, verifies both destinations, pushes the commit to the private repository and records both verified releases in `dist/published.json`. Saved games, ordinary file saves, test-only and documentation-only commits, and other branches do not trigger distribution.

To enable this on the signing PC after a fresh checkout, prepare the build tools above, make Playwright and pdf-lib available to Node and run `node desktop/ship.mjs install`. If set, the current NODE_PATH is recorded only in this checkout's Git hooks. Existing unrelated hooks are left untouched. For a one-off local commit, set `LOREKEEP_SKIP_RELEASE=1` for that command.

Review the commit output for both published URLs. If a check or upload fails, fix the issue and run `node desktop/ship.mjs retry` with the same test dependencies. The retry reuses verified assets for the same commit, resumes matching drafts and accepts an already published release only after verifying its target, metadata and every asset. This covers an interruption between repositories. Keep the signed files in `dist` until both releases are verified. To distribute manually, follow the steps below.

The app follows the latest stable GitHub release. Source edits, pushes, drafts and prereleases do not install on users' computers. Increment the three-part version for every update. Build, package and test that exact revision. From the signing account on the release PC, run the following commands.

```powershell
powershell.exe -NoProfile -NonInteractive -ExecutionPolicy Bypass -File desktop/sign-release.ps1
node desktop/publish.mjs --verify-only
```

Commit the reviewed sources and push the clean `main` branch to the private repository. Run `node desktop/publish.mjs` to publish both releases. The publisher checks the account, repository identities, visibility, commits and asset digests. It resumes matching drafts and refuses to overwrite an existing version. Use `--resume` on a matching interrupted release.

### Distribution boundaries

- Push source only to the private `Lukeice12/Lorekeep` repository. Its versioned release files support installations from before 0.1.10.
- [Lorekeep-Downloads](https://github.com/Lukeice12/Lorekeep-Downloads) is private. It receives the same MSI, signature and ZIP under fixed names plus freshly generated checksums. The publisher generates download release text separately. Recipients can inspect the runtime code and assets inside a download. Keep campaign files, user portraits, tokens and development files out of the build.
- The download tag points at a README-only commit. The publisher pins the download repository ID and that commit. To revise the page, review the mirror in [DOWNLOADS.md](DOWNLOADS.md), publish only the README to the download repository, verify the download tree and update `downloadCommit` in `publish.mjs`. Never push this checkout to the download repository.
- The [permanent installer link](https://github.com/Lukeice12/Lorekeep-Downloads/releases/latest/download/Lorekeep-Setup-x64.msi) follows the latest stable release. Keep the four download asset names stable across versions.

The signing script uses the current Windows user's non-exportable RSA-3072 CSP key named `Lorekeep.GitHubUpdates.v1`. Only its public key lives in `update-key.xml`. Keep access to the release PC. To change keys, distribute a new public key in an update signed with the old one. Losing the signing key requires a manual installation to establish a new trust root. This signature is independent of Windows Authenticode.

## Update behavior

Only the per-user MSI installation runs the updater. It uses [GitHub's latest release](https://docs.github.com/en/rest/releases/releases#get-the-latest-release) and [release asset](https://docs.github.com/en/rest/releases/assets#get-a-release-asset) APIs. The installer reads signed releases from the private [Lorekeep-Downloads](https://github.com/Lukeice12/Lorekeep-Downloads) repository. Versions 0.1.10 and 0.1.11 need the new MSI once because they check anonymously. Sign in with an authorized account in Git for Windows or use **Settings → App updates → Connect GitHub** with your own fine-grained token restricted to read-only Contents for that repository. Keep your token private. Campaign access is separate. A token entered in the native window is protected with Windows DPAPI for this Windows user. It is only sent to api.github.com. Asset redirects receive no authorization header. **Remove old GitHub token** appears only if a previous release saved a token in the app’s update folder. Removing this local copy leaves Git for Windows and the GitHub account untouched. The update signature covers the platform, version, byte count and SHA-256 of the MSI. The app verifies the digest before staging and the after-exit helper verifies it again while holding the file open through installation.

The helper waits for the host to exit normally. It runs Windows Installer quietly with restart disabled. A request to launch Lorekeep during the update is deferred until the installer finishes. Settings and temporary downloads live in `%LOCALAPPDATA%\Lorekeep\updates`, independently of the campaign library. If an install fails, see `install-failed.txt` in that folder and retry from **App updates**. The update process never needs to open the campaign database.
