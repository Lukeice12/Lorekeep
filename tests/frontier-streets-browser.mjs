import assert from 'node:assert/strict';
import { workshopSession } from './workshop-session.mjs';
import { frontierCampaign } from '../public/frontier.mjs';
import { frontierBySlug } from '../public/frontier-sites.mjs';
import { makeFrontierSettlement } from '../public/interiors/frontier-settlements.mjs';

// Seed only a temporary workshop database. Use the same town guide, pointer
// coordinates and save path as a DM editing a live session.
const city = frontierBySlug.get('high-lariat');
await workshopSession('Frontier streets', (_, plan, campaign) => {
  Object.assign(campaign, frontierCampaign(), { interiors:[plan] });
  const place = campaign.entries.find(e => e.atlasKey === city.key);
  Object.assign(plan, makeFrontierSettlement(city, place.id));
}, async ({ p, q, plan, store, edit, read, point, shot, change }) => {
  const street = plan.floors[0];
  const saloon = street.objects.find(o => o.name === city.landmarks[1]);
  const station = street.objects.find(o => o.name === city.station);
  const current = () => q('#floor-id').inputValue();
  const streetPoint = async o => {
    await edit('extent');
    const b = await q('.stage canvas[tabindex]').boundingBox();
    const px = Math.min((b.width-56-34)/(plan.width+1.35), (b.height-80-130)/(plan.height+1.35));
    return point((o.x-plan.width/2)*px, (o.y-plan.height/2)*px);
  };
  const select = async roof => {
    await p.mouse.dblclick(...await streetPoint(roof));
    await p.waitForFunction(id => document.querySelector('#floor-id')?.value === id, roof.toFloor);
  };
  assert.equal(await current(), street.id);
  await shot('frontier-high-lariat');
  await select(saloon);
  await shot('frontier-red-spur');
  await edit('backTown');
  await select(station);
  await shot('frontier-station');
  await edit('backTown');
  await edit('townGuide');
  await q('#town-find').fill('Stagecoach Hotel');
  await edit('visit');
  const hotel = plan.floors.find(f => f.name === 'Stagecoach Hotel');
  assert.equal(await current(), hotel.id);
  await q('#floor-id').selectOption(hotel.objects.find(o => o.asset === 'stairs').toFloor);
  await shot('frontier-guest-rooms');
  await edit('backTown');
  await change(() => q('.stage [data-do=night]').click(), () => store.read().campaigns[0].night);
  await shot('frontier-high-lariat-night');

  // Rotate a real builder object, then verify both the changed angle
  // and the old station link survive a browser reload.
  const before = read();
  const centre = before.find(o => o.name === 'Town well');
  await p.mouse.click(...await streetPoint(centre));
  const turned = rows => rows.some(o => o.id === centre.id && o.angle !== centre.angle);
  await change(() => edit('turn'), turned);
  await p.reload();
  await q('.stage canvas[tabindex]').waitFor();
  assert(turned(read()));
  await select(station);
  assert.equal(await current(), station.toFloor);
  console.log('PASS Frontier building entry, street returns, night mode, guide, guest rooms and SQLite edit reload');
}, { width:1600, height:990 });
