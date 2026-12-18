import { connectRoof } from './large-towns.mjs';
import { propMetadata } from './props.mjs';
import { plans } from './realm-maps-rooms-plans.mjs';
import { wings } from './realm-maps-rooms-wings.mjs';
import { furnishHall } from './realm-maps-rooms-halls.mjs';

// Each step leads through the middle of a shared wall. A wing is drawn as if
// entered from the south and turned to face its actual entrance as a unit.
const directions = { N: [0,-1,0], E: [1,0,90], S: [0,1,180], W: [-1,0,-90] };
const bay=9;
function blueprint(w,h,style,layout) {
  const centre={x:0,y:0,w,h,style,angle:0};
  const rooms=new Map([['',centre]]), doors=[];
  const path=layout.split(' ');
  for(let i=0;i<path.length;i+=2){
    const address=path[i], kind=path[i+1];
    const parent=rooms.get(address.slice(0,-1));
    const [dx,dy,angle]=directions[address.at(-1)];
    const x=parent.x+dx*parent.w/2, y=parent.y+dy*parent.h/2;
    doors.push([x,y,dx?90:0,2]);
    rooms.set(address,{x:x+bay*dx/2,y:y+bay*dy/2,w:bay,h:bay,angle,kind,style:wings[kind][1]});
  }
  const front=rooms.get('S')||centre;
  return {rooms:[...rooms.values()],doors,porch:[front.x,front.y+front.h/2,0,2.4]};
}

// Only exposed wall sections get windows. A short room alongside a longer
// one can leave two stretches of exterior wall on the same side.
function windows(rooms,window) {
  for(const room of rooms)for(const [a,b] of Object.values(directions)){
    const x=room.x+a*room.w/2, y=room.y+b*room.h/2;
    const offset=room.kind?2.45:(a?room.h:room.w)*.29;
    for(const d of [-offset,offset]){
      const u=x+d*Math.abs(b), v=y+d*Math.abs(a);
      const covered=rooms.some(o=>o!==room&&Math.abs(u-o.x)<=o.w/2+Math.abs(b)*1.2&&
        Math.abs(v-o.y)<=o.h/2+Math.abs(a)*1.2);
      if(!covered)window(u,v,a?90:0,room.kind?1.6:2.35);
    }
  }
}

export function furnish(api,street,setting,culture,site,index) {
  const {roof,name,trade}=site;
  const [use,style,focus,layout,w,h]=plans[setting][index];
  const {rooms,doors,porch}=blueprint(w,h,style,layout);
  const x1=Math.min(...rooms.map(r=>r.x-r.w/2)), x2=Math.max(...rooms.map(r=>r.x+r.w/2));
  const y1=Math.min(...rooms.map(r=>r.y-r.h/2)), y2=Math.max(...rooms.map(r=>r.y+r.h/2));
  const cx=42-(x1+x2)/2, cy=32-(y1+y2)/2;
  const level=api.level(name);
  for(const room of rooms){
    const o=api.room(cx+room.x-room.w/2,cy+room.y-room.h/2,room.w,room.h,room.style);
    o.name=room.kind?wings[room.kind][0]:name;
  }
  const door=([x,y,a,size])=>api.door(cx+x,cy+y,a,size);
  const exit=door(porch);
  doors.forEach(door);
  windows(rooms,(x,y,a,size)=>api.window(cx+x,cy+y,a,size));
  const resolve=id=>id[0]==='@'?'realm-'+setting+'-'+id.slice(1):
    id[0]==='$'?'culture-'+culture+'-'+id.slice(1):
    id[0]==='%'?'trade-'+trade+'-'+id.slice(1):id;
  for(const room of rooms){
    const {x,y,angle,kind}=room;
    const cos=Math.round(Math.cos(angle*Math.PI/180)),sin=Math.round(Math.sin(angle*Math.PI/180));
    const put=(id,u,v,a=0,s=1)=>api.put(resolve(id),cx+x+u*cos-v*sin,cy+y+u*sin+v*cos,a+angle,s);
    const items=(...rows)=>rows.forEach(row=>put(...row));
    if(kind){
      // Separate the four furnished corners by one additional square of
      // clear aisle while keeping the tabletop items with their furniture.
      const gap=(bay-8)/2;
      for(const [id,u,v,a,s] of wings[kind][2])
        put(id,u+Math.sign(u)*gap,v+Math.sign(v)*gap,a,s);
    }else{
      const feature=(u,v,size,a=0)=>{
        const id=resolve(focus), meta=propMetadata.get(id);
        const object=put(id,u,v,a,Math.min(2.1,size/Math.max(meta.w,meta.h)));
        object.name=meta.name+' · '+name;
      };
      furnishHall(use,{put,items,feature,w,h,setting,trade});
    }
  }
  connectRoof(roof,street,{name,floors:[level]},'realm-quarter-'+setting,'Enter '+name+' from the street.');
  exit.name='Return to '+street.name;
}
