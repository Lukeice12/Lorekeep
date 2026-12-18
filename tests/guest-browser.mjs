// Real host, player and co-DM browser contexts with a throwaway library. No outbound traffic.
import { createRequire } from 'node:module';
import { mkdtemp, rm } from 'node:fs/promises';
import { once } from 'node:events';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import assert from 'node:assert/strict';
import { openStore } from '../lib/state.mjs';
import { createCampaignServer } from '../server.mjs';
import { makePlan, shape } from '../public/interiors/model.mjs';
import { strokeShape } from '../public/interiors/outdoors.mjs';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright'),
  { PDFDocument } = require('pdf-lib');
const dir = await mkdtemp(join(tmpdir(), 'lorekeep-guests-'));
const store = await openStore({ file: join(dir, 'test.sqlite') });
const state = store.read(),
  c = state.campaigns[0],
  { plan, entries } = makePlan('inn');
// Draw directly through the tavern. The shared scene should show road only outside its walls.
plan.floors[0].objects.push(
  shape('floor', 40, 30, 80, 60, 0, { layer: 'ground', style: 'pine', locked: true }),
  {
    id: 'public-path',
    ...strokeShape(
      [
        [21, 30],
        [59, 30],
      ],
      3,
      'cobble',
      'path',
    ),
    note: 'PRIVATE ROUTE',
  },
);
c.interiors = [plan];
c.entries.push(...entries);
c.entries[0].secret = 'PRIVATE CODE';
c.notes = 'PRIVATE CHAPTER';
c.entries.at(-1).summary = 'NEVER SENT';
store.write(state);
const server = await createCampaignServer(store, undefined, undefined, { guestPort: 0 });
server.listen(0, '127.0.0.1');
await once(server, 'listening');
const origin = 'http://127.0.0.1:' + server.address().port;
const browser = await chromium.launch({ channel: 'chrome', headless: true });
const errors = [];
async function page(width, height) {
  const p = await browser.newPage({ viewport: { width, height } });
  p.setDefaultTimeout(10500);
  p.on('pageerror', (e) => errors.push(e.message));
  return p;
}
const host = await page(1250, 850),
  guest = await page(390, 844),
  second = await page(1300, 810);
const ui = (p, action, id, scope = '') =>
  p
    .locator(scope + ' [data-do="' + action + '"]' + (id ? '[data-id="' + id + '"]' : ''))
    .first()
    .click();
