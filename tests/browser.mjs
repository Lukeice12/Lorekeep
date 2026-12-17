// Optional Chrome smoke test. Run with Playwright available on NODE_PATH.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { once } from 'node:events';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { mkdtemp, rm } from 'node:fs/promises';
import { openStore } from '../lib/state.mjs';
import { callTool } from '../lib/tools.mjs';
import { createCampaignServer } from '../server.mjs';

const { chromium } = createRequire(import.meta.url)('playwright');
const dir = await mkdtemp(join(tmpdir(), 'lorekeep-ui-'));
const file = join(dir, 'ui.sqlite');
const store = await openStore({ file });
let aiPrompt, signedIn = false, checks = 0;
const fakeAssistant = {
  connected() { checks++; return signedIn; },
  async ask(v) {
    aiPrompt = v.prompt;
    return 'A fictional suggestion for review.';
  },
  close() {},
};
const server = await createCampaignServer(store, undefined, fakeAssistant);
server.listen(0, '127.0.0.1');
await once(server, 'listening');
const origin = 'http://127.0.0.1:' + server.address().port;
const browser = await chromium.launch({ channel: 'chrome', headless: true });
const p = await browser.newPage({ viewport: { width: 1366, height: 768 } });
const errors = [];
p.setDefaultTimeout(4000);
p.on('pageerror', (e) => errors.push(e.message));
const q = (s) => p.locator(s);
const field = (k) => q('dialog [name="' + k + '"]');
const fill = (k, v) => field(k).fill(v);
const act = (k, value, root = '') =>
  q(root + ' [data-do="' + k + '"]' + (value ? '[data-id="' + value + '"]' : ''))
    .first()
    .click();
