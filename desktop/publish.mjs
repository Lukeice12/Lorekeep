// Run without arguments to publish. --verify-only never invokes Git or connects to GitHub.
import { spawnSync } from 'node:child_process';
import { constants, createHash, createPublicKey, verify } from 'node:crypto';
import { lstatSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const owner = 'Lukeice12', slug = owner + '/Lorekeep', repoPath = '/repos/' + slug;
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

// An automatic source push must pass the same privacy check as an upload.
export async function assertPrivateOrigin() {
  const request = github();
  const me = await request('/user');
  const repo = await request(repoPath);
  check(me.login === owner && repo.owner.id === me.id && repo.full_name === slug &&
    repo.private === true && repo.visibility === 'private' && repo.default_branch === 'main' && repo.permissions?.push,
    'Automatic publishing requires the private ' + slug + ' repository.');
}

function verifyAsset(remote, local) {
  check(remote.name === local.name && remote.state === 'uploaded' &&
    remote.size === local.bytes.length && remote.digest === 'sha256:' + local.sha,
    'GitHub asset verification failed for ' + local.name + '. No existing asset will be overwritten.');
}

// The request function is supplied by the CLI or an offline release test.
export async function publishDraft({ version, assets }, commit, notes, request) {
  const tag = 'v' + version, title = 'Lorekeep ' + version + ' for Windows';
  const me = await request('/user');
  check(me.login.toLowerCase() === owner.toLowerCase() && Number.isSafeInteger(me.id), 'Unexpected GitHub account.');
  async function checkTarget(published = false) {
    const repo = await request(repoPath);
    check(repo.full_name.toLowerCase() === slug.toLowerCase() && repo.owner.id === me.id && repo.private === true &&
      repo.visibility === 'private' && repo.default_branch === 'main' && repo.permissions?.push,
      'Expected the private ' + slug + ' repository with push permission.');
    const main = await request(repoPath + '/git/ref/heads/main');
    check(main.object.type === 'commit' && main.object.sha === commit, 'Push local main before publishing.');
    // GitHub ignores target_commitish if a tag already exists.
    const ref = await request(repoPath + '/git/ref/tags/' + tag, 'GET', undefined, !published);
    check((!published && !ref) || (ref?.object.type === 'commit' && ref.object.sha === commit), 'Unexpected target for ' + tag + '.');
  }
  await checkTarget();
  const releases = repoPath + '/releases';
  let release;
  for (let page = 1; ; page++) {
    const items = await request(releases + '?per_page=100&page=' + page);
    for (const item of items.filter(r => r.tag_name === tag)) {
      check(!release && item.draft, 'A release already exists for ' + tag + '.');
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
  const uploaded = verifyRelease(release, true, false);
  for (const asset of assets) {
    if (uploaded.has(asset.name)) continue;
    const remote = await request(path + '/assets?name=' + encodeURIComponent(asset.name), 'POST', asset.bytes);
    verifyAsset(remote, asset);
  }
  await checkTarget();
  verifyRelease(await request(path), true, true);
  await request(path, 'PATCH', { draft: false });
  verifyRelease(await request(releases + '/tags/' + tag), false, true);
  await checkTarget(true);
}

async function main(args) {
  check(!args.length || (args.length === 1 && args[0] === '--verify-only'), 'Usage: node desktop/publish.mjs [--verify-only]');
  const release = verifyLocalRelease();
  console.log('Verified MSI signature and package checksums for Lorekeep ' + release.version + '.');
  if (args.length) return;
  check(process.platform === 'win32', 'Publish from the Windows signing machine.');
  const commit = localCommit();
  const notes = readFileSync(join(root, 'desktop/RELEASE.md'), 'utf8');
  check(notes.includes(release.assets[0].name) && notes.includes(release.assets[2].name), 'Update desktop/RELEASE.md first.');
  await publishDraft(release, commit, notes, github());
  console.log('Published and verified https://github.com/' + slug + '/releases/tag/v' + release.version);
}

if (import.meta.main) main(process.argv.slice(2)).catch(error => {
  console.error(error.message);
  process.exitCode = 1;
});