const tab = (k) => ui(guest, 'tab', k, '.guest-nav');
const f = (p, k) => p.locator('dialog [name="' + k + '"]');
const submit = async (p) => {
  await p.locator('dialog button[type=submit]').click();
  await p.locator('dialog[open]').waitFor({ state: 'hidden' });
};
const room = (k) => host.locator('[data-room=' + k + ']').click();
const member = (name) => host.locator('button.member-row').filter({ hasText: name }).click();
const connect = async (p, name, role) => {
  await room('invite');
  await f(host, 'name').fill(name);
  await f(host, 'role').selectOption(role);
  await host.locator('dialog button[type=submit]').click();
  const link = await host.locator('#invite-link').inputValue();
  await ui(host, 'close', null, 'dialog');
  await p.goto(link);
  await p.locator('#accept').click();
  await p.locator('body[data-guest=' + role + ']').waitFor();
  assert(!p.url().includes('join='));
};
const db = () => store.read().campaigns[0];
async function pdf() {
  const doc = await PDFDocument.create();
  const form = doc.getForm(),
    pg = doc.addPage();
  let y = 720;
  for (const [k, v] of Object.entries({
    CharacterName: 'Lark',
    ClassLevel: 'Bard 3',
    PlayerName: 'UNREVIEWED',
    Race: 'Elf',
    HPMax: '27',
    AC: '15',
    Initiative: '+3',
    Passive: '14',
    Speed: '30 ft.',
    ProfBonus: '+2',
    STR: '10',
    DexterityScore: '17',
    CON: '12',
    CHA: '18',
  })) {
    const a = form.createTextField(k);
    a.setText(v);
    a.addToPage(pg, { x: 40, y: (y -= 35), width: 180, height: 26 });
  }
  return { name: 'Lark.pdf', mimeType: 'application/pdf', buffer: Buffer.from(await doc.save()) };
}
try {
  await host.goto(origin + '/#players');
  await room('guide');
  assert.match(await host.locator('dialog').innerText(), /tailscale serve/);
  await ui(host, 'close', null, 'dialog');
  await host.locator('[name=address]').selectOption('127.0.0.1');
  await host.locator('[name=scene]').selectOption('1');
  await host.locator('[name=combat]').check();
  await host.locator('[name=discord]').fill('https://discord.com/channels/123/456');
  await room('submit');
  await connect(guest, 'Alice', 'player');
  const overviewArt = await guest.request.head(new URL('/art/prop-sheet.png', guest.url()).href);
  assert.equal(overviewArt.status(), 200);
  assert.equal(overviewArt.headers()['content-type'], 'image/png');
  for (const name of ['kingdoms', 'kingdom-guide', 'heraldry']) {
    assert.equal((await guest.request.get(new URL('/' + name + '.mjs', guest.url()).href)).status(), 403);
  }
  for (const name of ['taverns', 'courts']) {
    const response = await guest.request.get(new URL('/interiors/' + name + '.mjs', guest.url()).href);
    assert.equal(response.status(), 200);
    assert.doesNotMatch(await response.text(), /The Winter Hare|Rimehall|Saffron Moon|Tideward Hall/);
  }
  const readBestiary = async (p, path = 'bestiary-data') =>
    (await p.request.get(new URL('/' + path + '.mjs', p.url()).href)).status();
  for (const name of ['bestiary', 'bestiary-data', 'bestiary-library', 'bestiary-animals', 'bestiary-revised', 'bestiary-adventures', 'Bestiary-DATA'])
    assert.equal(await readBestiary(guest, name), 403);
  await ui(guest, 'edit', 'pdf');
  await f(guest, 'file').setInputFiles(await pdf());
  await guest.locator('#parsed').filter({ hasText: 'Stats imported' }).waitFor();
  assert.equal(await f(guest, 'name').inputValue(), 'Lark');
  assert.equal(await f(guest, 'stat1').inputValue(), '17');
  assert.equal(await guest.locator('#ancestry-list option').count(), 76);
  assert.match(await guest.locator('.race-hint').innerText(), /Elf/);
  await f(guest, 'species').fill('Half-Elf');
  await guest.locator('[data-race-use]').click();
  assert.equal(await guest.locator('[name=face]:checked').inputValue(), '196');
  await f(guest, 'species').fill('Elf');
  await f(guest, 'beyond').fill('https://ddb.ac/characters/123/abc?share=5');
  await f(guest, 'face').nth(3).check();
  await submit(guest);
  await guest.locator('.hero-sheet .hs-name').waitFor();
  assert.equal(db().entries.at(-1).player, 'Alice');
  assert.equal(db().entries.at(-1).beyond, 'https://www.dndbeyond.com/characters/123');
  assert.equal(db().entries.at(-1).maxHp, 27);
  assert.equal(db().entries.at(-1).visible, false);
  assert.equal(db().entries.at(-1).scores[5], 18);
  assert(!JSON.stringify(db()).includes('UNREVIEWED'));
  await tab('discord');
  assert.match(await guest.locator('#roll-copy').innerText(), /!roll 1d20\+3/);
  assert.equal(
    await guest.locator('#dice-links a').getAttribute('href'),
    'https://discord.com/channels/123/456',
  );
  await guest.locator('[name=rollKind]').selectOption('check');
  assert.match(await guest.locator('#roll-copy').innerText(), /!check perception/);
  await guest.locator('[name=rollKind]').selectOption('roll');
  await guest.locator('[name=param]').fill('2d8+4');
  await guest.locator('[name=plain]').check();
  assert.equal(await guest.locator('#roll-copy code').innerText(), '2d8+4');
  console.log(
    'PASS Private invite, mobile Beyond PDF review, URL normalization, abilities and Discord dice helpers',
  );
  await tab('codex');
  await guest.locator('#filter').fill('Whitepeak');
  assert.equal(await guest.locator('#shared-list .mini').count(), 0);
  assert.doesNotMatch(await guest.locator('body').innerText(), /PRIVATE|NEVER SENT/);
  await tab('table');
  await guest.locator('.uncharted').waitFor();
  assert.equal(await guest.locator('.pin,.sheet img').count(), 0);
  await host.locator('.member-row').filter({ hasText: 'Lark' }).waitFor();
  await host.locator('[name=scene]').selectOption('2');
  await room('submit');
  await guest.locator('#table-map canvas[tabindex]').waitFor();
  await guest.waitForFunction(() => {
    const canvas = document.querySelector('#table-map canvas[tabindex]');
    const sample = (x, y) =>
      canvas.getContext('2d').getImageData(canvas.width * x, canvas.height * y, 1, 1).data;
    const forest = sample(0.15, 0.43),
      road = sample(0.1, 0.5),
      wood = sample(0.43, 0.5);
    return forest[1] > 40 && road[0] > 65 && road[2] > 45 && wood[0] > wood[1] + 15;
  });
  await connect(second, 'Morgan', 'dm');
  // A co-DM can change the time even while looking at a different map.
  await ui(second, 'night');
  await guest.locator('#table-map .stage.night').waitFor();
  assert.equal(db().night, true);
  assert.equal(await guest.locator('[data-do=night],[data-w=switchLights]').count(), 0);
  const attempted = await guest.request.put(new URL('/api/state', guest.url()).href, {
    data: { night: false },
  });
  assert.equal(attempted.status(), 403);
  assert.equal(db().night, true);
  assert.equal(await readBestiary(second), 200);
  await ui(second, 'nav', 'bestiary');
  await ui(second, 'refView', 'wolf');
  assert.match(await second.locator('.folio-detail').innerText(), /Pack Tactics/);
  await ui(second, 'close', null, 'dialog');
  await ui(second, 'nav', 'atlas');
  await second.locator('.pin').first().waitFor();
  assert.equal(await second.locator('[data-id=settings],[data-id=assistant]').count(), 0);
  await ui(second, 'maps');
  await ui(second, 'publishCurrent');
  await submit(second);
  await guest.locator('.uncharted').waitFor();
  await guest.locator('.atlas.night.veiled').waitFor();
  assert.equal(await guest.locator('.pin,.settlement,[data-do=night]').count(), 0);
  await ui(second, 'night');
  await guest.locator('.atlas.veiled:not(.night)').waitFor();
  assert.equal(db().night, false);
  console.log('PASS Co-DM night mode live on the shared floor and atlas, no player controls or write access');
  await ui(host, 'nav', 'atlas');
  await ui(host, 'maps');
  await ui(host, 'addWorld');
  await submit(host);
  await ui(host, 'maps');
  await ui(host, 'publishCurrent');
  await submit(host);
  await ui(host, 'travel');
  await host.locator('.pin[aria-label="Crownmere"]').click();
  await ui(host, 'travelCommit');
  await host.locator('[data-do=travelUndo]').waitFor();
  await ui(host, 'travel');
  const source = db().maps.find((m) => m.atlasPack === 'embersea').image;
  await guest.waitForFunction(
    () => document.querySelector('#table-map .veiled .sheet img')?.naturalWidth === 1536,
  );
  const clipped = guest.locator('#table-map .sheet img');
  assert.match(await clipped.getAttribute('src'), /^data:image\/webp/);
  const pixelCheck = await clipped.evaluate((img) => {
    const canvas = document.createElement('canvas');
    canvas.width = 1536;
    canvas.height = 1024;
    const g = canvas.getContext('2d');
    g.drawImage(img, 0, 0);
    const at = (x, y) => Array.from(g.getImageData(x, y, 1, 1).data);
    return { start: at(850, 421), corner: at(14, 330), outside: at(1200, 300) };
  });
  assert.deepEqual(pixelCheck.corner, pixelCheck.outside);
  assert.notDeepEqual(pixelCheck.corner, pixelCheck.start);
  assert.equal(await guest.locator('#table-map .pin').count(), 0);
  assert.equal((await guest.request.get(new URL(source, guest.url()).href)).status(), 404);
  const campaignView = await guest.request.get(new URL('/api/table', guest.url()).href);
  assert.doesNotMatch(
    await campaignView.text(),
    /Whitepeak Pass|Crownmere|The Nine Wakes|Kestrel Quay|\/api\/assets|emerald-vale|atlasKey|PRIVATE CODE/,
  );
  await host.locator('.pin[aria-label="Crownmere"]').click();
  await ui(host, 'siteVisibility');
  await host.locator('dialog button[type=submit]').click();
  await host.getByText('Shared pin', { exact: true }).waitFor();
  await ui(host, 'close', null, 'dialog');
  await guest.locator('.pin[aria-label="Crownmere"]').waitFor();
  assert.equal(await guest.locator('#table-map .pin').count(), 1);
  await tab('codex');
  await guest.locator('#filter').fill('Crownmere');
  await guest.locator('#shared-list .mini').click();
  assert.doesNotMatch(await guest.locator('dialog').innerText(), /Mothlight|Coffin gallery|Local maps/);
  await ui(guest, 'close', null, 'dialog');
  await tab('table');
  assert.equal(
    await guest.locator('#table-map .pin.private, [data-do=enterSite], [data-do=journey]').count(),
    0,
  );
  await second.reload();
  await ui(second, 'maps');
  await ui(second, 'map', db().maps.find((m) => m.atlasPack === 'embersea').id);
  await second.waitForFunction(() => document.querySelector('.world-sheet img')?.naturalWidth === 1536);
  assert.equal(await second.locator('.world-sheet .pin').count(), 60);
  await ui(host, 'nav', 'players');
  console.log(
    'PASS Party fog, original art denied, private pins and live DM discovery across player and co-DM sessions',
  );
  await ui(second, 'nav', 'dm');
  assert.match(await second.locator('body').innerText(), /PRIVATE CHAPTER/);
  await ui(second, 'nav', 'character');
  await second.locator('.card').filter({ hasText: 'Lark' }).click();
  await ui(second, 'combatFrom', null, 'dialog');
  await f(second, 'initiative').fill('18');
  await f(second, 'hp').fill('13');
  await submit(second);
  await guest.getByText('Your turn', { exact: true }).waitFor();
  assert.match(await guest.locator('.player-stats').innerText(), /13 \/ 27/);
  console.log('PASS Shared codex, atlas, published interior, co-DM edit and live combat HP');
  await member('Morgan');
  await f(host, 'role').selectOption('player');
  await submit(host);
  await second.locator('.guest-nav').waitFor();
  await second.locator('.sheet-welcome').waitFor();
  assert.equal(await readBestiary(second), 403);
  assert.doesNotMatch(await second.locator('body').innerText(), /PRIVATE|Lark|NEVER SENT/);
  await member('Morgan');
  await f(host, 'role').selectOption('dm');
  await submit(host);
  await second.locator('.pin').first().waitFor();
  await member('Alice');
  await ui(host, 'roomRemove', null, 'dialog');
  await submit(host);
  await guest.locator('.welcome').waitFor();
  await room('stop');
  await submit(host);
  await second.locator('#offline-notice').waitFor();
  assert.equal(await second.locator('#shell').isVisible(), false);
  assert.deepEqual(errors, []);
  console.log(
    'PASS Live role demotion, promotion, revocation and host shutdown across three independent browser sessions',
  );
} catch (error) {
  for (const p of [host, guest, second])
    console.error(
      (
        await p
          .locator('body')
          .innerText({ timeout: 1500 })
          .catch(() => '')
      ).slice(-600),
    );
  console.error(errors);
  throw error;
} finally {
  await browser.close();
  await new Promise((r) => server.close(r));
  store.close();
  await rm(dir, { recursive: true, force: true, maxRetries: 4 });
}
