import { test } from 'node:test';
import assert from 'node:assert/strict';
import { castDice, parseDice, d20 } from '../public/dice-model.mjs';
import { attackRolls, sheetThrow } from '../public/dice-tray.mjs';
import { appChange, releaseVersion } from '../desktop/ship.mjs';

test('Hit, save DC and fixed damage remain distinct on a private character sheet',()=>{
  const text=attackRolls({name:'<player>',attacks:[
    {name:'Lionheart*',hit:7,damage:'2d6+4',notes:'<&>'},
    {name:'Unarmed Strike',hit:7,damage:'5'},
    {name:'Radiance',dc:15,hit:null,damage:'1d8'}
  ]});
  assert.equal((text.match(/data-id="1d20\+7"/g)||[]).length,2);
  assert.match(text,/data-follow="2d6\+4"/);
  assert.match(text,/DC 15/);
  assert.doesNotMatch(text,/1d20\+15|<player>|<&>/);
  assert.equal(sheetThrow({dataset:{id:'1d20+7'}},{shiftKey:true}).mode,'advantage');
  assert.equal(sheetThrow({dataset:{id:'1d20+7'}},{altKey:true}).mode,'disadvantage');
  assert.equal(castDice(d20(7),'normal',()=>20).total,27);
  assert.equal(castDice(d20(-1),'normal',()=>2).total,1);
  assert.equal(castDice('2d6 + 4','normal',()=>3).total,10);
  assert.equal(castDice('5','normal',()=>assert.fail('fixed amounts do not roll')).total,5);
});

test('one d20 can keep higher or lower, applying the modifier once',()=>{
  for (const [mode,expected] of [['advantage',25],['disadvantage',8]]) {
    const dice=[1,18];
    const result=castDice('D20+7',mode,()=>dice.shift());
    assert.equal(result.total,expected);
    assert.deepEqual(result.values,[1,18]);
    assert.equal(result.natural,expected-7);
  }
  assert.equal(castDice('2d6','advantage',()=>4).mode,'normal');
  for(const expr of ['0d6','101d4','2d1','1d10001','1d6+Infinity','<script>','1d4-2-2'])
    assert.throws(()=>parseDice(expr));
});

test('only app changes trigger builds, versions advance numerically within installer limits',()=>{
  for(const path of ['public/app.mjs','lib/players.mjs','public/art/sea.png','server.mjs','desktop/Lorekeep.cs','seed.mjs'])
    assert(appChange([path]));
  assert(!appChange(['data/campaigns.sqlite','README.md','tests/rolls.test.mjs','dist/latest.txt']));
  assert.equal(releaseVersion('0.1.9','0.1.9'),'0.1.10');
  assert.equal(releaseVersion('0.1.65535','0.1.65535'),'0.2.0');
  assert.equal(releaseVersion('0.1.7','1.0.0'),'1.0.0');
  for (const invalid of ['0.1.8','0.1.09','256.0.0','1.1.65536','1.0.0-dev'])
    assert.throws(()=>releaseVersion('0.1.9',invalid));
});
