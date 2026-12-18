import {test} from 'node:test';
import assert from 'node:assert/strict';
import {blankDraft,addClass,selectSpecies,suggest,draftFrom} from '../public/creator/draft.mjs';
import {projectBuild} from '../public/creator/project.mjs';
import {detailError} from '../public/sheet-details.mjs';
import {customize} from '../lib/sheet-custom.mjs';
function build(name='Fighter',level=5){
  const b=blankDraft();b.name='Test hero';addClass(b,name,level);selectSpecies(b,'Human');suggest(b);b.items=[];b.coins={gp:2500};return b;
}
const current=s=>[s.ac,s.maxHp,s.passive,s.speed,s.scores?.join('/'),s.proficiency,s.details?.saves?.strength?.bonus||0,s.details?.spellAttack,s.details?.spellDc];
const toggle=(s,name,field='equipped')=>{
  const row=s.details.inventory.findIndex(i=>i.name===name);
  const old=s.details.inventory[row];
  const value={...old,[field]:!old[field]};
  const pin=value.equipped&&value.meta.kind==='weapon';
  customize(s,{action:'custom',list:'inventory',row,pin,value});
};
import {validEnchantment,enchantmentSummary} from '../public/enchantment.mjs';
import {validRecord,freshCopy} from '../public/creator/library-records.mjs';
import {validMeta} from '../public/sheet-links.mjs';
const effects={armor:2,hp:7,speed:5,initiative:2,checks:1,saves:2,spellAttack:1,spellDc:2,vision:90,fly:40,swim:35,climb:50,str:19,resist:'Fire',immune:'Cold'};
const charm=(enchant=effects,name='Lark Clasp')=>({name,list:'inventory',meta:{kind:'item',book:'Homebrew',canEquip:true,canAttune:true,magic:true,enchant}});
const give=(s,record=charm())=>{const {list,value,pin}=freshCopy(record,s);customize(s,{action:'custom',list,value,row:-1,pin});return s.details.inventory.at(-1)};


test('authored item effects require attunement, survive Manage and roll back on unequip',()=>{
  const sheet=projectBuild(build('Wizard')),base=current(sheet),item=give(sheet);
  assert.ok(validRecord(charm()));
  assert.match(enchantmentSummary(effects),/Fire resistance/);
  toggle(sheet,item.name);
  assert.deepEqual(current(sheet),base);
  toggle(sheet,item.name,'attuned');
  const bonus=current(sheet);
  assert.deepEqual(bonus.slice(0,3),[base[0]+2,base[1]+7,base[2]+1]);
  assert.deepEqual(bonus.slice(6),[base[6]+2,base[7]+1,base[8]+2]);
  assert.match(sheet.speed,/Fly 40 ft/);
  assert.equal(sheet.scores[0],19);
  assert.match(sheet.details.senses,/Darkvision 90/);
  assert.match(sheet.details.defenses,/Cold immunity/);
  assert.ok(!detailError(sheet.details));
  const reopened=projectBuild(draftFrom(sheet),sheet);
  assert.deepEqual(current(reopened),bonus);
  toggle(reopened,item.name);
  assert.deepEqual(current(reopened),base);
});
test('sheet and library reject invalid magic bonuses',()=>{
  for(const value of [{},{armor:6},{hp:-2},{resist:'Any'},{speed:1.2},{immune:'Moon'},{str:31},{constructor:1},{spellDc:'1'}]){
    assert.equal(validEnchantment(value),false);
    assert.ok(!validMeta(charm(value).meta));
    assert.ok(!validRecord(charm(value)));
  }
});
