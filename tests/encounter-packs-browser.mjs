import { createRequire } from 'node:module';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { once } from 'node:events';
import { join } from 'node:path';
import assert from 'node:assert/strict';
import { openStore } from '../lib/state.mjs';
import { createCampaignServer } from '../server.mjs';
import { createCampaign } from '../public/shared.mjs';
import { playerView } from '../lib/players.mjs';
import { guestModule } from '../lib/guest-assets.mjs';
import { encounterPacks } from '../public/encounter-packs.mjs';

const dir = await mkdtemp(join(tmpdir(), 'lorekeep-encounter-packs-'));
const store = await openStore({ file: join(dir, 'table.sqlite'), seed: () => {
  const c = createCampaign('Stage test', 'World');
  for (let n = 1; n <= 4; n++) c.entries.push({
    id: 'hero-' + n, type: 'character', name: 'Ranger ' + n, classLevel: 'Ranger 3', maxHp: 25,
    summary: '', notes: '', secret: '', visible: true, tags: [],
  });
  return c;
} });
const server = await createCampaignServer(store);
let browser;
try {
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const origin = 'http://127.0.0.1:' + server.address().port;
  browser = await createRequire(import.meta.url)('playwright').chromium.launch({ channel: 'chrome', headless: true });
  const page = await browser.newPage({ viewport: { width: 1376, height: 865 } });
  page.setDefaultTimeout(5800);
  const errors = [];
  page.on('pageerror', e => { errors.push(e.message); console.error(e.message); });
  const q = s => page.locator(s);
  const screenshot = async label => {
    if (process.env.LOREKEEP_SHOTS) await page.screenshot({path: '.test-output/encounter-' + label + '.png'});
  };
  const click = s => q(s).first().click();
  const field = name => q('dialog [name="' + name + '"]');
  const db = () => store.read().campaigns[0];
  const initial = store.read().revision;
  const open = async () => {
    await click('[data-do=encounterPlan]');
    await q('.plan-editor').waitFor();
    assert.equal(await field('budget').inputValue(), '1500');
    await click('[data-plan-mode=browse]');
    assert.equal(await q('[data-pack]').count(), 48);
  };
  const submit = async () => {
    await click('dialog button[type=submit]');
    await q('dialog[open]').waitFor({ state: 'hidden' });
  };
  const fits = async () => {
    for (const selector of ['dialog[open]', 'dialog .modal-body', '.scene-preview:visible', '.scene-results:visible']) {
      const el = q(selector);
      if (await el.count()) assert.ok(await el.evaluate(e => e.scrollWidth <= e.clientWidth + 1), selector);
    }
  };
  await page.goto(origin);
  const combat = () => click('aside [data-do=nav][data-id=combat]');
  await combat();
  await open();
  assert.match(await q('[data-pack]').first().innerText(), /Lv 3/);
  await fits();
  await screenshot('browse');
  await field('packLevel').selectOption('17');
  assert.equal(await q('[data-pack]').count(), 6);
  await field('packFits').check();
  assert.equal(await q('[data-pack]').count(), 0);
  await click('[data-pack-reset]');
  await field('packRegion').selectOption('Wildspace');
  assert.equal(await q('[data-pack]').count(), 6);
  await field('packQuery').fill('asteroid spider');
  assert.equal(await q('[data-pack]').count(), 1);
  await field('packQuery').press('Enter');
  assert.equal(store.read().revision, initial);
  assert.match(await q('.scene-action').innerText(), /11,500 XP over/);
  await click('[data-stage=reef-that-reels]');
  assert.match(await q('.encounter-roster').innerText(), /Asteroid Spider/);
  await click('dialog .modal-foot [data-do=close]');
  assert.equal(store.read().revision, initial);
  console.log('PASS Level, setting, creature and XP filters, safe preview and cancellation');

  const scene = encounterPacks.find(p => p.id === 'counterfeit-helm');
  await open();
  await click('.budget-party summary');
  await field('reserves').fill('0');
  await click('[data-adjust-budget]');
  assert.equal(await field('budget').inputValue(), '752');
  await click('.budget-party summary');
  await field('packQuery').fill('wheelhouse');
  await click('[data-pack=counterfeit-helm]');
  assert.ok((await q('.scene-preview').innerText()).includes(scene.twist));
  await click('[data-stage=counterfeit-helm]');
  assert.match(await q('.encounter-roster').innerText(), /148 XP over/);
  await screenshot('roster');
  await click('.encounter-roster [data-delta="-1"]');
  await click('.encounter-roster [data-delta="1"]');
  await field('creature').fill('wolf');
  await field('edition').selectOption('2014');
  await click('.encounter-choices [data-pick=wolf][data-delta="1"]');
  await field('enemyInit').fill('13');
  assert.equal(store.read().revision, initial);
  await submit();
  assert.equal(db().combat.combatants.length, 3);
  assert.ok(db().combat.combatants.every(a => a.initiative === 13));
  const copies = db().entries.filter(e => e.type === 'npc');
  assert.deepEqual(copies.map(e => e.name), ['Clockwork Horror', 'Clockwork Horror 2', 'Wolf']);
  assert.ok(copies.every(e => !e.visible));
  assert.equal(copies.filter(e => e.secret).length, 1);
  assert.equal(guestModule('/encounter-packs.mjs'), null);
  const guest = JSON.stringify(playerView(db(), { id: 'guest', name: 'Guest', characterId: null },
    { scene: null, combat: true, discord: '' }));
  for (const privateText of [scene.title, scene.hook, scene.twist, ...copies.map(e => e.id)]) {
    assert.equal(guest.includes(privateText), false);
  }
  await page.reload();
  await combat();
  await click('.battle-brief summary');
  await screenshot('notes');
  const note = await q('.battle-brief').innerText();
  for (const part of [scene.title, scene.hook, scene.field, scene.tactics, scene.twist]) assert.ok(note.includes(part));
  await click('[data-do=battleUndo]');
  await submit();
  assert.equal(db().combat.combatants.length, 0);
  assert.equal(await q('.battle-brief').count(), 0);
  assert.equal(db().entries.filter(e => e.type === 'npc').length, 3);
  console.log('PASS Staged roster edits, party budget, saved private notes, reload and battle undo');

  await page.setViewportSize({ width: 360, height: 800 });
  await open();
  await fits();
  await field('packQuery').fill('yggdrasti');
  await click('[data-pack=life-in-the-rigging]');
  await fits();
  await screenshot('phone');
  await click('[data-back-list]');
  await click('[data-pack=life-in-the-rigging]');
  await click('[data-stage=life-in-the-rigging]');
  await fits();
  await click('[data-plan-mode=browse]');
  await field('packQuery').fill('auction');
  await click('[data-pack=auction-lot-seven]');
  assert.match(await q('[data-stage]').innerText(), /Replace roster/);
  await click('[data-stage=auction-lot-seven]');
  await fits();
  await click('[data-unlink]');
  await submit();
  assert.equal(db().combat.combatants.length, 4);
  assert.equal(await q('.battle-brief').count(), 0);
  assert.deepEqual(errors, []);
  console.log('PASS Phone layout, returning to results, replacing the roster and removing the notes');

  const fresh = store.read();
  fresh.campaigns[0] = createCampaign('New party', 'World');
  store.write(fresh);
  await page.setViewportSize({ width: 1120, height: 800 });
  await page.reload();
  await combat();
  await click('[data-do=encounterPlan]');
  assert.equal(await field('budget').inputValue(), '800');
  const stage = async name => {
    await click('[data-plan-mode=browse]');
    await click('[data-pack=' + name + ']');
    await click('[data-stage=' + name + ']');
  };
  await stage('counterfeit-helm');
  assert.equal(await field('budget').inputValue(), '1500');
  await stage('treaty-of-tomorrow');
  assert.equal(await field('budget').inputValue(), '44000');
  await field('budget').fill('2650');
  await stage('life-in-the-rigging');
  assert.equal(await field('budget').inputValue(), '2650');
  await page.keyboard.press('Escape');
  assert.equal(db().entries.length, 0);
  assert.deepEqual(errors, []);
  console.log('PASS No-party level estimates and DM budget override');
} catch (error) {
  const page = browser?.contexts()[0]?.pages()[0];
  if (page) console.error((await page.locator('body').innerText()).slice(-800));
  throw error;
} finally {
  await browser?.close();
  server.close();
  store.close();
  await rm(dir, { recursive: true, force: true });
}
