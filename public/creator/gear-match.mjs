import {stock} from './armory-extras.mjs';

const aliases={
  'antitoxin':'Antitoxin (Vial)','iron bands of bilarro':'Iron Bands',
  'automatic rifle':'Rifle, Automatic','hunting rifle':'Rifle, Hunting','semiautomatic pistol':'Pistol, Automatic',
  'flask or tankard':'Flask','bronze horn of valhalla':'Horn of Valhalla (Bronze)','saddle pack':'Pack Saddle',
  'arrows':'Arrow (bow)','arrows bow':'Arrows','bolts':'Crossbow Bolt','crossbow bolts':'Bolts','blowgun needles':'Needles',
  'dice':'Dice Set','dragonchess':'Dragonchess Set','three dragon ante':'Three-Dragon Ante Set','playing cards':'Playing Card Set',
  'case map or scroll':'Map or Scroll Case','crossbow bolt case':'Case, Crossbow Bolt','map or scroll case':'Case, Map or Scroll',
  'mule':'Donkey (or Mule)','donkey or mule':'Mule','lamp oil flask':'Oil','oil flask':'Lamp Oil (flask)',
  'quiver of ehlonna':'Efficient Quiver','handy haversack':'Heward’s Handy Haversack','hewards handy haversack':'Handy Haversack',
  'daerns instant fortress':'Instant Fortress',
  'apparatus of kwalish':'Apparatus of the Crab','orb of dragonkind':'Dragon Orb','deck of many things':'Mysterious Deck',
  'nolzurs marvelous pigments':'Marvelous Pigments','dwarven plate armor':'Dwarven Plate',
  'iron spikes':'Spikes, Iron','spikes iron 10':'Spike, Iron','lantern bullseye':'Bullseye Lantern',
  'carrion crawler mucus':'Crawler Mucus','potion of healing greater':'Potion of Greater Healing',
  'potion of healing supreme':'Potion of Supreme Healing','potion of healing superior':'Potion of Superior Healing',
  'energy longbow':'Energy Bow (Longbow)','energy shortbow':'Energy Bow (Shortbow)',
  'basic poison':'Poison, Basic','poison basic vial':'Poison, Basic','tent two person':'Tent',
  'bolt case':'Case, Crossbow Bolt','dwarven half plate armor':'Dwarven Half Plate',
  'spell scroll 0 cantrip':'Spell Scroll (Cantrip)','thieves tools':'Thieves’ Tools',
};
const clean=s=>s.toLowerCase().replace(/['’]/g,'').replace(/(\d)(st|nd|rd|th)\b/g,'$1').replace(/[^a-z0-9+]+/g,' ').trim();
const canonical=name=>clean(name)
  .replace(/\b([1-9]) 000\b/g,'$1000')
  .replace(/\b(inhaled|ingested|injury|contact)$/,'')
  .replace(/\barmor of vulnerability (.*) (bludgeoning|piercing|slashing)$/,'$1 of vulnerability $2')
  .replace(/\barmor\b(?! of )/g,'')
  .replace(/^iron bands of (bilarro|binding)$/,'iron bands')
  .replace(/\b(ioun stone) of /,'$1 ')
  .replace(/\b(potion|belt) of (stone|frost|hill|cloud|storm|fire) giant strength/,'$1 of giant strength $2')
  .replace(/\bdragon scale mail (\w+)$/,'$1 dragon scale mail')
  .replace(/\b(sword) of (wounding|life stealing|sharpness) (.*)$/,'$3 of $2')
  .replace(/\b(dancing|vorpal) sword /,'$1 ').replace(/^vicious weapon /,'vicious ')
  .replace(/\bberserker axe /,'berserker ').replace(/^(mithral|adamantine) armor /,'$1 ')
  .replace(/\s+/g,' ').trim();
const words=name=>canonical(name).split(' ').sort().join(' ');
const keysFor=name=>[clean(name),canonical(name),words(name)].filter(Boolean);
let cache;
function comparison(){
  if(cache)return cache;
  cache=new Map();
  for(const [id,name,,year] of stock)for(const key of keysFor(name)) {
    if(!cache.has(key))cache.set(key,[]);
    const rows=cache.get(key);
    if(!rows.some(i=>i.id===id))rows.push({id,year,name});
  }
  return cache;
}
export function equipmentMatch(name,year) {
  const idx=comparison(),alias=aliases[clean(name)];
  const names=[name,...(typeof alias==='string'?[alias]:[])];
  const options=names.flatMap(n=>keysFor(n).flatMap(k=>idx.get(k)||[]));
  return options.find(row=>row.year===year)||options[0];
}
