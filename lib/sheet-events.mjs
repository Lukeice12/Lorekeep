import { check } from './input.mjs';
import { playerView, sheetFor } from './players.mjs';
import { activeActor } from '../public/adventure.mjs';

// The wire carries a single invalidation string. Reads still go through the
// normal DM / player projection and its assignment checks on every refresh.
export function sheetEvents(store) {
  const clients=new Set();
  function connect(res,seat,once=false) {
    check(clients.size<128,'Too many open character windows.',429);
    res.writeHead(200,{'Content-Type':once?'text/plain':'text/event-stream','X-Accel-Buffering':'no','Cache-Control':'no-store, no-transform'});
    if (once) res.flushHeaders();
    else res.write(': live\n\n');
    const client={res,seat,once};
    clients.add(client);
    res.once('close',()=>clients.delete(client));
  }
  const heartbeat=setInterval(()=>{
    for (const {res,once} of clients) {
      if (res.destroyed||res.writableEnded||res.writableNeedDrain) continue;
      if (once) res.end('idle');
      else res.write(': live\n\n');
    }
  },20000);
  heartbeat.unref();
  const off=store.onWrite?.((before,after)=>{
    if (!clients.size) return;
    const updated=new Map();
    for (const campaign of after) {
      const was=before.find(c=>c.id===campaign.id);
      if (!was) {updated.set(campaign.id,{campaign});continue;}
      const pcs=c=>c.entries.filter(e=>e.type==='character');
      const chars=pcs(campaign), old=new Map(pcs(was).map(e=>[e.id,e]));
      const changed=new Set();
      for (const e of chars) {
        const previous=old.get(e.id);
        old.delete(e.id);
        if (!previous || JSON.stringify(previous)!==JSON.stringify(e) ||
            JSON.stringify(activeActor(was.combat,e.id))!==JSON.stringify(activeActor(campaign.combat,e.id))) changed.add(e.id);
      }
      for (const id of old.keys()) changed.add(id);
      if (changed.size) updated.set(campaign.id,{was,campaign,changed});
    }
    for (const {res,seat,once} of clients) {
      if (res.destroyed || res.writableEnded || res.writableNeedDrain) continue;
      try {
        if (seat) {
          const {member,settings}=seat();
          const delta=updated.get(member.campaignId);
          if (!delta) continue;
          if (member.role!=='dm') {
            const {changed,campaign,was}=delta;
            if (member.role!=='player' || !changed?.has(member.characterId)) continue;
            // Keep DM-only notes, concealed actors and every other player's
            // changes invisible even through the timing of notifications.
            if (JSON.stringify(sheetFor(was,member))===JSON.stringify(sheetFor(campaign,member))) {
              const own=c=>{
                const view=playerView(c,member,settings);
                return JSON.stringify([view.combat?.own,view.resources]);
              };
              if (own(was)===own(campaign)) continue;
            }
          }
        } else if (!updated.size && before.length===after.length) continue;
        if (once) res.end('changed');
        else res.write('data: changed\n\n');
      } catch {res.end();}
    }
  });
  return {connect,close(){
    clearInterval(heartbeat);
    off?.();
    for (const {res} of clients) res.end();
    clients.clear();
  }};
}
