import { barriers, clearRay } from './explore.mjs';
import { isBroken, onPiece } from './construction.mjs';

const weights={'none':0,'half':.5,'three-quarters':.75,'total':1};
function weight(o) {
  if (Object.hasOwn(weights,o.cover)) return weights[o.cover];
  if (o.blocksSight) return 1;
  if (o.kind!=='prop') return 0;
  if (/cupboard|bookcase|bookshelf|wardrobe|boulder|pillar|statue|cabinet|tree/.test(o.asset)) return .75;
  if (/table|bench|desk|chest|barrel|crate|cart|^bar$|sofa|counter|barricade|fence|bed$/.test(o.asset)) return .5;
  return 0;
}
// Slab intersection with the oriented footprint of a prop. Test the open
// segment, so standing on a table doesn't give cover from that same table.
function crosses(o,from,to) {
  if (onPiece(o,from) || onPiece(o,to)) return false;
  const a=(o.angle||0)*Math.PI/180, c=Math.cos(a), s=Math.sin(a);
  const x=from.x-o.x, y=from.y-o.y, dx=to.x-from.x,dy=to.y-from.y;
  let lo=0, hi=1;
  for (const [pos,dir,r] of [[x*c+y*s,dx*c+dy*s,o.w/2],[y*c-x*s,dy*c-dx*s,o.h/2]]) {
    if (Math.abs(dir)<1e-8) {
      if (Math.abs(pos)>r) return false;
      continue;
    }
    const l=(-r-pos)/dir, h=(r-pos)/dir;
    lo=Math.max(lo,Math.min(l,h));
    hi=Math.min(hi,Math.max(l,h));
    if (hi<lo) return false;
  }
  return hi>0 && lo<1;
}
export function estimateCover(objects,from,to) {
  const relevant=objects.filter(o=>!isBroken(o) && o.kind!=='token');
  const walls=barriers(relevant.filter(o=>['wall','door','window','room'].includes(o.kind) && o.cover!=='none'));
  const props=relevant.filter(o=>!o.hidden && !['wall','door','window','room'].includes(o.kind) && weight(o)>0);
  let score=0, blocked=0;
  for(const [x,y] of [[0,0],[-1,-1],[-1,1],[1,-1],[1,1]]) {
    const point={x:to.x+x*(to.w||1)*.4, y:to.y+y*(to.h||1)*.4};
    let strength=clearRay(walls,from,point)?0:1;
    if (strength<1) for (const p of props) if (crosses(p,from,point)) strength=Math.max(strength,weight(p));
    if (strength===1) blocked++;
    score+=strength;
  }
  const cover=blocked===5?'total':score>=3.75?'three-quarters':score>=2?'half':'none';
  return {cover,blocked,bonus:{none:0,half:2,'three-quarters':5,total:null}[cover]};
}
