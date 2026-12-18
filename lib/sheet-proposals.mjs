import {createHash,randomUUID} from 'node:crypto';
import {check} from './input.mjs';
import {recordId,validRecord} from '../public/creator/library-records.mjs';

// Proposals are single, immutable snapshots. Keep the sender ID entirely
// server-side, and never query another player's rows for a player's inbox.
export function openProposals(db){
  db.exec(`CREATE TABLE IF NOT EXISTS sheet_proposals (
    id TEXT PRIMARY KEY, campaign TEXT NOT NULL, sender TEXT NOT NULL, name TEXT NOT NULL,
    rule TEXT NOT NULL, payload TEXT NOT NULL CHECK(json_valid(payload)),
    UNIQUE(campaign,sender,rule)
  ) STRICT`);
  const inbox=db.prepare('SELECT id,name,payload FROM sheet_proposals WHERE campaign=? ORDER BY rowid DESC');
  const sent=db.prepare('SELECT id,name,payload FROM sheet_proposals WHERE campaign=? AND sender=? ORDER BY rowid DESC');
  const size=db.prepare(`SELECT count(*) AS total, count(*) FILTER (WHERE sender=?) AS mine,
    coalesce(sum(length(cast(payload AS BLOB))),0) AS bytes FROM sheet_proposals WHERE campaign=?`);
  const add=db.prepare('INSERT OR IGNORE INTO sheet_proposals VALUES (?,?,?,?,?,?)');
  const take=db.prepare('DELETE FROM sheet_proposals WHERE campaign=? AND id=? RETURNING payload');
  const cancel=db.prepare('DELETE FROM sheet_proposals WHERE campaign=? AND id=? AND sender=? RETURNING payload');
  return {
    list(campaign,player){
      const rows=player?sent.all(campaign,player.id):inbox.all(campaign);
      return rows.map(({id,name,payload})=>({id,name,entry:JSON.parse(payload)}));
    },
    put(campaign,player,entry){
      const {total,mine,bytes}=size.get(player.id,campaign);
      const payload=JSON.stringify(entry);
      check(mine<8,'You have eight pending proposals. Withdraw one or wait for a DM to review it.',409);
      check(total<64&&bytes+Buffer.byteLength(payload)<=1024*1024,'The campaign review queue is full. Ask a DM to review pending entries.',409);
      const result=add.run(randomUUID(),campaign,player.id,player.name,recordId(entry),payload);
      check(result.changes===1,'You already sent this entry for review.',409);
    },
    take(campaign,id,player){
      const row=player?cancel.get(campaign,id,player.id):take.get(campaign,id);
      check(row,'This proposal is no longer pending. Refresh to see the latest list.',409);
      return JSON.parse(row.payload);
    },
    // Lock before reading either shelf. A failed approval (including a
    // full or stale destination) leaves the proposal available for review.
    transaction(work){
      db.exec('BEGIN IMMEDIATE');
      try{work();db.exec('COMMIT');}
      catch(error){db.exec('ROLLBACK');throw error;}
    }
  };
}

// Pin the preview to the actor and campaign even if the browser switches
// seats in a different tab. Authentication and authorization remain separate.
export const reviewContext=(campaign,member)=>createHash('sha256')
  .update(JSON.stringify([campaign.id,campaign.name,member?.role,member?.id,member?.name])).digest('hex');
const actions={
  propose:['key','version'],withdraw:['proposal'],decline:['proposal'],approve:['proposal','version','shared']
};
export const isReview=action=>typeof action==='string'&&Object.hasOwn(actions,action);

export function reviewProposal({shelves,command,campaign,member,own,table,knownBookmark}){
  const {action,proposal,version,key,shared}=command;
  const player=member?.role==='player';
  check(player===(action==='propose'||action==='withdraw'),'Only a player can submit or withdraw. Only a DM can review.',403);
  const allowed=['action','campaignId','confirm',...actions[action]];
  check(Object.keys(command).every(k=>allowed.includes(k)),'Choose just one saved entry or proposal.');
  check(command.confirm===reviewContext(campaign,member),'Reopen the preview for this campaign and seat.',409);
  if(action==='propose'||action==='approve')
    check(Number.isSafeInteger(version)&&version>=0,'Choose a library version.');
  if(action!=='propose')check(typeof proposal==='string'&&proposal.length===36,'Choose one pending proposal.');
  if(action==='approve')check(typeof shared==='boolean','Choose Saved or Shared at table.');
  const available=entry=>validRecord(entry)&&(!entry.link||knownBookmark(entry.link));
  const queue=shelves.proposals;
  queue.transaction(()=>{
    if(action==='propose'){
      check(typeof key==='string'&&key&&key.length<=210&&typeof member.name==='string'&&member.name.length>0&&member.name.length<=100,
        'Choose one of your saved rules.');
      const saved=shelves.read(own);
      check(saved.version===version,'Your saved library changed. Review the current entry again.',409);
      const entry=saved.entries.find(v=>recordId(v)===key);
      check(entry&&available(entry),'Choose one available entry from your saved library.');
      return queue.put(campaign.id,member,entry);
    }
    const entry=queue.take(campaign.id,proposal,player?member:null);
    if(action!=='approve')return;
    check(available(entry),'This entry is unavailable in this version of Lorekeep.');
    const scope=shared?table:own;
    const destination=shelves.read(scope);
    check(destination.version===version,'The destination changed. Review this proposal again.',409);
    check(!destination.entries.some(v=>recordId(v)===recordId(entry)),'This entry is already there. Choose another destination or decline.',409);
    shelves.save(scope,version,[...destination.entries,entry]);
  });
}
