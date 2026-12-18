import test from 'node:test';
import assert from 'node:assert/strict';
import { catalog, prop, shape } from '../public/interiors/model.mjs';
import { hasUnlitArt, isLightSource, nightLights } from '../public/interiors/lighting.mjs';
import { canExtinguish, lampPoints, lightSettings, publicLight, reaches, validLight } from '../public/interiors/light-sources.mjs';
import { attemptAction, barriers, floorSight, rememberExploration } from '../public/interiors/explore.mjs';
import { checkInteriors, projectInterior } from '../public/interiors/schema.mjs';
import { layersOf } from '../public/interiors/construction.mjs';
import { exploreFixture } from './explore-fixture.mjs';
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
  assert.equal(near.r, 7);
  assert.deepEqual(inView({ ...lamp, x: 2 }), []);
  const [large] = inView(prop('lantern', 2, 15, 0, 1.6));
  assert.ok(large.r > 8);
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
    assert.match(normal, /url\(#(?:fire|light|lux\w+)\)/, asset);
    assert.doesNotMatch(cold, /url\(#(?:fire|light|lux\w+)\)/, asset);
    assert.equal((cold.match(/<rect /g) || []).length, (normal.match(/<rect /g) || []).length, asset);
    assert.notEqual(propURI(asset, true), propURI(asset));
    assert.equal(propSVG(asset), normal, asset);
  }
});
test('native fitting ranges are in feet and a fixed radius survives resizing', () => {
  const ranges = {
    candle: 10, candles: 15, lantern: 35, 'floor-lamp': 40, chandelier: 50, brazier: 55, fireplace: 55,
    hearth: 55, forge: 70, campfire: 60, 'wall-torch': 30, 'standing-torch': 40, 'street-lamp': 50,
    'grand-chandelier': 90, bonfire: 120, 'magic-crystal': 80, 'firefly-jar': 40,
    'cathedral-chandelier': 200, 'lighthouse-beacon': 400,
  };
  for (const [asset, feet] of Object.entries(ranges)) {
    const o = catalog.has(asset) ? prop(asset, 15, 15) : {kind:'prop', asset, x:15, y:15, w:1, h:1};
    assert.equal(lightSettings(o).radius, feet, asset);
  }
  for (const item of catalog.values()) if (item.light) {
    const o = prop(item.id, 15, 15);
    assert.ok(isLightSource(o), item.id + ' uses unknown lighting profile ' + item.light);
    if (ranges[item.light]) assert.equal(lightSettings(o).radius, ranges[item.light], item.id);
  }
  const lamp = { ...prop('lantern', 15, 15, 0, 1.8), light:{radius:25, bright:10, color:'#fe345a'} };
  const [point] = lampPoints(lamp);
  assert.equal(point.r, 5);
  assert.equal(point.core, 2);
  assert.equal(point.color, '#fe345a');
  assert.deepEqual(lampPoints({...lamp, durability:{hp:0,max:1}}), []);
  assert.deepEqual(lampPoints({...lamp, light:{brightness:0}}), []);
});

test('light settings stay compact, reject untrusted or oversized values, and project visual fields only', () => {
  const { c, floor } = exploreFixture();
  const o = prop('chair', 7.5, 7.5);
  floor.objects.push(o);
  for (const bad of [false, null, [], 'blue', { radius: 0 }, { bright: 25, radius: 20 }, { cone: 0 },
    { brightness: 201 }, { shadow: -3 }, { color: '#333' }, { color: '#000000" onfocus="x' },
    { direction: NaN }, { bounce: Infinity }, { sight: 'on' }, { playerExtinguish: 1 },
    JSON.parse('{"__proto__":{}}'), { secret: 'SECRET' }]) {
    o.light = bad;
    assert.equal(validLight(bad), false);
    assert.throws(() => checkInteriors(c), /light settings/);
  }
  o.light = { color:'#aa40ed', radius:40, bright:12, sight:false, playerExtinguish:true };
  assert.deepEqual(publicLight(o), { color:'#aa40ed', radius:40, bright:12 });
  floor.exploration = { mode:'individual', radius:8, movement:'free' };
  const visible = () => projectInterior(c, 'peak', 'hall', {characterId:'Scout'}).interiors[0].floors[0];
  checkInteriors(c);
  const projected = visible().objects.find(p => p.id === o.id);
  assert.deepEqual(projected.light, publicLight(o));
  assert.equal(projected.canExtinguish, true);
  assert.equal(isLightSource(projected), true);
  assert.equal(canExtinguish(projected), false);
  o.hidden = true;
  assert.doesNotMatch(JSON.stringify(visible()), /aa40ed|canExtinguish|playerExtinguish/);
  delete o.hidden;
  floor.layers = layersOf().map(l => ({...l, hidden:l.id === 'prop'}));
  assert.doesNotMatch(JSON.stringify(visible()), /aa40ed|canExtinguish/);
  floor.dark = 'yes';
  assert.throws(() => checkInteriors(c), /floor daylight/);
});

test('a rotated and mirrored cone, sight opt-out and automatic night switch constrain the same source', () => {
  const { c, plan, floor, roster } = exploreFixture();
  const lamp = { ...prop('chair', 7.5, 7.5), light:{ radius:30, cone:70, direction:180, nightOnly:true } };
  floor.objects.push(lamp);
  floor.exploration = { mode:'individual', radius:8, movement:'free', nightSight:true, remember:true };
  const sees = (x, y) => floorSight(plan, floor, roster, 'Scout', c.night).sees({x,y});
  assert.equal(sees(4.5, 7.5), false);
  assert.equal(lampPoints(lamp, catalog, false).length, 0);
  c.night = true;
  assert.ok(sees(4.5, 7.5));
  assert.equal(sees(7.5, 3.5), false);
  lamp.angle = 90;
  assert.ok(sees(7.5, 3.5));
  assert.equal(sees(4.5, 7.5), false);
  lamp.flip = true;
  assert.equal(sees(7.5, 3.5), false);
  assert.ok(reaches(lampPoints(lamp)[0], {x:7.5,y:11.5}));
  assert.ok(sees(7.5, 11.5));
  lamp.light.sight = false;
  assert.equal(sees(7.5, 11.5), false);
  assert.equal(lampPoints(lamp).length, 1);
  c.combat = { combatants:[{entryId:'Guide', concealed:true, maskToken:true}] };
  rememberExploration(c);
  assert.deepEqual(floor.exploration.memory.map(page => page.viewer), ['Scout']);
  const page = JSON.stringify(floor.exploration.memory[0]);
  lamp.light.sight = true;
  rememberExploration(c);
  assert.notEqual(JSON.stringify(floor.exploration.memory[0]), page);
});

test('a player may only extinguish a visible, nearby, explicitly permitted light. Approval repeats every check', () => {
  const { c, plan, floor, roster } = exploreFixture();
  const lamp = { ...prop('lantern', 7, 7.5), light:{playerExtinguish:true} };
  floor.objects.push(lamp);
  const req = { action:'extinguish', fromX:8.5, fromY:7.5, lightId:lamp.id };
  const act = (request = req, approving = false) =>
    attemptAction(plan, floor, roster, 'Scout', 'Scout-token', request, approving, c.night);
  assert.equal(act(), null);
  floor.exploration = {mode:'individual', radius:8, movement:'free', nightSight:true};
  assert.equal(act().find(o => o.id === lamp.id).unlit, true);
  assert.equal(lamp.unlit, undefined);
  for (const [key, value] of [['locked',true],['unlit',true],['hidden',true],['durability',{hp:0,max:1}]]) {
    lamp[key] = value;
    assert.equal(act(), null, key);
    delete lamp[key];
  }
  lamp.light.nightOnly = true;
  assert.equal(act(), null);
  c.night = true;
  floor.exploration.movement = 'ask';
  floor.objects = act();
  const token = floor.objects.find(o => o.entryId === 'Scout');
  assert.deepEqual(token.request, req);
  assert.equal(act(req, true), null, 'must use the actual stored request');
  checkInteriors(c);
  const approve = () => act(token.request, true);
  lamp.x = 2;
  assert.equal(approve(), null);
  lamp.x = 7;
  lamp.light.playerExtinguish = false;
  assert.equal(approve(), null);
  lamp.light.playerExtinguish = true;
  floor.objects.push(shape('wall', 7.75, 7.5, 3, .4, 90));
  assert.equal(approve(), null);
  floor.objects.pop();
  floor.exploration.cover = [[7,7,8]];
  assert.equal(approve(), null);
  delete floor.exploration.cover;
  floor.layers = layersOf().map(l => ({...l, locked:l.id === 'detail'}));
  assert.equal(approve(), null);
  delete floor.layers;
  const result = approve();
  assert.equal(result.find(o => o.id === lamp.id).unlit, true);
  assert.equal(result.find(o => o.id === token.id).request, undefined);
});

test('a wall-mounted fitting lights one room only and many openings still cut matching walls', () => {
  const { plan, floor, roster } = exploreFixture();
  const lamp = prop('chandelier', 10, 7.5);
  floor.objects.push(lamp);
  floor.exploration = { mode:'individual', radius:8, movement:'free', nightSight:true };
  const sees = () => floorSight(plan, floor, roster, 'Scout').sees({x:4.5,y:7.5});
  assert.equal(sees(), false);
  lamp.angle = 90;
  assert.equal(sees(), true);
  const walls = [];
  for (let i=0; i<80; i++) {
    walls.push(shape('wall', 2 + i * 5, 6, 8, .4, 90));
    walls.push(shape('door', 2 + i * 5, 6, 2, .4, 90, {doorState:'open'}));
  }
  assert.equal(barriers(walls, 'light').length, 160);
});
