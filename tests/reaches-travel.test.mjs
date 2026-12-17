import test from 'node:test';
import assert from 'node:assert/strict';
import { validateLibrary } from '../lib/state.mjs';
import { createCampaign } from '../public/shared.mjs';
import { atlasDistance, atlasWidth, groundRecord } from '../public/atlas-scale.mjs';
import {
  fogFor, knownToParty, playerAtlas, reached, renderExploration, shadeAtlas, shareLocation,
} from '../public/exploration.mjs';
import {
  dateParts, day, recordTravel, reversibleLeg, rewindLeg, travelEstimate, worldState,
} from '../public/world-clock.mjs';

function fixture(key) {
  const c = createCampaign('Test', 'Home', '/art/home.png');
  c.maps.push({ id: 'far', name: 'Far shore', image: '/art/far.png' });
  groundRecord(c, key).atlasPack = 'reaches';
  groundRecord(c, key === 'main' ? 'far' : 'main').atlasPack = 'embersea';
  c.world = worldState(c);
  c.world.daily = false;
  c.world.travel.automatic = true;
  return c;
}
const step = (x, y, link = false) => ({ x, y, radius: 36, link });
const pin = (mapId, id, x, y) => ({
  id, type: 'location', mapId, name: id, x, y, visible: false, tags: [], summary: '', notes: '', secret: 'Hidden',
});

for (const [key, other] of [['main', 'far'], ['far', 'main']]) {
  test('Four Reaches travel, clock and undo use the scale of map ' + key, () => {
    const c = fixture(key);
    const start = step(0, 0), east = step(100, 0), south = step(0, 100);
    assert.equal(atlasWidth(c, key), 3600);
    assert.equal(atlasWidth(c, other), 720);
    assert.equal(atlasDistance(start, east, atlasWidth(c, key)), 3600);
    assert.equal(travelEstimate(c, key, [start, south]).miles, 2400);
    assert.equal(travelEstimate(c, other, [start, south]).miles, 480);
    assert.equal(travelEstimate(c, key, [start, south], 2).miles, 1800);
    assert.equal(travelEstimate(c, key, [], 1.5, { miles: 24 }).minutes, 480);
    assert.equal(recordTravel(c, key, [start]), null);
    const before = structuredClone(c);
    const trail = [start, east];
    const leg = recordTravel(c, key, trail);
    assert.equal(leg.miles, 3600);
    assert.equal(leg.camps, 149);
    assert.equal(leg.moving, 150 * 480);
    assert.equal(c.world.now, before.world.now + 149 * day + 480);
    assert.equal(dateParts(c.world.now).month, 4);
    assert.equal(c.world.forecastMap, key);
    assert.equal(recordTravel(c, key, trail), null);
    const saved = JSON.parse(JSON.stringify(c));
    assert(!reversibleLeg(saved, other, trail));
    rewindLeg(saved, key, trail);
    assert.deepEqual(saved, before);
  });
}

// Inspect the exact clip sent to the canvas, without a DOM or a network.
function canvasFixture(t) {
  const log = [];
  const context = Object.fromEntries(
    ['arc', 'beginPath', 'clip', 'closePath', 'drawImage', 'fill', 'fillRect', 'lineTo', 'moveTo', 'stroke']
      .map((op) => [op, (...args) => log.push([op, ...args])]),
  );
  const canvas = {
    getContext: () => context,
    toDataURL: () => 'data:image/webp;base64,UklGRgAAAABXRUJQ',
  };
  class Terrain {
    naturalWidth = 1536;
    naturalHeight = 1024;
    async decode() {
      if (this.src === '/art/upload.png') this.naturalHeight = 768;
      if (this.src === '/art/missing.png') throw Error('Missing');
    }
  }
  const { Image, document } = globalThis;
  Object.assign(globalThis, { Image: Terrain, document: { createElement: () => canvas } });
  t.after(() => Object.assign(globalThis, { Image, document }));
  return { canvas, log };
}

