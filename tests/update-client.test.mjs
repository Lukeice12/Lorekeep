import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createHash, generateKeyPairSync, sign } from 'node:crypto';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { publishDownloads } from '../desktop/publish.mjs';

const hash = bytes => createHash('sha256').update(bytes).digest('hex');

// Exercise the real private-download renaming and publication path against
// a local request callback. Only the resulting four-asset response reaches
// the native client. The callback has no connection to a GitHub account.
async function privateRelease(installer, signature) {
  const me = { login: 'Lukeice12', id: 1 };
  const repo = { id: 1501297009, full_name: 'Lukeice12/Lorekeep-Downloads', owner: me,
    private: true, visibility: 'private', default_branch: 'main', permissions: { push: true } };
  const head = { object: { type: 'commit', sha: 'f6c4f1e97825285ee6d3ba7a933ee0f854c2b094' } };
  const base = '/repos/' + repo.full_name, path = base + '/releases';
  const version = '1.2.3', tag = 'v' + version;
  const zip = Buffer.from('offline archive');
  const local = (suffix, bytes) => ({ name: 'Lorekeep-' + version + suffix, bytes, sha: hash(bytes) });
  const msi = local('-win-x64.msi', installer), archive = local('-win-x64.zip', zip);
  const assets = [msi, local('-win-x64.msi.sig', signature), archive,
    local('-SHA256.txt', Buffer.from([msi, archive].map(a => a.sha + '  ' + a.name + '\n').join('')))];
  const uploads = new Map();
  let release, latest;
  await publishDownloads({ version, assets }, async (endpoint, method = 'GET', body) => {
    if (method === 'GET') {
      if (endpoint === '/user') return me;
      if (endpoint === base) return repo;
      if (endpoint === base + '/git/ref/heads/main') return head;
      if (endpoint === base + '/git/ref/tags/' + tag) return latest && head;
      if (endpoint === path + '?per_page=100&page=1') return [];
      if (endpoint === path + '/41' || endpoint === path + '/tags/' + tag) return release;
      if (endpoint === path + '/latest') return latest;
    }
    if (endpoint === path && method === 'POST') {
      assert.equal(body.draft, true);
      return release = { ...body, id: 41, assets: [] };
    }
    if (endpoint.startsWith(path + '/41/assets?name=') && method === 'POST') {
      const name = decodeURIComponent(endpoint.split('=')[1]);
      assert(!uploads.has(name));
      uploads.set(name, body);
      // Real asset IDs can outgrow signed Int32. Download URLs returned
      // alongside them must never become credential-bearing destinations.
      const id = name.endsWith('.msi') ? 4294967307 : name.endsWith('.sig') ? 4294967308 : uploads.size;
      const asset = { id, name, size: body.length, state: 'uploaded', digest: 'sha256:' + hash(body),
        url: 'https://other.invalid/api/' + id, browser_download_url: 'https://other.invalid/download/' + id };
      release.assets.unshift(asset);
      return asset;
    }
    if (endpoint === path + '/41' && method === 'PATCH') {
      assert.deepEqual(body, { draft: false, make_latest: 'true' });
      release.draft = false;
      return latest = release;
    }
    assert.fail('Unexpected offline publisher request ' + method + ' ' + endpoint);
  });
  assert.equal(uploads.size, 4);
  return { latest, uploads };
}

test('Windows updater checks authenticated private releases with isolated asset redirects and validates signed and cached installers offline', {
  skip: process.platform !== 'win32'
}, async t => {
  const root = mkdtempSync(join(tmpdir(), 'lorekeep-update-test-'));
  t.after(() => rmSync(root, { recursive: true, force: true, maxRetries: 3 }));
  const write = (name, data) => writeFileSync(join(root, name), data);

  // Keep the private key in memory and embed only the throwaway public key.
  const { privateKey, publicKey } = generateKeyPairSync('rsa', { modulusLength: 3072 });
  const { n, e } = publicKey.export({ format: 'jwk' });
  const base64 = value => Buffer.from(value, 'base64url').toString('base64');
  write('key.xml', `<RSAKeyValue><Modulus>${base64(n)}</Modulus><Exponent>${base64(e)}</Exponent></RSAKeyValue>`);

  const installer = Buffer.alloc(180000, 0x45); // Multiple chunks, never executable.
  const digest = hash(installer);
  const signature = version => sign('sha256',
    Buffer.from(`Lorekeep-windows-x64\n${version}\n${installer.length}\n${digest}\n`), privateKey);

  const name = 'Lorekeep-Setup-x64.msi';
  const { latest: release, uploads } = await privateRelease(installer, signature('1.2.3'));
  write('payload.bin', uploads.get(name));
  write('valid.sig', uploads.get(name + '.sig'));
  write('wrong-version.sig', signature('1.2.2'));
  write('release.json', JSON.stringify(release));
  const variant = (file, change) => {
    const data = structuredClone(release);
    change(data, data.assets.find(a => a.name === name), data.assets.find(a => a.name === name + '.sig'));
    write(file + '.json', JSON.stringify(data));
  };
  variant('unsigned', (r, msi, sig) => { r.assets = r.assets.filter(a => a !== sig); });
  variant('draft', r => { r.draft = true; });
  variant('prerelease', r => { r.prerelease = true; });
  variant('invalid-version', r => { r.tag_name = 'v1.2.65536'; });
  variant('noncanonical', r => { r.tag_name = 'v1.2.03'; });
  variant('pending', (r, msi) => { msi.state = 'starter'; });
  variant('invalid-id', (r, msi) => { msi.id = 0; });
  variant('oversize', (r, msi) => { msi.size = 512 * 1024 * 1024 + 1; });
  variant('invalid-signature-size', (r, msi, sig) => { sig.size--; });
  variant('digest-missing', (r, msi) => { delete msi.digest; });
  variant('wrong-digest', (r, msi) => { msi.digest = 'sha256:' + hash('different'); });
  variant('wrong-size', (r, msi) => { msi.size++; });
  variant('ambiguous', (r, msi) => { r.assets.push({ ...msi, id: 23 }); });
  write('large.json', JSON.stringify(release) + ' '.repeat(1024 * 1024));

  function run(command, args) {
    const result = spawnSync(command, args, { cwd: root, encoding: 'utf8', windowsHide: true, timeout: 60000,
      env: { SystemRoot: process.env.WINDIR, WINDIR: process.env.WINDIR, TEMP: root, TMP: root,
        APPDATA: root, LOCALAPPDATA: root, USERPROFILE: root, LOREKEEP_HOME: root } });
    if (result.error) throw result.error;
    assert.equal(result.status, 0, result.stdout + result.stderr);
  }
  const source = path => fileURLToPath(new URL(path, import.meta.url));
  run(join(process.env.WINDIR, 'Microsoft.NET/Framework64/v4.0.30319/csc.exe'), [
    '/nologo', '/platform:x64', '/optimize+', '/codepage:65001', '/out:UpdateClientTest.exe',
    '/r:System.Security.dll', '/r:System.Net.Http.dll', '/r:System.Runtime.Serialization.dll',
    '/r:System.Web.Extensions.dll', '/r:System.Windows.Forms.dll', '/r:System.Drawing.dll',
    '/resource:key.xml,Lorekeep.UpdateKey', source('../desktop/GitHubUpdates.cs'),
    source('../desktop/Updates.cs'), source('../desktop/UpdatePackage.cs'), source('./UpdateClientTest.cs')
  ]);
  run(join(root, 'UpdateClientTest.exe'), []);
});
