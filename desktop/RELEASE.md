## Lorekeep for Windows x64

Download **Lorekeep-0.1.0-win-x64.msi** for a per-user installation. Run it, then open **Lorekeep** from Start. To run without installing, extract **Lorekeep-0.1.0-win-x64.zip** and open **Lorekeep.exe** inside the extracted folder. Keep the files together.

- Windows 10 or 11 x64 with .NET Framework 4.8 and the [Microsoft Edge WebView2 Runtime](https://developer.microsoft.com/microsoft-edge/webview2/) is required. Lorekeep offers the Microsoft download page if the runtime is missing.
- This build is unsigned. Windows may show an unknown publisher warning. Compare the download's SHA-256 with the attached checksum file using `Get-FileHash` in PowerShell.
- Node.js and the optional online hosting helper are included. Your friends can still join in a browser using **Play together**. Hosting stays off until you start a table. Close the app to end the session.

### Bring your campaigns

The download contains starter content. Your saves stay local. To continue from the browser version, back up your data and close the old host. In the campaign menu choose **Manage campaigns → Local data → Use existing library**, select your existing `data\campaigns.sqlite`, then reopen Lorekeep. This uses the library in place. Keep the database, assets and backups together.

A fresh library is stored in `%LOCALAPPDATA%\Lorekeep\data`. Use **Open data folder** to find the active library. App upgrades and uninstall leave your data in place.

### In this release

- Dedicated DM window, separate player projection and F11 full screen.
- Faster panning and token dragging on dense maps, with a bounded scenery cache.
- Single-instance launch and private local server with automatic shutdown.
