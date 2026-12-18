# Lorekeep for Windows

Build a fantasy world, explore it with your party, and run a tabletop campaign from one workspace.

## [Download the Windows installer →](https://github.com/Lukeice12/Lorekeep-Downloads/releases/latest/download/Lorekeep-Setup-x64.msi)

**Windows 10 or 11 · x64 · Private downloads · GitHub access required**

Run **Lorekeep-Setup-x64.msi** to install or upgrade. It adds a desktop shortcut and keeps your campaigns on your computer. Close Lorekeep first if you are upgrading an existing installation.

| Other downloads | When to use them |
| --- | --- |
| [Portable ZIP](https://github.com/Lukeice12/Lorekeep-Downloads/releases/latest/download/Lorekeep-win-x64.zip) | Extract the whole folder, then open **Lorekeep.exe**. Update manually by downloading a new ZIP. |
| [Latest release](https://github.com/Lukeice12/Lorekeep-Downloads/releases/latest) | Check the current version, release notes, checksums and installer signature. |

### Joining a game

In **Lorekeep 0.1.11 or later**, click **Join game** in the sidebar. Paste the entire code your host sent you, enter your display name and click **Request to join**. Compare the four digits on your screen with your host. When they approve you, the table opens in the app.

If you close the guest window, choose **Join game → Rejoin last table** while your session is active. If the host reopens the table, ask for a fresh code.

Got a personal invitation link instead? Paste it into **Join game** to take the seat your host assigned you. You can also open a personal link in a browser without installing Lorekeep.

### Hosting a game

Open your campaign and choose **Play together → Host Online → Copy code**. Send the same code to your group privately. For each request, click **Review**, check the four digits, choose the role and character, then click **Approve & join**. Only grant Dungeon Master access to someone you trust with your campaign secrets.

The code expires after 15 minutes. **New code** replaces it and **Lock** stops new requests. Friends you approved stay connected. Keep Lorekeep running while you play and use **Close table** to end the session.

### Updates and requirements

- The installed app checks GitHub on startup and every four hours. It verifies the update signature and installs after you close Lorekeep. Use **Settings → App updates** to check manually or turn automatic updates off.
- The installer reads signed releases from the private [Lorekeep-Downloads](https://github.com/Lukeice12/Lorekeep-Downloads) repository. Versions 0.1.10 and 0.1.11 need the new MSI once because they check anonymously. Sign in with an authorized account in Git for Windows or use **Settings → App updates → Connect GitHub** with your own fine-grained token restricted to read-only Contents for that repository. Keep your token private. Campaign access is separate.
- Lorekeep uses .NET Framework 4.8 and the [Microsoft Edge WebView2 Runtime](https://developer.microsoft.com/microsoft-edge/webview2/).
- The installer has no Windows Authenticode certificate, so Windows may show **Unknown publisher**. To verify the file, compare its SHA-256 with the [latest checksums](https://github.com/Lukeice12/Lorekeep-Downloads/releases/latest/download/Lorekeep-SHA256.txt). The separate **.msi.sig** file is for the in-app updater.

This repository contains downloads and installation instructions. GitHub’s automatically generated source archives contain only the download page.