const nav = (k) => act('nav', k);
const db = () => store.read().campaigns.find((c) => c.name === 'Blank game');
const submit = async () => {
  await q('dialog button[type=submit]').click();
  await q('dialog[open]').waitFor({ state: 'hidden' });
};
const seed = () => store.read().campaigns[0];
const text = async () => await q('body').innerText();
const wait = async (phrase) => p.getByText(phrase, { exact: true }).first().waitFor({ state: 'visible' });
const img = {
  name: 'test.png',
  mimeType: 'image/png',
  buffer: await p.screenshot({ clip: { x: 0, y: 0, width: 16, height: 12 } }),
};
try {
  await p.goto(origin);
  await q('.pin').first().waitFor();
  assert.equal(await q('.pin').count(), 8);
  await act('zoom', 'in');
  await act('fit');
  await act('detail', 'alder');
  await wait('Alderhold');
  await act('close');
  await act('campaigns');
  await act('project');
  await fill('name', 'Blank game');
  await submit();
  assert.equal(db().entries.length, 0);
  await act('maps');
  await act('mapNew');
  await fill('name', 'Vault');
  await field('image').setInputFiles(img);
  await submit();
  assert.equal(db().maps[0].name, 'Vault');
  await act('place');
  await q('div.atlas').click({ position: { x: 220, y: 280 } });
  await fill('name', 'Hidden door');
  await fill('secret', 'Private treasure');
  await submit();
  const door = db().entries[0];
  assert.equal(door.mapId, db().maps[0].id);
  assert.equal(door.visible, false);
  await act('player');
  assert.equal(await q('.pin').count(), 0);
  assert(!(await text()).includes('Hidden door'));
  await act('player');
  await act('travel');
  await act('travelPin', door.id);
  await act('travelCommit');
  await wait('Move party');
  await act('travel');
  await act('detail', door.id);
  await act('edit');
  await field('visible').check();
  await fill('summary', 'An old door');
  await submit();
  await act('player');
  await act('detail', door.id);
  assert((await text()).includes('An old door'));
  assert(!(await text()).includes('Private treasure'));
  await act('close');
  const [screen] = await Promise.all([p.waitForEvent('popup'), act('table')]);
  screen.setDefaultTimeout(4000);
  await screen.locator('.pin').waitFor();
  await screen.locator('.pin').click();
  assert((await screen.locator('body').innerText()).includes('An old door'));
  assert(!(await screen.locator('body').innerText()).includes('Private treasure'));
  assert.equal(await screen.locator('[data-do="player"]').count(), 0);
  assert(
    !(await screen.evaluate(() =>
      performance.getEntriesByType('resource').some((r) => r.name.endsWith('/api/state')),
    )),
  );
  await act('table');
  await screen.getByText('Presentation ended').waitFor();
  await screen.close();
  console.log('PASS Campaigns, maps, file upload, placement and separate player window');
  await nav('library');
  await act('new', 'all');
  await field('type').selectOption('npc');
  await fill('name', 'Shopkeeper');
  await fill('notes', 'Quick with a joke');
  await fill('maxHp', '18');
  await fill('ac', '12');
  await field('locationId').selectOption(door.id);
  await submit();
  const npc = db().entries.find((e) => e.type === 'npc');
  assert.equal(npc.ac, 12);
  await act('search');
  await q('#query').fill('quick joke');
  await act('detail', npc.id, 'dialog');
  await act('link');
  await fill('label', 'keeps watch');
  await submit();
  assert.equal(db().links[0].from, npc.id);
  await q('aside .nav-extra summary').click();
  await nav('relations');
  await wait('All relationships');
  await act('focus', door.id, '.tree');
  await nav('quest');
  await act('new', 'quest');
  await fill('name', 'Get inside');
  await fill('objectives', 'Find key\nOpen door');
  await submit();
  const quest = db().entries.at(-1);
  await act('detail', quest.id);
  await act('objective');
  await q('.objective.done').waitFor();
  assert(db().entries.at(-1).objectives[0].done);
  await act('close');
  await nav('tracker');
  await act('updateTracker');
  await fill('chapter', 'The expedition');
  await fill('date', 'Harvest, day 3');
  await field('locationId').selectOption(door.id);
  await submit();
  await wait('The expedition');
  assert.equal(db().tracker.locationId, door.id);
  await nav('session');
  await act('new', 'session');
  await fill('name', 'Day one');
  await submit();
  await nav('dm');
  await act('notes');
  await fill('notes', 'Private scratchpad');
  await submit();
  assert.equal(db().notes, 'Private scratchpad');
  await wait('Get inside');
  await wait('Day one');
  console.log('PASS Codex, search, relationships, objectives, sessions and DM screen');
  await nav('combat');
  await act('combatFrom', npc.id);
  await fill('initiative', '12');
  await submit();
  await act('fighter');
  await fill('name', 'Hero');
  await fill('initiative', '19');
  await fill('conditions', 'Prone, dazed');
  await submit();
  assert.equal(db().combat.combatants[0].name, 'Hero');
  await act('turn', 'next');
  await act('turn', 'next');
  assert.equal(db().combat.round, 2);
  await act('turn', 'prev');
  assert.equal(db().combat.turn, 1);
  await act('hurt', db().combat.combatants[1].id);
  await fill('amount', '5');
  await submit();
  assert.equal(db().combat.combatants[1].hp, 13);
  await act('dice');
  await act('die', '20');
  await q('.roll').waitFor();
  await act('close');
  await p.reload();
  await nav('combat');
  await wait('Shopkeeper');
  assert.equal(db().combat.turn, 1);
  assert.equal(await q('[data-id=assistant]').count(), 0);
  await nav('settings');
  const enableAI = q('#ai-settings [data-id=enable]');
  assert.equal(await enableAI.isDisabled(), true);
  assert.equal(checks, 0);
  await act('aiSetting', 'check');
  await q('#ai-settings [role=status]').filter({ hasText: 'AI is off' }).waitFor();
  assert.equal(await enableAI.isDisabled(), true);
  assert.equal(await q('[data-id=assistant]').count(), 0);
  signedIn = true;
  await act('aiSetting', 'check');
  await enableAI.click();
  await q('[data-id=assistant]').waitFor();
  assert.equal(aiPrompt, undefined);
  await p.reload();
  await nav('assistant');
  await act('template', '3');
  await act('preview');
  assert.match(await field('prompt').inputValue(), /audience "players"/);
  await act('close');
  await act('ask');
  const preview = await q('dialog textarea').inputValue();
  assert(!preview.includes('Private treasure'));
  assert(!preview.includes('Shopkeeper'));
  assert(preview.includes('An old door'));
  await submit();
  await wait('A fictional suggestion for review.');
  assert.equal(aiPrompt, preview);
  await act('saveAI', 'lore');
  assert.equal(await field('notes').inputValue(), 'A fictional suggestion for review.');
  assert(!(await field('visible').isChecked()));
  await act('close');
  await nav('settings');
  await act('aiSetting', 'disable');
  await q('[data-id=assistant]').waitFor({ state: 'detached' });
  const total = checks;
  await p.reload();
  await q('aside [data-id=studio]').waitFor();
  assert.equal(await q('[data-id=assistant]').count(), 0);
  assert.equal(total, checks);
  console.log('PASS Dice roller, encounter, restart and exact preview-to-assistant flow using a stub');
  const { PDFDocument } = createRequire(import.meta.url)('pdf-lib');
  async function sheet(maxHp) {
    const doc = await PDFDocument.create();
    const pg = doc.addPage(),
      form = doc.getForm();
    let y = 720;
    for (const [key, val] of Object.entries({
      CharacterName: 'Example PC',
      ClassLevel: 'Bard 3',
      PlayerName: 'Test player',
      Race: 'Elf',
      AC: '15',
      HPMax: String(maxHp),
      Initiative: '+3',
      Passive: '14',
      Speed: '30 ft.',
      ProfBonus: '+2',
    })) {
      const f = form.createTextField(key);
      f.setText(val);
      f.addToPage(pg, { x: 40, y: (y -= 35), width: 200, height: 28 });
    }
    return { name: 'fixture.pdf', mimeType: 'application/pdf', buffer: Buffer.from(await doc.save()) };
  }
  await nav('character');
  await act('pdf');
  await field('file').setInputFiles(await sheet(27));
  await fill('beyond', 'https://www.dndbeyond.com/characters/1234567?foo=discard');
  await q('dialog button[type=submit]').click();
  await field('maxHp').waitFor();
  assert.equal(await field('maxHp').inputValue(), '27');
  assert.equal(await field('initiativeBonus').inputValue(), '3');
  await submit();
  let pc = db().entries.find((e) => e.type === 'character');
  assert.equal(pc.beyond, 'https://www.dndbeyond.com/characters/1234567');
  assert.equal(pc.ac, 15);
  assert.equal(pc.passive, 14);
  await act('detail', pc.id);
  await q('[data-hero=tab][data-value=extras]').click();
  await act('pdf', pc.id);
  await field('file').setInputFiles(await sheet(34));
  await q('dialog button[type=submit]').click();
  await field('maxHp').waitFor();
  await submit();
  assert.equal(db().entries.filter((e) => e.type === 'character').length, 1);
  await act('detail', pc.id);
  await act('combatFrom', pc.id);
  assert.equal(await field('maxHp').inputValue(), '34');
  await act('initiative');
  const init = Number(await field('initiative').inputValue());
  assert(init >= 4 && init <= 23);
  await submit();
  assert.equal(await q('.fighter .sheet-link').count(), 1);
  console.log('PASS Local PDF review, Beyond link normalization, refresh and combat stats');
  await nav('library');
  await act('detail', npc.id);
  await act('edit');
  await fill('name', 'Updated keeper');
  const mcp = await openStore({ file });
  const invoke = (name, args) =>
    callTool(mcp, name, { campaignId: db().id, revision: mcp.revision(), ...args });
  try {
    invoke('create_entry', { entry: { type: 'item', name: 'From Codex' } });
    await submit();
    await wait('From Codex');
    await wait('Updated keeper');
    await act('detail', npc.id);
    await act('edit');
    await fill('name', 'Browser edit');
    invoke('update_entry', { entryId: npc.id, changes: { name: 'MCP edit' } });
    await q('dialog button[type=submit]').click();
    await q('.form-error').waitFor();
    assert.equal(db().entries.find((e) => e.id === npc.id).name, 'MCP edit');
    assert.equal(await field('name').inputValue(), 'Browser edit');
    await act('reload');
    await nav('library');
    await wait('MCP edit');
  } finally {
    mcp.close();
  }
  await nav('settings');
  await act('backup');
  await wait('Backup saved');
  await act('close');
  const [download] = await Promise.all([p.waitForEvent('download'), act('export')]);
  await act('import');
  await field('file').setInputFiles(await download.path());
  await submit();
  assert.equal(store.read().campaigns.at(-1).name, 'Blank game (copy)');
  assert.equal(seed().entries.length, 8);
  console.log('PASS Independent edit merge, conflict preservation, backup, export and import');
  await p.setViewportSize({ width: 390, height: 844 });
  await act('sidebar', null, 'header');
  await nav('library');
  assert.equal(
    await p.evaluate(
      () => document.querySelector('#page').scrollWidth <= document.querySelector('#page').clientWidth,
    ),
    true,
  );
  assert.deepEqual(errors, []);
  console.log('PASS Narrow screen, no page exceptions');
  await p.setViewportSize({ width: 1410, height: 890 });
  const oldCampaigns = store.read().campaigns;
  await p.goto(origin + '/#embersea');
  await submit();
  const world = () => store.read().campaigns.at(-1);
  assert.deepEqual(store.read().campaigns.slice(0, -1), oldCampaigns);
  assert.equal(world().name, 'The Embersea');
  assert.match(world().map, /^\/api\/assets\//);
  assert.equal(world().entries.length, 60);
  assert.equal(world().interiors.length, 1);
  assert.equal(await q('.pin').count(), 60);
  await p.waitForFunction(() => document.querySelector('.sheet img')?.naturalWidth === 1536);
  const site = (name) => q('.pin[aria-label="' + name + '"]').click();
  await act('journey');
  await site('Willowcross');
  await site('Crownmere');
  assert.match(await q('.journey strong').innerText(), /mi .*days/);
  assert.equal(await q('.travel-path .path').count(), 1);
  await act('journeyUndo');
  assert.equal(await q('.travel-path').count(), 0);
  await act('journey', '', '.journey');
  await act('atlasCategory', 'Dungeons');
  assert.equal(await q('.pin:visible').count(), 32);
  await site('The Nine Wakes');
  assert.equal(await q('#site-floor option').count(), 4);
  await q('#site-floor').selectOption({ label: 'Coffin gallery' });
  await act('enterSite');
  assert.equal(await q('#floor-id option:checked').innerText(), 'Coffin gallery');
  assert.equal(world().interiors.length, 2);
  assert.equal(world().interiors[1].locationId, world().entries.find((e) => e.atlasKey === 'nine-wakes').id);
  await act('nav', 'atlas', 'header');
  await site('The Nine Wakes');
  await act('enterSite');
  assert.equal(world().interiors.length, 2);
  await act('nav', 'atlas', 'header');
  await act('player');
  assert.equal(await q('.pin').count(), 0);
  assert.equal(await q('.sheet img').count(), 0);
  await q('.uncharted').waitFor();
  assert.equal(await q('.pin.private,[data-do=journey],[data-do=enterSite]').count(), 0);
  await act('player');
  await act('travel');
  await site('The Nine Wakes');
  await q('#sight-radius').selectOption('12');
  await act('travelCommit');
  await wait('Move party');
  await act('travel');
  await act('player');
  assert.equal(await q('.pin').count(), 0, 'Terrain alone reveals no pin');
  assert.match(await q('.sheet img').getAttribute('src'), /^data:image\//);
  await act('player');
  await site('The Nine Wakes');
  await act('siteVisibility');
  await q('dialog [type=submit]').click();
  await wait('Shared pin');
  await act('close');
  await act('player');
  assert.equal(await q('.pin').count(), 1);
  await site('The Nine Wakes');
  assert.doesNotMatch(await q('dialog').innerText(), /Local maps|Coffin gallery|witness list/);
  await act('close');
  await act('player');
  await p.reload();
  await q('.party-marker').waitFor();
  const firstCamp = world().exploration;
  assert.equal(firstCamp.known.length, 1);
  await act('travel');
  await site('Willowcross');
  await q('#travel-link').uncheck();
  await act('travelCommit');
  await q('.party-marker.pending').waitFor({ state: 'detached' });
  assert.equal(world().exploration.trail.length, 2);
  assert.equal(world().exploration.trail.at(-1).link, false);
  await act('travel');
  await site('Willowcross');
  await act('siteVisibility');
  await q('dialog [type=submit]').click();
  await wait('Shared pin');
  await act('close');
  assert.equal(world().exploration.known.length, 2);
  await act('travel');
  await act('travelUndo');
  await p.waitForFunction(
    (x) => parseFloat(document.querySelector('.party-marker')?.style.left) === x,
    firstCamp.trail[0].x,
  );
  assert.deepEqual(world().exploration.known, firstCamp.known);
  assert.deepEqual(world().exploration.trail, firstCamp.trail);
  await act('travelClear');
  await submit();
  await q('.party-marker').waitFor({ state: 'detached' });
  assert.equal(world().exploration, undefined);
  await act('travel');
  await act('player');
  await q('.uncharted').waitFor();
  assert.equal(await q('.pin').count(), 0);
  await act('player');
  console.log('PASS Atlas teleport, discoveries, persistence, undo and reset');
  await p.reload();
  await p.setViewportSize({ width: 390, height: 844 });
  await act('directory');
  await q('#site-province').selectOption('Crownlands');
  assert.equal(await q('.site-index .site-row').count(), 12);
  await q('#site-find').fill('mothlight');
  await q('.site-index .site-row').click();
  assert.match(await q('.site-preview b').innerText(), /Mothlight/);
  await act('enterSite');
  assert.equal(world().interiors.length, 2, 'Theatre opens in the existing town');
  assert.equal(await q('#floor-id option:checked').innerText(), 'The Mothlight Theatre');
  await q('[data-w=backTown]').click();
  assert.equal(await q('#floor-id option:checked').innerText(), 'Town streets');
  assert(world().entries.every((e) => e.type === 'location'));
  assert(
    world().interiors.every((plan) => plan.floors.every((f) => f.objects.every((o) => o.kind !== 'token'))),
  );
  assert.deepEqual(errors, []);
  console.log(
    'PASS Embersea campaign creation, travel, dungeon links, player visibility and mobile theatre entry',
  );
} catch (error) {
  console.error(await text(), errors);
  throw error;
} finally {
  await browser.close();
  await new Promise((r) => server.close(r));
  store.close();
  await rm(dir, { recursive: true, force: true, maxRetries: 4 });
}
