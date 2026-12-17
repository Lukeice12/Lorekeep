import { createRequire } from 'node:module';
import { once } from 'node:events';
import assert from 'node:assert/strict';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { mkdtemp, rm } from 'node:fs/promises';
import { createCampaignServer } from '../server.mjs';
import { openStore } from '../lib/state.mjs';
import { makeSeed } from '../seed.mjs';

const dir = await mkdtemp(join(tmpdir(), 'lorekeep-world-'));
const seed = () => {
  const c = makeSeed();
  for (const [id, type, name] of [
    ['smith', 'npc', 'Jewel Smith'],
    ['guild', 'faction', 'The Gold Circle'],
    ['letter', 'quest', 'Carry the letter'],
    ['dawn', 'character', 'Dawn'],
  ]) {
    c.entries.push({
      id,
      type,
      name,
      notes: '',
      secret: '',
      summary: '',
      tags: [],
      visible: false,
      ...(type === 'character' ? { maxHp: 20, resources: { hp: 3, exhaustion: 2, focus: 'Spell' } } : {}),
    });
  }
  return c;
};
const store = await openStore({ file: join(dir, 'world.sqlite'), seed });
const server = await createCampaignServer(store);
server.listen(0, '127.0.0.1');
await once(server, 'listening');
const browser = await createRequire(import.meta.url)('playwright').chromium.launch({
  channel: 'chrome',
  headless: true,
});
const p = await browser.newPage({ viewport: { width: 1370, height: 875 } });
const errors = [];
p.on('pageerror', (err) => errors.push(err.message));
p.setDefaultTimeout(5000);
const q = (s) => p.locator(s);
const action = (key, id) =>
  q('[data-world="' + key + '"]' + (id != null ? '[data-key="' + id + '"]' : ''))
    .first()
    .click();
const tab = (key) => action('tab', key);
const field = (name) => q('dialog [name="' + name + '"]');
const live = () => store.read().campaigns[0];
const submit = async () => {
  await q('dialog [type=submit]').click();
  await q('dialog').waitFor({ state: 'hidden' });
  await q('.lw-hour').waitFor();
};
const fits = async (target = '#page') =>
  assert(await q(target).evaluate((el) => el.scrollWidth <= el.clientWidth + 1), target + ' should fit');
