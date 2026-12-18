import {blankDraft,addClass,selectSpecies,selectBackground,suggest} from '../public/creator/draft.mjs';
import {projectBuild} from '../public/creator/project.mjs';
import {entryFor,catalogItem} from '../public/creator/armory.mjs';
import {customize} from '../lib/sheet-custom.mjs';
import {image} from './table-fixture.mjs';

export function traveler(){
  const b=blankDraft();
  b.name='Marin';addClass(b,'Wizard',5);
  b.brews=[{brew:'Species',name:'Sea Folk',source:'Painted Sea',description:'Reef watchers.',
    parts:[{kind:'effect',level:1,what:'vision',value:60}],size:'Medium',speed:30}];
  selectSpecies(b,'Sea Folk');selectBackground(b,'Sage');suggest(b);
  b.story={notes:'My journal',appearance:'Salt-stained cloak',backstory:'Private history',allies:'Private friends'};
  b.enemies='Private enemies';b.organizations='Private guilds';
  b.items=['24-bag-of-holding','24-backpack'].map(id=>entryFor(catalogItem(id)));
  b.coins={gp:42,cp:2};
  const e=projectBuild(b);
  e.sheetPortrait=image;e.face=18;
  const [bag,pack]=e.details.inventory;
  pack.meta.container=bag.meta.ref;
  e.details.wallet={containers:true,ignoreWeight:false,bags:{[bag.meta.ref]:{gp:30}}};
  e.details.cosmetics={palette:2,frame:1,dice:4,backdrop:5};
  e.details.slots[1].used=2;
  e.details.conditions=['Poisoned'];
  e.details.hitDice='1/5 d6';
  e.details.companions=[{name:'Private companion',kind:'Wild Shape',active:'form',profileKey:'private-wolf',formMode:'beast'}];
  e.details.inspiration=true;
  e.playbook={spells:'Quick notes',features:'Private hints',supplies:''};
  customize(e,{list:'spellbook',row:-1,pin:true,value:{name:'Tidal spark',prepared:true,level:2,
    notes:'A typed spell.',meta:{kind:'spell',hit:6,damage:'3d8',range:'Touch',description:'User written effect.',activation:'action'}}});
  return e;
}
