// Real guest sessions and the DM's read-only preview, backed by a disposable SQLite table.
import { createRequire } from 'node:module';
import { join as pathJoin } from 'node:path';
import assert from 'node:assert/strict';
import { tableServer } from './table-fixture.mjs';

const { chromium } = createRequire(import.meta.url)('playwright');
const table = await tableServer();
const errors = [], sent = [];
const first = 'Pearl-Lark', second = 'Lantern-Wren', edited = 'Pearl-Ibis <img src=x> & "Fox"';
const privateNames = /Pearl-Lark|Lantern-Wren|Pearl-Ibis/;
const canvas = '#table-map canvas[tabindex]';
const tag = p => p.locator('#npc-tag');
const tab = (p, key) => p.locator('.guest-nav [data-id="' + key + '"]').click();
const card = (p, title) => p.locator('#shared-list .mini').filter({ hasText: title }).click();
const close = p => p.locator('dialog [data-do=close]').click();
const assertClosed = p => p.locator('dialog[open]').waitFor({ state: 'hidden' });
const save = async (p, name) => {
  await tag(p).fill(name);
  await tag(p).press('Enter');
  await assertClosed(p);
};
const painted = (p, name, visible = true) => p.waitForFunction(([selector, name, visible]) => {
  const frame = document.querySelector(selector)?.paintedText;
  return frame && frame.some(t => t.name === name) === visible;
}, [canvas, name, visible]);
function editFloor(change) {
  const state = table.store.read(), floor = state.campaigns[0].interiors[0].floors[0];
  change(floor, floor.objects.find(o => o.entryId === 'secret-ruler'));
  table.store.write(state);
}
function introduceTo(characters, alias = 'Masked guest') {
  const state = table.store.read();
  const npc = state.campaigns[0].entries.find(e => e.id === 'secret-ruler');
  Object.assign(npc, { introducedTo: characters, unknownAs: alias });
  table.store.write(state);
}
let browser;
async function page() {
  const p = await browser.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true });
  p.setDefaultTimeout(10000);
  p.on('pageerror', e => errors.push(e.message));
  p.on('request', r => sent.push([r.url(), r.headers(), r.postData()]));
  // Inspect exactly what reached the map canvas, independently of hover and DOM text.
  await p.addInitScript(selector => {
    const proto = CanvasRenderingContext2D.prototype;
    const { fillRect, fillText } = proto;
    proto.fillRect = function (x, y, w, h) {
      if (!x && !y && this.canvas.matches(selector) && w === this.canvas.width && h === this.canvas.height)
        this.canvas.paintedText = [];
      return fillRect.apply(this, arguments);
    };
    proto.fillText = function (name, x, y) {
      this.canvas.paintedText?.push({ name, x, y });
      return fillText.apply(this, arguments);
    };
  }, canvas);
  return p;
}
async function join(p, seat) {
  await p.goto(seat.url);
  await p.locator('#accept').click();
  await p.locator(canvas).waitFor();
}

