import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createHash, generateKeyPairSync, sign } from 'node:crypto';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

test('Windows updater checks anonymous public releases and validates signed and cached installers offline', {
  skip: process.platform !== 'win32'
}, t => {
  const root = mkdtempSync(join(tmpdir(), 'lorekeep-update-test-'));
  t.after(() => rmSync(root, { recursive: true, force: true, maxRetries: 3 }));
  const write = (name, data) => writeFileSync(join(root, name), data);

  // Keep the private key in memory and embed only the throwaway public key.
  const { privateKey, publicKey } = generateKeyPairSync('rsa', { modulusLength: 3072 });
  const { n, e } = publicKey.export({ format: 'jwk' });
  const base64 = value => Buffer.from(value, 'base64url').toString('base64');
  write('key.xml', `<RSAKeyValue><Modulus>${base64(n)}</Modulus><Exponent>${base64(e)}</Exponent></RSAKeyValue>`);

  const installer = Buffer.alloc(180000, 0x45); // Multiple chunks, never executable.
  const hash = createHash('sha256').update(installer).digest('hex');
  const signature = version => sign('sha256',
    Buffer.from(`Lorekeep-windows-x64\n${version}\n${installer.length}\n${hash}\n`), privateKey);
  write('payload.bin', installer);
  write('valid.sig', signature('1.2.3'));
  write('wrong-version.sig', signature('1.2.2'));

  const name = 'Lorekeep-Setup-x64.msi';
  const release = { tag_name: 'v1.2.3', draft: false, prerelease: false, assets: [
    { id: 11, state: 'uploaded', name, size: installer.length, digest: 'sha256:' + hash },
    { id: 12, state: 'uploaded', name: name + '.sig', size: 384 }
  ] };
  write('release.json', JSON.stringify(release));
  write('unsigned.json', JSON.stringify({ ...release, assets: release.assets.slice(0, 1) }));

  function run(command, args) {
    const result = spawnSync(command, args, { cwd: root, encoding: 'utf8', windowsHide: true });
    if (result.error) throw result.error;
    assert.equal(result.status, 0, result.stdout + result.stderr);
  }
  const source = path => fileURLToPath(new URL(path, import.meta.url));
  run(join(process.env.WINDIR, 'Microsoft.NET/Framework64/v4.0.30319/csc.exe'), [
    '/nologo', '/platform:x64', '/codepage:65001', '/out:UpdateClientTest.exe',
    '/r:System.Security.dll', '/r:System.Net.Http.dll', '/r:System.Runtime.Serialization.dll',
    '/resource:key.xml,Lorekeep.UpdateKey', source('../desktop/GitHubUpdates.cs'),
    source('../desktop/UpdatePackage.cs'), source('./UpdateClientTest.cs')
  ]);
  run(join(root, 'UpdateClientTest.exe'), []);
});
