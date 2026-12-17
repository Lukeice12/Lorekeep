## Lorekeep for Windows x64

### Play from the sheet

Open a character under **Characters** as a DM or **Character** as a player. Abilities and HP are across the top. Saves, skills, attacks, spells, equipment and notes are together on the sheet. Use **Pop out** to resize the sheet or move it to a second monitor while keeping your map open.

Enter an amount and select **Heal** or **Damage**. You can also type directly in **Current** and **Temp**. Visible combat HP stays in sync. In **Actions** or **Spells**, select an empty slot to spend one or a filled slot to restore one. Limited uses and inspiration are clickable too.

Rests apply to one character. Enter your own Hit Dice healing on a short rest. A long rest restores HP and spell slots. Track Hit Dice and class-specific recovery separately.

**Import character** is still near the top of the sidebar and under **Character** for players. Use **Link Beyond** for an existing hero, or **Extras → Refresh from PDF** for a private sheet. Changes stay in Lorekeep and never write back to D&D Beyond.

AI starts off. To use the optional assistant, check your Codex sign-in and enable it under **Settings → AI features** on the host. The rest of Lorekeep works without it.

Download **Lorekeep-0.1.5-win-x64.msi** to install or upgrade from an earlier version. Close Lorekeep before running the installer. It adds a **Lorekeep** icon to your desktop and keeps the Start menu shortcut.

For the portable version, extract **Lorekeep-0.1.5-win-x64.zip** and open **Lorekeep.exe** inside the extracted folder. Keep the files together. The ZIP leaves your desktop unchanged and does not install updates.

### Automatic updates

The installed app checks for stable releases on startup and every four hours. It downloads updates in the background, verifies the publisher signature and installs after you close Lorekeep. It won't restart an active table. The next launch uses the new version.

Go to **Settings → App updates** to see your version, check now or turn automatic updates off. Offline play still works when GitHub is unavailable.

This repository is private. Lorekeep tries your existing Git for Windows sign-in without opening a prompt. If you see **Connect GitHub**, use a [fine-grained token](https://github.com/settings/personal-access-tokens/new) limited to this repository with **Contents** set to **Read-only**. Your GitHub account must have repository access. Enter it only in the native Lorekeep window. Windows encrypts it for this account. Save an empty value under **Manage GitHub access** to remove it. Players using invite links don't need GitHub.

- Windows 10 or 11 x64 with .NET Framework 4.8 and the [Microsoft Edge WebView2 Runtime](https://developer.microsoft.com/microsoft-edge/webview2/) is required. Lorekeep offers the Microsoft download page if the runtime is missing.
- The updater verifies the attached **.msi.sig** automatically. The installer has no Windows Authenticode certificate, so Windows may show an unknown publisher warning on manual installation. You can compare the download's SHA-256 with the attached checksum file using `Get-FileHash` in PowerShell.
- Node.js and the optional online hosting helper are included. Your friends can still join in a browser using **Play together**. Hosting stays off until you start a table. Close the app to end the session.

### Bring your campaigns

The download contains starter content. Your saves stay local. To continue from the browser version, back up your data and close the old host. In the campaign menu choose **Manage campaigns → Local data → Use existing library**, select your existing `data\campaigns.sqlite`, then reopen Lorekeep. This uses the library in place. Keep the database, assets and backups together.

A fresh library is stored in `%LOCALAPPDATA%\Lorekeep\data`. Use **Open data folder** to find the active library. App upgrades and uninstall leave your data in place.
