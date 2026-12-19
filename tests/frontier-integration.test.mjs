import assert from 'node:assert/strict';
import test from 'node:test';
import { guestModule } from '../lib/guest-assets.mjs';
import { validateLibrary } from '../lib/state.mjs';
import { atlasWidth, groundRecord } from '../public/atlas-scale.mjs';
import { fogFor, playerAtlas, reached } from '../public/exploration.mjs';
import { addFrontier, frontierCampaign } from '../public/frontier.mjs';
import { createCampaign } from '../public/shared.mjs';
import { travelEstimate } from '../public/world-clock.mjs';

for (const primary of [true, false]) {
  test('Long Divide travel and fog on ' + (primary ? 'a primary' : 'an additional') + ' map', () => {
    const c = primary ? frontierCampaign() : createCampaign('Test', 'Home');
    const key = primary ? 'main' : addFrontier(c);
    if (primary) c.maps.push({ id: 'near', name: 'Near', image: '' });
    const other = primary ? 'near' : 'main';
    const world = groundRecord(c, key);
    assert.equal(atlasWidth(c, key), 3600);
    assert.equal(atlasWidth(c, other), 720);
    const trail = [{ x: 25, y: 50, link: false, radius: 36 }, { x: 75, y: 50, link: true, radius: 36 }];
    assert.equal(travelEstimate(c, key, trail).miles, 1800);
    assert.equal(travelEstimate(c, other, trail).miles, 360);
    assert.equal(playerAtlas(c, key).map, '');
    world.exploration = {
      trail, mapWidth: 3600, aspect: 1.5, known: [],
      image: 'data:image/webp;base64,UklGRgAAAABXRUJQ',
    };
    validateLibrary([c]);
    assert(reached(fogFor(c, key), { x: 76, y: 50 }));
    assert(!reached(fogFor(c, key), { x: 76.001, y: 50 }));
    const scene = playerAtlas(c, key);
    assert.equal(scene.map, world.exploration.image);
    assert.equal(atlasWidth(scene), 3600);
    assert.deepEqual(scene.entries, []);
    assert.doesNotMatch(JSON.stringify(scene), /kingdoms|atlasPack|\/art\/|trail|known/);
    assert.equal(playerAtlas(c, other).map, '');
    world.exploration.mapWidth = 720;
    assert.equal(playerAtlas(c, key).map, '', 'A mismatched scale must not expose terrain');
    assert.throws(() => validateLibrary([c]), /map exploration/);
  });
}

test('The desktop guest bundle excludes the DM atlas generator, boundaries, editor and pack selector', () => {
  for (const path of ['/frontier.mjs', '/frontier-boundaries.mjs', '/frontier-coasts.mjs', '/frontier-layer.mjs', '/frontier-editor.mjs', '/frontier-atlas.mjs', '/frontier-guides.mjs',
    '/frontier-rails.mjs', '/frontier-sites.mjs','/interiors/frontier-settlements.mjs', '/app.mjs'])
    assert.equal(guestModule(path), null, path);
});
