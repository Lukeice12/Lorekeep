// The browser and MCP use a single monotonic library revision.
// On conflict merge disjoint changes by ID. Leave conflicting edits for review.
import { checkInteriors } from './interiors/schema.mjs';
import { unlinkDestinations } from './interiors/construction.mjs';
import { mergeEconomy } from './economy.mjs';
import { changes, applyChanges } from './changes.mjs';
export async function request(url, method = 'GET', data) {
  const response = await fetch(url, {
    method,
    headers: data ? { 'Content-Type': 'application/json' } : {},
    body: data ? JSON.stringify(data) : undefined,
  });
  const parsed = await response.json();
  if (!response.ok)
    throw Object.assign(Error(parsed.error || 'Unable to save.'), { status: response.status });
  return parsed;
}
const same = (a, b) => a === b || JSON.stringify(a) === JSON.stringify(b);
// A floor edit is independent of another floor, but renaming, resizing or
// deleting a building must still conflict with simultaneous geometry edits.
function mergeBuilding(a, b, c) {
  const { floors, ...header } = a;
  const { floors: local, ...left } = b;
  const { floors: remote, ...right } = c;
  if (!same(header, left) || !same(header, right)) throw Error('Concurrent change to ' + a.name);
  return { ...header, floors: mergeRows(floors, local, remote) };
}
function mergeCombat(a, b, c) {
  // Never apply an old turn index to a reordered or shortened initiative list.
  const ids = (s) => s.combatants.map((f) => f.id);
  const turn = ({ turn, round }) => [turn, round];
  if (!same(ids(a), ids(b)) || !same(ids(a), ids(c)) ||
      (!same(turn(a), turn(b)) && !same(turn(a), turn(c)) && !same(turn(b), turn(c))))
    throw Error('Concurrent change in combat order');
  const next = same(turn(a), turn(b)) ? c : b;
  const merged = { round: next.round, turn: next.turn, combatants: mergeRows(a.combatants, b.combatants, c.combatants) };
  for (const key of new Set([...Object.keys(a), ...Object.keys(b), ...Object.keys(c)])) {
    if (['round','turn','combatants'].includes(key)) continue;
    if (!same(a[key], b[key]) && !same(a[key], c[key]) && !same(b[key], c[key]))
      throw Error('Concurrent change in combat settings');
    const source = same(a[key], b[key]) ? c : b;
    if (Object.hasOwn(source,key)) merged[key] = source[key];
  }
  return merged;
}
function mergeRows(base, local, remote, kind = '') {
  const index = (rows) => new Map(rows.map((e) => [e.id, e]));
  const before = index(base),
    ours = index(local),
    theirs = index(remote),
    merged = [];
  for (const id of new Set([...theirs.keys(), ...ours.keys(), ...before.keys()])) {
    const a = before.get(id),
      b = ours.get(id),
      c = theirs.get(id);
    let after;
    if (same(a, b)) after = c;
    else if (same(a, c) || same(b, c)) after = b;
    else if (kind === 'interiors' && a && b && c) after = mergeBuilding(a, b, c);
    else if (kind === 'campaign' && a && b && c) {
      after = {};
      for (const key of new Set([...Object.keys(a), ...Object.keys(b), ...Object.keys(c)])) {
        if (same(a[key], b[key])) after[key] = c[key];
        else if (same(a[key], c[key]) || same(b[key], c[key])) after[key] = b[key];
        else if (key === 'combat') after[key] = mergeCombat(a[key], b[key], c[key]);
        else if (key === 'economy') after[key] = mergeEconomy(a[key], b[key], c[key]);
        else if (['entries', 'maps', 'links', 'interiors'].includes(key))
          after[key] = mergeRows(a[key] || [], b[key] || [], c[key] || [], key);
        else throw Error('Concurrent change in ' + key);
      }
    } else throw Error('Concurrent change to ' + (a?.name || 'this record'));
    if (after) merged.push(after);
  }
  return merged;
}
export function mergeLibrary(before, ours, theirs) {
  return {
    revision: theirs.revision,
    campaigns: mergeRows(before.campaigns, ours.campaigns, theirs.campaigns, 'campaign'),
  };
}
// Normal edits only modify the selected campaign. Library operations may
// add/remove rows or rename any campaign, so each row gets its own wrapper.
// Keep the original snapshot intact in case persist needs a three-way merge.
export function draftLibrary(state, selectedId) {
  return {
    ...state,
    campaigns: state.campaigns.map((c) => (c.id === selectedId ? structuredClone(c) : { ...c })),
  };
}
// Builder object edits already replace their floor and changed pieces. Preserve
// the identity of everything else so changes() can skip unrelated maps. The
// only other writes are movement, destination cleanup and recordBattle, which
// can expire areas on any floor and trim old battle log rows.
export function draftFloorEdit(state, selectedId, { level, next: replacement, accountMovement }) {
  const source = state.campaigns.find(c => c.id === selectedId);
  const prior = source?.interiors?.find(p => p.id === replacement.id);
  const following = replacement.floors.find(f => f.id === level.id);
  if (!prior?.floors.includes(level) || !following) throw Error('The map changed. Reopen the builder.');

  const current = { ...source, combat: structuredClone(source.combat) };
  accountMovement(current.combat, level.objects, following.objects);
  if (source.battleLog) current.battleLog = source.battleLog.map(row => ({ ...row }));
  current.interiors = source.interiors.map(original => {
    const plan = original === prior ? replacement : original;
    let floors;
    for (const [i, floor] of plan.floors.entries()) {
      const linked = floor.objects.some(o => o.destination);
      if (!linked && !floor.areas?.length) continue;
      floors ??= plan.floors.slice();
      floors[i] = { ...floor };
      if (linked) floors[i].objects = floor.objects.map(o => o.destination ? { ...o } : o);
    }
    return floors ? { ...plan, floors } : plan;
  });
  unlinkDestinations(current);
  const campaigns = state.campaigns.map(c => c === source ? current : c);
  return { next: { ...state, campaigns }, current };
}
export function integrate(original, response) {
  if (response.campaigns) return response;
  if (response.base !== original.revision || response.revision !== response.base+response.steps?.length)
    throw Error('A newer version is available. Reload the campaign.');
  return {revision:response.revision, campaigns:response.steps.reduce(applyChanges,original.campaigns)};
}
export async function readChanges(original) {
  return integrate(original, await request('/api/state?since='+original.revision));
}
async function writeChanges(base, updated, remote) {
  const payload = remote ? updated : {revision:base.revision, edits:changes(base.campaigns,updated.campaigns)};
  return integrate(base, await request('/api/state','PUT',payload));
}
export async function persist(original, updated, remote = false, validateRetry = null) {
  for (const c of updated.campaigns) checkInteriors(c);
  try {
    return await writeChanges(original,updated,remote);
  } catch (error) {
    if (error.status !== 409) throw error;
    const disk = await request('/api/state');
    // A copy may depend on data it did not itself edit. Validate such
    // read dependencies before retrying against the new library revision.
    validateRetry?.(disk);
    try {
      const merged = mergeLibrary(original, updated, disk);
      for (const c of merged.campaigns) checkInteriors(c);
      return await writeChanges(disk,merged,remote);
    } catch {
      throw Object.assign(
        Error(
          'The same data changed elsewhere. Save your draft as a copy, then reload to review the latest version.',
        ),
        { draft: updated },
      );
    }
  }
}
