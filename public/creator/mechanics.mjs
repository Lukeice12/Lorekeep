import {core,stats,boons,pointCost,skills,backgrounds,instruments,draconic,grantLists,lineages} from './catalog.mjs';
import {pick,many,activeSubclass,totalLevel,levelOf,step,chosenFeats,featsOf,learnedSkills,originChoices,slotsFor} from './choices.mjs';
import {gearIndex} from './gear.mjs';
import {spellIndex} from './spells.mjs';

export const statMod=n=>Math.floor((n-10)/2);
export const coinValues={pp:1000,gp:100,ep:50,sp:10,cp:1};
export const copper=coins=>Object.entries(coinValues).reduce((n,[k,v])=>n+v*(coins[k]||0),0);
export const costText=cp=>cp%100===0?cp/100+' GP':cp%10===0?cp/10+' SP':cp+' CP';
export const pointsUsed=b=>b.base.reduce((n,v)=>n+(pointCost[v-8]??999),0);
export function buy(coins,price) {
  if (price>copper(coins)) return false;
  // Pay from small denominations first. Only break a larger coin as needed.
  for (const [k,v] of Object.entries(coinValues).reverse()) {
    const spend=Math.min(coins[k]||0,Math.floor(price/v));
    if (spend) {coins[k]-=spend;price-=spend*v;}
  }
  if (price) {
    const [k,v]=Object.entries(coinValues).reverse().find(([k,v])=>coins[k]&&v>price);
    coins[k]--;
    let change=v-price;
    for (const [m,amt] of Object.entries(coinValues)) {
      if (change>=amt) coins[m]=(coins[m]||0)+Math.floor(change/amt);
      change%=amt;
    }
  }
  return true;
}
export function lookup(name,map) {
  if (!name) return;
  const exact=map.get(name);
  if (exact) return exact;
  const normalize=s=>s.replaceAll("'",'’').trim().toLowerCase();
  const key=normalize(name);
  for (const [k,v] of map) if (normalize(k)===key) return v;
}
export const itemRule=(item,sheet)=>lookup(sheet?.details?.inventory?.[item.from]?.meta?.base,gearIndex)||lookup(item.name,gearIndex);
export function newItem(name,quantity=1,equipped=false) {
  return {from:-1,name,quantity,equipped,attuned:false,notes:'',weight:null};
}
export function packContents(b,pack) {
  const alt={Instrument:pick(b,'Bard.instruments')||'Lute','Monk Tool':pick(b,'Monk.tool')||'Flute','Gaming Set':pick(b,'background.tool')||'Dice Set'};
  return pack.slice(1).map(text=>{
    const [,worn,n,name]=/^(\*)?(?:(\d+) )?(.+)$/.exec(text);
    return newItem(alt[name]||name,+n||1,!!worn);
  });
}
export function takePack(b,section,index) {
  const source=section==='class'?core[b.classes[0].name]:backgrounds[b.background];
  const field=section==='class'?'sourceClass':'sourceOrigin';
  if (!source||b[field]) return;
  const pack=index==='gold'?[source.gold??50]:source.packs[index];
  if (!pack) return;
  b.items.push(...packContents(b,pack));
  b.coins.gp=(b.coins.gp||0)+pack[0];
  b[field]=true;
}
export function scoreSummary(b) {
  const feats=featsOf(b);
  return stats.map((name,i)=>{
    const base=b.base[i],origin=b.origin[i];
    const capped=[];
    let natural=base+origin;
    for (const feat of feats) {
      const asi=feat.name==='Ability Score Improvement',boon=boons.includes(feat.name);
      if (!asi&&!boon&&feat.name!=='Grappler') continue;
      const cap=boon?30:20;
      for (const field of asi?['first','second']:['first']) if (pick(b,feat.key+'.'+field)===name) {
        if (natural<cap) natural++;
        else {capped.push({source:feat.c.name,level:feat.level,cap});break;}
      }
    }
    if ((levelOf(b,'Barbarian')===20&&[0,2].includes(i))||(levelOf(b,'Monk')===20&&[1,4].includes(i))) natural=Math.min(natural+4,25);
    const total=b.override[i]??(natural+b.adjust[i]);
    return {base,origin,earned:natural-base-origin,capped,adjust:b.adjust[i],override:b.override[i],total,mod:statMod(total)};
  });
}
export function hitPoints(b,con) {
  const rolls=[];
  for (const [index,c] of b.classes.entries()) {
    const die=core[c.name]?.die??8;
    for (let l=1;l<=c.level;l++) {
      const first=index===0&&l===1,key=c.name+'.'+l;
      const fixed=first?die:die/2+1;
      const face=!first&&b.settings.hp==='rolled'?(b.hitRolls[key]??fixed):fixed;
      rolls.push({name:c.name,key,level:l,die,first,fixed,face});
    }
  }
  const health=(pickFace,modifier=con)=>rolls.reduce((n,r)=>n+Math.max(1,pickFace(r)+modifier),0);
  const added=(b.species==='Dwarf'?rolls.length:0)+b.classes.reduce((n,c)=>n+(c.name==='Sorcerer'&&activeSubclass(c)?c.level:0),0);
  const raw=health(r=>r.face,0),earned=health(r=>r.face),other=b.hpBonus+added;
  return {rolls,raw,con:earned-raw,added,fixed:health(r=>r.fixed)+other,
    average:Math.floor(health(r=>r.first?r.die:(r.die+1)/2)+other),possible:health(r=>r.die)+other,
    normal:earned+other,max:b.hpOverride??Math.max(1,earned+other)};
}
export function proficiencies(b) {
  const names=new Set(),armor=new Set(),weapon=new Set(['Simple weapons']),langs=new Set(['Common',...many(b,'languages')]);
  const skillSet=new Set(learnedSkills(b)),expert=new Set(b.classes.flatMap(c=>c.expertise));
  const training={L:'Light armor',M:'Medium armor',H:'Heavy armor',S:'Shields'};
  for (const [i,c] of b.classes.entries()) {
    const n=c.name;
    const value=i?({Barbarian:'S',Fighter:'LMS',Bard:'L',Cleric:'LMS',Druid:'LS',Paladin:'LMS',Ranger:'LMS',Rogue:'L',Warlock:'L'})[n]:core[n]?.armor;
    for (const ch of value||'') armor.add(training[ch]);
    if (['Cleric','Druid'].includes(n)&&['Protector','Warden'].includes(pick(b,n+'.order'))) {
      armor.add(n==='Cleric'?'Heavy armor':'Medium armor');weapon.add('Martial weapons');
    }
    if (core[n]?.weapon==='martial') weapon.add('Martial weapons');
    if (!i&&n==='Rogue') weapon.add('Finesse and Light martial weapons');
    if (!i&&n==='Monk') {weapon.add('Light martial weapons');names.add(pick(b,'Monk.tool'));}
    if (n==='Druid') {if (!i) names.add('Herbalism Kit');langs.add('Druidic');}
    if (n==='Rogue') {names.add('Thieves’ Tools');langs.add('Thieves’ Cant');langs.add(pick(b,'Rogue.language'));}
    if (n==='Ranger'&&c.level>=2) for (const lang of many(b,'Ranger.languages')) langs.add(lang);
    if (n==='Bard') for (const x of many(b,'Bard.instruments')) names.add(x);
  }
  names.add(pick(b,'background.tool')||backgrounds[b.background]?.tool);
  for (const [key,feat] of originChoices(b)) if (feat==='Skilled') for (const n of many(b,key+'.skilled')) if (!skills.includes(n)) names.add(n);
  if (weapon.has('Martial weapons')) {weapon.delete('Light martial weapons');weapon.delete('Finesse and Light martial weapons');}
  const join=s=>[...s].filter(Boolean).join(', ');
  return {armor,weapon,skillSet,expert,training:join([...armor,...weapon,...names]),languages:join([...langs,b.languages])};
}

