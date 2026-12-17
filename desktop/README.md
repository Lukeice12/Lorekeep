# Building Lorekeep for Windows

Run these commands from the repository root in PowerShell on x64 Windows with Node.js 24.18.0, .NET Framework 4.8, the Windows Installer service and the [Evergreen WebView2 runtime](https://developer.microsoft.com/microsoft-edge/webview2/).

```powershell
npm ci --prefix desktop --ignore-scripts --no-audit --no-fund
powershell.exe -NoProfile -ExecutionPolicy Bypass -File desktop/prepare.ps1
node desktop/build.mjs
node desktop/package.mjs
```

Preparation verifies the pinned downloads for the WebView2 SDK, WiX, runtime, hosting helper and notices. Build tools stay in `.build-assets` and `desktop/node_modules`. The app uses the Windows C# compiler, a private Node process and the existing SQLite store. It serves the bundled DM interface from a separate directory. Guest hosting keeps its own listener and permission checks.

Each build creates a fresh staging directory in `dist`. Packaging takes the stage referenced by `dist/latest.txt`, validates the per-user MSI and creates the ZIP and SHA-256 file. Only package files go into a release. Never publish your working directory or a user profile. The release assets are unsigned.

## Checks

Run `npm test` for the unit suite, including the private server and guest isolation checks. With Playwright available to Node and Chrome installed, run `npm run test:ui` for the browser suite and `node tests/map-performance-browser.mjs` for the dense-map renderer benchmark. Run `node tests/desktop-browser.mjs` to test the staged app, or give it the path to an extracted Lorekeep.exe. This uses a new temporary profile and synthetic campaigns. Run it only on a trusted local machine because the test enables a temporary WebView2 debugging port.

For distribution, update the version in the desktop package manifest and lock, assembly, Windows manifest and release notes together. Keep the WiX UpgradeCode and per-file component identifiers stable. Use [the release notes](RELEASE.md) as the installation guide.
