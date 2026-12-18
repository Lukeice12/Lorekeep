// A portable character is a fresh sheet. Both sides validate the same narrow
// shape. No entry IDs, ownership, combat, sharing, sync or library records.
import {numeric} from './beyond-sync.mjs';
import {playerFace} from './faces.mjs';
import {detailError} from './sheet-details.mjs';
import {attackError} from './sheet-attacks.mjs';
import {identity,story} from './sheet-profile.mjs';
import {configError,savedBuild} from './creator/schema.mjs';
import {selectedBrews} from './creator/brew-rules.mjs';
import {hasCatalog} from './creator/armory.mjs';
import {hitPools,diceText} from './rest-rules.mjs';
import {h} from './shared.mjs';

// Below both host and hosted /api/sheet/build limits, including the envelope.
export const characterFileLimit=3*1024*1024;
const portraitLimit=2*1024*1024;
const tooLarge='Choose a Lorekeep character file up to 3 MB. Try exporting without the portrait.';
const invalid='Choose a valid Lorekeep character file.';
const pictureError='Choose a PNG, JPEG or WebP sheet portrait up to 2 MB, or omit the portrait.';
const format='lorekeep-character';
const texts=['name','classLevel','species','speed'];
const fields=[...texts,...Object.keys(numeric),'scores','face','attacks'];
const detailFields=[...Object.keys(identity),'appearance','senses','defenses','proficiencies','languages','hitDice',
  'saves','skills','inventory','spellbook','features','cosmetics','gearScores','rollSources','hitRecovery','pact',
  'origins','backgroundInfo','wallet','coins','slots','xp','spellAbility','spellDc','spellAttack','attacksPerAction'];
const detailKeys=notes=>notes?[...detailFields,...Object.keys(story)]:detailFields;
const quick=['spells','features','supplies'];
const pick=(v,keys)=>Object.fromEntries(keys.filter(k=>Object.hasOwn(v,k)&&v[k]!=null).map(k=>[k,v[k]]));
const allowed=(v,keys)=>!!v&&typeof v==='object'&&Object.getPrototypeOf(v)===Object.prototype&&Object.keys(v).every(k=>keys.includes(k));
function requireValue(ok,message=invalid){if(!ok)throw Error(message);}

function checkData(v,depth=0){
  requireValue(depth<20);
  if(v===null||typeof v==='string'||typeof v==='boolean'||Number.isFinite(v))return;
  requireValue(Array.isArray(v)||v&&typeof v==='object'&&Object.getPrototypeOf(v)===Object.prototype);
  const keys=Object.keys(v);
  requireValue(keys.length<=512);
  for(const key of keys){
    requireValue(!Object.hasOwn(Object.prototype,key)&&key!=='prototype');
    checkData(v[key],depth+1);
  }
}
function checkPortrait(value){
  const prefix=typeof value==='string'&&/^data:image\/(jpeg|png|webp);base64,/.exec(value);
  requireValue(prefix,pictureError);
  const data=value.slice(prefix[0].length);
  requireValue(data.length%4===0&&data.length*3/4-(data.endsWith('==')?2:data.endsWith('=')?1:0)<=portraitLimit&&
    !/[^a-zA-Z0-9+/=]/.test(data)&&!data.slice(0,-2).includes('=')&&!/=[^=]$/.test(data),pictureError);
  const head=atob(data.slice(0,24));
  requireValue(prefix[1]==='png'?head.startsWith('\x89PNG\r\n\x1a\n'):prefix[1]==='jpeg'?head.startsWith('\xff\xd8\xff'):
    head.startsWith('RIFF')&&head.slice(8,12)==='WEBP',pictureError);
}
function checkEquipment(items=[]){
  const containers=new Map(),refs=new Set();
  for(const {meta:m} of items){
    if(m?.catalog)requireValue(hasCatalog(m.catalog),'Check the equipment catalog references.');
    if(!m?.ref)continue;
    requireValue(!refs.has(m.ref),'Each item must have its own reference.');
    refs.add(m.ref);
    if(m.isContainer)containers.set(m.ref,m.container);
  }
  for(const {meta:m} of items){
    const seen=new Set();
    for(let ref=m?.container;ref;ref=containers.get(ref)){
      requireValue(containers.has(ref)&&!seen.has(ref),'Check for missing or circular equipment containers.');
      seen.add(ref);
    }
  }
}
function fresh(sheet){
  const d=sheet.details;
  if(d.hitDice){
    const pools=hitPools(sheet);
    if(pools.some(p=>p.left!==p.max))d.hitDice=diceText(pools.map(p=>({...p,left:p.max})));
  }
  for(const row of Object.values(d.slots||{}))if('used' in row)row.used=0;
  if(d.pact)d.pact.used=0;
  for(const f of d.features||[])if('uses' in f||f.meta?.restValue!=null)
    f.uses=f.meta?.restValue!=null?Math.max(0,(f.max||0)-f.meta.restValue):0;
  for(const rows of [d.features,d.inventory,d.spellbook,sheet.attacks])for(const {meta} of rows||[]){
    if(!meta)continue;
    if('chargesUsed' in meta)meta.chargesUsed=0;
    delete meta.storedSpells;
  }
  return sheet;
}
export function readCharacterFile(file){
  checkData(file);
  requireValue(new TextEncoder().encode(JSON.stringify(file)).length<=characterFileLimit,tooLarge);
  requireValue(allowed(file,['format','version','notes','character'])&&file.format===format&&typeof file.notes==='boolean');
  requireValue(file.version===1,'This version of the character file is not supported.');
  const c=file.character;
  requireValue(allowed(c,[...fields,'details','build','sheetPortrait',...(file.notes?['playbook']:[])])&&
    allowed(c.details,detailKeys(file.notes)));
  requireValue(texts.every(k=>!(k in c)||typeof c[k]==='string'&&c[k].length<=250&&!/[\x00-\x1f\x7f]/.test(c[k]))&&
    c.name?.trim(),'Check the name, class, species and speed.');
  requireValue(Object.entries(numeric).every(([k,[lo,hi]])=>!(k in c)||Number.isSafeInteger(c[k])&&c[k]>=lo&&c[k]<=hi)&&
    (!('scores' in c)||Array.isArray(c.scores)&&c.scores.length===6&&c.scores.every(n=>n===null||Number.isInteger(n)&&n>=1&&n<=99)),
    'Check the character stats and ability scores.');
  if('face' in c)requireValue(playerFace(c.face));
  if('sheetPortrait' in c)checkPortrait(c.sheetPortrait);
  if('playbook' in c)requireValue(allowed(c.playbook,quick)&&quick.every(k=>typeof c.playbook[k]==='string'&&c.playbook[k].length<=4000));
  const error=detailError(c.details)||('attacks' in c&&attackError(c.attacks))||('build' in c&&configError(c.build));
  requireValue(!error,error);
  checkEquipment(c.details.inventory);
  if(c.build){
    requireValue(file.notes||!c.build.enemies&&!c.build.organizations);
    requireValue(selectedBrews(c.build).length===(c.build.brews?.length||0),'Only selected homebrew belongs in a character file.');
  }
  // Also reset counters here in case a file was edited outside Lorekeep.
  return fresh(structuredClone(c));
}