try {
  await p.goto('http://127.0.0.1:' + server.address().port + '/#world');
  await q('.lw-hour').waitFor();
  assert.equal(await q('.lw-hour').textContent(), '08:00');
  assert.equal(live().world, undefined);
  if (process.env.WORLD_SCREEN)
    await p.screenshot({ path: join(process.env.WORLD_SCREEN, 'world-desktop.png') });
  await action('weather');
  assert.equal(await field('climate').inputValue(), 'Temperate');
  await field('climate').selectOption('Alpine');
  await field('weather').selectOption('Snow');
  await field('daily').uncheck();
  await submit();
  assert.equal(live().world.climates[0].profile, 'Alpine');
  await action('date', 4);
  await q('dialog [data-world=holiday]').click();
  await field('name').fill('PRIVATE Night of lanterns');
  await field('detail').fill('Each family carries a single lamp.');
  await field('repeat').selectOption('Monthly');
  await submit();
  await q('.lw-festivals [data-world=editHoliday]').waitFor();
  assert.equal(await q('[data-world=date][data-key="4"] .icon').count(), 1);
  await action('month', 30);
  await action('date', 34);
  assert.match(await q('dialog').innerText(), /Each family carries/);
  await q('dialog [data-world=editHoliday]').click();
  await field('name').fill('PRIVATE Lantern night');
  await submit();
  assert.equal(live().world.festivals.length, 1);
  assert.equal(live().world.festivals[0].name, 'PRIVATE Lantern night');
  await action('clock');
  await field('time').fill('19:30');
  await submit();
  await action('advance', 60);
  await p.getByText('20:30', { exact: true }).waitFor();
  assert.equal(live().night, true);
  await tab('people');
  await action('schedule', 'smith');
  await p.getByText('Add activity', { exact: true }).click();
  await field('start0').fill('08:00');
  await field('place0').selectOption('alder');
  await field('task0').fill('Forge a bell');
  await p.getByText('Add activity', { exact: true }).click();
  await field('start1').fill('18:00');
  await field('place1').selectOption('mirror');
  await field('task1').fill('Pray at the lake');
  await field('allegiance').selectOption('faction/guild');
  await submit();
  assert.match(await q('.lw-npc').innerText(), /Pray at the lake/);
  await q('[name=where]').selectOption('alder');
  assert.equal(await q('.lw-npc').count(), 0);
  await q('[name=where]').selectOption('mirror');
  await action('memory', 'smith');
  await field('memory').fill('PRIVATE Remembered the lantern.');
  await field('delta').fill('30');
  await submit();
  assert.match(await q('.lw-npc').innerText(), /Friendly/);
  await tab('factions');
  await action('crime', 'kingdom/main/alderhold');
  await field('charge').fill('PRIVATE Missing toll');
  await submit();
  assert.equal(live().world.crimes[0].status, 'Open');
  await action('settle');
  await field('status').selectOption('Pardoned');
  await submit();
  assert.equal(live().world.crimes[0].status, 'Pardoned');
  await tab('events');
  await action('event');
  await field('name').fill('PRIVATE Bell found');
  await field('target').selectOption('faction/guild');
  await field('delta').fill('35');
  await field('questId').selectOption('letter');
  await field('questStatus').selectOption('Completed');
  await field('weather').selectOption('Clear');
  await submit();
  await action('review');
  await submit();
  assert.equal(live().world.events[0].status, 'Pending');
  assert.equal(live().world.weather, 'Snow');
  await action('review');
  await submit();
  assert.equal(live().world.events[0].status, 'Applied');
  assert.equal(live().world.weather, 'Clear');
  assert.equal(live().entries.find((e) => e.id === 'letter').status, 'Completed');
  await action('rest');
  await field('kind').selectOption('long');
  await submit();
  assert.equal(live().entries.find((e) => e.id === 'dawn').resources.hp, 20);
  await tab('road');
  await action('rules');
  await field('mount').selectOption('Horse');
  await field('automatic').check();
  await submit();
  await action('distance');
  await field('miles').fill('9');
  assert.match(await q('.lw-estimate').innerText(), /2h door to door/);
  await submit();
  assert.equal(live().world.march.used, 120);
  await action('go', 'atlas');
  await q('[data-do=travel]').click();
  for (const k of ['alder', 'mirror']) {
    await q('[data-do=travelPin][data-id=' + k + ']').click();
    await q('[data-do=travelCommit]').click();
    await q('[data-do=travelCommit]:disabled').waitFor();
  }
  assert.equal(live().world.legs.length, 1);
  if(!(await q('nav [data-id=world]').isVisible())) await q('aside .nav-extra summary').click();
  await q('nav [data-id=world]').click();
  await p.getByText('Already logged', { exact: true }).waitFor();
  await p.reload();
  await q('.lw-hour').waitFor();
  assert.equal(live().world.people[0].memories.length, 1);
  assert.match(await q('.lw-festivals').innerText(), /PRIVATE Lantern night/);
  assert.equal(live().world.climates[0].profile, 'Alpine');
  await p.setViewportSize({ width: 390, height: 844 });
  await p.waitForFunction(() => document.querySelector('aside').getBoundingClientRect().right <= 0);
  await fits();
  if (process.env.WORLD_SCREEN)
    await p.screenshot({ path: join(process.env.WORLD_SCREEN, 'world-mobile.png') });
  for (const name of ['events', 'people', 'factions', 'road', 'almanac']) {
    await tab(name);
    await fits();
  }
  await action('editHoliday');
  await fits('dialog .modal-body');
  await action('occasion');
  assert.equal(await field('name').inputValue(), 'PRIVATE Lantern night');
  await submit();
  assert.equal(live().world.events.at(-1).name, 'PRIVATE Lantern night');
  await action('editHoliday');
  await action('deleteHoliday');
  await submit();
  assert.equal(live().world.festivals.length, 0);
  assert.equal(live().world.events.at(-1).name, 'PRIVATE Lantern night');
  await action('event');
  await fits('dialog .modal-body');
  await q('dialog [data-do=close]').first().click();
  assert.deepEqual(errors, []);
  console.log(
    'PASS Living World time, light, regional climate, recurring festivals, agenda, decisions, schedules, memories, warrants, rest, atlas journeys and narrow layout',
  );
} catch (error) {
  console.error(
    errors,
    await q('body')
      .innerText()
      .then((s) => s.slice(-1000)),
  );
  throw error;
} finally {
  await browser.close();
  server.close();
  store.close();
  await rm(dir, { recursive: true, force: true });
}
