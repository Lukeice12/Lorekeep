## Lorekeep for Windows x64

### Link and edit your character

Select **Import character** near the top of the sidebar or under **Character** on a player's device. Paste a public D&D Beyond link, review the sheet and save. On an existing sheet, choose **Link D&D Beyond**. Private characters can still use PDFs.

The host checks for changes about every two minutes through Beyond's unofficial character service. Local edits take priority and stay in Lorekeep. Use **Sync now** to review changes or **Manage sync** in the editor to pause. Double-check homebrew and conditional bonuses.

Edit HP, death saves, skills, saves, spell slots, spells, equipment, coins, features and personal notes. Use the shortcuts across the editor to jump between sections. Click a check, save or attack to roll. **More tools** now holds Atmosphere and other occasional tools.

AI starts off. To use the optional assistant, check your Codex sign-in and enable it under **Settings → AI features** on the host. The rest of Lorekeep works without it.

Download **Lorekeep-0.1.4-win-x64.msi** to install or upgrade from an earlier version. Close Lorekeep before running the installer. It adds a **Lorekeep** icon to your desktop and keeps the Start menu shortcut.

For the portable version, extract **Lorekeep-0.1.4-win-x64.zip** and open **Lorekeep.exe** inside the extracted folder. Keep the files together. The ZIP leaves your desktop unchanged and does not install updates.

### Automatic updates

The installed app checks for stable releases on startup and every four hours. It downloads updates in the background, verifies the publisher signature and installs after you close Lorekeep. It won't restart an active table. The next launch uses the new version.

Go to **Manage campaigns → App updates** to see your version, check now or turn automatic updates off. Offline play still works when GitHub is unavailable.

This repository is private. Lorekeep tries your existing Git for Windows sign-in without opening a prompt. If you see **Connect GitHub**, use a [fine-grained token](https://github.com/settings/personal-access-tokens/new) limited to this repository with **Contents** set to **Read-only**. Your GitHub account must have repository access. Enter it only in the native Lorekeep window. Windows encrypts it for this account. Save an empty value under **Manage GitHub access** to remove it. Players using invite links don't need GitHub.

- Windows 10 or 11 x64 with .NET Framework 4.8 and the [Microsoft Edge WebView2 Runtime](https://developer.microsoft.com/microsoft-edge/webview2/) is required. Lorekeep offers the Microsoft download page if the runtime is missing.
- The updater verifies the attached **.msi.sig** automatically. The installer has no Windows Authenticode certificate, so Windows may show an unknown publisher warning on manual installation. You can compare the download's SHA-256 with the attached checksum file using `Get-FileHash` in PowerShell.
- Node.js and the optional online hosting helper are included. Your friends can still join in a browser using **Play together**. Hosting stays off until you start a table. Close the app to end the session.

### Bring your campaigns

The download contains starter content. Your saves stay local. To continue from the browser version, back up your data and close the old host. In the campaign menu choose **Manage campaigns → Local data → Use existing library**, select your existing `data\campaigns.sqlite`, then reopen Lorekeep. This uses the library in place. Keep the database, assets and backups together.

A fresh library is stored in `%LOCALAPPDATA%\Lorekeep\data`. Use **Open data folder** to find the active library. App upgrades and uninstall leave your data in place.
