// Shared by the browser test and the installed WebView2 smoke test.
// Call only on a fresh test library. All changes go through the visible UI.
import assert from 'node:assert/strict';

async function campaigns(page) {
  return page.evaluate(async () => {
    const response = await fetch('/api/state', { cache: 'no-store' });
    if (!response.ok) throw Error('Could not read the test library.');
    return (await response.json()).campaigns;
  });
}

export async function checkFrontierView(page, image) {
  const atlas = page.locator('div.atlas');
  await atlas.locator(`.sheet > img[src="${image}"]`).evaluate(img => img.decode());
  assert.equal(await atlas.locator('.pin,.party-marker').count(), 0);
  const frame = await atlas.boundingBox();
  const sheet = await atlas.locator('.sheet').boundingBox();
  assert(sheet.width > 0 && sheet.height > 0 && sheet.x >= frame.x - 1 && sheet.y >= frame.y - 1 &&
    sheet.x + sheet.width <= frame.x + frame.width + 1 && sheet.y + sheet.height <= frame.y + frame.height + 1,
  'Both continents should fit in the initial view');
}

export async function createFrontierByMouse(page) {
  const before = await campaigns(page);
  await page.locator('aside [data-do=campaigns]').click();
  await page.getByRole('button', { name: 'Explore the Long Divide', exact: true }).click();
  const dialog = page.getByRole('dialog', { name: 'Explore the Long Divide' });
  await dialog.locator('.atlas-cover').evaluate(img => img.decode());
  assert.match(await dialog.innerText(), /without settlements or pins/);
  assert.deepEqual(await campaigns(page), before, 'Preview must not change the library');
  await dialog.getByRole('button', { name: 'Create campaign' }).click();
  await dialog.waitFor({ state: 'hidden' });
  const after = await campaigns(page);
  assert.deepEqual(after.slice(0, -1), before, 'Starting a new atlas preserves the other campaigns');
  const c = after.at(-1);
  assert.equal(c.name, 'The Long Divide');
  assert.equal(c.region, c.name);
  assert.equal(c.atlasPack, 'frontier');
  assert.equal(c.kingdoms.length, 10);
  assert.deepEqual(c.entries, []);
  assert.deepEqual(c.interiors ?? [], []);
  assert.equal(c.exploration, undefined);
  assert.match(c.map, /^\/api\/assets\/[a-f0-9]{64}\.png$/);
  await checkFrontierView(page, c.map);
  return c;
}
