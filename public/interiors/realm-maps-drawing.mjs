import { propMetadata } from './props.mjs';
import { randomFor } from './art-wild-ink.mjs';
import { furnish } from './realm-maps-rooms.mjs';
import { inContour } from './terrain.mjs';

export const W=84,H=64;
function corner(x,y,r,angle){
  const a=angle*Math.PI/180;
  return [x+r*Math.cos(a),y+r*Math.sin(a)];
}
function box(o) {
  const a=o.angle*Math.PI/180, c=Math.abs(Math.cos(a)),s=Math.abs(Math.sin(a));
  return [o.x,o.y,(o.w*c+o.h*s)/2,(o.h*c+o.w*s)/2];
}

export function quarter(settings,api) {
  const {setting,title,ground,paving,culture,plant,plan}=settings;
  const {level,surface,put,trail,oval,poly}=api, rng=randomFor(setting);
  const street=level(title), sites=[];
  const base=surface(0,0,W,H,ground);
  const ox=base.x-W/2,oy=base.y-H/2;
  const full=id=>id[0]==='@'?'realm-'+setting+'-'+id.slice(1):id[0]==='$'?'culture-'+culture+'-'+id.slice(1):id;
  function place(id,x,y,angle=0,s=1,name) {
    const o=put(full(id),x,y,angle,s);
    if(name)o.name=name;
    return o;
  }
  const items=(...rows)=>rows.forEach(row=>place(...row));
  const rect=(style,x,y,w,h,angle=0)=>surface(x-w/2,y-h/2,w,h,style,angle);
  const lane=(size,...points)=>trail(paving,size,points);
  const row=(id,x,y,count,dx,dy,s=1,a=0)=>{
    for(let i=0;i<count;i++)place(id,x+dx*i,y+dy*i,a,s);
  };
  const ring=(id,x,y,r,count,s=1,start=0)=>{
    for(let i=0;i<count;i++){
      const a=start+i*360/count;
      place(id,...corner(x,y,r,a),a+90,s);
    }
  };
  function span(id,x,y,w,h,a=0){
    return Object.assign(place(id,x,y,a),{w,h});
  }
  function lot(id,x,y,w,facing,name,trade,use='shop') {
    const meta=propMetadata.get(full(id));
    const s=w/meta.w,h=meta.h*s;
    const roof=place(id,x,y,facing,s,name);
    if(!name)return roof;
    const front=facing+90;
    const [u,v]=corner(x,y,h/2+1.12,front);
    const [p,q]=corner(u,v,Math.min(w*.31,2.85),facing);
    const [m,n]=corner(u,v,Math.min(w*.31,2.85),facing+180);
    rect(paving,u,v,w*.9,3.8,facing);
    place('trade-'+trade+'-sign',p,q,facing,1.08);
    place('@beacon',m,n,facing,.8);
    roof.note='The '+trade+' sign marks the door to '+name+'.';
    sites.push({roof,name,trade,use});
    return roof;
  }
  function plaza(x,y,r,material,id,name,s=1) {
    oval(paving,x,y,r,r);
    oval(material,x,y,r-.75,r-.75);
    place('@roundel',x,y,0,r*.39);
    if(id)place(id,x,y,0,s,name);
  }
  function stalls(x,y,dx,dy,goods,a=0){
    for(const [i,t] of goods.entries()){
      const u=x+dx*i,v=y+dy*i;
      place('market-stall',u,v,a,1.3);
      place('trade-'+t+'-wares',...corner(u,v,.33,a+90),a,1.34);
      place('trade-'+t+'-sign',...corner(u,v,1.65,a+180),a,.87);
    }
  }
  function route(from,to,step=5){
    const l=Math.hypot(to[0]-from[0],to[1]-from[1]),a=Math.atan2(to[1]-from[1],to[0]-from[0])*180/Math.PI;
    const count=Math.max(1,Math.round(l/step));
    return Array.from({length:count},(_,i)=>[...corner(...from,(i+.5)*l/count,a),a]);
  }
  function fence(id,from,to,step=4){
    const points=route(from,to,step);
    const len=Math.hypot(to[0]-from[0],to[1]-from[1])/points.length;
    for(const [x,y,a] of points)place(id,x,y,a,len/propMetadata.get(full(id)).w);
  }
  function avenue(id,from,to,spacing=8,s=1) {
    for(const [x,y,a] of route(from,to,spacing))place(id,x,y,a,s);
  }
  function bed(x,y,w,h,flower,style='meadow'){
    rect(style,x,y,w,h);
    const count=Math.max(2,Math.floor(w*h/5));
    for(let i=0;i<count;i++)place(flower,x+(rng()-.5)*(w-2),y+(rng()-.5)*(h-2),rng()*360,.75+rng()*.4);
  }
  function terrace(x,y,a=0){
    place('$table',x,y,a,1.12);
    for(const dir of [a,a+180]){
      place('$bench',...corner(x,y,1.72,dir+90),a,1.05);
      place('$vessel',...corner(x,y,1.04,dir),a);
    }
    place('$lantern',x,y,a,.88);
  }
  plan({place,items,rect,oval,poly,trail,lane,row,ring,span,lot,plaza,stalls,fence,avenue,bed,terrace});

  // Keep the ground dressing off routes and out of building footprints.
  // Empty lots are useful at play scale. Preserve generous space for tokens.
  const surfaces=street.objects.filter(o=>o.kind==='floor').reverse();
  const reserved=street.objects.filter(o=>o.kind!=='floor').map(box);
  const paints=new Set([ground,...(settings.parks||[])]);
  paints.delete('deepwater');
  const clear=(x,y,r)=>{
    for(const [cx,cy,a,b] of reserved)if(Math.abs(cx-x)<a+r+.32&&Math.abs(cy-y)<b+r+.32)return false;
    return true;
  };
  function soil(x,y) {
    for(const o of surfaces){
      if(Math.abs(x-o.x)>o.w/2||Math.abs(y-o.y)>o.h/2)continue;
      if(o.outline&&!inContour(o.outline,(x-o.x)/o.w+.5,(y-o.y)/o.h+.5))continue;
      return paints.has(o.style);
    }
    return false;
  }
  const safe=(x,y,r)=>soil(x,y)&&soil(x+r,y)&&soil(x-r,y)&&soil(x,y+r)&&soil(x,y-r);
  function scatter(palette,count,tries,trees=false) {
    if(!palette.length)return;
    for(let i=0;count>0&&i<tries;i++){
      const asset=palette[Math.floor(rng()*palette.length)];
      const m=propMetadata.get(full(asset)), s=trees?1+rng()*.48:.76+rng()*.48;
      const angle=Math.round(rng()*360), dims=box({...m,x:0,y:0,angle});
      const r=Math.max(dims[2],dims[3])*s, crown=Math.max(m.w,m.h)*s*.47;
      const x=r+.1+(W-2*r-.2)*rng(),y=r+.1+(H-2*r-.2)*rng();
      if(!clear(x+ox,y+oy,crown)||!safe(x+ox,y+oy,crown))continue;
      place(asset,x,y,angle,s);
      reserved.push([x+ox,y+oy,crown,crown]);
      count--;
    }
  }
  // Plant broad crowns before scattering small ground cover. A late pass
  // alone leaves no space for mature trees between the leaves and stones.
  const trees=plant.filter(p=>propMetadata.get(full(p)).canopy);
  if(settings.grove)scatter(trees,settings.grove,1300,true);
  scatter(plant,75,850);
  if(!api.overviewOnly)sites.forEach((site,i)=>furnish(api,street,setting,culture,site,i));
  return {roofs:sites.map(site=>site.roof)};
}
