// Run without arguments to publish. --verify-only never invokes Git or connects to GitHub.
import { spawnSync } from 'node:child_process';
import { constants, createHash, createPublicKey, verify } from 'node:crypto';
import { lstatSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const owner = 'Lukeice12', slug = owner + '/Lorekeep', repoPath = '/repos/' + slug;
const downloadSlug = owner + '/Lorekeep-Downloads', downloadPath = '/repos/' + downloadSlug;
// The pinned download commit contains only the download README. No private Git refs are copied.
const downloadRepoId = 1501297009;
const downloadCommit = '609d8132ce150012d9c017c97baedd1c675971d1';
const gitHome = 'C:\\Program Files\\Git';

function check(ok, message) {
  if (!ok) throw Error(message);
}

function readAsset(name, maxSize = 512 * 1024 * 1024) {
  const path = join(root, 'dist', name);
  const info = lstatSync(path);
  check(info.isFile() && info.nlink === 1 && info.size > 0 && info.size <= maxSize, 'Invalid release file: ' + name);
  // Keep the verified bytes for upload. Never reopen paths after obtaining credentials.
  const bytes = readFileSync(path);
  const sha = createHash('sha256').update(bytes).digest('hex');
  return { name, bytes, sha };
}

function verifyLocalRelease() {
  const { version } = JSON.parse(readFileSync(join(root, 'desktop/package.json'), 'utf8'));
  check(typeof version === 'string' && /^(0|[1-9]\d{0,2})\.(0|[1-9]\d{0,2})\.(0|[1-9]\d{0,4})$/.test(version) &&
    version.split('.').every((n, i) => +n <= [255, 255, 65535][i]), 'Invalid Windows Installer version.');
  check(lstatSync(join(root, 'dist')).isDirectory(), 'Expected a local dist directory.');
  const base = 'Lorekeep-' + version;
  const msi = readAsset(base + '-win-x64.msi'), zip = readAsset(base + '-win-x64.zip');
  const sig = readAsset(msi.name + '.sig', 384), sums = readAsset(base + '-SHA256.txt', 1024);
  const expected = [msi, zip].map(a => a.sha + '  ' + a.name + '\n').join('');
  check(sums.bytes.equals(Buffer.from(expected)), 'MSI or ZIP checksum mismatch. Repackage before signing.');

  const xml = readFileSync(join(root, 'desktop/update-key.xml'), 'utf8').trim();
  const match = /^<RSAKeyValue><Modulus>([A-Za-z0-9+/]{512})<\/Modulus><Exponent>AQAB<\/Exponent><\/RSAKeyValue>$/.exec(xml);
  check(match, 'Expected the pinned RSA-3072 public key.');
  const n = Buffer.from(match[1], 'base64').toString('base64url');
  const key = createPublicKey({ format: 'jwk', key: { kty: 'RSA', n, e: 'AQAB' } });
  const message = Buffer.from(['Lorekeep-windows-x64', version, msi.bytes.length, msi.sha, ''].join('\n'));
  check(key.asymmetricKeyDetails.modulusLength === 3072 && sig.bytes.length === 384 &&
    verify('sha256', message, { key, padding: constants.RSA_PKCS1_PADDING }, sig.bytes),
    'Invalid Lorekeep installer signature.');
  return { version, assets: [msi, sig, zip, sums] };
}

function localCommit() {
  function git(...args) {
    const result = spawnSync(join(gitHome, 'cmd/git.exe'), ['--no-optional-locks', '-c', 'core.fsmonitor=false', ...args],
      { cwd: root, windowsHide: true, encoding: 'utf8', timeout: 30000 });
    check(result.status === 0, 'Unable to verify the local Git checkout.');
    return result.stdout.trim();
  }
  check(git('symbolic-ref', 'HEAD') === 'refs/heads/main' && !git('status', '--porcelain', '--untracked-files=no'),
    'Publish from a clean, committed main branch.');
  git('ls-files', '--error-unmatch', 'desktop/package.json', 'desktop/update-key.xml', 'desktop/RELEASE.md');
  const commit = git('rev-parse', '--verify', 'HEAD');
  check(/^[0-9a-f]{40}$/.test(commit), 'Invalid local commit.');
  return commit;
}

function github() {
  check(process.env.NODE_TLS_REJECT_UNAUTHORIZED !== '0', 'GitHub publishing requires TLS verification.');
  // Use Git for Windows' bundled helper directly, outside any checkout. Do not
  // honor repository helper commands, PATH overrides, askpass or tracing flags.
  const { APPDATA, LOCALAPPDATA, USERPROFILE, TEMP, TMP, SystemRoot, ProgramData } = process.env;
  const result = spawnSync(join(gitHome, 'mingw64/bin/git-credential-manager.exe'), ['get'], {
    cwd: gitHome, windowsHide: true, encoding: 'utf8', timeout: 30000, stdio: ['pipe', 'pipe', 'ignore'],
    input: 'protocol=https\nhost=github.com\nusername=' + owner + '\n\n',
    env: { APPDATA, LOCALAPPDATA, USERPROFILE, TEMP, TMP, SystemRoot, ProgramData,
      PATH: gitHome + '\\cmd;' + SystemRoot + '\\System32', GIT_CONFIG_NOSYSTEM: '1', GIT_CONFIG_GLOBAL: 'NUL',
      GCM_INTERACTIVE: '0', GIT_TERMINAL_PROMPT: '0' }
  });
  const token = result.status === 0 && result.stdout.match(/^password=([!-~]+)$/m)?.[1];
  check(token, 'Sign in to GitHub with Git Credential Manager for ' + owner + ' before publishing.');
  return async (path, method = 'GET', data, optional = false) => {
    const upload = Buffer.isBuffer(data);
    const host = upload ? 'https://uploads.github.com' : 'https://api.github.com';
    const response = await fetch(host + path, {
      method, redirect: 'error', signal: AbortSignal.timeout(upload ? 600000 : 60000),
      headers: { Authorization: 'Bearer ' + token, 'User-Agent': 'Lorekeep-release',
        Accept: 'application/vnd.github+json', 'Content-Type': upload ? 'application/octet-stream' : 'application/json' },
      body: upload ? data : JSON.stringify(data)
    });
    if (optional && response.status === 404) {
      await response.body?.cancel();
      return null;
    }
    check(response.ok, 'GitHub ' + method + ' ' + path + ' failed (HTTP ' + response.status + ').');
    return response.json();
  };
}

async function verifyRepository(request, me, downloads) {
  check(me.login === owner && Number.isSafeInteger(me.id), 'Unexpected GitHub account.');
  const repo = await request(downloads ? downloadPath : repoPath);
  const target = downloads ? downloadSlug : slug;
  const visibility = 'public';
  check(repo.full_name === target && repo.owner.id === me.id && repo.private === false &&
    repo.visibility === visibility && repo.default_branch === 'main' && repo.permissions?.push &&
    (!downloads || repo.id === downloadRepoId), 'Expected the ' + visibility + ' ' + target + ' repository with push permission.');
  if (downloads) {
    const main = await request(downloadPath + '/git/ref/heads/main');
    check(main.object.type === 'commit' && main.object.sha === downloadCommit,
      'The download page changed. Review the download tree before updating its pinned commit.');
  }
}

// Check both destinations before pushing anything. Only the source repository receives the app source.
export async function assertPublicRepositories() {
  const request = github();
  const me = await request('/user');
  await verifyRepository(request, me, false);
  await verifyRepository(request, me, true);
}

function downloadRelease({version, assets}) {
  check(/^\d+\.\d+\.\d+$/.test(version) && assets.length === 4, 'Unexpected download release input.');
  const prefix = 'Lorekeep-' + version;
  const rename = (suffix, name) => {
    const original = assets.find(a => a.name === prefix + suffix);
    check(original && Buffer.isBuffer(original.bytes) && original.bytes.length &&
      createHash('sha256').update(original.bytes).digest('hex') === original.sha, 'Invalid download asset ' + name + '.');
    return { name, bytes: original.bytes, sha: original.sha };
  };
  const msi = rename('-win-x64.msi', 'Lorekeep-Setup-x64.msi');
  const sig = rename('-win-x64.msi.sig', msi.name + '.sig');
  const zip = rename('-win-x64.zip', 'Lorekeep-win-x64.zip');
  check(assets.some(a => a.name === prefix + '-SHA256.txt'), 'Unexpected download release input.');
  const bytes = Buffer.from([msi, zip].map(a => a.sha + '  ' + a.name + '\n').join(''));
  const sums = { name: 'Lorekeep-SHA256.txt', bytes, sha: createHash('sha256').update(bytes).digest('hex') };
  return {version, assets: [msi, sig, zip, sums]};
}

function verifyAsset(remote, local) {
  check(remote.name === local.name && remote.state === 'uploaded' &&
    remote.size === local.bytes.length && remote.digest === 'sha256:' + local.sha,
    'GitHub asset verification failed for ' + local.name + '. No existing asset will be overwritten.');
}

// The request function is supplied by the CLI or an offline release test.
export function publishDraft(release, commit, notes, request, resume = false) {
  return publishTarget(release, commit, notes, request, false, resume);
}

// This entry point accepts no target, commit, file path or release text from the source checkout.
export function publishDownloads(release, request, resume = false) {
  const files = downloadRelease(release);
  const link = 'https://github.com/' + downloadSlug + '/releases/download/v' + files.version + '/';
  const notes = [
    '## Lorekeep for Windows 10 and 11 (x64)',
    '[**Download the Windows installer**](' + link + files.assets[0].name + ') · [Portable ZIP](' + link + files.assets[2].name + ')',
    'Windows updates are automatic and require no GitHub account. If version 0.1.12 asks you to connect GitHub, close Lorekeep and run the installer once. Future updates install when you close the app. Portable copies update manually.',
    ...(files.version === '0.1.19' ? [
      "### The Long Divide · Cities and railways",
      "- Open **The Long Divide** to explore 20 cities and 34 towns across all ten kingdoms. Click a settlement to visit its streets and furnished interiors, or use **Explore** to find a landmark. The map becomes editable the first time you enter.",
      "- Choose **Stations → All lines** to trace any of the seven railways. Click a depot to preview its interior and look up connecting stops. Sixteen cities and nine towns have rail service. Sawyer’s Bend, Sundown, Goldenrod and Gator’s Rest are off the rail network.",
      "- Furnish your own streets with 19 new Western decorations. Look for the swinging saloon doors, saddled horse, storefronts and signs.",
      "- Existing Long Divide maps gain settlements on first launch with a checkpoint named **Before Long Divide settlements**. Custom replacement artwork stays untouched. **Terrain** hides towns and tracks, and players still need the DM to reveal a location.",
    ] : []),
    ...(files.version === '0.1.18' ? [
      "### The Long Divide",
      "- Open the campaign menu and choose **Explore the Long Divide** to start a new Western campaign. The 3,600-mile atlas has two continents and ten kingdoms. Wintermark holds the snowy north in the west. A lake surrounds Rosemere, the largest kingdom in the east.",
      "- Switch between **Atlas**, **Territories** and **Terrain**. Click a kingdom to review or rename it. Use **Edit borders** to move labels and shared boundaries, undo changes and save your map.",
      "- Start with open country. Cities, tracks and stations are left for you to place later. Players see only the terrain revealed through **Travel**. Kingdom details and borders stay with the DMs.",
    ] : []),
    ...(files.version === '0.1.17' ? [
      "### Faster maps and room changes",
      "- Pan across dense streets and move tokens without redrawing every building. Trees still fade when someone steps underneath, and detailed roofs keep their shadows as you zoom.",
      "- Select objects, enter a building and return to your street view with less delay. The DM’s library stays open on ordinary floor changes.",
      "- When the DM moves or resizes a piece, it stays at the drop point while saving. If the save fails, the piece returns to its last saved position.",
      "- Lighting and atlas navigation do less work. The same artwork, visibility rules, fog, and night mode apply. No settings change is needed."
    ] : []),
    ...(['0.1.15','0.1.16'].includes(files.version) ? [
      "### Age of Steam maps and DM daylight",
      ...(files.version==='0.1.16' ? ["- Version 0.1.16 also updates furniture that the previous release missed in saved rooms. If the host already upgraded through 0.1.15, the correction checks for an exact match and leaves changed layouts alone."] : []),
      "- All 152 premade Age of Steam maps now use regional scenery and lighting across 646 floors. Explore the departure hall in Kana, the crystal court in Graindonedain and the canals of the Holy City. New district expansions inherit local furnishings, too.",
      "- Daytime maps open clearly for the DM. Use **Explore → Preview player fog on my map** to check hidden squares, or use the fog brushes for a temporary preview. Close **Fog preview** to return to the clear view. Players still see only what their vision and exploration allow.",
      "- The host saves **Before Age of Steam redecoration** under **Settings → Local data → Checkpoints** before refreshing eligible old maps. Your party, exploration and hand-edited pieces stay in place. Restoring that checkpoint restores the campaign as it was before the upgrade."
    ] : []),
    ...(files.version === '0.1.14' ? [
      "### Decoration and mapping",
      "- Open **World builder → Furnish → Browse decorations** for 1,967 new drawn objects and 34 ambient effects. Filter by culture, location or trade. Adjust materials, fabrics and condition, align groups and save favourites.",
      "- **Auto furnish** fits 175 room plans around existing objects and entrances. Pin a detail, reroll and apply the result in one undoable edit. **Arrangements** contains 316 editable groups.",
      "- **Map library → Districts** leads to 17 new neighbourhoods with 51 enterable buildings. **Bars** and **Inns** include 15 new venues with optional hosts and menus. Existing maps are preserved.",
      "- Light an enclosed room with one central fixture. In **Edit → Light**, set range, direction, colour, bounce, flicker and automatic night switching. Attach player actions under **Interaction** and review requests before they resolve.",
      "- Try 112 new materials, 46 scatter mixes, functioning architectural pieces, bridges, railway borders and 30 dungeon themes. The [mapping guide](https://github.com/Lukeice12/Lorekeep/blob/main/MAPPING-UPDATE.md) includes setup, controls and play tips."] : []),
    ...(files.version === '0.1.12' ? ['### Rules library and shared character tools',
      'Open **Rules library** in the sidebar to search by edition, create homebrew and review a character link. Players can offer one saved option to a DM. **Shared at table** lists the rules a DM has approved.',
      'Explore **Inventory → Browse equipment** for magic items and charges, **Extras** for companions and Wild Shape, and **Manage** for earlier classes, revised classes and Blood Hunter. Choose a sheet and dice style beside Manage.',
      'DMs can build encounters from 48 scenes, create custom monsters and import their own battle maps, stickers and tokens. New maps start under fog by default.'] : []),
    ...(files.version === '0.1.10' ? ['### In this release',
      'Share the installer from **Settings → App updates → Copy download link**. Open a linked character’s **Background** tab to see their origin, training, traits and backstory. Choose **Sync now** to refresh an older import.'] : []),
    ...(files.version === '0.1.11' ? ['### Join a campaign in the app',
      'Hosts can copy a group code from **Play together → Host Online**. Friends choose **Join game** in the sidebar, paste the code and enter a name. Review the matching digits, role and character before approving each friend.',
      'Personal links also work in **Join game**. Return to an active session with **Rejoin last table**.'] : []),
    '[Installation and joining a game](https://github.com/' + downloadSlug + '#readme) · [SHA-256 checksums](' + link + files.assets[3].name + ')',
    'The .msi.sig file is for the in-app updater. Windows may show **Unknown publisher** because the installer has no Authenticode certificate.',
  ].join('\n\n');
  return publishTarget(files, downloadCommit, notes, request, true, resume);
}

async function publishTarget({ version, assets }, commit, notes, request, downloads, resume) {
  const tag = 'v' + version, title = 'Lorekeep ' + version + ' for Windows';
  const me = await request('/user');
  const base = downloads ? downloadPath : repoPath;
  async function checkTarget(published = false) {
    await verifyRepository(request, me, downloads);
    if (!downloads) {
      const main = await request(base + '/git/ref/heads/main');
      check(main.object.type === 'commit' && main.object.sha === commit, 'Push local main before publishing.');
    }
    // GitHub ignores target_commitish if a tag already exists.
    const ref = await request(base + '/git/ref/tags/' + tag, 'GET', undefined, !published);
    check((!published && !ref) || (ref?.object.type === 'commit' && ref.object.sha === commit), 'Unexpected target for ' + tag + '.');
  }
  await checkTarget();
  const releases = base + '/releases';
  let release;
  for (let page = 1; ; page++) {
    const items = await request(releases + '?per_page=100&page=' + page);
    for (const item of items.filter(r => r.tag_name === tag)) {
      check(!release && (item.draft || resume), 'A release already exists for ' + tag + '.');
      release = item;
    }
    if (items.length < 100) break;
  }
  if (!release) release = await request(releases, 'POST', {
    tag_name: tag, target_commitish: commit, name: title, body: notes, draft: true, prerelease: false
  });
  const id = release.id;
  check(Number.isSafeInteger(id) && id > 0, 'Invalid release ID.');
  const path = releases + '/' + id;
  function verifyRelease(item, draft, complete) {
    check(item.id === id && item.draft === draft && item.prerelease === false && item.tag_name === tag &&
      item.target_commitish === commit && item.name === title && typeof item.body === 'string' &&
      item.body.replaceAll('\r\n', '\n').trimEnd() === notes.replaceAll('\r\n', '\n').trimEnd(),
      'Unexpected release details for ' + tag + '.');
    const names = new Set();
    for (const file of item.assets) {
      const local = assets.find(a => a.name === file.name);
      check(local && !names.has(file.name), 'Unexpected or duplicate GitHub release asset.');
      verifyAsset(file, local);
      names.add(file.name);
    }
    if (complete) check(names.size === assets.length, 'Incomplete GitHub release.');
    return names;
  }
  async function verifyPublished() {
    verifyRelease(await request(releases + '/tags/' + tag), false, true);
    await checkTarget(true);
    if (downloads) verifyRelease(await request(releases + '/latest'), false, true);
  }
  // An interrupted second upload may have left the first release live.
  // Never modify an existing release or accept different bytes on retry.
  if (resume && release.draft === false) {
    verifyRelease(release, false, true);
    return verifyPublished();
  }
  const uploaded = verifyRelease(release, true, false);
  for (const asset of assets) {
    if (uploaded.has(asset.name)) continue;
    const remote = await request(path + '/assets?name=' + encodeURIComponent(asset.name), 'POST', asset.bytes);
    verifyAsset(remote, asset);
  }
  await checkTarget();
  verifyRelease(await request(path), true, true);
  await request(path, 'PATCH', downloads ? {draft: false, make_latest: 'true'} : {draft: false});
  await verifyPublished();
}

async function main(args) {
  check(!args.length || (args.length === 1 && ['--verify-only', '--resume'].includes(args[0])),
    'Usage: node desktop/publish.mjs [--verify-only | --resume]');
  const release = verifyLocalRelease();
  downloadRelease(release);
  console.log('Verified MSI signature and package checksums for Lorekeep ' + release.version + '.');
  if (args[0] === '--verify-only') return;
  const resume = args[0] === '--resume';
  check(process.platform === 'win32', 'Publish from the Windows signing machine.');
  const commit = localCommit();
  const notes = readFileSync(join(root, 'desktop/RELEASE.md'), 'utf8');
  check(notes.includes(release.assets[0].name) && notes.includes(release.assets[2].name), 'Update desktop/RELEASE.md first.');
  const request = github();
  await verifyRepository(request, await request('/user'), true);
  await publishDraft(release, commit, notes, request, resume);
  console.log('Published and verified https://github.com/' + slug + '/releases/tag/v' + release.version);
  await publishDownloads(release, request, resume);
  console.log('Published and verified https://github.com/' + downloadSlug + '/releases/tag/v' + release.version);
}

if (import.meta.main) main(process.argv.slice(2)).catch(error => {
  console.error(error.message);
  process.exitCode = 1;
});
