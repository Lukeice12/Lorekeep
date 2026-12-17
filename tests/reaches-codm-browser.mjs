// Exercise the guest server through a real DM invitation, including hosts still
// running the version which doesn't serve nested Four Reaches modules.
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { openStore } from '../lib/state.mjs';
import { reachesCampaign } from '../public/reaches.mjs';
import { createCampaignServer } from '../server.mjs';

const { chromium } = createRequire(import.meta.url)('playwright');
const browser = await chromium.launch({ channel: 'chrome', headless: true });
const act = (page, action, id) =>
  page.locator(`[data-do="${action}"]${id ? `[data-id="${id}"]` : ''}:visible`).first().click();
const pin = (page, name) => page.locator(`.pin[aria-label="${name}"]`).click();
const town = async (page) => {
  await act(page, 'atlasCategory', 'Towns');
  await pin(page, 'Umberlog');
};
const openMap = async (page, label) => {
  await page.locator('dialog [data-do=enterSite]').filter({ hasText: label }).click();
  return page.locator('#floor-id').inputValue();
};

async function exercise(legacy) {
  const dir = await mkdtemp(join(tmpdir(), 'lorekeep-reaches-codm-'));
  // The host imports the painting as a campaign asset. Older guest servers
  // can serve that private upload even though they lack the new art paths.
  const image = await readFile(new URL('../public/art/reaches.png', import.meta.url));
  const store = await openStore({
    file: join(dir, 'test.sqlite'),
    seed: () => reachesCampaign('data:image/png;base64,' + image.toString('base64')),
  });
  const server = await createCampaignServer(store, undefined, undefined, { guestPort: 0 });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const host = await browser.newPage({ viewport: { width: 1540, height: 960 } });
  const dm = await browser.newPage({ viewport: { width: 1540, height: 960 } });
  const errors = [];
  const campaign = () => store.read().campaigns[0];
  const copies = () => campaign().interiors.filter((map) => map.atlasTemplate === 'reach-umberlog');
  const mode = legacy ? 'older guest server' : 'current guest server';
  try {
    for (const page of [host, dm]) {
      page.setDefaultTimeout(10500);
      page.on('pageerror', (error) => errors.push(error.message));
    }
    if (legacy) {
      await dm.route('**/art/reaches*.png', (route) => route.fulfill({ status: 404, body: 'Not found.' }));
      await dm.route(/\/atlas\/reaches\/[^/]+\.mjs(?:\?.*)?$/, (route) =>
        route.fulfill({ status: 404, body: 'Not found.' }),
      );
    }
    await host.goto('http://127.0.0.1:' + server.address().port + '/#players');
    await host.locator('[name=address]').selectOption('127.0.0.1');
    await host.locator('[data-room=submit]').click();
    await host.locator('[data-room=invite]').click();
    await host.locator('dialog [name=name]').fill('Morgan');
    await host.locator('dialog [name=role]').selectOption('dm');
    await host.locator('dialog button[type=submit]').click();
    const link = await host.locator('#invite-link').inputValue();
    await host.locator('dialog [data-do=close]').click();
    await act(host, 'nav', 'atlas');
    await dm.goto(link);
    await dm.locator('#accept').click();
    await dm.locator('body[data-guest=dm] .atlas.reaches').waitFor();
    await dm.waitForFunction(() => document.querySelector('.atlas.reaches .sheet img')?.naturalWidth === 1536);
    const initial = campaign().interiors;
    const city = initial.find((map) => map.atlasTemplate === 'reach-wintercrown');
    await pin(dm, 'Wintercrown');
    await dm.locator('#site-floor').selectOption({ index: 1 });
    assert.equal(await openMap(dm, 'Open map'), city.floors[1].id);
    assert.equal(campaign().interiors.length, initial.length);
    await act(dm, 'nav', 'atlas');
    await town(dm);
    assert.equal(copies().length, 0);
    const floor = await openMap(dm, 'Enter map');
    assert.equal(copies().length, 1);
    assert.equal(copies()[0].floors[0].id, floor);

    // Let the already-open host pick up the co-DM's change without a reload.
    await host.bringToFront();
    await host.locator('#status').filter({ hasText: 'Updated from the local database' }).waitFor();
    await town(host);
    assert.equal(await openMap(host, 'Open map'), floor);
    assert.equal(copies().length, 1);
    assert.equal(campaign().interiors.length, initial.length + 1);

    await act(dm, 'nav', 'atlas');
    await town(dm);
    await dm.getByRole('button', { name: 'Travel here' }).click();
    await dm.getByRole('button', { name: 'Start here' }).click();
    if (legacy) {
      await dm.getByText(/Terrain unavailable/).waitFor();
      assert.equal(campaign().exploration, undefined);
    } else {
      await dm.getByText('Move party', { exact: true }).waitFor();
      const { entries, exploration } = campaign();
      const place = entries.find((entry) => entry.atlasKey === 'reach-umberlog');
      assert.equal(exploration.trail.length, 1);
      assert.equal(exploration.trail[0].x, place.x);
      assert.equal(exploration.trail[0].y, place.y);
    }
    await act(dm, 'travel');
    await act(dm, 'player');
    await dm.locator('.atlas.veiled').waitFor();
    if (!legacy) await dm.locator('.atlas.veiled .party-marker').waitFor();
    assert.equal(
      await dm.locator('.pin, [data-do=enterSite], [data-do=travel], [data-do=reachRegions]').count(),
      0,
    );
    await act(dm, 'player');
    await town(dm);
    assert.equal(await openMap(dm, 'Open map'), floor);

    // Demotion is a server-side permission change, independent of DM preview.
    await act(host, 'nav', 'atlas');
    await act(host, 'nav', 'players');
    await host.locator('button.member-row').filter({ hasText: 'Morgan' }).click();
    await host.locator('dialog [name=role]').selectOption('player');
    await host.locator('dialog button[type=submit]').click();
    await dm.locator('body[data-guest=player] .guest-nav').waitFor();
    for (const path of ['/api/state', '/reaches.mjs', '/meridian-lore.mjs']) {
      assert.equal((await dm.request.get(new URL(path, dm.url()).href)).status(), 403, path);
    }
    const table = await dm.request.get(new URL('/api/table', dm.url()).href);
    assert.equal(table.status(), 200);
    assert.doesNotMatch(await table.text(), /Wintercrown|Umberlog|reach-wintercrown|reach-umberlog/);
    assert.deepEqual(errors, []);
    console.log('PASS Four Reaches co-DM saved city, shared town, player preview and demotion on ' + mode);
  } catch (error) {
    console.error(mode, errors, (await dm.locator('body').innerText()).slice(-500));
    throw error;
  } finally {
    await Promise.all([host.close(), dm.close()]);
    await new Promise((resolve) => server.close(resolve));
    store.close();
    await rm(dir, { recursive: true, force: true, maxRetries: 4 });
  }
}

try {
  await exercise(false);
  await exercise(true);
} finally {
  await browser.close();
}
