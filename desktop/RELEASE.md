## Lorekeep for Windows x64

Download **Lorekeep-0.1.1-win-x64.msi** to install or upgrade. Close Lorekeep first, then run the installer. It adds a **Lorekeep** icon to your desktop and keeps the Start menu shortcut.

For the portable version, extract **Lorekeep-0.1.1-win-x64.zip** and open **Lorekeep.exe** inside the extracted folder. Keep the files together. The ZIP leaves your desktop unchanged.

- Windows 10 or 11 x64 with .NET Framework 4.8 and the [Microsoft Edge WebView2 Runtime](https://developer.microsoft.com/microsoft-edge/webview2/) is required. Lorekeep offers the Microsoft download page if the runtime is missing.
- This build is unsigned. Windows may show an unknown publisher warning. Compare the download's SHA-256 with the attached checksum file using `Get-FileHash` in PowerShell.
- Node.js and the optional online hosting helper are included. Your friends can still join in a browser using **Play together**. Hosting stays off until you start a table. Close the app to end the session.

### Bring your campaigns

The download contains starter content. Your saves stay local. To continue from the browser version, back up your data and close the old host. In the campaign menu choose **Manage campaigns → Local data → Use existing library**, select your existing `data\campaigns.sqlite`, then reopen Lorekeep. This uses the library in place. Keep the database, assets and backups together.

A fresh library is stored in `%LOCALAPPDATA%\Lorekeep\data`. Use **Open data folder** to find the active library. App upgrades and uninstall leave your data in place.
