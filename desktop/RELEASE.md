## Lorekeep for Windows x64

### Create, level and rest your characters

Open **Characters → Create character** as a DM or **Character → Create character** as an unassigned player. On an existing sheet, choose **Manage** beside the name. The six steps cover settings, class, background, species, abilities and equipment. Pick a portrait, level up, add a class, prepare spells and review changes before saving. Your player and DM windows update together.

The 2024 open rules include 12 core classes through level 20, one subclass each, 9 species, 4 backgrounds, 339 spells and 183 equipment entries. Use custom choices or import other content you use at your table. See **Settings → Rules and attribution** in the builder for the SRD 5.2.1 license.

Click a skill, save or initiative label to inspect its advantage or disadvantage, roll once or set a default. **Short rest** previews Hit Dice and recovery, including dice you enter from Discord. **Long rest** lets you choose all or half of your Hit Dice. Spell slots, Pact Magic and free casts have separate counters.

### Custom attacks, dark mode and live character sheets

Open **Characters** as a DM or **Character** as a player. The next Beyond refresh picks up renamed weapons, custom spell attacks and the character portrait. You can also choose **Sync now**. Save-only spells stay under **Spells** unless you put them in **Attacks**. Actions from unavailable class features no longer appear on the sheet.

Use **Actions → Manage custom** to add weapons, items, spells and actions. Click an entry's name to edit it. Choose **Show in Attacks**, set the bonus directly or calculate it from an ability, and add damage, range and notes. A weapon stays linked to its inventory entry. Changes appear in the player's and DMs' open sheets and stay in Lorekeep.

Click an underlined dice roll in notes to roll conditional damage separately. Click the moon to switch to dark mode. Click your portrait to choose a picture from your PC or switch back to the default. Your chosen picture survives automatic sync. **Pop out** keeps your sheet on a second monitor.

Choose **Cast** beside a spell to spend a slot. Use the boxes on an action to track limited uses. Actions with a short or long rest recovery rule reset on the appropriate rest.

**Import character** is still near the top of the sidebar and under **Character** for players. Use **Link Beyond** for an existing hero, or **Extras → Refresh from PDF** for a private sheet. Changes stay in Lorekeep and never write back to D&D Beyond.

AI starts off. To use the optional assistant, check your Codex sign-in and enable it under **Settings → AI features** on the host. The rest of Lorekeep works without it.

Download **Lorekeep-0.1.7-win-x64.msi** to install or upgrade from an earlier version. Close Lorekeep before running the installer. It adds a **Lorekeep** icon to your desktop and keeps the Start menu shortcut.

For the portable version, extract **Lorekeep-0.1.7-win-x64.zip** and open **Lorekeep.exe** inside the extracted folder. Keep the files together. The ZIP leaves your desktop unchanged and does not install updates.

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
