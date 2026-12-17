import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { openStore } from '../lib/state.mjs';
import { callTool } from '../lib/tools.mjs';
import {
  makePlan,
  templates,
  kits,
  kit,
  shape,
  ordered,
  hit,
  roomGroup,
  removeFloor,
  confine,
  bounds,
  drawShape,
  prop,
  token,
} from '../public/interiors/model.mjs';
import { checkInteriors, projectInterior } from '../public/interiors/schema.mjs';
import { delEntry } from '../public/shared.mjs';
import { mergeLibrary } from '../public/store.mjs';
import { directPrompt } from '../public/assistant.mjs';
import { statBlock, makeNPC, presets, saveNPC } from '../public/interiors/people.mjs';

function example() {
  const { plan, entries } = makePlan('inn');
  return { id: 'campaign', entries, interiors: [plan], links: [], notes: '', name: 'Testing' };
}
test('Every furnished layout and stamp contains editable, self-contained pieces', () => {
  for (const [k, name, , count] of templates) {
    for (const staff of [true, false]) {
      const { plan, entries } = makePlan(k, '', 28, 18, '', staff);
      checkInteriors({ entries, interiors: [plan] });
      assert.equal(plan.name, name);
      assert.equal(plan.floors.length, count);
      if (!staff) assert.equal(entries.length, 0);
      if (k !== 'blank') assert(plan.floors.every((f) => f.objects.length > 10));
      if (count > 1) {
        const floor = plan.floors[1];
        assert(plan.floors[0].objects.some((o) => o.toFloor === floor.id));
        checkInteriors({ entries, interiors: [removeFloor(plan, floor.id)] });
      }
    }
  }
  for (const [k] of kits) {
    const list = kit(k, 10, 10);
    assert(list.length > 5);
    assert.equal(roomGroup(list, list[0]).length, list.length);
    assert.equal(new Set(list.map((o) => o.id)).size, list.length);
  }
});
test('Large floors, arbitrary rotations, resize limits, z-order and room groups', () => {
  const { plan, entries } = makePlan('blank', 'Big', 512, 512);
  const r = shape('room', 100, 200, 40, 90, 90, { style: 'oak' });
  const table = prop('table', 100, 200, 65),
    off = prop('chair', 100, 227);
  const person = makeNPC(2);
  entries.push(person);
  const pc = token(person.id, 100, 200);
  const wall = drawShape('wall', { x: 0, y: 0 }, { x: 512, y: 512 }, 'stone');
  const list = ordered([pc, table, r, off, wall]);
  assert.equal(hit(list, table), pc);
  assert.deepEqual(roomGroup(list, r), [r, table, pc]);
  assert.equal(hit([r], { x: 140, y: 200 }), r);
  assert.equal(hit([r], off), null);
  assert(bounds(confine(prop('table', -180, 999, 44), plan))[3] <= 512.0001);
  plan.floors[0].objects = list;
  const c = { entries, interiors: [plan] };
  checkInteriors(c);
  plan.width = 513;
  assert.throws(() => checkInteriors(c), /size/);
  plan.width = 512;
  pc.entryId = 'dangling';
  assert.throws(() => checkInteriors(c), /character reference/);
  pc.entryId = person.id;
  table.toFloor = plan.floors[0].id;
  assert.throws(() => checkInteriors(c), /floor link/);
  delete table.toFloor;
  table.x = Infinity;
  assert.throws(() => checkInteriors(c), /geometry/);
});
test('Player projection allows one floor, public descriptions and non-hidden tokens only', () => {
  const c = example(),
    p = c.interiors[0],
    f = p.floors[0];
  Object.assign(c.entries[0], {
    visible: true,
    notes: 'DO_NOT_SEND',
    portrait: 'PRIVATE_URL',
    secret: 'PRIVATE_SECRET',
  });
  c.entries[1].visible = true;
  const token = f.objects.find((o) => o.entryId === c.entries[1].id);
  token.hidden = true;
  f.objects[0].note = 'PRIVATE_OBJECT_NOTE';
  f.objects[0].name = 'PRIVATE_ROOM';
  f.objects.push(shape('text', 8, 8, 2, 1, 0, { name: 'Public label' }));
  f.objects.push(shape('prop', 8, 8, 2, 1, 0, { asset: 'chair', hidden: true, note: 'SECRET_CHAIR' }));
  const result = projectInterior(c, p.id, f.id);
  assert.deepEqual(
    result.entries.map((e) => e.name),
    [c.entries[0].name],
  );
  assert.equal(result.interiors[0].floors.length, 1);
  const s = JSON.stringify(result);
  assert.match(s, /Public label/);
  assert.doesNotMatch(
    s,
    /DO_NOT_SEND|PRIVATE|SECRET|Guest rooms|Cellar|toFloor|maxHp|actions|skills|initiativeBonus|scores|notes|Baker|Mira Vale|House round/,
  );
  assert(!s.includes(token.id));
  assert.equal(projectInterior(c, p.id, 'missing'), null);
});
test('Night is public but hidden light sources and private descriptions stay off the table', () => {
  const c = example();
  const plan = c.interiors[0], floor = plan.floors[0];
  const share = () => projectInterior(c, plan.id, floor.id);
  assert.equal(share().night, false);
  c.night = true;
  const lamp = { ...prop('lantern', 8, 8), unlit: true, note: 'private clue' };
  const secret = { ...prop('candles', 5, 6), hidden: true };
  floor.objects.push(lamp, secret);
  const projected = share();
  const props = projected.interiors[0].floors[0].objects;
  assert.equal(projected.night, true);
  assert.equal(props.find((o) => o.id === lamp.id).unlit, true);
  assert(!props.some((o) => o.id === secret.id));
  assert(!JSON.stringify(projected).includes('private clue'));
  lamp.unlit = 'no';
  assert.throws(() => checkInteriors(c), /light switch/);
});
test('NPC presets, user stats, modifiers, live HP and condition details', () => {
  assert.equal(presets.length, 16);
  const npc = makeNPC(1);
  saveNPC(npc, {
    stat0: '19',
    stat1: '7',
    passive: '12',
    initiativeBonus: '-2',
    face: '4',
    skills: 'Insight',
    actions: '<test>',
  });
  assert.deepEqual(npc.scores, [19, 7, null, null, null, null]);
  const view = statBlock(npc, {
    combatants: [{ entryId: npc.id, hp: 3, maxHp: 12, ac: 17, conditions: ['Prone'] }],
  });
  for (const s of ['3 / 12', 'Live HP', '+4', '-2', 'Prone', '&lt;test&gt;', 'Insight'])
    assert(view.includes(s));
  assert.equal(npc.face, 4);
});
test('Deleting codex records unlinks buildings and removes their tokens', () => {
  const c = example(),
    b = c.interiors[0],
    who = c.entries[0].id;
  c.entries.push({ type: 'location', id: 'city' });
  b.locationId = 'city';
  delEntry(c, who);
  delEntry(c, 'city');
  assert(!JSON.stringify(c).includes(who));
  assert.equal(b.locationId, '');
  checkInteriors(c);
});
test('Concurrent additions to separate interiors merge. Conflicting floor edits fail safely', () => {
  const c = example();
  c.interiors.push(makePlan().plan);
  const before = { campaigns: [c] },
    a = structuredClone(before),
    b = structuredClone(before);
  a.campaigns[0].interiors[0].name = 'Inn';
  b.campaigns[0].interiors[1].name = 'Fort';
  assert.deepEqual(
    mergeLibrary(before, a, b).campaigns[0].interiors.map((o) => o.name),
    ['Inn', 'Fort'],
  );
  b.campaigns[0].interiors[0].floors[0].objects.pop();
  assert.throws(() => mergeLibrary(before, a, b), /Concurrent/);
});
test('SQLite and backup round-trip 512-square floors, reject invalid NPC data and preserve privacy in MCP and AI', async () => {
  const folder = await mkdtemp(join(tmpdir(), 'lorekeep-interior-'));
  const file = join(folder, 'test.sqlite');
  let store;
  try {
    store = await openStore({ file });
    const state = store.read(),
      c = state.campaigns[0];
    const { plan, entries } = makePlan('inn', 'Secret Manor', 512, 512, 'alder');
    c.entries.push(...entries);
    c.interiors = [plan];
    c.night = true;
    store.write(state);
    store.close();
    store = await openStore({ file });
    const loaded = store.read().campaigns[0];
    assert.equal(loaded.night, true);
    const invalidMode = store.read();
    invalidMode.campaigns[0].night = 'private text';
    assert.throws(() => store.write(invalidMode), /Invalid night mode/);
    assert.deepEqual(loaded.interiors, [plan]);
    const exported = JSON.parse([...store.exportCampaign(c.id)].join(''));
    assert.deepEqual(exported.campaigns[0].interiors, [plan]);
    const args = { campaignId: c.id };
    const dm = callTool(store, 'campaign_context', args);
    assert.equal(dm.interiors[0].floors[0].occupants.length, 5);
    assert.equal(callTool(store, 'search_entries', { ...args, query: 'Innkeeper' }).total, 1);
    assert.match(
      JSON.stringify(callTool(store, 'get_entry', { ...args, entryId: entries[0].id })),
      /House round/,
    );
    const context = callTool(store, 'campaign_context', { ...args, audience: 'players' });
    assert(!('interiors' in context));
    const prompt = (safe) => directPrompt(loaded, { safe, focus: '', question: 'Where to next?' });
    assert.match(prompt(false), /Secret Manor/);
    assert.doesNotMatch(prompt(true), /Secret Manor|House round/);
    const broken = store.read();
    broken.campaigns[0].entries.at(-1).scores = [-10];
    assert.throws(() => store.write(broken), /ability scores/);
    const invalid = store.read();
    invalid.campaigns[0].interiors[0].floors = [];
    assert.throws(() => store.write(invalid), /floor count/);
  } finally {
    store?.close();
    await rm(folder, { recursive: true, force: true, maxRetries: 4 });
  }
});
