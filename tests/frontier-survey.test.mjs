import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { validateLibrary } from '../lib/state.mjs';
import { frontierCampaign, addFrontier } from '../public/frontier.mjs';
import { plate, surveyGeometry, territoryAt, landAt, validSurvey, handles } from '../public/frontier-boundaries.mjs';
import { politicalLayer } from '../public/heraldry.mjs';
import { playerAtlas } from '../public/exploration.mjs';
import { createCampaign } from '../public/shared.mjs';

test('Long Divide settlements, labels and coastlines line up with the terrain', () => {
  const c=frontierCampaign();
  const file=readFileSync(new URL('../public/art/frontier.png',import.meta.url));
  assert.deepEqual(plate, [file.readUInt32BE(16),file.readUInt32BE(20)]);
  const {records}=surveyGeometry();
  assert.equal(c.kingdoms.length,10);
  assert.deepEqual(c.kingdoms.map(k=>k.id),Object.keys(records));
  for (const k of c.kingdoms) {
    assert(k.sites.includes(k.capital));
    assert([5,6].includes(k.sites.length));
    for (const id of k.sites) {
      const e=c.entries.find(e=>e.id===id);
      assert.equal(territoryAt(records,[e.x*plate[0]/100,e.y*plate[1]/100]),k.id,e.name);
    }
    assert.equal(territoryAt(records,records[k.id].anchor),k.id);
  }
  assert.equal(c.entries.length,54);
  assert.deepEqual(c.interiors ?? [],[]);
  assert(handles.every(({point})=>landAt(point)));
  // Sample all land, not the underlying bounding rectangles over water.
  const west={}, east={};
  for (let y=2;y<plate[1];y+=7) for (let x=2;x<plate[0];x+=7) {
    const id=territoryAt(records,[x,y]);
    assert.notEqual(id,undefined,'Unassigned land at '+x+','+y);
    if (!id) continue;
    const tally=records[id].land==='west' ? west : east;
    tally[id]=(tally[id] || 0)+1;
    if (tally===west && y<285) assert.equal(id,'wintermark');
  }
  assert.equal(Object.keys(west).length,5);
  assert.equal(Object.keys(east).length,5);
  assert.equal(Math.max(...Object.values(west)),west.wintermark);
  assert.equal(Math.max(...Object.values(east)),east.rosemere);
  assert(new Set(Object.values(west)).size===5);
  assert(west.wintermark>west.larkwater*2);
  assert(east.rosemere<1.3*east.silverfell);
  // From the central island, the lake and then the mainland lie in every direction.
  for (let i=0;i<64;i++) {
    const [x,y]=records.rosemere.anchor, angle=Math.PI*i/32;
    const encountered=new Set();
    for(let d=0;d<600;d+=3) {
      const land=landAt([x+d*Math.cos(angle),y+d*Math.sin(angle)]);
      encountered.add(land);
      if (land==='east') break;
    }
    assert.deepEqual([...encountered], ['island','','east'], 'Lake crossing '+i);
  }
});

test('Moving a shared point updates all three neighbours and cannot fold, cross or leave land', () => {
  const change={'359-331':[371,341],rosemere:[1216,490]};
  assert(validSurvey(change));
  const {records}=surveyGeometry(change);
  for (const key of ['wintermark','palomera','blackpine'])
    assert(records[key].polygon.includes(change['359-331']));
  assert.deepEqual(records.rosemere.anchor,change.rosemere);
  for (const invalid of [null, [], {bad:[101,203]}, {wintermark:[0,0]}, {rosemere:[350,250]},
    {'359-331':[359,394]}, {'359-331':[338,355]}, {'359-331':[1251,451]}, {rosemere:[1,NaN]}, {rosemere:[1,2,3]}])
    assert.equal(validSurvey(invalid),false,JSON.stringify(invalid));
  const c=createCampaign('Atlas test','Home');
  addFrontier(c);
  c.maps[0].frontierSurvey=change;
  validateLibrary([c]);
  c.maps[0].frontierSurvey={'359-331':[359,394]};
  assert.throws(()=>validateLibrary([c]),/frontier boundaries/);
  delete c.maps[0].frontierSurvey;
  c.frontierSurvey=change;
  assert.throws(()=>validateLibrary([c]),/frontier boundaries/);
});

test('Renaming kingdoms changes the survey, but terrain replacement and player projection omit it', () => {
  const c=frontierCampaign();
  c.frontierSurvey={rosemere:[1216,490]};
  c.kingdoms[0].name='Snow & <ice>';
  const overlay=politicalLayer(c,'main',{political:true});
  assert.match(overlay,/Snow &amp; &lt;ice&gt;/);
  assert.doesNotMatch(overlay,/Snow & <ice>/);
  assert.equal(overlay.match(/class="frontier-name"/g).length,10);
  assert.equal(overlay.match(/class="royal-seal"/g).length,10);
  assert.doesNotMatch(JSON.stringify(playerAtlas(c,'main')),/Snow|frontier|rosemere|kingdoms/);
  c.customArtwork=true;
  assert.doesNotMatch(politicalLayer(c,'main',{political:true}),/frontier-|data-realm=/);
});
