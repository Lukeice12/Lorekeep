import { randomUUID, createHash } from 'node:crypto';
import { check } from './input.mjs';
import { itemLabel, editEconomy, accounts, account, packId, moveCoins, moveItem, logEntry, coins,
  MAX_COPPER, MAX_QUANTITY } from '../public/economy.mjs';
import { abilities, meetsAbility, sameScene, validateSharing } from '../public/table-share.mjs';

const key = (v) => typeof v === 'string' && /^[a-zA-Z0-9_][a-zA-Z0-9_.:-]{0,127}$/.test(v);
const text = (v, n) => typeof v === 'string' && v.length <= n;
const num = (v, n) => Number.isSafeInteger(v) && v >= 0 && v <= n;
const pc = (c, cid) => c.entries.find(e => e.id === cid && e.type === 'character');
const word = s => s.trim().toLowerCase();
const ensure = (c, key) => (c.sharing ??= {})[key] ??= [];
const stamp = item => createHash('sha256').update(JSON.stringify({...item, quantity:0})).digest('hex');
const newRow = () => ({ id: randomUUID(), at: Date.now() });
function removeFrom(list, id, member) {
  const pos = list.findIndex(row => row.id === id && (!member || row.memberId === member.id));
  check(pos !== -1, 'This entry is unavailable.', 403);
  list.splice(pos, 1);
}
function validate(c) {
  try { validateSharing(c); }
  catch(e) { check(false, e.message); }
}

export function receives(row, member, hero) {
  if (member.role === 'spectator') return false;
  switch (row.audience) {
    case 'party': return true;
    case 'member': return row.target === member.id;
    case 'character': return row.target === hero?.id;
    case 'language': return !!hero?.knownLanguages?.split(/[,;\n]/).some(s => word(s) === word(row.target));
    case 'background': return !!hero?.originStory && word(hero.originStory) === word(row.target);
    // Player-editable sheet updates cannot add a recipient to a prior grant.
    case 'ability': return row.qualified?.includes(hero?.id) && meetsAbility(hero,row.target,row.minimum);
    default: return false;
  }
}
export function playerSharing(c, member, scene) {
  if (member.role === 'spectator') return {handouts:[], messages:[], marks:[], trades:[]};
  const s = c.sharing || {}, hero = pc(c, member.characterId);
  return {
    handouts: (s.handouts || []).filter(r => receives(r,member,hero))
      .map(({id,at,title,body,image}) => ({id,at,title,body,image})),
    messages: (s.journal || []).map(({id,name,body,at,memberId}) => ({id,name,body,at,mine:memberId===member.id})),
    marks: (s.marks || []).filter(r => r.memberId === member.id && sameScene(r.scene,scene))
      .map(({id,x,y,body})=>({id,x,y,body})),
    trades: !hero ? [] : (s.trades || []).flatMap(r => {
      if (hero.id !== r.from && hero.id !== r.to) return [];
      const mine = hero.id === r.from, other = pc(c, mine ? r.to : r.from);
      const {id,at,status,label,quantity,pay,ask,want,wanted} = r;
      return [{id,at,status,label,quantity,pay,ask,want,wanted,mine,other:other?.visible ? other.name : 'Party member'}];
    }),
  };
}

// These actions may be initiated only on the local DM port.
export function hostSharing(c, command, members) {
  const { action, id } = command;
  if (action === 'handout') {
    const {title,body,image='',audience,target} = command;
    check(text(title,180) && text(body,12000) && text(target,250), 'Check the title, text and audience.');
    if (audience === 'member')
      check(members.some(m=>m.id===target && m.role==='player'), 'Choose a player.');
    if (audience === 'character') check(pc(c,target), 'Choose a character.');
    check(!image || (text(image,4200000) && image.startsWith('data:image/')), 'Choose an image up to 3 MiB.');
    const row={...newRow(),title:title.trim(),body:body.trim(),image,audience,target:target.trim()};
    if (audience==='ability') {
      check(abilities.includes(target) && num(command.minimum,99) && command.minimum>0,'Choose an ability and a minimum score from 1 to 99.');
      row.minimum=command.minimum;
      row.qualified=c.entries.filter(e=>meetsAbility(e,target,row.minimum)).map(e=>e.id);
      check(row.qualified.length,'No character meets that minimum score.');
      check(command.qualified===undefined || JSON.stringify(command.qualified)===JSON.stringify(row.qualified),
        'The eligible characters changed. Reopen this handout and review the recipients.',409);
    }
    ensure(c,'handouts').unshift(row);
  } else if (action === 'withdrawHandout') removeFrom(ensure(c,'handouts'),id);
  else if (action === 'moderate') removeFrom(ensure(c,'journal'),id);
  else if (action === 'identity') {
    const npc = c.entries.find(e=>e.id===id && e.type==='npc');
    const { unknownAs, firstImpression, introducedTo } = command;
    check(npc && text(unknownAs,250) && text(firstImpression,4000) && Array.isArray(introducedTo) &&
      introducedTo.every(cid=>pc(c,cid)), 'Check the alias, description and introductions.');
    Object.assign(npc,{ unknownAs: unknownAs.trim(), firstImpression:firstImpression.trim(), introducedTo:[...new Set(introducedTo)] });
  } else if (action === 'revealGoals') {
    const quest = c.entries.find(e=>e.id===id && e.type==='quest' && e.visible);
    check(quest && Array.isArray(command.goals) && command.goals.length===quest.objectives?.length &&
      quest.objectives.every((goal,i)=>goal.text===command.goals[i]?.text && typeof command.goals[i].revealed==='boolean'),
      'This shared quest changed. Reopen it before sharing goals.',409);
    quest.objectives.forEach((g,i)=>g.revealed=command.goals[i].revealed);
  } else check(false,'Choose an available action.');
  validate(c);
}