export function bonusSpells(b) {
  const rows=[];
  const grant=(source,stat,names,free=false,atWill=false)=>{
    for (const name of names||[]) {
      const s=spellIndex.get(name);
      if (s) rows.push({source,stat,name,free:!!s.level&&free,atWill:!!s.level&&atWill});
    }
  };
  for (const c of b.classes) {
    const n=c.name, stat=core[n]?.stat;
    if (activeSubclass(c)) {
      const table=grantLists[n==='Druid'?pick(b,'Druid.land'):n];
      for (const [l,names] of Object.entries(table||{})) if (c.level>=+l) grant(c.subclass,stat,names);
      if (n==='Bard'&&c.level>=6) grant('Magical Discoveries',stat,many(b,'Bard.discoveries'));
    }
    if (n==='Paladin') {
      if (c.level>=2) grant('Paladin’s Smite',stat,['Divine Smite'],true);
      if (c.level>=5) grant('Faithful Steed',stat,['Find Steed'],true);
    }
    if (c.level>=2&&['Ranger','Paladin'].includes(n)&&['Druidic Warrior','Blessed Warrior'].includes(pick(b,n+'.style')))
      grant(pick(b,n+'.style'),stat,many(b,n+'.cantrips'));
    if (n==='Ranger') grant('Favored Enemy',stat,['Hunter’s Mark']);
    if (n==='Druid') grant('Druidic',stat,['Speak with Animals']);
    if (n==='Bard'&&c.level===20) grant('Words of Creation',stat,['Power Word Heal','Power Word Kill']);
    if (n==='Cleric'&&c.level===20) grant('Greater Divine Intervention',stat,['Wish']);
    if (n==='Warlock') {
      for (let l=6;l<=9;l++) if (c.level>=l*2-1) grant('Mystic Arcanum',stat,many(b,'Warlock.arcanum'+l),true);
      for (const feature of many(b,'Warlock.invocations')) {
        const spell={'Armor of Shadows':'Mage Armor','Ascendant Step':'Levitate','Fiendish Vigor':'False Life','Gift of the Depths':'Water Breathing',
          'Mask of Many Faces':'Disguise Self','Master of Myriad Forms':'Alter Self','Misty Visions':'Silent Image','One with Shadows':'Invisibility',
          'Otherworldly Leap':'Jump','Pact of the Chain':'Find Familiar','Visions of Distant Realms':'Arcane Eye','Whispers of the Grave':'Speak with Dead'}[feature];
        if (spell) grant(feature,stat,[spell],feature==='Gift of the Depths',feature!=='Gift of the Depths');
        if (feature==='Pact of the Tome') grant(feature,stat,[...many(b,'Warlock.tome'),...many(b,'Warlock.rituals')]);
      }
    }
    if (n==='Wizard'&&c.level>=18) {
      grant('Spell Mastery',stat,[pick(b,'Wizard.mastery1'),pick(b,'Wizard.mastery2')],false,true);
      if (c.level===20) grant('Signature Spells',stat,many(b,'Wizard.signature'),true);
    }
  }
  for (const [prefix,name] of originChoices(b)) if (name==='Magic Initiate') {
    const stat=Math.max(3,stats.indexOf(pick(b,prefix+'.stat')));
    grant(name,stat,[...many(b,prefix+'.cantrips'),pick(b,prefix+'.spell')],true);
  }
  const level=totalLevel(b);
  if (['Tiefling','Elf'].includes(b.species)) {
    const key=b.species.toLowerCase(),name=pick(b,key+'.lineage'),stat=Math.max(3,stats.indexOf(pick(b,key+'.stat')));
    const names=(lineages[name]||[]).slice(0,level>=5?3:level>=3?2:1);
    if (name==='High Elf') names[0]=pick(b,'elf.cantrip')||'Prestidigitation';
    if (key==='tiefling') names.push('Thaumaturgy');
    grant(name||b.species,stat,names,true);
  }
  if (b.species==='Gnome') {
    const name=pick(b,'gnome.lineage'),stat=Math.max(3,stats.indexOf(pick(b,'gnome.stat')));
    if (name) grant(name,stat,name==='Forest Gnome'?['Minor Illusion','Speak with Animals']:['Mending','Prestidigitation'],true);
  }
  return rows;
}

