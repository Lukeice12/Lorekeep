import {check} from './input.mjs';
import {openProposals,isReview,reviewContext,reviewProposal} from './sheet-proposals.mjs';
import {validRecord,recordId} from '../public/creator/library-records.mjs';
import {indexLibrary} from '../public/creator/library-index.mjs';

// Shelves are off the hot path for map edits, guest polling and character
// sync. They live in this host’s SQLite database, outside exported campaigns.
// Ownership and campaign scope are resolved from a freshly authenticated seat.
export function openShelves(db){
  db.exec(`CREATE TABLE IF NOT EXISTS sheet_shelves (
    scope TEXT PRIMARY KEY, version INTEGER NOT NULL, payload TEXT NOT NULL CHECK(json_valid(payload))
  ) STRICT`);
  const read=db.prepare('SELECT version,payload FROM sheet_shelves WHERE scope=?');
  const create=db.prepare('INSERT OR IGNORE INTO sheet_shelves VALUES (?,1,?)');
  const update=db.prepare('UPDATE sheet_shelves SET payload=?, version=version+1 WHERE scope=? AND version=?');
  return {
    proposals:openProposals(db),
    read(scope){
      const row=read.get(scope);
      return row?{version:row.version,entries:JSON.parse(row.payload)}:{version:0,entries:[]};
    },
    save(scope,version,entries){
      const payload=JSON.stringify(entries);
      check(entries.length<=5000&&Buffer.byteLength(payload)<=3*1024*1024,'The library is full. Remove some saved entries first.');
      const result=version?update.run(payload,scope,version):create.run(scope,payload);
      check(result.changes===1,'The library changed. Refresh and try again.',409);
    }
  };
}
const versionMessage='The library changed in another window. Refresh and try again.';
const allowed=new Set(['action','campaignId','shared','version','entries','keys','inbox']);
// Only the first bookmark write needs the index. Keep its IDs, never the
// search records. Older shelves must remain readable and removable as-is.
let bookmarks;
const knownBookmark=link=>(bookmarks??=new Set(indexLibrary().keys())).has(link);
export function sheetLibrary(store,command,member){
  const guest=member!=null;
  check(!guest||['dm','player'].includes(member.role)&&typeof member.id==='string'&&member.id,'Player or DM access required.',403);
  const player=member?.role==='player';
  check(command&&Object.getPrototypeOf(command)===Object.prototype&&
    (isReview(command.action)||Object.keys(command).every(k=>allowed.has(k))&&(!('inbox' in command)||command.inbox===true)),
    'Choose a library action.');
  const id=guest?member.campaignId:command.campaignId;
  check(typeof id==='string'&&id&&(player?!Object.hasOwn(command,'campaignId'):command.campaignId===id),'Choose your campaign.',403);
  const campaign=store.read().campaigns.find(c=>c.id===id);
  check(campaign,'Campaign not found.',404);
  const own=JSON.stringify(guest?['seat',id,member.id]:['host']);
  const table=JSON.stringify(['table',id]);
  const {shelves}=store;
  if(isReview(command.action)){
    reviewProposal({shelves,command,campaign,member,own,table,knownBookmark});
  }else if(command.action!=='read'){
    check(['add','remove','replace'].includes(command.action)&&typeof command.shared==='boolean'&&
      Number.isSafeInteger(command.version)&&command.version>=0,'Choose personal or table storage.');
    check(!command.shared||!player,'Only a DM can publish to the table.',403);
    const scope=command.shared?table:own;
    const {entries,version}=shelves.read(scope);
    check(version===command.version,versionMessage,409);
    const byId=new Map(entries.map(v=>[recordId(v),v]));
    if(command.action==='add'){
      const rows=command.entries;
      check(Array.isArray(rows)&&rows.length>0&&rows.length<=5000&&rows.every(validRecord)&&!('keys' in command),
        'Only individual options and reusable rules can be stored in this library.');
      check(rows.every(row=>!row.link||knownBookmark(row.link)),'A bookmark is unavailable in this version of Lorekeep.');
      for(const row of rows)byId.set(recordId(row),row);
    }else if(command.action==='replace'){
      // Replacing a personal copy is atomic. Shared snapshots and characters
      // already using the previous version are never rewritten.
      check(!command.shared&&Array.isArray(command.keys)&&command.keys.length===1&&
        Array.isArray(command.entries)&&command.entries.length===1&&validRecord(command.entries[0])&&
        !command.entries[0].link,'Choose one personal rule to edit.');
      const [old]=command.keys,[record]=command.entries,id=recordId(record);
      check(typeof old==='string'&&byId.has(old)&&!byId.get(old).link,versionMessage,409);
      check(old===id||!byId.has(id),'That version is already in your saved library.',409);
      byId.delete(old);
      byId.set(id,record);
    }else{
      check(Array.isArray(command.keys)&&command.keys.length>0&&command.keys.length<=5000&&!('entries' in command)&&
        command.keys.every(k=>typeof k==='string'&&byId.has(k)),versionMessage,409);
      for(const k of command.keys)byId.delete(k);
    }
    shelves.save(scope,version,[...byId.values()]);
  }
  const result={mine:shelves.read(own),table:shelves.read(table),canShare:!player};
  if(command.inbox||isReview(command.action)){
    result.inbox={campaign:campaign.name,context:reviewContext(campaign,member),
      entries:shelves.proposals.list(id,player?member:null)};
    if(player)result.inbox.sender=member.name;
  }
  return result;
}
export const libraryLimit=3*1024*1024+16384;
