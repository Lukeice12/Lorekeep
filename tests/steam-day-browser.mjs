// An unrevealed city with no party was drawing an opaque grey wash for the DM.
import assert from 'node:assert/strict';
import { workshopSession } from './workshop-session.mjs';
import { buildSteamMap } from '../public/steam-atlas.mjs';
import { projectInterior } from '../public/interiors/schema.mjs';

await workshopSession('White Clay Quay',(_floor,plan)=>{
  Object.assign(plan,buildSteamMap('holy-city',{id:'',name:'The Holy City',atlasKey:'steam-holy-city'}));
},async({p,q,store,plan,edit,shot})=>{
  const canvas=q('.stage canvas[tabindex]');
  async function brightness(){
    await p.waitForTimeout(140);
    return canvas.evaluate(el=>{
      const g=el.getContext('2d'), w=Math.floor(el.width*.53), h=Math.floor(el.height*.41);
      const {data}=g.getImageData((el.width-w)/2,(el.height-h)/2,w,h);
      let value=0;
      for(let i=0;i<data.length;i+=40)value+=data[i]*.21+data[i+1]*.72+data[i+2]*.07;
      return Math.round(value/Math.ceil(data.length/40));
    });
  }
  const guest=()=>{
    const c=store.read().campaigns[0], floor=projectInterior(c,plan.id,plan.floors[0].id).interiors[0].floors[0];
    assert.deepEqual(floor.sight,[]);
    assert(!floor.objects.length);
  };
  const submit=async()=>{
    await q('dialog button[type=submit]').click();
    await q('dialog[open]').waitFor({state:'hidden'});
  };
  const stop=q('[data-w=endFogPreview]');
  await canvas.waitFor();
  await p.waitForTimeout(720);
  const revision=store.revision();
  const day=await brightness();
  guest();
  assert(day>76,'daylight was unexpectedly dark '+day);
  await shot('steam-day-dm');
  await edit('explore');
  assert.equal(await q('[name=showFog]').isChecked(),false);
  await q('[name=showFog]').check();
  await submit();
  await stop.waitFor();
  const shade=await brightness();
  assert(shade<day*.69,'DM chose to preview fog');
  guest();
  await shot('steam-day-preview');
  assert.equal(store.revision(),revision,'Previewing fog must not save the floor.');
  await stop.click();
  await stop.waitFor({state:'detached'});
  assert(Math.abs(await brightness()-day)<5);
  assert.equal(store.revision(),revision,'Ending a preview must not change the table.');
  await edit('explore');
  await edit('paintFog','reveal');
  await stop.waitFor();
  assert((await brightness())<day*.69);
  await p.keyboard.press('Escape');
  await stop.waitFor({state:'detached'});
  assert(Math.abs(await brightness()-day)<5);
  await edit('explore');
  await q('[name=showFog]').check();
  await submit();
  await stop.waitFor();
  const street = await canvas.elementHandle();
  const shelf = await q('.shelf-scroll').elementHandle();
  const camera = el => Array.from(el.getContext('2d').getTransform().toFloat32Array());
  const streetView = await canvas.evaluate(camera);
  await q('#floor-id').selectOption({index:1});
  await stop.waitFor({state:'detached'});
  await q('[data-w=backTown]').waitFor();
  await canvas.evaluate(() => new Promise(resolve => requestAnimationFrame(() => resolve())));
  assert.notDeepEqual(await canvas.evaluate(camera),streetView);
  assert.equal(await q('#floor-id').inputValue(),plan.floors[1].id);
  assert.equal(await street.evaluate(el => el.isConnected),true,'Keep the map mounted when entering a building');
  await edit('backTown');
  assert(Math.abs(await brightness()-day)<5);
  assert.equal(await q('#floor-id').inputValue(),plan.floors[0].id);
  assert.equal(await shelf.evaluate(el => el.isConnected),true,'Stable decoration library on round trip');
  assert.deepEqual(await canvas.evaluate(camera),streetView);
  guest();
  assert.equal(store.revision(),revision,'Choosing a brush or preview must stay local.');
  await edit('explore');
  await q('[name=sightRadius]').fill('11');
  await q('[name=showFog]').check();
  await submit();
  await stop.waitFor();
  assert.equal(store.read().campaigns[0].interiors.find(m=>m.id===plan.id).floors[0].exploration.radius,11);
  assert.equal(store.revision(),revision+1,'A genuine sight rule change must be saved once.');
  await stop.click();
  guest();
  console.log('PASS Holy City in daylight, opt-in DM shading, temporary paint, floor reset and intact party fog',{day,shade});
},{width:1904,height:1000});
