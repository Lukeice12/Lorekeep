import assert from 'node:assert/strict';
import test from 'node:test';
import { guestModule } from '../lib/guest-assets.mjs';
import { validateLibrary } from '../lib/state.mjs';
import { createCampaign } from '../public/shared.mjs';
import { addFrontier, frontierCampaign } from '../public/frontier.mjs';
import { frontierSites } from '../public/frontier-sites.mjs';
import { frontierServices } from '../public/frontier-rails.mjs';
import { frontierConnections, frontierDetails, frontierDoors, frontierIndex } from '../public/frontier-guides.mjs';
import { playableMap, savedMap, siteFor } from '../public/embersea.mjs';
import { playerAtlas } from '../public/exploration.mjs';

for (const primary of [true, false]) {
  test('Settlement directory and actual railway calls on ' + (primary ? 'the main' : 'an attached') + ' atlas', () => {
    const c = primary ? frontierCampaign() : createCampaign('Test', 'Home');
    const mapId = primary ? 'main' : addFrontier(c);
    const points = c.entries.filter(e => e.mapId === mapId);
    assert.equal(points.length, frontierSites.length);
    for (const e of points) {
      const site = siteFor(e);
      assert(site.frontier);
      assert.equal(site.hub, site.kind === 'city');
      assert.equal(site.maps[0].category, site.hub ? 'Cities' : 'Towns');
      const rows = frontierIndex(c, e, site);
      assert.equal(rows('', '').length, 1);
      assert.equal(rows('Stations', '').length, site.station ? 1 : 0);
      assert.deepEqual(rows('Landmarks', '').map(r => r.door), site.landmarks);
      assert.equal(rows('Landmarks', '', true).length, 1, 'One stop per journey pin');
      for (const name of [site.station, ...site.landmarks].filter(Boolean))
        assert.equal(rows('', name.replaceAll('’', "'"))[0]?.door, name);
      const lines = frontierConnections(c, e, site);
      assert.deepEqual(lines.map(l => l.name), frontierServices(site.slug).map(l => l.name));
      assert.equal(!!lines.length, !!site.station);
      for (const line of lines) {
        assert.deepEqual(line.calls.map(s => siteFor(s.point).slug), line.stops);
        assert(line.calls.every(s => s.station && s.point.mapId === mapId));
        assert.equal(rows('Stations', line.name)[0]?.door, site.station);
      }
    }
    assert.deepEqual(playerAtlas(c, mapId).entries, []);
    assert.equal(c.interiors?.length || 0, 0, 'Browsing does not materialize any maps');
  });
}

test('Railway links follow edited pins and ignore removed and off-map destinations', () => {
  const c = createCampaign('Test', 'Home');
  const mapId = addFrontier(c);
  const e = c.entries.find(p => siteFor(p)?.station);
  const site = siteFor(e);
  const { point } = frontierConnections(c, e, site)[0].calls.find(s => s.point.id !== e.id);
  point.name = 'Ferry & <Junction>';
  const calls = () => frontierConnections(c, e, site).flatMap(l => l.calls.map(s => s.point));
  assert(calls().includes(point));
  point.mapId = 'main';
  assert(!calls().includes(point));
  point.mapId = mapId;
  delete point.x;
  assert(!calls().includes(point));
  point.x = 50;
  assert(calls().includes(point));
  c.entries = c.entries.filter(p => p !== point);
  assert(!calls().includes(point));
});

test('A saved settlement uses its own floor links and labels after editing', () => {
  const c = frontierCampaign();
  const e = c.entries.find(p => siteFor(p)?.station && siteFor(p).hub);
  e.name = 'Silver Spur';
  const site = siteFor(e);
  assert.throws(() => playableMap(c, e, 'unrelated'), /does not belong/);
  const plan = playableMap(c, e, e.atlasKey);
  assert.equal(plan.name, e.name);
  assert.equal(plan.atlasTemplate, e.atlasKey);
  assert.equal(plan.locationId, e.id);
  assert.deepEqual(frontierDoors(site, plan).map(d => d.key), [site.station, ...site.landmarks]);
  (c.interiors ??= []).push(plan);
  const door = plan.floors[0].objects.find(o => o.frontierDoor === site.station);
  const level = plan.floors.find(f => f.id === door.toFloor);
  door.name = 'Union & <Central>';
  level.name = 'Ticket office';
  plan.floors.reverse();
  validateLibrary([c]);
  assert.strictEqual(savedMap(c, e, site.key), plan);
  assert.strictEqual(playableMap(c, e, site.key), plan);
  const [station] = frontierDoors(site, plan);
  assert.strictEqual(station.floor, level);
  assert.equal(station.name, door.name);
  const html = frontierDetails(c, e, site, plan);
  assert.match(html, /Union &amp; &lt;Central&gt;/);
  assert(!html.includes(door.name));
  delete door.toFloor;
  assert(!frontierDoors(site, plan).some(d => d.station), 'A deleted connection must not open another room');
});

test('The guide, railway and settlement sources stay outside the player bundle', () => {
  for (const path of ['/frontier-guides.mjs', '/frontier-sites.mjs', '/frontier-rails.mjs',
    '/frontier-atlas.mjs', '/interiors/frontier-settlements.mjs', '/interiors/frontier-rooms.mjs'])
    assert.equal(guestModule(path), null, path);
});