try {
  // Put the NPC in the exact centre of the automatically fitted floor.
  editFloor((floor, npc) => { npc.x = 9.5; });
  await table.start();
  browser = await chromium.launch({ channel: 'chrome', headless: true });
  const a = await page(), b = await page(), dm = await page();
  const ana = await table.invite('Ana', 'a'), ben = await table.invite('Ben', 'b');
  await join(a, ana);
  await join(b, ben);
  const initial = table.store.read();
  await a.locator(canvas).tap();
  await tag(a).waitFor();
  assert.equal(await a.locator('dialog h2').innerText(), 'Secret Ruler');
  assert.match(await a.locator('dialog').innerText(), /Secret description/);
  await tag(a).fill('   ');
  await tag(a).press('Enter');
  await a.locator('dialog .form-error').filter({ hasText: 'private name' }).waitFor();
  await tag(a).fill('t'.repeat(100));
  assert.equal((await tag(a).inputValue()).length, 48);
  await save(a, '  ' + first + '  ');
  await painted(a, first);
  await painted(b, first, false);

  await b.locator(canvas).tap();
  await tag(b).waitFor();
  assert.equal(await b.locator('dialog h2').innerText(), 'Masked guest');
  assert.match(await b.locator('dialog').innerText(), /In grey/);
  assert.doesNotMatch(await b.content(), /Secret Ruler|secret-ruler|Secret description|Pearl-Lark/);
  assert.equal(await tag(b).inputValue(), '');
  await save(b, second);
  await painted(b, second);
  await painted(a, second, false);
  assert.deepEqual(table.store.read(), initial);

  await a.reload();
  await painted(a, first);
  if (process.env.ROSTER_SHOTS) {
    await a.screenshot({path: pathJoin(process.env.ROSTER_SHOTS, 'roster-tagged.png')});
    await a.locator(canvas).tap();
    await tag(a).waitFor();
    await a.screenshot({path: pathJoin(process.env.ROSTER_SHOTS, 'roster-tag-editor.png')});
    await close(a);
  }
  await tab(a, 'codex');
  await a.locator('#filter').fill(first);
  await card(a, 'Secret Ruler');
  assert.equal(await tag(a).inputValue(), first);
  await save(a, edited);
  await a.locator('#filter').fill('Pearl-Ibis');
  assert.equal(await a.locator('.private-tag').innerText(), edited);
  assert.equal(await a.locator('#shared-list img').count(), 0);
  await a.locator('#filter').fill('Rowan');
  await card(a, 'Rowan');
  assert.equal(await tag(a).count(), 0);
  await close(a);
  await a.locator('#filter').clear();
  await tab(a, 'table');
  await painted(a, edited);
  await painted(a, first, false);
  await painted(b, second);
  console.log('PASS Private mobile tags via token and codex, escaped input, masked identity and reload');

  await dm.goto(table.base + '/join.html#preview=' + ana.id + '&campaign=' + table.campaignId);
  await dm.locator(canvas).tap();
  await dm.locator('dialog[open]').waitFor();
  assert.equal(await tag(dm).count(), 0);
  assert.doesNotMatch(await dm.content(), privateNames);
  await painted(dm, edited, false);
  assert.doesNotMatch((await table.manage('preview', { id: ana.id })).raw, privateNames);
  assert.doesNotMatch((await table.manage('preview', { id: ben.id })).raw, privateNames);
  assert.deepEqual(table.store.read(), initial);

  editFloor((floor, npc) => { npc.x = 12.5; });
  await a.waitForFunction(([selector, name]) =>
    document.querySelector(selector)?.paintedText?.some(t => t.name === name && t.x > innerWidth * .6),
  [canvas, edited]);
  editFloor(floor => { Object.assign(floor.exploration, { mode: 'individual', radius: 2 }); });
  await painted(a, edited, false);
  editFloor(floor => { floor.exploration.mode = 'open'; });
  await painted(a, edited);
  await tab(a, 'codex');
  await card(a, 'Secret Ruler');
  assert.equal(await tag(a).inputValue(), edited);
  await a.locator('#remove-npc-tag').click();
  await assertClosed(a);
  await a.reload();
  await painted(a, edited, false);
  await tab(a, 'codex');
  await card(a, 'Secret Ruler');
  assert.equal(await tag(a).inputValue(), '');
  await painted(b, second);
  console.log('PASS Private names follow tokens, respect fog and are removable without affecting other seats');

  await tab(b, 'codex');
  await card(b, 'Masked guest');
  assert.equal(await tag(b).inputValue(), second);
  const projectedId = await b.locator('dialog').getAttribute('data-entry');
  assert.match(projectedId, /^alias\./);
  introduceTo(['a', 'b']);
  await b.getByRole('heading', { name: 'Secret Ruler', exact: true }).waitFor();
  assert.equal(await b.locator('dialog').getAttribute('data-entry'), projectedId);
  assert.match(await b.locator('dialog').innerText(), /Secret description/);
  assert.equal(await tag(b).inputValue(), second);
  introduceTo([], '');
  await b.getByRole('heading', { name: 'Secret Ruler', exact: true }).waitFor();
  await b.reload();
  await painted(b, second);
  await tab(b, 'codex');
  await card(b, 'Secret Ruler');
  assert.equal(await b.locator('dialog').getAttribute('data-entry'), projectedId);
  assert.equal(await tag(b).inputValue(), second);
  introduceTo(['a']);
  await b.getByRole('heading', { name: 'Masked guest', exact: true }).waitFor();
  assert.match(await b.locator('dialog').innerText(), /In grey/);
  assert.doesNotMatch(await b.content(), /Secret Ruler|secret-ruler|Secret description/);
  assert.equal(await tag(b).inputValue(), second);
  console.log('PASS Private name survives the DM introducing and masking an NPC again');
  assert.equal((await table.manage('update', { id: ben.id, role: 'spectator', characterId: '' })).status, 200);
  await b.locator('body[data-guest=spectator] .guest-nav').waitFor();
  await painted(b, second, false);
  await tab(b, 'codex');
  await card(b, 'Masked guest');
  assert.equal(await tag(b).count(), 0);
  assert.doesNotMatch(await b.content(), privateNames);
  assert.doesNotMatch(JSON.stringify(table.store.read()), privateNames);
  assert.doesNotMatch(JSON.stringify(sent), privateNames);
  assert.deepEqual(errors, []);
  console.log('PASS No names in network requests, campaign saves or DM preview, and no spectator access');
} finally {
  await browser?.close();
  await table.close();
}
