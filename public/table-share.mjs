// Public identity is deliberately separate from a DM's full record.
export function knownIdentity(e, characterId) {
  if (e?.type !== 'npc' || !e.unknownAs || (characterId && e.introducedTo?.includes(characterId))) return e;
  return { id: e.id, type: e.type, name: e.unknownAs, summary: e.firstImpression || '', visible: e.visible };
}

// A public reference must never contain a DM-authored slug such as a secret name.
// The alias identifies the record only within this campaign's public projection.
export function publicEntryId(e) {
  if (knownIdentity(e) === e) return e.id;
  let a = 0x811c9dc5, b = 0x1505;
  for (const char of e.id) {
    a = Math.imul(a ^ char.codePointAt(0), 16777619);
    b = Math.imul(b, 33) ^ char.codePointAt(0);
  }
  return 'alias.' + (a >>> 0).toString(36) + '.' + (b >>> 0).toString(36);
}

export function sameScene(left, right) {
  if (left?.type !== right?.type) return false;
  if (!left) return !right;
  return left.type === 'floor' ? left.bid === right.bid && left.fid === right.fid : left.mapId === right.mapId;
}

const key = (v) => typeof v === 'string' && /^[a-zA-Z0-9_][a-zA-Z0-9_.:-]{0,127}$/.test(v);
const text = (v, n) => typeof v === 'string' && v.length <= n;
const num = (v, n) => Number.isSafeInteger(v) && v >= 0 && v <= n;
const require = (ok, label) => { if (!ok) throw Error('Invalid ' + label + '.'); };
const at = (v) => num(v, 8640000000000000);
const audience = ['party', 'member', 'character', 'language', 'background', 'ability'];
export const abilities = ['Strength', 'Dexterity', 'Constitution', 'Intelligence', 'Wisdom', 'Charisma'];
export function meetsAbility(hero, target, minimum) {
  const index=abilities.indexOf(target);
  const score=hero?.scores?.[index];
  return hero?.type==='character' && index>=0 && Number.isInteger(score) && score>=minimum;
}
export const validScene = (v) => v?.type === 'floor' ? key(v.bid) && key(v.fid) : v?.type === 'map' && key(v.mapId);
export function validateSharing(c) {
  const data = c.sharing;
  for (const e of c.entries) {
    if (e.type === 'npc') {
      if (e.unknownAs != null) require(text(e.unknownAs, 250), 'NPC alias');
      if (e.firstImpression != null) require(text(e.firstImpression, 4000), 'first impression');
      if (e.introducedTo != null)
        require(Array.isArray(e.introducedTo) && e.introducedTo.every(key), 'introduction');
    }
    if (e.type === 'quest') for (const objective of e.objectives || [])
      if (objective.revealed !== undefined) require(typeof objective.revealed === 'boolean', 'objective reveal');
    if (e.type !== 'character') continue;
    if (e.knownLanguages != null) require(text(e.knownLanguages, 800), 'character languages');
    if (e.originStory != null) require(text(e.originStory, 250), 'character background');
    if (e.playbook != null) {
      require(typeof e.playbook === 'object' && !Array.isArray(e.playbook), 'character playbook');
      for (const field of ['spells', 'features', 'supplies'])
        require(text(e.playbook[field], 4000), 'character quick reference');
    }
    if (e.progression != null) require(Array.isArray(e.progression) && e.progression.length <= 60 &&
      e.progression.every((row) => at(row?.at) && text(row.summary, 3000)), 'character history');
  }
  if (data === undefined) return;
  require(data && typeof data === 'object' && !Array.isArray(data), 'table data');
  const each = (name, max, test) => {
    const values = data[name];
    if (values === undefined) return;
    require(Array.isArray(values) && values.length <= max, name);
    const ids = new Set();
    for (const row of values) {
      require(key(row?.id) && !ids.has(row.id) && test(row), name);
      ids.add(row.id);
    }
  };
  const occupied = new Set();
  each('seats', 128, r => {
    if (r.characterId && occupied.has(r.characterId)) return false;
    if (r.characterId) occupied.add(r.characterId);
    return text(r.name, 100) && r.name.trim() && !/[\x00-\x1f\x7f]/.test(r.name) &&
      ['player', 'spectator'].includes(r.role) && (r.characterId === '' || (r.role === 'player' && key(r.characterId)));
  });
  each('handouts', 500, r => audience.includes(r.audience) &&
    (r.audience !== 'ability' || (abilities.includes(r.target) && num(r.minimum,99) && r.minimum>=1 &&
      Array.isArray(r.qualified) && r.qualified.length && r.qualified.every(key))) &&
    (r.audience === 'party' ? r.target === '' : ['member','character'].includes(r.audience)
      ? key(r.target) : text(r.target, 250) && r.target.trim()) &&
    text(r.title, 180) && r.title.trim() && text(r.body, 12000) && at(r.at) &&
    (r.image === '' || (text(r.image, 4200000) &&
      /^(?:data:image\/(?:jpeg|png|webp);base64,[A-Za-z0-9+/]+=*|\/api\/assets\/[a-f0-9]{64}\.(?:png|webp|jpg))$/.test(r.image))) &&
    (r.image || r.body.trim()));
  each('journal', 500, r => key(r.memberId) && text(r.name, 100) &&
    text(r.body, 2000) && r.body.trim() && at(r.at));
  each('marks', 3000, r => key(r.memberId) && validScene(r.scene) &&
    text(r.body, 300) && r.body.trim() && [r.x, r.y].every(n => Number.isFinite(n) && n >= 0 && n <= 1));
  each('trades', 500, r => key(r.from) && key(r.to) && r.to !== r.from &&
    ['Pending', 'Accepted', 'Declined', 'Cancelled'].includes(r.status) && at(r.at) &&
    num(r.pay, 999999999999) && num(r.ask, 999999999999) && !(r.pay && r.ask) &&
    num(r.quantity, 9999) && text(r.label, 300) && text(r.itemStamp, 64) &&
    (r.quantity ? key(r.itemId) && r.label && r.itemStamp : !r.itemId && r.pay > 0) &&
    text(r.want, 300) && num(r.wanted, 9999) && !!r.want === !!r.wanted);
}
