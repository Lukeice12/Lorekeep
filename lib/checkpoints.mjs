import { randomUUID } from 'node:crypto';
import { gzipSync, gunzipSync } from 'node:zlib';
import { check } from './input.mjs';
import { MAX_TEXT_BYTES } from './assets.mjs';

// Compressed campaign documents reference the same immutable, content-addressed
// artwork as the live library. Portable backups still include the image bytes.
export function insertCheckpoint(db,c,revision,label) {
  const key = randomUUID(), saved = new Date().toISOString();
  const details = { name:c.name, entries:c.entries.length, maps:c.interiors?.length || 0,
    fighters:c.combat.combatants.length, round:c.combat.round, clock:c.world?.now ?? null };
  db.prepare('INSERT INTO checkpoints VALUES(?,?,?,?,?,?,?)').run(key,c.id,label,saved,revision,
    JSON.stringify(details),gzipSync(JSON.stringify(c),{level:3}));
  return key;
}

export function openCheckpoints(db, read, write, checkRevision) {
  db.exec(`CREATE TABLE IF NOT EXISTS checkpoints (
    id TEXT PRIMARY KEY, campaign TEXT NOT NULL, label TEXT NOT NULL,
    saved TEXT NOT NULL, revision INTEGER NOT NULL, details TEXT NOT NULL, snapshot BLOB NOT NULL
  ) STRICT;
  CREATE INDEX IF NOT EXISTS by_campaign ON checkpoints(campaign,saved);`);
  const query = db.prepare('SELECT id,label,saved,revision,details,length(snapshot) AS bytes FROM checkpoints WHERE campaign=? ORDER BY saved DESC,rowid DESC');
  function list(key) {
    return query.all(key).map(row => ({...row, details:JSON.parse(row.details)}));
  }
  const keep=(c,revision,label)=>insertCheckpoint(db,c,revision,label);
  return function checkpoints(cmd) {
    const {campaignId, action, id, label, revision} = cmd;
    check(typeof campaignId === 'string', 'Choose a campaign.');
    if (action === 'list') return {checkpoints:list(campaignId)};
    db.exec('BEGIN IMMEDIATE');
    try {
      const current = read();
      checkRevision(revision,current.revision);
      const index = current.campaigns.findIndex(c=>c.id === campaignId);
      check(index >= 0,'This campaign is no longer available.',404);
      const campaign = current.campaigns[index];
      let saved, result;
      if (action === 'save') {
        check(typeof label==='string' && label.trim() && label.length<=120,'Give the checkpoint a name (up to 120 characters).');
        saved = keep(campaign,revision,label.trim());
      } else if (action === 'restore' || action === 'remove') {
        check(typeof id==='string','Choose a checkpoint.');
        if (action === 'remove') {
          check(db.prepare('DELETE FROM checkpoints WHERE campaign=? AND id=?').run(campaignId,id).changes,'Checkpoint missing.',404);
        } else {
          const row = db.prepare('SELECT snapshot FROM checkpoints WHERE campaign=? AND id=?').get(campaignId,id);
          check(row,'Checkpoint missing.',404);
          const prior = JSON.parse(gunzipSync(row.snapshot,{maxOutputLength:MAX_TEXT_BYTES}).toString());
          check(prior.id===campaignId,'The checkpoint belongs to a different campaign.');
          saved = keep(campaign,revision,'Before restore · ' + campaign.name.slice(0,90));
          current.campaigns[index] = prior;
          result = write(current).revision;
        }
      } else check(false,'Unknown checkpoint operation.');
      db.exec('COMMIT');
      return {id:saved,revision:result ?? revision,checkpoints:list(campaignId)};
    } catch (error) {
      if (db.isTransaction) db.exec('ROLLBACK');
      throw error;
    }
  };
}
