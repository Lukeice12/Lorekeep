import { lstatSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { backupDirectory, check, DEFAULT_DB, openStore } from './state.mjs';
import { openAssets } from './assets.mjs';

const file = process.env.DND_DB_PATH || DEFAULT_DB;
const [action, name, ...extra] = process.argv.slice(2);
const usage = 'Use node lib/backups.mjs list, create, or restore <filename>.';

async function run() {
  check(!extra.length && ['list', 'create', 'restore'].includes(action)
    && (action === 'restore' ? name : !name), usage);
  const directory = backupDirectory(file);
  const names = readdirSync(directory, { withFileTypes: true })
    .filter(item => item.isFile() && /^campaigns-[\w.-]+\.json$/.test(item.name))
    .map(item => item.name).sort().reverse();
  if (action === 'list') {
    console.log(names.join('\n') || 'No backups yet.');
    return;
  }
  let snapshot;
  if (action === 'restore') {
    check(names.includes(name), 'Choose a filename from the backup list.');
    const path = join(directory, name);
    check(lstatSync(path).isFile(), 'Invalid backup file.');
    snapshot = await openAssets(file).restore(path);
    check(Array.isArray(snapshot?.campaigns), 'Missing campaigns in backup file.');
  }
  const store = await openStore({ file });
  try {
    const saved = store.backup();
    console.log(`Saved revision ${saved.revision} in ${saved.file}.`);
    if (snapshot) {
      const state = store.write({ revision: saved.revision, campaigns: snapshot.campaigns });
      console.log(`Restored ${name} as revision ${state.revision}.`);
    }
  } finally {
    store.close();
  }
}

run().catch(error => {
  console.error(error.message);
  process.exitCode = 1;
});
