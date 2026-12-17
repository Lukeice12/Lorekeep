import { exterior, polar, regular } from './reaches-drawing.mjs';
import { bounds, catalog } from './model.mjs';
import { onPiece } from './construction.mjs';

export { polar, regular };
export const north=180, sides=[-1,1];

export function town(options,w,h,ground,title) {
  const a=exterior(options,w,h,ground,title);
  const {plan, street, line, house, light, put, poly, span, random, pick}=a;
  plan.townStreet=true;
  // The town is its own first district so a return places the party outside
  // the correct porch. The editor can add surrounding districts normally.
  plan.district={townId:plan.id,kind:'centre',x:0,y:0};

  function lot(key,style,x,y,size,name,angle=0,walk=5,paving='oldroad',inside) {
    const roof=house(key,style,x,y,size,angle,name,inside);
    if (walk) {
      const step=roof.h/2;
      const front=90+angle;
      const p=polar(x,y,step+1,front);
      line(paving,Math.min(4,size*.24),[x,y],polar(x,y,step+walk,front));
      light(...polar(...p,size*.29,angle+180),Math.min(1.7,size*.1));
    }
    return roof;
  }
  // Each curb may have a different mix of buildings, widths and addresses.
  function row(y,curb,paving,lots) {
    for (const [x,w,key,style,name] of lots)
      lot(key,style,x,y,w,name,curb<y?north:0,Math.abs(curb-y)-w*(style==='spire' ? .5 : .4),paving);
  }
  function ring(asset,x,y,r,n,scale=1,angle=0) {
    for(let i=0;i<n;i++) {
      const dir=angle+360*i/n;
      put(asset,...polar(x,y,r,dir),dir-90,scale);
    }
  }
  function square(x,y,r,material,asset,name,scale) {
    poly('oldroad',regular(x,y,r,12,15));
    poly(material,regular(x,y,r-.7,12,15));
    ring('bench',x,y,r-2,4,1.4,45);
    put('mosaic',x,y,0,r*.39);
    const feature=put(asset,x,y,0,scale);
    feature.name=name;
    return feature;
  }
  function market(x,y,goods,angle=0) {
    for(const [i,good] of goods.entries()) {
      const p=polar(x,y,i*6.3,angle);
      put('market-stall',...p,angle,1.65);
      put(good,...polar(...p,1.8,angle+90),angle,1.4);
    }
  }
  function walk(from,to,width,style='boardwalk',height=5,name) {
    const path=span(from,to,width,style,height);
    if (name) path.name=name;
    return path;
  }
  // Only grow in the chosen ground materials. Reserve roads, doorsteps and
  // approaches to bridges rather than clipping a canopy over a playing area.
  function grove(count,surfaces,assets,min,max) {
    const patches=street.objects.filter(o=>o.kind==='floor').reverse();
    const clear=street.objects.filter(o=>o.kind!=='floor').map(bounds);
    for (let i=0;count>0 && i<2000;i++) {
      const x=3+(w-6)*random(), y=3+(h-6)*random(), scale=min+(max-min)*random();
      const asset=pick(assets), angle=Math.floor(random()*360), size=catalog.get(asset);
      const [l,t,r,b]=bounds({x,y,w:size.w*scale,h:size.h*scale,angle});
      if(l<0||t<0||r>w||b>h||clear.some(([a,u,c,v])=>l<c&&t<v&&r>a&&b>u)) continue;
      if ([[x,y],[l,y],[r,y],[x,t],[x,b]].some(([x,y])=>
        !surfaces.includes(patches.find(p=>onPiece(p,{x,y}))?.style))) continue;
      clear.push([l,t,r,b]);
      put(asset,x,y,angle,scale);
      count--;
    }
  }
  return {...a,lot,row,ring,square,market,walk,grove};
}

export function wallRing(a,x,y,rx,ry,gate,style='flagstone') {
  for (const dx of sides) for(const dy of sides) {
    const p=[x+dx*(rx-9),y+dy*ry], q=[x+dx*rx,y+dy*(ry-9)];
    const h=[x+dx*gate,y+dy*ry], v=[x+dx*rx,y+dy*gate];
    for (const [u,w] of [[h,p],[p,q],[q,v]]) a.wall(u,w,1.8);
    for (const point of [p,q,h,v]) {
      a.poly('night',regular(...point,3.8,8,22.5));
      a.poly(style,regular(...point,3.2,8,22.5));
      a.put('column',...point,0,3.4);
      a.put('brazier',...point,0,1.5);
    }
  }
}

export function rail(a,from,to,name) {
  const base=a.line('gravel',4.8,from,to);
  base.name=name;
  const {x,y,w,angle}=base;
  const n=Math.floor(w/2);
  for(let i=0;i<n;i++)
    a.rect('walnut',...polar(x,y,((i+.5)/n-.5)*w,angle),.6,3.8,angle);
  for(const s of sides) {
    const p=polar(x,y,s*1.14,angle+90);
    a.rect('night',...p,w,.45,angle);
    a.rect('marble',...p,w,.17,angle);
  }
}

// Each bridge starts on one platform and ends on the next. The extra foot
// at both ends leaves a continuous walk at any angle of approach.
export function canopy(a,decks,routes,height,autumn=false) {
  for (const [i,j,name] of routes) {
    const [x,y,r]=decks[i], [u,v,s]=decks[j];
    const dir=Math.atan2(v-y,u-x)*180/Math.PI;
    a.walk(polar(x,y,r-1,dir),polar(u,v,s-1,dir+180),4.8,'boardwalk',height,name||'Hanging bridge');
  }
  for (const [x,y,r,key,name,style] of decks) {
    if(!key) continue;
    a.poly('walnut',regular(x,y,r,16,11.25));
    const platform=a.poly('oak',regular(x,y,r-.65,16,11.25));
    Object.assign(platform,{structure:'platform',walkable:true,elevation:height,name});
    a.poly('boardwalk',regular(x,y,r-1.6,16,11.25));
    for(const dx of sides) for(const dy of sides) {
      a.put(autumn?'copper-beech':'tree',x+dx*r*.7,y+dy*r*.48,dx*37+dy*20,r*(.19+a.random()*.066));
      a.put(autumn?'lantern':'orb',x+dx*r*.49,y+dy*r*.57,0,1.6);
    }
    a.lot(key,style||(autumn?'thatch':'pine'),x,y-1,r*.97,name,0,3.5,'oak');
    a.put('ladder',x,y+r*.91,0,1.8).structure='stairs';
    a.put('rope-coil',x-r*.36,y+r*.73,0,1.4);
  }
}

// The same quay can serve a merchant fleet or a village fishing dock.
export function jetty(a,x,shore,end,name) {
  a.walk([x,shore],[x,end],6,'boardwalk',5,name);
  for(const s of sides) {
    a.put('rowboat',x+s*5.4,end-7+s*1.6,s*5,1.9);
    a.put(s<0?'rope-coil':'crate',x+s*1.4,shore+4,0,1.5);
    a.put('barrel',x+s*1.4,shore+6,0,1.4);
  }
}
