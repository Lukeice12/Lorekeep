## Lorekeep for Windows x64

### Join a campaign in the app

**Host** — Open **Play together → Host Online → Copy code**. Send the whole code to your group privately. Choose **Review** for each friend and compare the four digits with them. Assign a role and character or choose their saved seat, then click **Approve & join**. Dungeon Masters have access to campaign secrets.

**Friends** — Click **Join game** in the sidebar, paste the code, enter your name and select **Request to join**. Leave the window open for approval. You can paste a one-time personal invitation into the same box to go straight to an assigned seat. Personal invitations still work in browsers.

Codes expire in 15 minutes. **Lock** and **New code** dismiss pending requests and leave approved friends connected. Closing a guest window keeps its session available under **Join game → Rejoin last table** for up to 12 hours from admission. **Sign out**, **Remove access** or **Close table** ends access sooner. Send a new code after reopening the table.

### Share Lorekeep with your group

Send friends the [public download page](https://github.com/Lukeice12/Lorekeep-Downloads) or use **Settings → App updates → Copy download link**. Anyone can get the Windows installer and portable ZIP without signing in. The download includes starter content. Friends need your approval or a personal invitation to access your table.

### See your imported background

Click the background beside your class to see the chosen ability increases, skills, tools and origin feat or feature. Click the origin name for more details. Use **Characteristics**, **Appearance** and **Backstory** to jump to personal details. Backstory edits appear under **Notes** too.

For an existing link, use **Sync now** or wait for the next refresh. The preview shows the incoming background and lets you compare it with a local edit. The assigned player and DMs can see these fields. Your separate handout permissions stay unchanged.

### Explore the sheet, manage coin and recover missing notes

Select a name on the sheet to open its details. Try **Actions → Unarmed Strike** for attack, damage, grapple and shove rules calculated for your character. Click a bonus to roll, or choose **Customize** in the panel to edit the entry.

Under **Inventory**, click the coin balance. Add or remove any of five denominations, make change, transfer money to a bag and pay lifestyle expenses. The panel’s **Settings** control coin weight and containers.

Open a charged item to spend or restore a charge. Choose **Compare options** in the builder for maneuver, trick shot, invocation and metamagic details. On the sheet, open the feature to see your selections and spend dice or points from its shared pool.

On an existing linked sheet, use **Sync now** or let the next refresh bring in available backstory, notes, traits, equipment details and other character information. Look under **Background** and **Notes**. The assigned player and DMs see character notes. Use the separate DM notes for secrets. Local edits stay in Lorekeep and take priority on later syncs.

With **Sync now → Review notes & traits**, compare an individual section and choose **Use this note from Beyond**. You can undo that replacement before saving. Other local changes stay in place.

### Create, level and rest your characters

Open **Characters → Create character** as a DM or **Character → Create character** as an unassigned player. On an existing sheet, choose **Manage** beside the name. The six steps cover settings, class, background, species, abilities and equipment. Pick a portrait, level up, add a class, prepare spells and review changes before saving. Your player and DM windows update together.

The builder now includes 14 classes, 159 subclass paths, 100 species and variants, 180 backgrounds, 287 feats, 599 spells and 184 equipment entries. Browse by source and filter **Class → Manage feats** to **Available to me**. Choose regular level-up feats under their class feature. Some effects still need a ruling or manual adjustment at the table. See **Settings → Rules and attribution** in the builder for sources.

Click a skill, save or initiative label to inspect its advantage or disadvantage, roll once or set a default. **Short rest** previews Hit Dice and recovery, including dice you enter from Discord. **Long rest** lets you choose all or half of your Hit Dice. Spell slots, Pact Magic and free casts have separate counters.

### Custom attacks, dark mode and live character sheets

Open **Characters** as a DM or **Character** as a player. The next Beyond refresh picks up renamed weapons, custom spell attacks and the character portrait. You can also choose **Sync now**. Save-only spells stay under **Spells** unless you put them in **Attacks**. Actions from unavailable class features no longer appear on the sheet.

Use **Actions → Manage custom** to add weapons, items, spells and actions. Click an entry’s name, then **Customize** to edit it. Choose **Show in Attacks**, set the bonus directly or calculate it from an ability, and add damage, range and notes. A weapon stays linked to its inventory entry. Changes appear in the player's and DMs' open sheets and stay in Lorekeep.

Click an underlined dice roll in notes to roll conditional damage separately. Click the moon to switch to dark mode. Click your portrait to choose a picture from your PC or switch back to the default. Your chosen picture survives automatic sync. **Pop out** keeps your sheet on a second monitor.

Choose **Cast** beside a spell to spend a slot. Use the boxes on an action to track limited uses. Actions with a short or long rest recovery rule reset on the appropriate rest.

**Import character** is still near the top of the sidebar and under **Character** for players. Use **Link Beyond** for an existing hero, or **Extras → Refresh from PDF** for a private sheet. Changes stay in Lorekeep and never write back to D&D Beyond.

AI starts off. To use the optional assistant, check your Codex sign-in and enable it under **Settings → AI features** on the host. The rest of Lorekeep works without it.

Download **Lorekeep-0.1.11-win-x64.msi** to install or upgrade from an earlier version. Close Lorekeep before running the installer. It adds a **Lorekeep** icon to your desktop and keeps the Start menu shortcut.

For the portable version, extract **Lorekeep-0.1.11-win-x64.zip** and open **Lorekeep.exe** inside the extracted folder. Keep the files together. The ZIP leaves your desktop unchanged and does not install updates.

### Automatic updates

The installed app checks for stable releases on startup and every four hours. It downloads updates in the background, verifies the publisher signature and installs after you close Lorekeep. It won't restart an active table. The next launch uses the new version.

Go to **Settings → App updates** to see your version, check now or turn automatic updates off. Offline play still works when GitHub is unavailable.

The installed app now checks signed public releases without a GitHub login. If an earlier version asks you to connect GitHub, close Lorekeep and run the [latest installer](https://github.com/Lukeice12/Lorekeep-Downloads/releases/latest/download/Lorekeep-Setup-x64.msi) once. If Lorekeep saved an old token, **Remove old GitHub token** lets you remove that local copy.

- Windows 10 or 11 x64 with .NET Framework 4.8 and the [Microsoft Edge WebView2 Runtime](https://developer.microsoft.com/microsoft-edge/webview2/) is required. Lorekeep offers the Microsoft download page if the runtime is missing.
- The updater verifies the attached **.msi.sig** automatically. The installer has no Windows Authenticode certificate, so Windows may show an unknown publisher warning on manual installation. You can compare the download's SHA-256 with the attached checksum file using `Get-FileHash` in PowerShell.
- Node.js and the optional online hosting helper are included. Your friends can still join in a browser using **Play together**. Hosting stays off until you start a table. Close the app to end the session.

### Bring your campaigns

The download contains starter content. Your saves stay local. To continue from the browser version, back up your data and close the old host. In the campaign menu choose **Manage campaigns → Local data → Use existing library**, select your existing `data\campaigns.sqlite`, then reopen Lorekeep. This uses the library in place. Keep the database, assets and backups together.

A fresh library is stored in `%LOCALAPPDATA%\Lorekeep\data`. Use **Open data folder** to find the active library. App upgrades and uninstall leave your data in place.
