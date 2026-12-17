// Real local-only host and player sessions. Discord is a fixed test double.
import { createRequire } from 'node:module';
import { once } from 'node:events';
import { mkdtemp, rm } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import assert from 'node:assert/strict';
import { createCampaignServer } from '../server.mjs';
import { openStore } from '../lib/state.mjs';
import { makeSeed } from '../seed.mjs';
const dir = await mkdtemp(join(tmpdir(), 'lorekeep-rolls-ui-'));
const store = await openStore({
  file: join(dir, 'table.sqlite'),
  seed: () => {
    const c = makeSeed();
    for (const id of ['Willow', 'Sage'])
      c.entries.push({
        id,
        type: 'character',
        name: id,
        notes: '',
        secret: '',
        summary: '',
        tags: [],
        visible: false,
        initiativeBonus: 4,
        face: 2,
        maxHp: 12,
        ac: 17,
        resources: { hp: 9 },
      });
    return c;
  },
});
let calls = 0;
const server = await createCampaignServer(store, undefined, undefined, {
  guestPort: 0,
  discord: {
    env: {
      LOREKEEP_DISCORD_TOKEN: 'TEST_TOKEN',
      LOREKEEP_DISCORD_CHANNEL_ID: '909',
      LOREKEEP_DISCORD_DICE_BOT_ID: '808',
    },
    fetchImpl: async () => {
      calls++;
      return Response.json([
        {
          id: '333',
          timestamp: '2026-01-17T10:00:00Z',
          channel_id: '909',
          author: { bot: true, id: '808' },
          content: 'PRIVATE 1d20 (9) + 2 = 11',
        },
      ]);
    },
  },
});
server.listen(0, '127.0.0.1');
await once(server, 'listening');
const base = 'http://127.0.0.1:' + server.address().port;
const browser = await createRequire(import.meta.url)('playwright').chromium.launch({
  channel: 'chrome',
  headless: true,
});
const errors = [];
const page = async (width, height) => {
  const p = await browser.newPage({ viewport: { width, height } });
  p.setDefaultTimeout(10500);
  p.on('pageerror', (err) => errors.push(err.message));
  return p;
};
const host = await page(1250, 850),
  guest = await page(390, 844),
  coDM = await page(1220, 800);
const room = async (data) =>
  (
    await fetch(base + '/api/room', {
      method: 'POST',
      headers: { origin: base, 'Content-Type': 'application/json' },
      body: JSON.stringify({ campaignId: 'example', ...data }),
    })
  ).json();
const live = () => store.read().campaigns[0];
const act = (key, p = host) =>
  p
    .locator('[data-roll="' + key + '"]')
    .first()
    .click();
const field = (key, p = host) => p.locator('dialog [name="' + key + '"]');
const submit = async (p = host) => {
  await p.locator('dialog [type=submit]').click();
  await p.locator('dialog[open]').waitFor({ state: 'hidden' });
};
const fits = async (p, s) =>
  assert(await p.locator(s).evaluate((el) => el.scrollWidth <= el.clientWidth + 1), s);
try {
  const { origin } = await room({
    action: 'start',
    address: '127.0.0.1',
    scene: null,
    combat: false,
    discord: 'https://discord.com/channels/111/909',
  });
  const connect = async (p, role, characterId) => {
    const r = await room({ action: 'invite', name: role, role, characterId });
    await p.goto(origin + '/#join=' + r.token);
    await p.locator('#accept').click();
    await p.locator('body[data-guest=' + role + ']').waitFor();
  };
  await host.goto(base + '/#rolls');
  await act('request');
  await field('characterId').selectOption('Willow');
  await field('prompt').fill('Before the bells fall silent');
  await field('dc').fill('16');
  await submit();
  await act('request');
  await field('characterId').selectOption('Sage');
  await field('kind').selectOption('check');
  await field('arg').selectOption('perception');
  await field('prompt').fill('PRIVATE garden');
  await submit();
  await connect(guest, 'player', 'Willow');
  await guest.locator('.table-rail .discord-shortcut .gold').click();
  assert.equal(await guest.locator('.roll-request').count(), 1);
  assert.match(await guest.locator('.roll-request').innerText(), /!roll 1d20\+4/);
  assert.doesNotMatch(await guest.locator('body').innerText(), /PRIVATE|DC 16|Sage/);
  await fits(guest, '.guest-body');
  await guest.locator('[data-do=answerRoll]').click();
  await guest.getByRole('button',{name:'Roll here · 1d20+4'}).click();
  await guest.locator('#dice-tray .roll strong').waitFor();
  const rolled=await guest.locator('#dice-tray .roll strong').innerText();
  await guest.locator('#dice-tray [data-use]').click();
  await guest.locator('#dice-tray').waitFor({state:'detached'});
  assert.equal(await field('total',guest).inputValue(),rolled);
  assert.equal(live().rolls.find(r=>r.characterId==='Willow').status,'Requested');
  await field('reply', guest).fill('1d20 (17) + 4 = **21**');
  assert.equal(await field('total', guest).inputValue(), '21');
  await submit(guest);
  await host.locator('[data-roll=accept]').waitFor();
  assert.equal(live().combat.combatants.length, 0);
  if (process.env.WORLD_SCREEN)
    await host.screenshot({ path: join(process.env.WORLD_SCREEN, 'roll-review.png') });
  await act('accept');
  await act('apply');
  await submit();
  assert.equal(live().combat.combatants[0].initiative, 21);
  assert.equal(live().combat.combatants[0].hp, 9);
  assert.equal(calls, 0);
  await act('read');
  assert.equal(calls, 0);
  await act('fetch');
  await act('match');
  assert.equal(calls, 1);
  await field('requestId').selectOption(live().rolls.find((r) => r.characterId === 'Sage').id);
  await submit();
  await host.locator('[data-roll=accept]').waitFor();
  assert.equal(live().rolls[0].result.total, 11);
  await connect(coDM, 'dm', '');
  await coDM.locator('aside .nav-extra summary').click();
  await coDM.locator('nav [data-id=rolls]').click();
  await coDM.locator('.roll-card').waitFor();
  assert.equal(await coDM.locator('[data-roll=read]').count(), 0);
  await act('accept', coDM);
  await coDM.locator('[data-roll=history]').filter({ hasText: '2' }).waitFor();
  await act('request', coDM);
  await field('kind', coDM).selectOption('save');
  await field('arg', coDM).selectOption('constitution');
  await submit(coDM);
  await coDM.locator('[data-roll=enter]').waitFor();
  await act('enter', coDM);
  await field('reply', coDM).fill('Total: 7');
  await submit(coDM);
  await act('decline', coDM);
  await submit(coDM);
  assert.equal(live().rolls[0].status, 'Declined');
  assert.equal(live().rolls[0].result.source, 'Pasted result');
  await host.reload();
  await act('history');
  assert.equal(await host.locator('.roll-card').count(), 3);
  await host.setViewportSize({ width: 390, height: 844 });
  await fits(host, '#page');
  assert.deepEqual(errors, []);
  assert.equal(calls, 1);
  console.log(
    'PASS Discord roll requests, mobile player submissions, host-only mock imports, co-DM decisions and explicit combat updates',
  );
} catch (error) {
  console.error(errors);
  for (const p of [host, guest, coDM]) console.error((await p.locator('body').innerText()).slice(-800));
  throw error;
} finally {
  await browser.close();
  server.close();
  store.close();
  await rm(dir, { recursive: true, force: true });
}
