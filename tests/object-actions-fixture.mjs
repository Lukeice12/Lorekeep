import {once} from 'node:events';
import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createCampaign} from '../public/shared.mjs';
import {prop,shape} from '../public/interiors/model.mjs';
import {createCampaignServer} from '../server.mjs';
import {openStore} from '../lib/state.mjs';

export const member={id:'seat',role:'player',name:'Player',characterId:'Ranger'};
export const scene={type:'floor',bid:'house',fid:'hall'};
export const book={kind:'read',approval:true,title:'The moon gate',text:'When the clock strikes twelve, seek the alder.'};
export const inspect={bid:'house',fid:'hall',tokenId:'ranger-token',
  request:{action:'inspect',fromX:6,fromY:7,objectId:'target'}};
export const submit=(info,more={})=>({...inspect,request:{...inspect.request,action:'interact',
  ticket:info.ticket,choice:info.choices[0],...more}});
export function fixture(interaction=book) {
  const c=createCampaign('Object actions','Harbor');
  const character=id=>({type:'character',id,name:id,visible:true,notes:'Private notes',secret:'Private sheet',
    summary:'Adventurer',tags:[],maxHp:20,resources:{hp:9}});
  const hero=character(member.characterId);
  c.entries=[hero,character('Bard')];
  const token=shape('token',6,7,1,1,0,{id:'ranger-token',entryId:member.characterId});
  const o={...prop('chair',7.5,7),id:'target',name:'Chair',note:'Private note',interaction:{...interaction}};
  const level={id:'hall',name:'Hall',exploration:{mode:'open',movement:'free',radius:8},
    objects:[shape('floor',7,7,14,14,0,{style:'stone',layer:'indoor'}),o,token,
      shape('token',8.5,10,1,1,0,{entryId:'Bard',id:'bard-token'})]};
  const plan={name:'House',id:'house',width:14,height:14,floors:[level,{name:'Attic',id:'attic',objects:[]}]};
  c.interiors=[plan];
  return {c,plan,level,hero,token,o};
}
export async function table(c) {
  const dir=await mkdtemp(join(tmpdir(),'lorekeep-object-actions-'));
  const store=await openStore({file:join(dir,'table.sqlite'),seed:()=>c});
  const server=await createCampaignServer(store,undefined,undefined,{guestPort:0});
  server.listen(0,'127.0.0.1');
  await once(server,'listening');
  const host='http://127.0.0.1:'+server.address().port;
  const call=async(base,url,payload,cookie)=>{
    const r=await fetch(base+url,{method:payload?'POST':'GET',
      headers:{origin:base,'Content-Type':'application/json',...(cookie?{cookie}:{})},
      body:payload?JSON.stringify(payload):undefined});
    return {status:r.status,data:await r.json(),cookie:r.headers.get('set-cookie')?.split(';')[0]};
  };
  const manage=(action,body={})=>call(host,'/api/room',{action,campaignId:c.id,...body});
  const start=()=>manage('start',{scene,combat:false,discord:'',address:'127.0.0.1'});
  const origin=(await start()).data.origin;
  const guest=(...args)=>call(origin,...args);
  const close=async()=>{
    await new Promise(resolve=>server.close(resolve));store.close();
    await rm(dir,{recursive:true,force:true,maxRetries:3});
  };
  return {close,store,host,origin,start,manage,guest,call};
}
