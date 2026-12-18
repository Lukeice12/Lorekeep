import {randomUUID} from 'node:crypto';
import {check,InputError} from './input.mjs';
import {sheetFor} from './players.mjs';
import {followSheet} from './sheet-combat.mjs';
import {activeActor} from '../public/adventure.mjs';
import {rememberProgress} from '../public/characters.mjs';
import {buildMark} from '../public/creator/draft.mjs';
import {projectBuild} from '../public/creator/project.mjs';
import {mark} from '../public/beyond-sync.mjs';
import {checkUpload} from './portraits.mjs';
import {readCharacterFile} from '../public/character-file.mjs';

// This path is synchronous from the last authentication check to the
// revision-checked write. The submitted draft contains no owner or DM fields.
export function saveBuild(store,state,command,member,settings) {
  const player=member?.role==='player';
  const importing=Object.hasOwn(command||{},'characterFile');
  const keys=['campaignId','characterId','expected',...(importing?['characterFile']:['draft','portrait'])];
  check(!member||player||member.role==='dm','Player or DM access required.',403);
  check(command&&Object.getPrototypeOf(command)===Object.prototype&&
    Object.keys(command).every(k=>keys.includes(k))&&
    typeof command.characterId==='string'&&typeof command.expected==='string','Choose a character and review your changes.');
  if(importing)check(!command.characterId,'A character file can only create a new character.',403);
  if (player) {
    check(!Object.hasOwn(command,'campaignId')&&(member.characterId||'')===command.characterId,'Use your assigned character.',403);
  } else check(typeof command.campaignId==='string'&&command.campaignId&&(!member||member.campaignId===command.campaignId),'Choose your campaign.',403);
  const index=state.campaigns.findIndex(c=>c.id===(player?member.campaignId:command.campaignId));
  check(index>=0,'Campaign not found.',404);
  const campaign=state.campaigns[index], key=command.characterId;
  if(importing&&player)check(!campaign.sharing?.seats?.find(s=>s.id===member.id)?.characterId,
    'Your player seat already has a character.',409);
  const entry=key?campaign.entries.find(e=>e.type==='character'&&e.id===key):null;
  check(!key||entry,'Character assignment changed. Reopen the sheet.',409);
  const source=entry?(player?sheetFor(campaign,member):entry):{};
  check(source&&command.expected===buildMark(source),'The character changed while Manage was open. Reopen it to review the latest choices.',409);
  if ('portrait' in command) {
    const p=command.portrait;
    check(p&&Object.getPrototypeOf(p)===Object.prototype&&Object.keys(p).length===2&&
      Object.hasOwn(p,'value')&&typeof p.expected==='string','Check your portrait.');
    check(p.expected===mark(source.sheetPortrait),'The portrait changed while Manage was open. Reopen to review.',409);
    if (p.value!==null) checkUpload(p.value);
  }
  let changes;
  try {changes=importing?readCharacterFile(command.characterFile):projectBuild(command.draft,source);}
  catch (e) {throw new InputError(e instanceof TypeError||e instanceof RangeError?'Check the character choices.':e.message);}
  if(importing&&changes.sheetPortrait)checkUpload(changes.sheetPortrait);
  const next=structuredClone(state),work=next.campaigns[index];
  const target=entry?work.entries[campaign.entries.indexOf(entry)]:{
    id:randomUUID(),type:'character',visible:false,player:player?member.name:'',summary:'',notes:'',secret:'',tags:[],
  };
  if (!entry) {
    target.resources=changes.maxHp==null?{}:{hp:changes.maxHp};
    work.entries.push(target);
  } else if (!activeActor(work.combat,target.id)&&target.resources?.hp!=null) {
    const current=target.resources.hp;
    // Keep damage taken when maximum HP changes. Never bring a downed
    // character back to life by editing their level.
    const delta=changes.maxHp-(target.maxHp??changes.maxHp);
    target.resources.hp=current===0?0:Math.min(changes.maxHp,Math.max(1,current+delta));
  }
  Object.assign(target,changes);
  if (command.portrait) {
    if (command.portrait.value===null) delete target.sheetPortrait;
    else target.sheetPortrait=command.portrait.value;
  }
  if (entry) {
    rememberProgress(target,entry);
    followSheet(campaign,work,entry,target,member,settings);
  }
  if (player) {
    const seat=work.sharing?.seats?.find(s=>s.id===member.id);
    if (seat) seat.characterId=target.id;
  }
  store.write(next);
  return {campaign:work,id:target.id};
}
