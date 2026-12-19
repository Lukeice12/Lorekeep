import test from 'node:test';
import assert from 'node:assert/strict';
import { guestModule } from '../lib/guest-assets.mjs';
import { westernArt } from '../public/interiors/art-western.mjs';
import { categories, lookupDecor } from '../public/interiors/decor-index.mjs';
import { decorCells, miniCells, pages } from '../public/interiors/decor-sheets.mjs';
import { props, propPaints, propSVG } from '../public/interiors/props.mjs';
import { prop, layerOf, canLink } from '../public/interiors/model.mjs';
import { isAddress } from '../public/interiors/player-layouts.mjs';
import { checkInteriors, projectInterior } from '../public/interiors/schema.mjs';
import { isRoofPiece, layerKey, layerRanks } from '../public/interiors/construction.mjs';

test('Furnish offers the frontier kit without bundling private town plans', () => {
  const category = 'Western frontier';
  assert.ok(categories.includes(category));
  const kit = lookupDecor(props, 'western', {}, category);
  assert.equal(kit.length, 19);
  assert.deepEqual(kit.map(p => p.id), westernArt.map(p => p.id));
  for (const {id, w, h} of kit) {
    const piece = prop(id, 4, 5);
    assert.deepEqual([piece.kind, piece.w, piece.h], ['prop', w, h]);
    assert.equal(piece.blocksMove, undefined, id);
    assert.equal(piece.blocksSight, undefined, id);
  }
  for (const suffix of ['', '-town', '-ranch', '-saloon']) {
    const path = '/interiors/art-western' + suffix + '.mjs';
    assert.equal(guestModule(path), path);
  }
  for (const [query, id] of [
    ['western water tower', 'west-water-tower'],
    ['frontier horse saddle', 'west-saddle-horse'],
    ['western bounty', 'west-wanted'],
    ['frontier lasso', 'west-hitching-rail'],
  ]) assert.ok(lookupDecor(props, query).some(p => p.id === id), query);
});

test('saved frontier artwork survives projection while hidden props and notes stay private', () => {
  const objects = westernArt.map(({id}, i) => ({
    ...prop(id, 6 + (i % 5) * 10, 6 + Math.floor(i / 5) * 10),
    note:'Private clue',
  }));
  objects[0].fabric = 'moss';
  objects.push({...prop('west-gold-pan', 46, 36), hidden:true});
  const level = {id:'street', name:'Street', objects};
  const plan = {id:'town', name:'Town', width:52, height:42, floors:[level]};
  const campaign = JSON.parse(JSON.stringify({entries:[], interiors:[plan]}));
  checkInteriors(campaign);
  const shared = projectInterior(campaign, plan.id, level.id).interiors[0].floors[0];
  assert.deepEqual(shared.objects.map(o => o.asset), westernArt.map(row => row.id));
  assert.equal(shared.objects[0].fabric, 'moss');
  assert.doesNotMatch(JSON.stringify(shared), /Private clue/);
});

test('frontier roofs link in both views and interchangeable signs fit over the fascia', () => {
  const shop = prop('roof-west-storefront', 8, 8);
  const rank = layerRanks();
  for (const roof of [shop, prop('roof-west-barn', 4, 5)]) {
    assert.equal(roof.structure, 'roof');
    assert.equal(roof.elevation, 10);
    assert.ok(canLink(roof));
    assert.ok(isAddress({...roof, toFloor:'inside'}));
  }
  for (const id of ['west-saloon-sign', 'west-bank-sign', 'west-sheriff-sign']) {
    const sign = prop(id, shop.x, shop.y + 1.25);
    assert.ok(sign.w <= 3.8 && sign.h <= 1.5);
    assert.equal(rank(sign), rank(shop));
    assert.ok(layerOf(sign) > layerOf(shop));
    assert.equal(layerKey({...sign, layerId:'walls'}), 'walls');
    assert.equal(layerKey({...sign, onSurface:true}), 'detail');
    assert.ok(!isRoofPiece(sign));
    assert.ok(!canLink(sign));
  }
  assert.ok(propPaints(shop.asset).fabric);
  assert.notEqual(propSVG(shop.asset), propSVG(shop.asset, false, {fabric:'moss'}));
});

test('ordinary furniture and details retain their original drawing layers', () => {
  for (const row of props) {
    if (row.buildKind || row.id.startsWith('west-') && row.id.endsWith('-sign')) continue;
    const piece = prop(row.id, 5, 5);
    assert.equal(layerKey(piece), isRoofPiece(piece) ? 'roofs' : row.layer, row.id);
  }
});

test('the frontier kit shares one compact sheet per zoom range and keeps vectors for close-ups', () => {
  const pack = new Set(), overview = new Set();
  for (const {id} of westernArt) {
    pack.add(decorCells[id][4]);
    overview.add(miniCells[id][4]);
    assert.doesNotMatch(propSVG(id), /<text|<image|href=|<foreignObject/i, id);
  }
  assert.equal(pack.size, 1);
  assert.equal(overview.size, 1);
  const [detail] = pack;
  assert.ok(!overview.has(detail));
  assert.ok(pages[detail].w * pages[detail].h * 4 < 2 * 1024 ** 2);
});
