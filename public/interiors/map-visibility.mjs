import {layerHidden} from './construction.mjs';

function extent(o) {
  const radians=(o.angle||0)*Math.PI/180;
  const cos=Math.abs(Math.cos(radians)), sin=Math.abs(Math.sin(radians));
  const dx=(o.w*cos+o.h*sin)/2, dy=(o.h*cos+o.w*sin)/2;
  return [Math.floor(o.x-dx+1e-8),Math.floor(o.y-dy+1e-8),
    Math.ceil(o.x+dx-1e-8),Math.ceil(o.y+dy-1e-8)];
}

// Unlike an ordinary object, an image reveals *all* its pixels once sent.
// Remove every square touched by a secret room, even with exploration off.
export function artworkSight({width,height},level,sight) {
  const secret=level.objects.filter(o=>o.kind==='room' && (o.hidden || layerHidden(level,o)));
  if(!sight.runs && !secret.length) return {runs:null,contains:()=>true};
  const cells=new Uint8Array(width*height);
  if(!sight.runs) cells.fill(1);
  else for(const [y,a,b] of sight.runs) cells.fill(1,y*width+a,y*width+b);
  for(const room of secret) {
    const [l,t,r,b]=extent(room);
    if(r<=0 || l>=width) continue;
    for(let y=Math.max(0,t);y<Math.min(b,height);y++)
      cells.fill(0,y*width+Math.max(0,l),y*width+Math.min(width,r));
  }
  const runs=[];
  for(let y=0;y<height;y++) {
    let start=-1;
    for(let x=0;x<=width;x++) {
      if(x<width && cells[y*width+x]) {
        if(start<0) start=x;
      } else if(start>=0) {
        runs.push([y,start,x]);
        start=-1;
      }
    }
  }
  const contains=o=>{
    const [l,t,r,b]=extent(o);
    if(l<0 || r>width || t<0 || b>height) return false;
    for(let y=t;y<b;y++) if(cells.subarray(y*width+l,y*width+r).includes(0)) return false;
    return true;
  };
  return {runs,contains};
}

// The URL is a cache version, never an authorization token. The guest server
// recomputes the projection for the authenticated seat on every image request.
const originals=new WeakMap();
export const mapSource=record=>originals.get(record);
export function projectMapArt(art,plan,level,runs,seat) {
  const {width,height}=plan;
  const key=JSON.stringify([seat,plan.id,level.id,art.id,art.image,width,height,runs]);
  let a=2166136261,b=5381;
  for(let i=0;i<key.length;i++) {
    a=Math.imul(a^key.charCodeAt(i),16777619);
    b=Math.imul(b,33)^key.charCodeAt(i);
  }
  const hex=n=>(n>>>0).toString(16).padStart(8,'0');
  const record={id:art.id,image:'/api/table/battle-map/'+hex(a)+hex(b)+'.png'};
  // Neither JSON serialization nor structured cloning carries this data.
  originals.set(record,{image:art.image,width,height,runs});
  return record;
}

// Both rows are sorted, disjoint, half-open intervals in grid coordinates.
function intersect(a,b) {
  const shared=[];
  for(let i=0,j=0;i<a.length && j<b.length;) {
    const left=Math.max(a[i][0],b[j][0]), right=Math.min(a[i][1],b[j][1]);
    if(right>left) shared.push([left,right]);
    if(a[i][1]<=b[j][1]) i++; else j++;
  }
  return shared;
}

// Resizing the grid can leave a source pixel straddling several squares.
// Keep it only if *all* the rows it touches expose its entire width. Rounding
// each grid row separately would erase even fully visible boundary pixels.
export function eachVisibleRect({width,height,runs},w,h,visit) {
  if(runs===null) return visit(0,0,w,h);
  const rows=Array.from({length:height},()=>[]);
  for(const [y,l,r] of runs) rows[y].push([l,r]);
  for(let top=0;top<h;) {
    const first=Math.floor(top*height/h), end=Math.ceil((top+1)*height/h);
    // Group the interior of a grid row into one band for both canvas and PNG.
    const bottom=end===first+1 ? Math.floor(end*h/height) : top+1;
    let spans=rows[first];
    for(let y=first+1;y<end && spans.length;y++) spans=intersect(spans,rows[y]);
    for(const [l,r] of spans) {
      const x=Math.ceil(l*w/width), right=Math.floor(r*w/width);
      if(right>x) visit(x,top,right-x,bottom-top);
    }
    top=bottom;
  }
}
