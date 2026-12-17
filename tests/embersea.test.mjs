import test from 'node:test';
import assert from 'node:assert/strict';
import {
  addEmbersea,
  emberseaCampaign,
  findEmbersea,
  gazetteer,
  milesBetween,
  playableMap,
  siteFor,
} from '../public/embersea.mjs';
import { templates } from '../public/interiors/model.mjs';
import { checkInteriors, projectInterior } from '../public/interiors/schema.mjs';
import { projectTable } from '../public/table.mjs';
import { makeSeed } from '../seed.mjs';
import { atlas, camera } from '../public/atlas.mjs';

test('The five provinces link every playable template to one of 60 real locations, without NPCs', () => {
  const c = emberseaCampaign();
  assert.equal(gazetteer.size, 60);
  assert.equal(c.entries.length, 60);
  assert.equal(new Set(c.entries.map((e) => e.id)).size, 60);
  assert.equal(new Set(c.entries.map((e) => e.x + ',' + e.y)).size, 60);
  assert.equal(new Set([...gazetteer.values()].map((s) => s.province)).size, 5);
  const keys = [];
  for (const e of c.entries) {
    const site = siteFor(e);
    assert(site && e.x > 0 && e.x < 100 && e.y > 0 && e.y < 100, e.name);
    assert.equal(e.type, 'location');
    assert.equal(e.visible, false);
    for (const m of site.maps) {
      keys.push(m.key);
      const plan = playableMap(c, e, m.key);
      assert.equal(plan.locationId, e.id);
      assert.equal(plan.floors.length, m.count);
      assert(
        plan.floors.every((f) => f.objects.every((o) => o.kind !== 'token')),
        m.name,
      );
      checkInteriors({ entries: c.entries, interiors: [plan] });
    }
  }
  assert.deepEqual(
    keys.sort(),
    templates
      .filter((m) => m[0] !== 'blank')
      .map((m) => m[0])
      .sort(),
  );
  assert.equal(c.interiors.length, 1, 'previews do not add maps');
  assert.throws(() => playableMap(c, c.entries[0], 'willowcross'));
});
test('Adding an atlas preserves the existing map, fresh links, local edits, and private boundaries', () => {
  const c = makeSeed(),
    old = structuredClone(c);
  const mapId = addEmbersea(c, '/art/embersea.png');
  assert.equal(c.map, old.map);
  assert.deepEqual(c.entries.slice(0, old.entries.length), old.entries);
  assert.equal(findEmbersea(c), mapId);
  assert.throws(() => addEmbersea(c, ''));
  const e = c.entries.find((e) => e.atlasKey === 'nine-wakes');
  const plan = playableMap(c, e, e.atlasKey);
  c.interiors.push(plan);
  plan.name = 'Edited tomb';
  assert.equal(playableMap(c, e, e.atlasKey), plan);
  const view = () => projectTable(c, mapId);
  assert(!JSON.stringify(view()).includes(e.name));
  e.visible = true;
  assert(!JSON.stringify(view()).includes(e.name), 'Legacy flags alone do not reveal a site');
  c.maps.at(-1).exploration = {
    aspect: 1.5,
    trail: [{ x: e.x, y: e.y, radius: 24, link: false }],
    known: [e.id],
    image: 'data:image/webp;base64,QQ==',
  };
  const published = view();
  assert(published.entries.some((a) => a.name === e.name && a.x === e.x));
  assert.doesNotMatch(
    JSON.stringify(published),
    /atlasKey|atlasTemplate|Edited tomb|Processional court|coffin gallery|Blackrook Penitentiary/i,
  );
  const ui = { player: true, mapId, cam: camera() };
  assert.doesNotMatch(atlas(c, ui), /journeyStop|siteScene|atlasCategory|Blackrook Penitentiary/);
  const floor = projectInterior(c, plan.id, plan.floors[0].id);
  assert.doesNotMatch(JSON.stringify(floor), /atlasTemplate|coffin gallery|The flooded nave|toFloor/);
});
test('Route distances use the aspect ratio of the 720 by 480 mile illustration', () => {
  const start = { x: 0, y: 0 };
  assert.equal(milesBetween(start, { x: 100, y: 0 }), 720);
  assert.equal(milesBetween(start, { x: 0, y: 100 }), 480);
  assert.equal(milesBetween(start, start), 0);
});