export function makeCharacterFile(sheet,{notes=false,portrait=false}={}){
  const c=pick(sheet,fields);
  if(!playerFace(c.face))delete c.face;
  const details=sheet.details||{};
  c.details=pick(details,detailKeys(notes));
  if(details.restMax!=null)c.maxHp=details.restMax;
  if(sheet.build){
    c.build=savedBuild(sheet.build);
    if(!notes)c.build.organizations=c.build.enemies='';
  }
  if(notes&&sheet.playbook)c.playbook=Object.fromEntries(quick.map(k=>[k,sheet.playbook[k]??'']));
  if(portrait&&sheet.sheetPortrait)c.sheetPortrait=sheet.sheetPortrait;
  const file={format,version:1,notes,character:c};
  file.character=readCharacterFile(file);
  return file;
}

const asset=/^\/api\/assets\/[0-9a-f]{64}\.(?:png|jpg|webp)$/;
async function portraitData(value){
  if(!asset.test(value))return value;
  const response=await fetch(value,{mode:'same-origin',redirect:'error'});
  if(!response.ok)throw Error('Could not read the sheet portrait. Try exporting without it.');
  const blob=await response.blob();
  requireValue(blob.size<=portraitLimit,pictureError);
  return new Promise((resolve,reject)=>{
    const reader=new FileReader();
    reader.onload=()=>resolve(reader.result);
    reader.onerror=()=>reject(Error(pictureError));
    reader.readAsDataURL(blob);
  });
}
function download(file){
  const name=file.character.name.replace(/[<>:"/\\|?*]/g,'-').trim().slice(0,80).toWellFormed();
  const link=document.createElement('a');
  link.download='Lorekeep - '+name+'.lorekeep.json';
  link.href=URL.createObjectURL(new Blob([JSON.stringify(file)],{type:'application/json'}));
  document.body.append(link);
  link.click();
  link.remove();
  // WebView2 starts the download asynchronously.
  setTimeout(()=>URL.revokeObjectURL(link.href),30000);
}
export async function exportCharacterDialog({sheet,current}){
  const {panel}=await import('./hero-editor.mjs');
  if(!current())return;
  const win=panel('Export character',`<h3 style="overflow-wrap:anywhere">${h(sheet.name)}</h3>
    <p>Save a Lorekeep file on this PC. It includes the build, selected homebrew, stats, appearance, background, coins and all text on items, spells, attacks and features.</p>
    ${sheet.sheetPortrait?`<label class="hc-check"><input type="checkbox" name="picture" checked>Include my sheet portrait</label>`:''}
    <label class="hc-check"><input type="checkbox" name="notes">Include personal notes and backstory</label>
    <p>Selecting notes also includes personality, contacts, possessions and quick references. Anyone with the file can read what you include.</p>
    <p>DM notes, links, libraries, companions and combat state stay at this table.</p>`,'Download character');
  win.form.onsubmit=e=>{
    e.preventDefault();
    win.submit(async()=>{
      requireValue(current(),'Reopen this character to export it.');
      const notes=win.form.elements.notes.checked,portrait=!!win.form.elements.picture?.checked;
      const sheetPortrait=portrait?await portraitData(sheet.sheetPortrait):null;
      if(win.dialog.open&&current())download(makeCharacterFile({...sheet,sheetPortrait},{notes,portrait}));
    });
  };
}

function review(file){
  const c=file.character,d=c.details;
  const group=(title,body)=>`<details style="margin:10px 0"><summary style="color:var(--hc-action)">${h(title)}</summary>${body}</details>`;
  const describe=(title,rows)=>rows?.length?
    group(title+' ('+rows.length+')','<p>'+rows.map(r=>h(r.name)+(r.quantity!=null?' × '+r.quantity:'')).join(' · ')+'</p>'):'';
  const writing=file.notes?[...Object.keys(story).filter(k=>k!=='appearance').map(k=>d[k]||c.build?.[k]),...Object.values(c.playbook||{})].filter(Boolean):[];
  const scores=c.scores?.map((n,i)=>['STR','DEX','CON','INT','WIS','CHA'][i]+' '+(n??'–')).join(' · ');
  const coins=Object.entries(d.coins||{}).filter(([,n])=>n).map(([k,n])=>n+' '+k).join(' · ');
  const identity=[c.species,c.classLevel,d.background||c.build?.background].filter(Boolean).join(' · ');
  const stats=[c.maxHp&&c.maxHp+' HP',c.ac!=null?'AC '+c.ac:'',c.speed,coins].filter(Boolean).join(' · ');
  return `<h3>${h(c.name)}</h3>
    ${identity?'<p>'+h(identity)+'</p>':''}${stats?'<p>'+h(stats)+'</p>':''}
    ${scores?'<p>'+h(scores)+'</p>':''}
    <p>${c.build?'Editable build':'Quick sheet'} · ${file.notes?'Includes personal notes':'No personal notes'} · ${c.sheetPortrait?'Includes portrait':'No embedded portrait'}</p>
    ${writing.length?group('Read personal notes','<p style="white-space:pre-wrap">'+h(writing.join('\n\n'))+'</p>'):''}
    ${describe('Selected homebrew',c.build?.brews)}${describe('Equipment',d.inventory)}
    ${describe('Spells',d.spellbook)}${describe('Features',d.features)}${describe('Attacks',c.attacks)}
    <p>This creates a new character with fresh HP and counters. Existing characters stay unchanged. The table’s DMs can see the new sheet.</p>`;
}
export async function importCharacterDialog({player=false,campaignId,request,current,after}){
  const [{panel},{buildMark}]=await Promise.all([import('./hero-editor.mjs'),import('./creator/draft.mjs')]);
  if(!current())return;
  const win=panel('Import Lorekeep character',`<p>Choose a .lorekeep.json file up to 3 MB. Review it on this PC before sending the character to this table.</p>
    <label class="hc-upload">Choose character file<input type="file" name="character" accept=".json,application/json"></label>
    <div data-review aria-live="polite" style="overflow-wrap:anywhere"></div>`,'Create new character');
  const {form,dialog}=win,picker=form.elements.character,box=form.querySelector('[data-review]'),submit=form.querySelector('[type=submit]');
  submit.disabled=true;
  let ready,token=0;
  picker.onchange=async()=>{
    const choice=++token,file=picker.files[0];
    submit.disabled=true;ready=null;box.textContent='';win.report('');
    if(!file)return;
    try{
      requireValue(file.size<=characterFileLimit,tooLarge);
      let value;
      try{value=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(await file.arrayBuffer()));}
      catch{throw Error(invalid);}
      if(choice!==token||!dialog.open||!current())return;
      value.character=readCharacterFile(value);
      box.innerHTML=review(value);
      ready={file,value};
      submit.disabled=false;
    }catch(error){if(choice===token)win.report(error.message);}
  };
  form.onsubmit=e=>{
    e.preventDefault();
    if(!ready||submit.disabled||picker.files[0]!==ready.file)return;
    win.submit(async()=>{
      requireValue(current(),'Your table or character assignment changed. Reopen the sheet.');
      picker.disabled=submit.disabled=true;
      try{
        const result=await request('/api/sheet/build','POST',{...(player?{}:{campaignId}),characterId:'',
          expected:buildMark({}),characterFile:ready.value});
        ready=null;
        dialog.close();
        await after(result.id);
      }finally{if(dialog.open)picker.disabled=submit.disabled=false;}
    });
  };
}
