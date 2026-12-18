import { id, clamp } from '../shared.mjs';
import { shape, prop, bounds, catalog, drawShape } from './model.mjs';
import { isGround } from './outdoors.mjs';
import { ellipse } from './terrain.mjs';
import { isRoofPiece, landing } from './construction.mjs';

export const constructionTools = {
  arc: ['Route','Curved wall'], tower: ['Circle','Round tower'], arch: ['DoorOpen','Archway'],
  spiral: ['Layers3','Spiral stairs'], bridge: ['Route','Bridge'], balcony: ['Layers','Balcony'],
  cliff: ['Mountain','Cliff'], roof: ['House','Walkable roof'],
};
export const conditions = {furnished:'Furnished',abandoned:'Abandoned',damaged:'Damaged',ruined:'Ruined'};
export const scatterSets = {
  grove:['Mixed woodland','tree','shrub','pine','stump'],
  thicket:['Underbrush','shrub','stump','mushrooms'],
  scree:['Rocks & rubble','boulder','rubble'],
  remains:['Bones & debris','bones','bone-pile','rubble'],
  crates:['Supplies','crate','barrel','sack','woodpile'],
};

// Keep curved geometry as ordinary editable sections, so ray casting, doors,
// fills, path finding and destructibility all use exactly the drawn outline.
export function curvedWall(a,b,reverse=false,round=false,style='stone') {
  const radius = Math.hypot(b.x-a.x,b.y-a.y)/2;
  if (radius < .5) return [];
  const cx=(a.x+b.x)/2, cy=(a.y+b.y)/2, turn=Math.atan2(a.y-cy,a.x-cx);
  const sweep = (reverse ? -1 : 1)*Math.PI*(round ? 2 : 1);
  const count = clamp(Math.ceil(radius*Math.PI/1.2),10,48)*(round?2:1);
  const group = id(), list=[];
  if (round) list.push(shape('floor',cx,cy,radius*2,radius*2,0,
    {name:'Tower floor',style,outline:ellipse(.5,.5,.5,.5),layer:'indoor',bundleId:group}));
  const point = t => ({x:cx+Math.cos(turn+t*sweep)*radius,y:cy+Math.sin(turn+t*sweep)*radius});
  for (let i=0;i<count;i++) {
    const p = point(i/count), q = point((i+1)/count);
    const wall = drawShape('wall',p,q,'stone');
    wall.w = Math.hypot(q.x-p.x,q.y-p.y);
    wall.bundleId = group;
    list.push(wall);
  }
  return list;
}
export function constructionStroke(key,a,b,plan,style,shift=false) {
  if (key === 'tower' || key === 'arc') {
    const dx=b.x-a.x,dy=b.y-a.y;
    const points = key === 'tower' ? (() => {
      const radius = Math.min(Math.abs(dx),Math.abs(dy))/2;
      const x = (a.x+b.x)/2, y = (a.y+b.y)/2;
      return [{x:x-radius,y},{x:x+radius,y}];
    })() : [a,b];
    const pieces = curvedWall(...points,shift,key === 'tower',style);
    return pieces.every(o => o.x >= 0 && o.y >= 0 && o.x <= plan.width && o.y <= plan.height) ? pieces : [];
  }
  const o = drawShape('floor',a,b,({bridge:'boardwalk',roof:'brick',balcony:style,cliff:'shale'})[key]);
  return [{...o,layer:'indoor',name:constructionTools[key][1],structure:key,elevation:key==='bridge'?5:10,
    ...(key === 'roof'?{walkable:true,autoHide:true}:{}),
    ...(key === 'cliff'?{cover:'half'}:{})}];
}
// Fit an opening to a wall's true tangent. Curved walls use fine segments
// whose angles cannot be reached through 15-degree keyboard rotation.
export function alignOpening(piece,objects) {
  let distance=.72, best=piece;
  for (const wall of objects) {
    if (wall.kind!=='wall' || wall.hidden || wall.durability?.hp===0 || (!wall.bundleId && !piece.arch)) continue;
    const angle=wall.angle*Math.PI/180, c=Math.cos(angle), s=Math.sin(angle);
    const dx=piece.x-wall.x, dy=piece.y-wall.y;
    const half=wall.w/2;
    const run=clamp(dx*c+dy*s,-half,half);
    const miss=Math.hypot(dx-run*c,dy-run*s);
    if (miss>=distance) continue;
    distance=miss;
    const mid=wall.w<piece.w?0:clamp(run,-half+piece.w/2,half-piece.w/2);
    best={...piece,x:wall.x+mid*c,y:wall.y+mid*s,angle:wall.angle};
  }
  return best;
}
export function makePrefab(items,name) {
  const copy = items.filter(o => !isGround(o) && o.kind !== 'token');
  if (!copy.length) throw Error('Select architecture, furniture or decor first.');
  const extent = copy.reduce((b,o) => {
    const [x,y,r,d] = bounds(o);
    return [Math.min(b[0],x),Math.min(b[1],y),Math.max(b[2],r),Math.max(b[3],d)];
  },[Infinity,Infinity,-Infinity,-Infinity]);
  const [x,y,r,d] = extent;
  if (r-x>512 || d-y>512) throw Error('The layout is larger than a 512-square map.');
  return {id:id(),name,w:r-x,h:d-y,objects:copy.map(({toFloor,layerId,destination,request,...o}) =>
    ({...structuredClone(o),id:id(),x:o.x-x,y:o.y-y,locked:false}))};
}
export function stampVariant(source,condition='furnished') {
  const stamp = structuredClone(source), groups=new Map(), objects=[];
  let structure=0, furniture=0;
  for (const o of stamp.objects) {
    o.id=id();
    if (o.bundleId) {
      if (!groups.has(o.bundleId)) groups.set(o.bundleId,id());
      o.bundleId=groups.get(o.bundleId);
    }
    if (condition !== 'furnished') {
      if (o.kind === 'token') continue;
      if (o.kind === 'prop') {
        o.unlit=true;
        if (!isRoofPiece(o) && !['stairs','spiral-stairs','portal','ladder','trapdoor'].includes(o.asset)) {
          furniture++;
          if (condition === 'abandoned' && furniture % 4 === 1) {
            objects.push(prop('web',o.x,o.y,45,.75));
            o.angle += 12;
          } else if (condition === 'ruined' && furniture % 3 || condition === 'damaged' && furniture % 4 === 1) {
            objects.push(prop('rubble',o.x,o.y,(furniture*37)%360,.75));
            continue;
          }
        }
      }
      if (condition !== 'abandoned' && (['room','wall','window','door'].includes(o.kind) || isRoofPiece(o))) {
        structure++;
        if (o.kind === 'door') o.doorState='broken';
        const ruined=condition==='ruined';
        o.durability={max:20,hp:ruined && (o.kind==='room'||isRoofPiece(o)||structure%3) ? 0 : ruined?4:10};
        if (o.kind==='room') {
          objects.push(prop('rubble',o.x-o.w*.3,o.y-o.h*.3,23,1));
          if (ruined) o.style='moss';
        }
      }
    }
    objects.push(o);
  }
  return {...stamp,objects,entries:condition==='furnished'?stamp.entries||[]:[]};
}
export function floorVariant(level,condition) {
  const sample = stampVariant({objects:level.objects.filter(o => o.kind !== 'token')},condition);
  return {id:id(),name:(level.name.slice(0,272)+' · '+conditions[condition]),objects:sample.objects.map(o => {
    delete o.toFloor;
    delete o.destination;
    return o;
  }),...(level.layers?{layers:structuredClone(level.layers)}:{})};
}

