// Large individually painted maps can exceed the editor's normal Image cache.
// Pack visible variations into small cells, dropping the decoded SVG document
// once its pixels have been copied. Close views still use the original vectors.
import {propSVG} from './props.mjs';

const span=1024, budget=12*span*span, batchSize=12;
const active=new Map();
const stamp=o=>[o.asset,o.wear,o.finish,o.fabric].join(':');
function close(pack){
  pack.closed=true;
  if(pack.frame)cancelAnimationFrame(pack.frame);
  for(const canvas of pack.pages)canvas.width=0;
  pack.byKey.clear();pack.waiting.length=0;pack.pages.length=0;
}
export function clearPaintPages(){
  for(const p of active.values())close(p);
  active.clear();
}
function upload(pack,entry,img) {
  const size=pack.side, columns=span/size, slots=columns*columns;
  const n=entry.index, page=Math.floor(n/slots);
  if(!pack.pages[page]){
    const target=document.createElement('canvas');
    target.width=target.height=span;
    pack.pages[page]=target;
    target.addEventListener('contextlost',event=>event.preventDefault());
    target.addEventListener('contextrestored',()=>{
      if(pack.closed)return;
      for(const row of pack.byKey.values())if(row.canvas===target)row.canvas=null;
      pack.refresh();
    });
  }
  const canvas=pack.pages[page],g=canvas.getContext('2d');
  if(!g||g.isContextLost?.())return;
  const sx=n%columns*size,sy=Math.floor(n/columns)%columns*size;
  const factor=(size-2)/Math.max(img.naturalWidth,img.naturalHeight);
  const w=Math.max(1,Math.round(img.naturalWidth*factor)),h=Math.max(1,Math.round(img.naturalHeight*factor));
  g.clearRect(sx,sy,size,size);
  g.drawImage(img,sx+1,sy+1,w,h);
  Object.assign(entry,{canvas,sx:sx+1,sy:sy+1,w,h});
}

function loadNext(pack){
  if(pack.closed)return;
  while(pack.pending<batchSize&&pack.waiting.length){
    const row=pack.waiting.pop();
    if(row.loading||row.canvas||row.error||pack.byKey.get(row.key)!==row)continue;
    row.loading=true;pack.pending++;
    const img=new Image();
    img.onload=img.onerror=()=>{
      row.loading=false;pack.pending--;
      if(!pack.closed&&pack.byKey.get(row.key)===row){
        if(!img.naturalWidth)row.error=true;
        else upload(pack,row,img);
        pack.ready++;
      }
      // A stale load can also be the last in flight. Paint any valid
      // replacement pixels that arrived before that obsolete completion.
      if(!pack.closed&&pack.ready&&!pack.frame){
        const last=!pack.waiting.length&&!pack.pending;
        if(last||pack.ready>=Math.max(144,pack.byKey.size/3))
          pack.frame=requestAnimationFrame(()=>{
            pack.frame=null;pack.ready=0;
            if(!pack.closed)pack.refresh();
          });
      }
      img.onload=img.onerror=null;
      img.removeAttribute('src');
      loadNext(pack);
    };
    img.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(propSVG(row.asset,row.unlit,row));
  }
}

// Most maps have no custom raster work at all. A draw pass passes its ordinary
// sheet eligibility check to avoid baking a second copy of shared artwork.
export function paintPages(rows,owner,custom,refresh) {
  if(rows.length<=144)return;
  const wanted=new Map(),assignments=new Map();
  for(const o of rows){
    if(!o.asset)continue;
    const type=custom(o);
    if(type==null)continue;
    const key=(type?'off:':'on:')+stamp(o);
    if(!wanted.has(key))wanted.set(key,{asset:o.asset,wear:o.wear,finish:o.finish,fabric:o.fabric,unlit:type,key});
    assignments.set(o,key);
  }
  if(wanted.size<=144)return;
  // Even a full 512-square district cannot cause an unbounded allocation.
  const side=Math.max(8,Math.min(256,2**Math.floor(Math.log2(Math.sqrt(budget/wanted.size)))));
  let pack=active.get(owner);
  if(pack&&pack.side!==side){close(pack);active.delete(owner);pack=null}
  if(!pack){
    pack={side,pages:[],byKey:new Map(),waiting:[],free:[],next:0,pending:0,ready:0};
    if(active.size>=2){const [old,value]=active.entries().next().value;close(value);active.delete(old)}
  }
  active.delete(owner);active.set(owner,pack);
  pack.refresh=refresh;
  // Recycle cells that no longer appear in this viewport. Ignore stale loads
  // completed after their cell was reused on a pan, edit, undo or night change.
  for(const [key,row] of pack.byKey)if(!wanted.has(key)){
    pack.byKey.delete(key);
    pack.free.push(row.index);
  }
  pack.waiting.length=0;
  for(const [key,spec] of wanted){
    let row=pack.byKey.get(key);
    if(!row){
      row={...spec,index:pack.free.pop()??pack.next++};
      pack.byKey.set(key,row);
    }
    if(!row.loading&&!row.canvas&&!row.error)pack.waiting.push(row);
  }
  for(const [o,key] of assignments)assignments.set(o,pack.byKey.get(key));
  loadNext(pack);
  return assignments;
}
