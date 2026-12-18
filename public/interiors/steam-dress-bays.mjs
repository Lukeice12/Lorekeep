// Furnished wall bays for oversized rooms inherited from civic plans.
// Plan pairs in local room coordinates, with open ends and a clear aisle.
// Each item still behaves like an ordinary, independently movable prop.
import { bounds, catalog, prop } from './model.mjs';
import { onPiece } from './construction.mjs';
import { guard, solid, localArt } from './steam-dress-kit.mjs';

const bays=[
  [/choir|orchestra|stalls|dress circle|spectators|auditorium/i,'city-entertainment-seats','city-entertainment-box'],
  [/pilgrim|chapel|shrine|veils|cloister/i,'city-religion-pew','city-religion-lectern'],
  [/assize|council/i,'city-financial-jury','city-financial-witness'],
  [/linen|changing|dressing|spa/i,'home-wardrobe-wealthy','home-dressing-table'],
  [/reception|triage|dispensary/i,'trade-potions-display','trade-alchemy-work'],
  [/ward|dormitory/i,'home-trundle','home-curtain'],
  [/kitchen/i,'home-range','home-open-pantry'],
  [/library|scriptorium|records|classrooms/i,'city-academia-library','city-academia-desks'],
  [/jewels|vault|treasury/i,'city-financial-vault','city-financial-coffer'],
  [/navigation|astronomy|stars?|solar|lunar/i,'city-academia-telescope','city-academia-orrery'],
  [/watch|remand|custody|sand ring/i,'city-military-weapon-rack','city-military-table'],
  [/exchange floor/i,'city-financial-desk','city-financial-exchange'],
  [/laboratory|glass chamber|glyph showroom/i,'trade-alchemy-work','city-academia-potions'],
  [/cargo|stores|fish exchange/i,'transit-cargo','transit-iron-box'],
  [/locksmith|workshop/i,'city-industrial-workbench','trade-blacksmith-display'],
  [/salon|chambers|family|landing|ballroom/i,'home-salon-booth','city-nobles-planter'],
  [/stakes|public tables/i,'home-poker','home-round-booth'],
];
const overlap=([a,b,c,d],[x,y,r,v],gap=0)=>x<c+gap&&r>a-gap&&y<d+gap&&v>b-gap;
function borderDecor(s,brief,r,large){
  const pair=bays.find(([re])=>re.test(r.name||''))?.slice(1);
  if(pair)return pair;
  if(brief.trade)return ['trade-'+brief.trade+'-display','trade-'+brief.trade+'-work'];
  if(['house','suite','loft','hotel'].includes(brief.type))return ['home-sofa-'+s.grade,'home-wardrobe-'+s.grade];
  if(brief.type==='ale'||brief.type==='gaming')return ['home-booth','home-beer-cellar'];
  if(brief.type==='court')return ['city-nobles-planter',localArt(s,'standard')];
  if(brief.type==='school')return ['city-academia-library','city-academia-desks'];
  if(brief.type==='crypt')return ['field-grave-slab','field-grave-coffin'];
  if(brief.type==='cells')return ['home-bunk','city-military-stocks'];
  return large?[brief.work||s.stock,brief.feature]:[brief.feature,s.fern];
}

export function furnishBays(f,s,brief,rooms,seed){
  for(const [index,r] of rooms.entries()){
    if(r.w<8||r.h<8||r.w*r.h<112||r.hidden)continue;
    const area=r.w*r.h;
    const goods=f.objects.filter(o=>o.kind==='prop'&&onPiece(r,o)&&solid(o));
    const density=goods.reduce((n,o)=>n+o.w*o.h,0)/area;
    if(density>.106)continue;
    const large=area>=330,deep=r.h>=r.w;
    const reach=deep?r.w:r.h,len=deep?r.h:r.w;
    const offset=r.angle*Math.PI/180;
    const cos=Math.cos(offset),sin=Math.sin(offset);
    const art=borderDecor(s,brief,r,large);
    const blocked=f.objects.filter(solid).map(o=>[bounds(o),guard(o)?1.2:.26]);
    const fits=at=>{
      const box=bounds(at);
      if(blocked.some(([other,gap])=>overlap(box,other,gap)))return false;
      const [x,y,a,b]=box;
      return onPiece(r,{x,y})&&onPiece(r,{x:a,y:b})&&onPiece(r,{x:a,y})&&onPiece(r,{x,y:b});
    };
    const bands=area>=525?3:large||area>=233&&density<.078?2:1;
    const base=seed+index;
    for(let i=0;i<bands;i++){
      const key=art[i%2];
      if(!key)continue;
      const m=catalog.get(key);
      const scale=Math.min(large?1.32:1.13,reach*.25/m.h,len*.3/m.w);
      const w=+(m.w*scale).toFixed(2),h=+(m.h*scale).toFixed(2);
      const sign=(base%2?1:-1)*(i%2===0?1:-1);
      const trials=[.72*sign,-.72*sign,.44*sign,-.44*sign,.87*sign,-.87*sign,0];
      let best=[];
      for(const inset of [large?1.9:1.25,.78,large?3.5:2.1]){
        for(const t of trials){
          const pair=[];
          for(const k of [-1,1]){
            const u=k*(reach/2-h/2-inset),v=t*(len/2-w/2-.84);
            const dx=deep?u:v,dy=deep?v:u;
            if(Math.abs(u)-h/2<1.38)continue;
            const x=+(r.x+dx*cos-dy*sin).toFixed(3);
            const y=+(r.y+dx*sin+dy*cos).toFixed(3);
            const at={x,y,w,h,angle:r.angle+(deep?k*90:k>0?180:0)};
            if(fits(at))pair.push(at);
          }
          if(pair.length>best.length)best=pair;
          if(best.length===2)break;
        }
        if(best.length===2)break;
      }
      for(const at of best){
        const o=Object.assign(prop(key,at.x,at.y),at);
        f.objects.push(o);
        blocked.push([bounds(o),.41]);
      }
    }
  }
}
