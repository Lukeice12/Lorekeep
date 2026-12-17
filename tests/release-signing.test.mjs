import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createHash, generateKeyPairSync, sign } from 'node:crypto';
import { copyFileSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { publishDraft } from '../desktop/publish.mjs';

const hash = bytes => createHash('sha256').update(bytes).digest('hex');

test('offline verification binds the MSI to its version, size and digest and checks the ZIP', t => {
  const root = mkdtempSync(join(tmpdir(), 'lorekeep-signature-'));
  t.after(() => rmSync(root, { recursive: true, force: true, maxRetries: 3 }));
  const desktop = join(root, 'desktop'), dist = join(root, 'dist');
  mkdirSync(desktop);
  mkdirSync(dist);
  const script = join(desktop, 'publish.mjs');
  copyFileSync(new URL('../desktop/publish.mjs', import.meta.url), script);
  const { privateKey, publicKey } = generateKeyPairSync('rsa', { modulusLength: 3072 });
  const { n, e } = publicKey.export({ format: 'jwk' });
  const modulus = Buffer.from(n, 'base64url').toString('base64');
  writeFileSync(join(desktop, 'update-key.xml'), `<RSAKeyValue><Modulus>${modulus}</Modulus><Exponent>${e}</Exponent></RSAKeyValue>`);
  writeFileSync(join(desktop, 'package.json'), '{"version":"0.1.2"}');
  const msi = 'Lorekeep-0.1.2-win-x64.msi', zip = 'Lorekeep-0.1.2-win-x64.zip';
  writeFileSync(join(dist, msi), 'installer');
  writeFileSync(join(dist, zip), 'archive');
  const sums = value => writeFileSync(join(dist, 'Lorekeep-0.1.2-SHA256.txt'), hash(value) + '  ' + msi + '\n' + hash('archive') + '  ' + zip + '\n');
  sums('installer');
  const signature = (version, size) => writeFileSync(join(dist, msi + '.sig'),
    sign('sha256', Buffer.from(`Lorekeep-windows-x64\n${version}\n${size}\n${hash('installer')}\n`), privateKey));
  function run(...args) {
    return spawnSync(process.execPath, [script, '--verify-only', ...args], { encoding: 'utf8', cwd: root });
  }
  signature('0.1.2', 9);
  const good = run();
  assert.equal(good.status, 0, good.stderr);
  assert.match(run('unexpected.zip').stderr, /Usage/);
  signature('0.1.1', 9);
  assert.match(run().stderr, /Invalid Lorekeep installer signature/);
  signature('0.1.2', 8);
  assert.match(run().stderr, /Invalid Lorekeep installer signature/);
  signature('0.1.2', 9);
  writeFileSync(join(dist, zip), 'changed');
  assert.match(run().stderr, /checksum mismatch/);
  writeFileSync(join(dist, zip), 'archive');
  writeFileSync(join(dist, msi), 'tampering');
  sums('tampering');
  assert.match(run().stderr, /Invalid Lorekeep installer signature/);
});

test('publishing resumes a verified draft and refuses conflicting GitHub metadata without overwrites', async () => {
  const assets = ['msi', 'sig', 'zip', 'txt'].map(name => ({ name, bytes: Buffer.from(name), sha: hash(name) }));
  const local = { version: '0.1.2', assets }, commit = 'a'.repeat(40);
  const me = { login: 'Lukeice12', id: 1 };
  const repo = { full_name: 'Lukeice12/Lorekeep', owner: me, private: true, visibility: 'private', default_branch: 'main', permissions: { push: true } };
  const url = '/repos/' + repo.full_name, path = url + '/releases';
  const main = { object: { type: 'commit', sha: commit } };
  let release, tag, interrupt = true;
  const writes = [];
  async function github(endpoint, method = 'GET', data) {
    if (method !== 'GET') writes.push(method + ' ' + endpoint);
    if (endpoint === '/user') return me;
    if (endpoint === url) return repo;
    if (endpoint === url + '/git/ref/heads/main') return main;
    if (endpoint === url + '/git/ref/tags/v0.1.2') return tag;
    if (endpoint === path + '?per_page=100&page=1') return release ? [release] : [];
    if (endpoint === path && method === 'POST') {
      assert.equal(data.draft, true);
      return release = { ...data, id: 42, assets: [] };
    }
    if (endpoint.startsWith(path + '/42/assets?name=') && method === 'POST') {
      const name = endpoint.split('=')[1];
      if (interrupt && name === 'sig') throw Error('offline');
      const asset = { name, size: data.length, digest: 'sha256:' + hash(data), state: 'uploaded' };
      release.assets.push(asset);
      return asset;
    }
    if (endpoint === path + '/42' && method === 'PATCH') {
      assert.deepEqual(data, { draft: false });
      assert.equal(release.assets.length, 4);
      release.draft = false;
      tag = main;
      return release;
    }
    if (method === 'GET' && [path + '/42', path + '/tags/v0.1.2'].includes(endpoint)) return release;
    assert.fail('Unexpected GitHub request ' + method + ' ' + endpoint);
  }
  const publish = () => publishDraft(local, commit, 'notes', github);
  repo.private = false;
  await assert.rejects(publish(), /private/);
  repo.private = true;
  tag = { object: { type: 'commit', sha: 'b'.repeat(40) } };
  await assert.rejects(publish(), /target/);
  assert.deepEqual(writes, []);
  tag = null;
  await assert.rejects(publish(), /offline/);
  interrupt = false;
  const digest = release.assets[0].digest;
  release.assets[0].digest = null;
  await assert.rejects(publish(), /asset verification/);
  assert.equal(writes.length, 3);
  release.assets[0].digest = digest;
  await publish();
  assert.equal(release.draft, false);
  assert.equal(writes.filter(w => w.endsWith('name=msi')).length, 1);
  await assert.rejects(publish(), /already exists/);
  assert.equal(writes.length, 7);
});