test('Preview, safe player image, pin discovery and undo agree at a 36-mile radius', async (t) => {
  const { canvas, log } = canvasFixture(t);
  const c = fixture('far'), record = c.maps[0];
  const start = step(10, 20), end = step(60, 20, true);
  const home = pin('far', 'Home', 10, 20), pass = pin('far', 'Pass', 35, 21.5);
  const secret = pin('far', 'Secret', 35, 21.501);
  c.entries.push(home, pass, secret);
  assert.equal(playerAtlas(c, 'far').map, '');
  shadeAtlas(canvas, [start], end, 1.5, atlasWidth(c, 'far'));
  const radius = 1536 / 100;
  assert.deepEqual(log.filter(([op]) => op === 'arc').map((row) => row[3]), Array(5).fill(radius));
  log.length = 0;
  const fog = record.exploration = await renderExploration(c, 'far', [start, end]);
  assert.equal(fog.mapWidth, 3600);
  assert.equal(fog.aspect, 1.5);
  assert(log.findIndex(([op]) => op === 'clip') > 0);
  assert.equal(log.at(-2)[0], 'clip');
  assert.equal(log.at(-1)[0], 'drawImage');
  assert.equal(log.at(-1)[1].src, '/art/reaches-terrain.png');
  assert.equal(log.find(([op]) => op === 'arc')[3], radius);
  assert(reached(fog, { x: 61, y: 20 }));
  assert(!reached(fog, { x: 61.001, y: 20 }));
  assert(!reached({ ...fog, trail: [start, { ...end, link: false }] }, pass));
  shareLocation(c, home, true);
  shareLocation(c, pass, true);
  assert.throws(() => shareLocation(c, secret, true), /Explore/);
  secret.visible = true;
  fog.known.push(secret.id);
  const view = playerAtlas(c, 'far');
  assert.equal(atlasWidth(view), 3600);
  assert.equal(view.map, fog.image);
  assert.deepEqual(view.entries.map((e) => e.id), ['Home', 'Pass']);
  assert.doesNotMatch(JSON.stringify(view), /Hidden|Secret|atlasPack|trail|known|\/art\//);
  validateLibrary([c]);
  record.exploration = await renderExploration(c, 'far', [start]);
  assert.deepEqual(record.exploration.known, [home.id]);
  assert(!knownToParty(c, pass));
  assert.equal(await renderExploration(c, 'far', []), null);
});

test('Legacy fog stays on its own chart and custom artwork keeps its proportions', async (t) => {
  const { log } = canvasFixture(t);
  const c = fixture('main'), other = c.maps[0], trail = [step(10, 20)];
  other.exploration = await renderExploration(c, 'far', trail);
  assert.equal(log.at(-1)[1].src, '/art/embersea-terrain.png');
  assert.equal(other.exploration.mapWidth, undefined);
  assert(reached(other.exploration, { x: 15, y: 20 }));
  validateLibrary([c]);
  delete other.atlasPack;
  other.image = '/art/upload.png';
  other.exploration = await renderExploration(c, 'far', trail);
  assert.equal(atlasWidth(c, 'far'), 720);
  assert.equal(other.exploration.aspect, 2);
  assert(reached(other.exploration, { x: 10, y: 30 }));
  assert.equal(travelEstimate(c, 'far', [step(10, 20), step(10, 30)], 2).miles, 36);
  for (const mapWidth of [undefined, 720, 0, '3600', null]) {
    c.exploration = { ...other.exploration, mapWidth };
    assert(!fogFor(c, 'main'));
    assert.equal(playerAtlas(c, 'main').map, '');
    assert.throws(() => validateLibrary([c]), /map exploration/);
  }
  c.customArtwork = true;
  c.map = '/art/upload.png';
  c.exploration = await renderExploration(c, 'main', trail);
  assert.equal(log.at(-1)[1].src, '/art/upload.png');
  assert.equal(c.exploration.aspect, 2);
  assert.equal(c.exploration.mapWidth, 3600);
  assert(reached(c.exploration, { x: 10, y: 22 }));
  assert(!reached(c.exploration, { x: 10, y: 22.01 }));
  validateLibrary([c]);
  c.map = '/art/missing.png';
  await assert.rejects(renderExploration(c, 'main', trail), /did not move/);
});
