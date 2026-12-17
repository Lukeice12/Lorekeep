// Only the guest page owns these names. Keep them out of projected records,
// request payloads and shared map state. Local storage is scoped to the table origin.
export const nameLimit = 48;
function clean(value) {
  if (typeof value !== 'string' || value.length > nameLimit) return '';
  const text = value.replace(/[\x00-\x1f\x7f-\x9f\u202a-\u202e\u2066-\u2069]/g, '').trim();
  return /[^\s\p{C}\p{M}]/u.test(text) ? text : '';
}

export function playerNpcTags(member, preview) {
  if (preview || member?.role !== 'player' || !member.id) return null;
  const key = 'lorekeep.npc-tags.' + JSON.stringify([member.campaignId || '', member.id]);
  const names = new Map();
  function load() {
    names.clear();
    try {
      const saved = JSON.parse(localStorage.getItem(key) || '[]');
      if (Array.isArray(saved)) for (const pair of saved) {
        if (!Array.isArray(pair) || typeof pair[0] !== 'string') continue;
        const name = clean(pair[1]);
        if (name) names.set(pair[0], name);
      }
    } catch {
      // The table still works if browser storage is blocked or unreadable.
    }
  }
  function save(id, value) {
    const name = clean(value);
    if (value !== null && !name) throw Error('Enter a private name of 1–' + nameLimit + ' characters.');
    const next = new Map(names);
    if (name) next.set(id, name);
    else next.delete(id);
    persist(next);
  }
  function persist(next) {
    try {
      if (next.size) localStorage.setItem(key, JSON.stringify([...next]));
      else localStorage.removeItem(key);
    } catch {
      throw Error('This browser could not save the change. Check site storage and try again.');
    }
    // The map renderer retains a reference to the original Map.
    names.clear();
    for (const [id,name] of next) names.set(id,name);
  }
  // A Quick Tunnel has a fresh browser origin on each launch. Keep transfers
  // offline and scoped to the opaque campaign + seat ID issued by /api/session.
  function backup() {
    return JSON.stringify({format:'lorekeep-names-v1',seat:member.campaignId,names:[...names]});
  }
  function restore(text) {
    const invalid = 'Choose a Lorekeep private names file.';
    let file;
    try { file=JSON.parse(text); } catch { throw Error(invalid); }
    if(file?.format!=='lorekeep-names-v1'||!Array.isArray(file.names))throw Error(invalid);
    if(!member.campaignId || file.seat!==member.campaignId)
      throw Error('Join with the same remembered player seat and campaign to use this file.');
    const next=new Map(names);
    for(const pair of file.names) {
      if(!Array.isArray(pair)||pair.length!==2||typeof pair[0]!=='string'||!pair[0]||pair[0].length>256)
        throw Error(invalid);
      const name=clean(pair[1]);
      if(!name)throw Error(invalid);
      if(!next.has(pair[0]))next.set(pair[0],name);
    }
    const count=next.size-names.size;
    if(count)persist(next);
    return count;
  }
  load();
  return { key, names, load, save, backup, restore };
}