export function guestSharing(c, member, scene, command) {
  check(member.role === 'player', 'Player access required.',403);
  const { action, id, body } = command;
  if (action === 'note') {
    const rows = ensure(c,'journal');
    check(text(body,2000) && body.trim() && rows.length < 500,'Write up to 2,000 characters or clear old notes.');
    rows.unshift({...newRow(),name:member.name,memberId:member.id,body:body.trim()});
  } else if (action === 'removeNote') removeFrom(ensure(c,'journal'),id,member);
  else if (action === 'mark') {
    check(scene && sameScene(scene,command.scene), 'Reopen the current map.',409);
    const rows=ensure(c,'marks');
    check(text(body,300) && body.trim() && rows.filter(r=>r.memberId===member.id).length<150,
      'Write up to 300 characters or clear old pins.');
    rows.unshift({id:randomUUID(),memberId:member.id,scene:{...scene},x:command.x,y:command.y,body:body.trim()});
  } else if (action === 'removeMark') removeFrom(ensure(c,'marks'),id,member);
  else if (['offer','accept','decline','cancel'].includes(action)) {
    const hero=pc(c,member.characterId);
    check(hero && hero.id===command.characterId, 'Check your character assignment.',403);
    if (action==='offer') makeOffer(c,hero,command);
    else resolveOffer(c,hero,command);
  } else check(false,'Choose an available action.');
  validate(c);
}

function makeOffer(c,hero,input) {
  const {to,itemId='',quantity=0,pay=0,ask=0,want='',wanted=0} = input;
  check(hero.visible && to!==hero.id && pc(c,to)?.visible, 'Choose another shared character.');
  check(num(pay,MAX_COPPER) && num(ask,MAX_COPPER) && !(pay && ask) && num(quantity,MAX_QUANTITY) &&
    (quantity ? key(itemId) : itemId==='' && pay>0) && text(want,300) && num(wanted,MAX_QUANTITY) &&
    !!want.trim() === !!wanted, 'Choose a gift or an exchange in whole units.');
  const pack = accounts(c).find(a=>a.id===packId(hero.id));
  const item = itemId && pack.items.find(i=>i.id===itemId);
  check(pack.balance>=pay && (!itemId || item?.quantity>=quantity), 'Check your pack and balance.');
  const trades=ensure(c,'trades');
  check(trades.filter(r=>r.status==='Pending' && r.from===hero.id).length<12,'Resolve an open trade first.');
  if (trades.length>=500) {
    const i=trades.findLastIndex(r=>r.status!=='Pending');
    check(i>=0,'Resolve an open trade first.');
    trades.splice(i,1);
  }
  trades.unshift({...newRow(),from:hero.id,to,status:'Pending',itemId,quantity,pay,ask,want:want.trim(),wanted,
    label:item ? itemLabel(item) : '',itemStamp:item ? stamp(item) : ''});
}

function resolveOffer(c,hero,input) {
  const {action,id,returnId=''}=input;
  const r=c.sharing?.trades?.find(r=>r.id===id && r.status==='Pending');
  check(r && hero.id === (action==='cancel' ? r.from : r.to),'This trade is unavailable.',403);
  if (action!=='accept') {
    r.status=action==='cancel' ? 'Cancelled' : 'Declined';
    return;
  }
  check(hero.visible && pc(c,r.from)?.visible, 'Both characters must still be shared.');
  try {
    editEconomy(c,d=>{
      const a=account(d,packId(r.from)), b=account(d,packId(r.to));
      const give=a.items.find(i=>i.id===r.itemId), take=b.items.find(i=>i.id===returnId);
      check(!r.quantity || (give && stamp(give)===r.itemStamp && give.quantity>=r.quantity),
        'The offered item has changed. Request a fresh offer.');
      check(r.wanted ? take && word(itemLabel(take))===word(r.want) && take.quantity>=r.wanted : !returnId,
        'Choose a matching stack from your own pack.');
      if (r.pay) moveCoins(a,b,r.pay);
      if (r.ask) moveCoins(b,a,r.ask);
      if (r.quantity) moveItem(a,b,give,r.quantity);
      if (r.wanted) moveItem(b,a,take,r.wanted);
      const terms=(n,label,amount)=>[n && n+' × '+label,amount && coins(amount)].filter(Boolean).join(' + ') || 'gift';
      logEntry(d, 'Trade · '+a.name+' gave '+terms(r.quantity,r.label,r.pay)+' to '+b.name+' · '+terms(r.wanted,r.want,r.ask));
    });
  } catch(e) { check(false,e.message); }
  r.status='Accepted';
}
