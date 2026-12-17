import test from 'node:test';
import assert from 'node:assert/strict';
import { catalog, prop } from '../public/interiors/model.mjs';
import { hasUnlitArt, isLightSource, nightLights } from '../public/interiors/lighting.mjs';
import { propSVG } from '../public/interiors/props.mjs';
import { propURI } from '../public/interiors/render.mjs';

const inView = (...objects) => nightLights(objects, catalog, 10, 10, 20, 20);

test('all Lighting props, active fires and magic emit, but unlit props stay switchable', () => {
  for (const { id, category } of catalog.values()) {
    if (category !== 'Lighting' && !['hearth', 'oven', 'forge', 'portal', 'mushrooms'].includes(id)) continue;
    const o = prop(id, 15, 15);
    assert.ok(isLightSource(o), id);
    assert.ok(inView(o).length, id);
    assert.ok(isLightSource({ ...o, unlit: true }), id);
    assert.deepEqual(inView({ ...o, unlit: true }, { ...o, hidden: true }), [], id);
  }
  for (const asset of ['chair', 'woodpile', 'post', 'roof-forge', 'constructor', 'unknown'])
    assert.equal(isLightSource({ kind: 'prop', asset }), false, asset);
  assert.equal(isLightSource({ kind: 'token', asset: 'lantern' }), false);
});

test('light culling accounts for radius outside the camera and scaled street lamps', () => {
  const lamp = prop('lantern', 6, 15);
  const [near] = inView(lamp);
  assert.ok(near.r > 4);
  assert.deepEqual(inView({ ...lamp, x: 4 }), []);
  const [large] = inView(prop('lantern', 4, 15, 0, 1.6));
  assert.ok(large.r > 6);
  assert.ok(inView(prop('candle', 15, 15))[0].r < near.r);
  assert.ok(inView(prop('campfire', 15, 15))[0].r > near.r);
});

test('embedded candle positions follow moving, rotating and flipping the furniture', () => {
  const desk = prop('desk', 15, 15);
  const [a] = inView(desk);
  assert.ok(a.x < 15 && a.y < 15);
  const [b] = inView({ ...desk, x: 17, y: 13, angle: 90, flip: true });
  assert.ok(Math.abs((b.x - 17) + (a.y - 15)) < 1e-8);
  assert.ok(Math.abs((b.y - 13) + (a.x - 15)) < 1e-8);
  const [left, right] = inView(prop('long-table', 15, 15));
  assert.ok(left.x < 15 && right.x > 15);
});

test('switching off a flame leaves its furniture and a separate cached day drawing intact', () => {
  for (const asset of catalog.keys()) {
    const o = prop(asset, 15, 15);
    assert.equal(hasUnlitArt(o), false);
    if (!hasUnlitArt({ ...o, unlit: true })) continue;
    const normal = propSVG(asset);
    const cold = propSVG(asset, true);
    assert.match(normal, /url\(#(?:fire|light)\)/, asset);
    assert.doesNotMatch(cold, /url\(#(?:fire|light)\)/, asset);
    assert.equal((cold.match(/<rect /g) || []).length, (normal.match(/<rect /g) || []).length, asset);
    assert.notEqual(propURI(asset, true), propURI(asset));
    assert.equal(propSVG(asset), normal, asset);
  }
});