export function derive(b,sheet={}) {
  const level=totalLevel(b),scoreRows=scoreSummary(b),scores=scoreRows.map(r=>r.total),mods=scoreRows.map(r=>r.mod);
  const [str,dex,con,,wis,cha]=mods;
  const feats=chosenFeats(b),pb=2+Math.floor((level-1)/4)+b.proficiencyBonus;
  const trained=proficiencies(b);
  const health=hitPoints(b,con);
  const worn=b.items.filter(i=>i.equipped&&i.quantity>0).map(i=>itemRule(i,sheet)).filter(Boolean);
  const armor=worn.find(g=>g.ac&&g.group!=='Shield'),shield=worn.some(g=>g.group==='Shield');
  const monk=levelOf(b,'Monk'),barb=levelOf(b,'Barbarian'),ranger=levelOf(b,'Ranger'),paladin=levelOf(b,'Paladin'),fighter=levelOf(b,'Fighter');
  const sorc=b.classes.find(c=>c.name==='Sorcerer'&&activeSubclass(c));
  const firstDefense=b.classes.find(c=>['Monk','Barbarian'].includes(c.name))?.name;
  let baseAC=10+dex;
  if (armor) baseAC=armor.ac+(armor.group==='Heavy Armor'?0:armor.group==='Medium Armor'?Math.min(dex,2):dex);
  else {
    if (firstDefense==='Barbarian') baseAC=Math.max(baseAC,10+dex+con);
    if (firstDefense==='Monk'&&!shield) baseAC=Math.max(baseAC,10+dex+wis);
    if (sorc) baseAC=Math.max(baseAC,10+dex+cha);
  }
  const armorTrained=armor&&trained.armor.has(armor.group.replace('Armor','armor'));
  const ac=baseAC+(shield?2:0)+(armorTrained&&feats.includes('Defense')?1:0)+b.acBonus;
  const weight=b.items.reduce((n,i)=>n+i.quantity*(i.weight??itemRule(i,sheet)?.weight??0),0)+
    (b.settings.ignoreCoins?0:Object.values(b.coins).reduce((s,n)=>s+n,0)/50);
  const carry=scores[0]*(b.species==='Goliath'?2:1);
  const penalty=b.settings.weight==='variant'?(weight>10*carry?20:weight>5*carry?10:0):0;
  let speed=b.species==='Goliath'||b.species==='Elf'&&pick(b,'elf.lineage')==='Wood Elf'?35:30;
  if (barb>=5&&armor?.group!=='Heavy Armor') speed+=10;
  if (ranger>=6&&armor?.group!=='Heavy Armor') speed+=10;
  if (monk&&!armor&&!shield) speed+=step(b.classes.find(c=>c.name==='Monk'),'movement');
  speed=Math.max(0,speed+b.speedBonus-penalty-(armor?.required>scores[0]&&b.settings.weight!=='variant'?10:0));
  const initiative=dex+b.initBonus+(feats.includes('Alert')?pb:levelOf(b,'Bard')>=2?Math.floor(pb/2):0);
  const ranks={};
  for (const key of skills) ranks[key]=trained.expert.has(key)?2:trained.skillSet.has(key)?1:levelOf(b,'Bard')>=2?0.5:0;
  const passive=10+wis+Math.floor(ranks.perception*pb)+b.passiveBonus;
  const primary=b.classes.filter(c=>core[c.name]?.stat!=null).sort((a,b)=>b.level-a.level)[0];
  const grants=bonusSpells(b);
  const spellStat=core[primary?.name]?.stat??grants[0]?.stat;
  const spellAttack=spellStat!=null?mods[spellStat]+pb+b.castBonus:undefined;
  const spellDc=spellStat!=null?8+mods[spellStat]+pb+b.dcBonus:undefined;
  const attackCount=fighter>=20?4:fighter>=11?3:[fighter,monk,paladin,ranger,barb].some(l=>l>=5)?2:
    many(b,'Warlock.invocations').includes('Devouring Blade')&&levelOf(b,'Warlock')>=12?3:
    many(b,'Warlock.invocations').includes('Thirsting Blade')&&levelOf(b,'Warlock')>=5?2:1;
  const resist=[],senses=[];
  const vision=['Dwarf','Orc'].includes(b.species)||b.species==='Elf'&&pick(b,'elf.lineage')==='Drow'?120:
    ['Dragonborn','Tiefling','Elf','Gnome'].includes(b.species)?60:0;
  if (vision) senses.push('Darkvision '+vision+' ft.');
  if (levelOf(b,'Ranger')>=18) senses.push('Blindsight 30 ft.');
  if (levelOf(b,'Warlock')>=2&&many(b,'Warlock.invocations').includes('Devil’s Sight')) senses.push('Devil’s Sight 120 ft.');
  if (b.species==='Dwarf') resist.push('Poison');
  if (b.species==='Dragonborn') resist.push(draconic[pick(b,'dragon.type')]);
  if (b.species==='Tiefling') resist.push(({Abyssal:'Poison',Chthonic:'Necrotic',Infernal:'Fire'})[pick(b,'tiefling.lineage')]);
  if (sorc?.level>=6) resist.push(pick(b,'Sorcerer.element'));
  if (b.classes.some(c=>c.name==='Druid'&&activeSubclass(c)&&c.level>=10)) resist.push(({Arid:'Fire',Polar:'Cold',Temperate:'Lightning',Tropical:'Poison'})[pick(b,'Druid.land')]);
  if (b.classes.some(c=>c.name==='Warlock'&&activeSubclass(c)&&c.level>=10)) resist.push(pick(b,'Warlock.resist'));
  return {level,scoreRows,scores,mods,pb,feats,trained,ranks,health,ac,speed,initiative,passive,worn,weight,capacity:carry*15,penalty,armor,armorTrained,shield,
    slots:slotsFor(b),attackCount,spellStat,spellAttack,spellDc,grants,
    defenses:[...new Set(resist.filter(Boolean))].map(s=>s+' resistance'),senses};
}
