import { once } from 'node:events';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { openStore } from '../lib/state.mjs';
import { createCampaignServer } from '../server.mjs';
import { createCampaign } from '../public/shared.mjs';
import { makeAccount, makeItem, editEconomy, account, packId } from '../public/economy.mjs';

export const image='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAusB9Y9lVN4AAAAASUVORK5CYII=';
export const hall={type:'floor',bid:'inn',fid:'hall'};
export const loft={...hall,fid:'loft'};
export const display={scene:hall,combat:true,discord:''};
export function seedTable() {
  const c=createCampaign('East wind','Harbor');
  const entry=(id,name,type='character',extra={})=>({id,name,type,visible:true,notes:'GM ONLY',secret:'PRIVATE LORE',summary:'',tags:[],...extra});
  c.entries=[
    entry('a','Rowan','character',{knownLanguages:'Elvish, Dwarvish',originStory:'Sailor',
      maxHp:28,classLevel:'Bard 3',ac:14,resources:{hp:10,conditions:['Enchanted']},
      playbook:{spells:'PRIVATE FIRE',features:'Echo',supplies:'Three uses'}}),
    entry('b','Oren','character',{maxHp:20}),
    entry('c','Jules'),
    entry('secret-ruler','Secret Ruler','npc',{unknownAs:'Masked guest',firstImpression:'In grey',introducedTo:['a'],face:4,summary:'Secret description'}),
    entry('q','A letter','quest',{objectives:[{text:'Go to town',done:false,revealed:true},{text:'Private ending',done:false}]}),
  ];
  const obj=(id,kind,x,extra={})=>({id,kind,x,y:5.5,w:1,h:1,angle:0,...extra});
  const token=(id,x)=>obj('tok-'+id,'token',x,{entryId:id});
  const floor={id:'hall',name:'Hall',objects:[token('a',4.5),token('b',14.5),token('secret-ruler',5.5),
    obj('box','prop',5.5,{asset:'chest'}),obj('hidden','prop',6.5,{asset:'chest',hidden:true})],
    exploration:{mode:'open',movement:'free',radius:8}};
  c.interiors=[{id:'inn',name:'Inn',width:20,height:16,floors:[floor,
    {id:'loft',name:'High loft',objects:[token('b',7.5)],exploration:{mode:'open',movement:'free',radius:8}}]}];
  c.combat.combatants=[{id:'enemy',entryId:'secret-ruler',name:'PRIVATE ALIAS',hp:6,maxHp:12,ac:13,initiative:12,conditions:[]}];
  const anchor={open:true,planId:'inn',floorId:'hall'};
  editEconomy(c,d=>{
    d.economy.accounts.push(
      makeAccount('merchant','Public cart',{id:'cart',open:true}),
      makeAccount('merchant','Nearby counter',{id:'shop',...anchor,npcId:'secret-ruler'}),
      makeAccount('chest','Nearby box',{id:'crate',...anchor,propId:'box',balance:350}),
      makeAccount('chest','COVERED BOX',{id:'covered',...anchor,propId:'hidden',balance:500}));
    const a=account(d,packId('a')),b=account(d,packId('b'));
    a.balance=600;b.balance=200;
    a.items.push(makeItem('SECRET AMULET',30,2,'Magic',0,{id:'trinket',alias:'Bangle',secret:'SECRET CURSE'}));
    b.items.push(makeItem('Gem',5,1,'Treasure',0,{id:'gem'}));
  });
  return c;
}

export async function tableServer(assistant={ask(){throw Error('Unexpected assistant request in isolated test.');},close(){}}, quickTunnel, beyond) {
  const dir=await mkdtemp(join(tmpdir(),'lorekeep-table-expansion-'));
  const store=await openStore({file:join(dir,'table.sqlite'),seed:seedTable});
  const server=await createCampaignServer(store,undefined,assistant,{guestPort:0,quickTunnel,beyond});
  server.listen(0,'127.0.0.1');
  await once(server,'listening');
  const base='http://127.0.0.1:'+server.address().port;
  const campaignId=store.read().campaigns[0].id;
  async function send(origin,path,body,cookie,method=body?'POST':'GET',headers={}) {
    const res=await fetch(origin+path,{method,headers:{'Content-Type':'application/json',origin,
      ...(cookie?{cookie}:{}),...headers},body:body?JSON.stringify(body):undefined});
    const raw=await res.text();
    return {status:res.status,data:raw && res.headers.get('content-type')?.includes('json')?JSON.parse(raw):null,
      raw,tag:res.headers.get('etag'),cookie:res.headers.get('set-cookie')?.split(';')[0]};
  }
  const manage=(action,fields={})=>send(base,'/api/room',{action,campaignId,...fields});
  let origin;
  async function start(opts=display) {
    const opened=await manage('start',{address:'127.0.0.1',...opts});
    origin=opened.data.origin;
    return opened.data;
  }
  const guest=(...args)=>send(origin,...args);
  async function invite(name,characterId='',role='player') {
    const {data}=await manage('invite',{name,characterId,role});
    const seat=data.members.at(-1), url=origin+'/#join='+data.token;
    return {...seat,url,token:data.token};
  }
  async function joinSeat(s) {
    const {cookie}=await guest('/api/join',{token:s.token});
    return {...s,cookie};
  }
  async function close() {
    await new Promise(resolve=>server.close(resolve));
    store.close();
    await rm(dir,{recursive:true,force:true,maxRetries:3});
  }
  return {store,base,campaignId,send,manage,start,guest,invite,joinSeat,close};
}
