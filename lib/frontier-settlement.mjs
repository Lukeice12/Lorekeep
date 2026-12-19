import { MAX_TEXT_BYTES } from './assets.mjs';
import { insertCheckpoint } from './checkpoints.mjs';
import { settleFrontier } from '../public/frontier.mjs';

// The host may contain both standalone and attached 0.1.18 atlases. Only
// copy the collections we actually edit. Even a very large streets library
// stays shared with the snapshot until the transaction commits.
export function refreshFrontierLibrary(db,row,save,validate,marker) {
  const campaigns = JSON.parse(row.campaigns);
  const old = [];
  const eligible = r => r.atlasPack==='frontier' && !r.customArtwork && !r.frontierEdition && r.kingdoms?.length;
  for (const [i,c] of campaigns.entries()) {
    if (!eligible(c) && !c.maps?.some(eligible)) continue;
    const draft = { ...c, entries:[...c.entries] };
    if (eligible(c)) draft.kingdoms = structuredClone(c.kingdoms);
    if (c.maps) draft.maps = c.maps.map(m=>eligible(m) ? {...m,kingdoms:structuredClone(m.kingdoms)} : m);
    let changed = eligible(c) && settleFrontier(draft,'main');
    for (const m of draft.maps || [])
      if (eligible(m) && settleFrontier(draft,m.id)) changed = true;
    if (changed) {
      old.push(c);
      campaigns[i] = draft;
    }
  }
  if (!old.length) return;
  validate(campaigns);
  const json = JSON.stringify(campaigns);
  if (Buffer.byteLength(json)>MAX_TEXT_BYTES-64) throw Error('Insufficient space in this campaign library');
  db.exec('BEGIN IMMEDIATE');
  try {
    // The marker is outside of the campaign. Restoring the checkpoint or
    // deleting a town should survive restarting the app.
    if (db.prepare('SELECT enabled FROM host_preferences WHERE name=?').get(marker) ||
        db.prepare('SELECT revision FROM library WHERE id=1').get().revision !== row.revision) {
      db.exec('ROLLBACK');
      return;
    }
    for (const c of old) insertCheckpoint(db,c,row.revision,'Before Long Divide settlements');
    if (!save.run(json,row.revision).changes) throw Error('Library changed during map upgrade');
    db.prepare('INSERT INTO host_preferences VALUES (?,1)').run(marker);
    db.exec('COMMIT');
  } catch (error) {
    if (db.isTransaction) db.exec('ROLLBACK');
    throw error;
  }
}