export function scatterBrush(point,settings,plan,objects,random=Math.random) {
  const {group,radius,density,scale} = settings, keys=scatterSets[group].slice(1);
  const area=objects.filter(o => !['room','floor','text'].includes(o.kind) &&
    Math.hypot(o.x-point.x,o.y-point.y) < radius+Math.hypot(o.w,o.h));
  const list=[];
  for(let i=0; i<density*6 && list.length<density; i++) {
    const angle=random()*2*Math.PI, d=Math.sqrt(random())*radius;
    const x=point.x+Math.cos(angle)*d, y=point.y+Math.sin(angle)*d;
    const key=keys[Math.floor(random()*keys.length)], base=catalog.get(key);
    const size=scale*(.65+random()*.65), r=Math.max(base.w,base.h)*size/2;
    if(x<r||y<r||x>plan.width-r||y>plan.height-r ||
      area.some(o => Math.hypot(o.x-x,o.y-y)<.74*(r+Math.min(o.w,o.h)/2))) continue;
    const o=prop(key,x,y,Math.round(random()*359),size);
    area.push(o);
    list.push(o);
  }
  return list;
}
export const customPiece = (art,p,angle=0) => {
  const terrain=art.kind==='terrain';
  return shape(terrain?'floor':'prop',p.x,p.y,art.w,art.h,angle,{artId:art.id,name:art.name,
    ...(terrain ? {style:'grass',layer:'terrain'} : {asset:'custom',
      ...(['decor','reveal'].includes(art.kind)?{layerId:'detail'}:{}),...(art.kind==='reveal'?{hidden:true}:{})})});
};

// A return route is created explicitly. Existing passage links cannot be silently replaced.
export function connectMaps(c,source,destination,returnLink) {
  const plan = c.interiors.find(p => p.id === source.bid);
  const floor = plan?.floors.find(f => f.id === source.fid);
  const o = floor?.objects.find(t => t.id === source.anchorId);
  const target = landing(c,{destination});
  if (!o || !target || target.level === floor) throw Error('Choose a different destination floor.');
  const {plan:to,level,anchor}=target;
  if (anchor.x<0 || anchor.y<0 || anchor.x>to.width || anchor.y>to.height)
    throw Error('Choose a landing inside the destination map.');
  if (returnLink && destination.anchorId && (anchor.toFloor || anchor.destination))
    throw Error('That arrival already leads elsewhere. Choose another anchor or turn off the return link.');
  if (returnLink) {
    let exit=anchor;
    if (!destination.anchorId) {
      exit=prop('portal',anchor.x,anchor.y);
      exit.name=('Return to '+plan.name).slice(0,300);
      level.objects.push(exit);
      destination={bid:to.id,fid:level.id,anchorId:exit.id};
    }
    exit.destination={...source};
  }
  delete o.toFloor;
  o.destination=destination;
  return target;
}
