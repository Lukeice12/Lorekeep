import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createHash, generateKeyPairSync, sign } from 'node:crypto';
import { copyFileSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { publishDraft, publishDownloads } from '../desktop/publish.mjs';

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
  await publishDraft(local, commit, 'notes', github, true);
  await assert.rejects(publishDraft(local, commit, 'different notes', github, true), /release details/);
  release.assets[0].digest = 'sha256:' + hash('wrong installer');
  await assert.rejects(publishDraft(local, commit, 'notes', github, true), /asset verification/);
  assert.equal(writes.length, 7);
});

test('private download releases pin the README, upload only the four download files and recover from an interruption', async () => {
  const me = { login: 'Lukeice12', id: 1 };
  const repo = { id: 1501297009, full_name: 'Lukeice12/Lorekeep-Downloads', owner: me, private: true,
    visibility: 'private', default_branch: 'main', permissions: {push: true} };
  const head = 'f6c4f1e97825285ee6d3ba7a933ee0f854c2b094';
  const main = { object: {type: 'commit', sha: head} };
  const base = '/repos/' + repo.full_name, path = base + '/releases';
  const assets = ['-win-x64.msi', '-win-x64.msi.sig', '-win-x64.zip', '-SHA256.txt'].map((suffix, index) => {
    const bytes = Buffer.from(['installer', 'signature', 'archive', 'private filenames'][index]);
    return { name: 'Lorekeep-0.1.10' + suffix, bytes, sha: hash(bytes) };
  });
  const local = {version: '0.1.10', assets, notes: 'private notes', commit: 'a'.repeat(40)};
  const expected = new Map([
    ['Lorekeep-Setup-x64.msi', assets[0].bytes],
    ['Lorekeep-Setup-x64.msi.sig', assets[1].bytes],
    ['Lorekeep-win-x64.zip', assets[2].bytes],
    ['Lorekeep-SHA256.txt', Buffer.from(assets[0].sha + '  Lorekeep-Setup-x64.msi\n' + assets[2].sha + '  Lorekeep-win-x64.zip\n')],
  ]);
  const uploaded = new Set(), writes = [];
  let release, tag, interrupt = true, latest;
  async function github(endpoint, method = 'GET', data) {
    if (method !== 'GET') writes.push(method + ' ' + endpoint);
    if (endpoint === '/user') return me;
    assert(endpoint === base || endpoint.startsWith(base + '/'));
    if (endpoint === base) return repo;
    if (endpoint === base + '/git/ref/heads/main') return main;
    if (endpoint === base + '/git/ref/tags/v0.1.10') return tag;
    if (endpoint === path + '?per_page=100&page=1') return release ? [release] : [];
    if (endpoint === path && method === 'POST') {
      assert.equal(data.target_commitish, head);
      assert.equal(data.draft, true);
      assert.equal(data.tag_name, 'v0.1.10');
      assert(data.body.includes('https://github.com/Lukeice12/Lorekeep-Downloads/releases/download/v0.1.10/Lorekeep-Setup-x64.msi'));
      assert(!JSON.stringify(data).includes(local.commit));
      assert.doesNotMatch(data.body, /private|Lukeice12\/Lorekeep\//i);
      return release = {...data, id: 41, assets: []};
    }
    if (endpoint.startsWith(path + '/41/assets?name=') && method === 'POST') {
      const name = endpoint.split('=')[1];
      assert(!uploaded.has(name));
      assert.deepEqual(data, expected.get(name));
      if (interrupt && name.endsWith('.zip')) throw Error('interrupted');
      uploaded.add(name);
      const asset = {name, size: data.length, digest: 'sha256:' + hash(data), state: 'uploaded'};
      release.assets.push(asset);
      return asset;
    }
    if (endpoint === path + '/41' && method === 'PATCH') {
      assert.deepEqual(data, {draft: false, make_latest: 'true'});
      assert.deepEqual(uploaded, new Set(expected.keys()));
      tag = main;
      release.draft = false;
      latest = release;
      return release;
    }
    if (endpoint === path + '/latest' && method === 'GET') return latest;
    if ([path + '/41', path + '/tags/v0.1.10'].includes(endpoint) && method === 'GET') return release;
    assert.fail('Unexpected GitHub request ' + method + ' ' + endpoint);
  }
  const publish = (resume = false) => publishDownloads(local, github, resume);
  assert.throws(() => publishDownloads({...local, assets: [...assets, {name: 'notes.txt'}]}, github), /Unexpected download/);
  assert.throws(() => publishDownloads({...local, assets: [{...assets[0], bytes: Buffer.from('tampered')}, ...assets.slice(1)]}, github), /Invalid download/);
  assert.throws(() => publishDownloads({...local, assets: [...assets.slice(0, 3), {name: 'notes.txt'}]}, github), /Unexpected download/);
  for (const [key, bad] of Object.entries({id: 42, visibility: 'public', private: false, owner: {id: 5}, full_name: 'Lukeice12/Lorekeep'})) {
    const good = repo[key];
    repo[key] = bad;
    await assert.rejects(publish(), /Expected the private/);
    repo[key] = good;
  }
  main.object.sha = local.commit;
  await assert.rejects(publish(), /pinned commit/);
  main.object.sha = head;
  assert.deepEqual(writes, []);
  await assert.rejects(publish(), /interrupted/);
  assert.equal(release.draft, true);
  assert.equal(uploaded.size, 2);
  interrupt = false;
  await publish(true);
  assert.equal(release.draft, false);
  assert.equal(writes.length, 7);
  await assert.rejects(publish(), /already exists/);
  await publish(true);
  latest = {...release, id: 123};
  await assert.rejects(publish(true), /release details/);
  latest = release;
  release.assets[1].size++;
  await assert.rejects(publish(true), /asset verification/);
  assert.equal(writes.length, 7);
});
