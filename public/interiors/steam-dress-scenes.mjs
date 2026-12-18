// Distinctive commissions for landmarks that used to share generic civic
// plans. Coordinates below are local to the threshold plan, not the atlas.
import { prop } from './model.mjs';
import { accentLight, craft, guard, localArt } from './steam-dress-kit.mjs';

const sides=[-1,1];
function landmark(plan,f,s){
  const cx=plan.width/2,cy=plan.height/2;
  const original=f.objects.slice();
  const shape=(key,x,y,w,h=w,angle=0)=>({asset:key,x:cx+x,y:cy+y,w,h,angle});
  const put=(key,x,y,w,h=w,angle=0)=>{
    const o=prop(key,cx+x,cy+y,angle);
    // Lamp plinths in the old aisles are decorative. The matching
    // freestanding construction tool also supports solid stone columns.
    if(key===s.column){delete o.blocksMove;delete o.blocksSight;}
    if(w)Object.assign(o,shape(key,x,y,w,h,angle));
    f.objects.push(o);
    return o;
  };
  const existing=key=>original.filter(o=>o.asset===key&&!guard(o));
  const recast=(o,key,w,h=w,name)=>{
    if(!o)return;
    const m=prop(key,o.x,o.y,o.angle);
    const scale=Math.min(o.w/m.w,o.h/m.h);
    Object.assign(o,{asset:key,w:w||m.w*scale,h:h||m.h*scale});
    if(name)o.name=name;
    return o;
  };
  const reuse=(key,newKey,w,h,name)=>existing(key).forEach(o=>recast(o,newKey,w,h,name));
  const rename=labels=>{
    for(const o of original)if(o.name&&Object.hasOwn(labels,o.name))o.name=labels[o.name];
  };
  return {s,existing,put,reuse,recast,rename,cx,cy};
}

function terminus({s,existing,put,reuse,rename,cy}){
  // The clock is centred over the booking counter. Luggage queues occupy
  // the outside edge of each bank of seats, leaving the central aisle free.
  rename({'Hall of the great bells':'Departure hall','Privy council':'Dispatch office',
    'Petition office':'Lost property','Gallery of bells':'Signal cabin','The regalia':'Bonded parcels'});
  reuse('platform','transit-platform',7.05,3.55);
  reuse('royal-canopy','transit-station-canopy',5.6,2.1);
  existing('transit-station-canopy')[0].y=cy-10.55;
  reuse('lion-throne','home-counter-wealthy',3.95,1.51,'First-class ticket office');
  existing('home-counter-wealthy')[0].y=cy-8.8;
  const clock=put('transit-station-time',0,-10.65,2.63);
  clock.motion='clock';clock.onSurface=true;clock.name='Master departures clock';
  accentLight(clock,86,s.warm,108,89);
  const papers=put('city-entertainment-tickets',1.04,-8.69,.75,.56);
  papers.onSurface=true;
  reuse('sun-banner',localArt(s,'standard'));
  reuse('statue','transit-semaphore',1.45,2.63);
  reuse('mosaic',localArt(s,'roundel'),4.66,4.66,'Great railway seal');
  reuse('pew',craft(s,'bench'),3.74,1.11);
  reuse('organ','transit-panel',3.1,2.24,'Block instruments');
  reuse('altar','transit-conveyor',3.67,1.38,'Parcels conveyor');
  reuse('crown','transit-parcel',.89);
  reuse('treasure','transit-cargo',2.24,2.05);
  reuse('sun-casket','transit-iron-box');
  reuse('candelabra','glow-gas',.88);
  for(const g of sides){
    put('luggage',g*3.67,7.67,1.66,1.04,g*9);
    put('transit-parcel',g*3.77,8.85,.89,.86,-g*10);
    put('transit-manifest',g*3.44,-4.42,.75,.49,g*8);
    accentLight(put(s.lamp,g*4.78,-8.36,.91),31,s.cool,83,27);
  }
  put('transit-points',11.82,-3.39,1.38,1.05);
  put('transit-battery',9.96,-3.36,1.6,1.08);
}

function aerodrome({s,existing,put,reuse,recast,rename,cx,cy}){
  rename({'Chapter house':'Flight planning','Sculpture gallery':'Model gallery','Carving shed':'Engine shop',
    'Elevation of the unfinished east gate':'Blue line drawings for the new interceptor'});
  reuse('mosaic','transit-pad',3.17);
  existing('statue').forEach((o,i)=>{
    const k=['transit-scout','transit-turbine','transit-biplane'][i];
    recast(o,k,2.5,i===1?2.5:2.81);
    if(i===1)o.motion='cogs';
    accentLight(o,24,s.cool,90,35);
  });
  const runway=existing('cart')[0];
  Object.assign(runway,{asset:'transit-biplane',x:cx+4,y:cy+4.92,w:4.7,h:5.37,angle:0,name:'Prototype on the apron'});
  const track=put('transit-runway',4,4.86,5.86,7);
  track.angle=0;
  reuse('workbench','transit-weapons-bench');
  reuse('grindstone','transit-fan',1.78);
  reuse('bucket','transit-fuel');
  reuse('vase','transit-windsock');
  reuse('rope','transit-meter');
  reuse('rubble','city-industrial-toolbox');
  reuse('boulder','transit-fuel');
  reuse('easel','city-academia-board');
  reuse('globe','transit-balloon');
  const search=put('glow-search',9.22,7.46,1.22,1.22,90);
  search.onSurface=true;
  accentLight(search,42,s.warm,98,15).light.cone=77;
  put('transit-windsock',.19,.47,1.1,1.55);
  put('transit-rotor',.25,2.17,1.88);
  accentLight(put('glow-foundry',7.03,7.65,1.14),42,s.warm,108,33);
}

function cathedral({s,put,reuse}){
  // Six banks below the crossing. Leave the west chapel doors, both side
  // aisles and the path to the loft open. Six votives flank the sanctuary.
  reuse('pew','city-religion-pew');
  reuse('altar','city-religion-altar');
  reuse('font','city-religion-font');
  reuse('statue','city-religion-reliquary');
  put(localArt(s,'roundel'),0,-10.1,9.3);
  const petals=s.region==='lilium';
  if(petals){
    const well=put('realm-lilium-oracle',0,-10.1,5.98,6.58);
    well.name='Moonwell of petals';well.motion='fairies';
    accentLight(well,118,s.cool,116,92);
    for(const g of sides)put('wild-feywild-petals',g*4.29,-10.15,2.69,2.05,g*29).motion='petals';
  }else{
    const sun=put('realm-holy-helios',0,-10.1,6.65);
    sun.name='Suspended sun crystal';sun.motion='spin';
    accentLight(sun,118,'#ffe9a8',118,93);
  }
  for(const side of sides){
    for(const y of [8.7,11.6,14.5])put('city-religion-pew',side*4,y,3.74,1.16);
    for(const y of [-17.2,-11.8,-6.4,-1,4.4,9.8,15.2]){
      put(s.column,side*9.15,y,1.39);
      if(y===-11.8||y===4.4||y===15.2)
        accentLight(put('glow-votive',side*9.15,y,1.01),27,s.warm,88,21);
    }
    for(const d of [5.4,6.8,8.2])put(petals?'glow-fairy':'glow-finger',side*d,-13.47,petals?.98:.62);
    put('city-religion-lectern',side*3.5,-4.06,1.59,1.18);
    put('city-religion-roses',side*3.3,-17.87,1.65,.78,90);
    put('city-religion-confessional',side*10.54,1.82,2.4,1.62,side*90);
    put(localArt(s,'standard'),side*6.37,18,1.7,2.1);
    put('city-religion-font',side*3.28,18,1.9);
    // Paired stacks on each side of the eastern archive's reading tables.
    for(const y of [-14.45,-10.2,-6.4,6.4,10.2,14.45])
      put('home-bookcase',20.5+side*4.28,y,3.43,1.1,side*90);
    put('city-academia-desks',20.5,side*11.83,4.1,1.64);
    put('city-academia-quills',21.81,side*11.84,.85,.66).onSurface=true;
    put(craft(s,'bench'),20.5,side*10.43,3.5,1.05);
    accentLight(put('glow-branches',20.15,side*11.84,.91),44,s.warm,102,64);
    for(const y of [-9,9])put('city-religion-roses',-20.5+side*2.7,y-6,1.9,.97);
  }
  for(const x of [-7,7])accentLight(put(petals?'glow-fleur':'glow-chapel',x,12.92,1.74),65,s.warm,102,69);
  put('city-religion-mosaic',-20.5,-9,4.32);
  put('trade-scrolls-display',-23.9,14.82,3.04,1.55);
  put('trade-scrolls-work',-17.8,14.82,3.09,1.47);
}

function crown({s,put,reuse,existing}){
  reuse('mosaic',localArt(s,'roundel'),7.46);
  reuse('orb','glow-crystal',1.72);
  for(const crystal of existing('glow-crystal'))accentLight(crystal,52,s.cool,103,63);
  reuse('lion-throne',localArt(s,'seat'),2.1,2.28);
  for(const side of sides){
    put('wild-elven-silverfern',3.93*side,-12.1,1.51,1.4);
    put('wild-elven-star-lilies',side*3.7,-7,1.35);
    const branch=put('wild-elven-moonstone',side*8.15,10.72,1.91);
    branch.motion='crystal';accentLight(branch,42,s.warm,96,44);
  }
  const lens=put('glow-crystal',0,5,3.8);
  lens.name='Refraction of dawn';accentLight(lens,101,s.cool,108,90);
}
function banquet({s,put,reuse}){
  reuse('stag-banner',localArt(s,'standard'));
  put(localArt(s,'roundel'),0,-10.65,7.44);
  for(const g of sides) put('home-bar-royal',g*3.46,15.54,4.25,1.5);
  for(const side of sides){
    for(const d of [4.23,7.68,11.12]){
      put('city-nobles-planter',side*d,-14.53,1.85);
      put('home-royal-setting',side*(1.93+(d-4.23)*.41),15.59,.94,.78).onSurface=true;
    }
    for(const y of [-17.2,-11.8,-6.4,-1,4.4,9.8,15.2]){
      put(s.column,side*9.56,y,1.49);
      if(y===-11.8||y===-1||y===9.8)accentLight(put('glow-votive',side*9.56,y,.95),32,s.warm,93,33);
    }
    put('home-potted-palm',side*6.86,14.55,2.33);
    put('city-nobles-portrait',side*11,-18.95,2.86,1.88);
    put('home-sofa-royal',side*5.12,10.52,4.06,1.8);
  }
  accentLight(put('glow-empire',0,-10.65,3.77),108,'#ffcb74',113,90);
  for(const g of sides)accentLight(put('glow-banquet',g*6.28,17.41,1.45),62,s.warm,101,64);
}
function college({s,put,reuse}){
  reuse('astral-dial','city-academia-circle',5.31);
  put('city-academia-board',0,-15.77,6.17,1.72);
  accentLight(put(s.region==='vernie'?localArt(s,'apparatus'):'transit-dynamo',0,-11.36,3.75),96,s.cool,107,81);
  for (const side of sides){
    put('city-academia-telescope',side*6.14,-11.23,3.11,2.66,-side*24);
    put('city-academia-desks',side*4,11.28,4.03,1.44);
    put('trade-scrolls-wares',side*4,11.28,1.18,.92).onSurface=true;
    put(craft(s,'bench'),side*4,12.76,3.43,1.04);
    for(const y of [-9,-3,3,9]){
      put(s.column,side*9.67,y,1.41);
      if(Math.abs(y)===9)accentLight(put(s.lamp,side*9.67,y,1.2),36,s.warm,97,46);
    }
    for(const y of [-13,-9,9,13])put('home-bookcase',-21+side*4.82,y,3.43,1.12,side*90);
    put('city-academia-desks',-21,side*9.7,4.28,1.66);
    put('home-spectacles',-20.19,side*9.6,.79,.53).onSurface=true;
    accentLight(put('glow-scroll',-22,side*9.7,.87),42,s.warm,98,61);
    put('home-chair-wealthy',-21,side*11.37,1.28,1.23,side>0?0:180);
  }
}

// Do the fixed architectural set pieces before looking for free wall
// space for anything smaller. Room shapes themselves never move.
export function commission(plan,f,s){
  if(f.name.includes(' · '))return;
  const scene=landmark(plan,f,s);
  const {put,existing,reuse}=scene;
  switch(f.addressKey){
    case 'twelve-lights':return cathedral(scene);
    case 'opal-palace':return banquet(scene);
    case 'dawn-crystal-castle':return crown(scene);
    case 'cloud-academy':return college(scene);
    case 'palace-of-bells':return terminus(scene);
    case 'keystone-yard':return aerodrome(scene);
    case 'court-of-noon':{
      reuse('astral-dial','wild-volcanic-caldera',6.32);
      reuse('fountain','realm-granda-pool',4.26);
      const vent=existing('wild-volcanic-caldera')[0];
      vent.motion='embers';
      accentLight(vent,65,'#ff9751',109,65);
      for(const side of sides){
        put('wild-volcanic-basalt',side*9.39,-10.83,1.75,1.65,side*8);
        put('wild-volcanic-sparks',side*9.39,-10.83,1.34);
      }
      break;
    }
    case 'willow-crown':{
      const grove=s.region==='zenopolitan';
      reuse('throne',localArt(s,'seat'),1.95,1.99);
      reuse('tree',grove?'wild-jungle-fig':'wild-elven-mallorn',3.62);
      reuse('round-rug',localArt(s,'roundel'),5);
      const heart=put(grove?'wild-jungle-jade':'wild-elven-moonstone',0,-2.77,2.26);
      heart.motion=grove?'fireflies':'fairies';
      accentLight(heart,63,s.cool,103,75);
      reuse('shrub',grove?'wild-jungle-fern':'wild-elven-winterberry');
      for(const k of sides){
        const pool=put(grove?'wild-jungle-bromeliad':'wild-elven-star-lilies',k*4.1,6.96,1.88);
        pool.motion='ripple';accentLight(pool,23,s.warm,82,12);
        pool.onSurface=true;
      }
      break;
    }
    case 'veiltower':{
      reuse('mosaic','depth-dark-dial',3.15);
      reuse('statue','depth-moon-altar',1.84,1.67);
      const lens=existing('depth-dark-dial')[0];
      if(lens){lens.motion='runes';accentLight(lens,69,'#b09aff',115,82);}
      break;
    }
    case 'kana-tower':{
      const train=existing('clock-train')[0];
      if(train){train.motion='cogs';accentLight(train,84,s.warm,106,82);}
      for(const k of sides){
        const control=put('transit-panel',k*4.76,-8.39,2.08,1.81);
        accentLight(control,27,s.cool,89,22);
        put('transit-dynamo',k*6.42,7,2.85);
      }
      break;
    }
    case 'frostlintel':{
      if(s.region!=='kana')break;
      const core=put('realm-kana-frozen-engine',5.19,7.16,3.21,3.04);
      core.name='Rimebound return pump';accentLight(core,41,s.cool,99,15);
      put('transit-valve',3,7.54,.9);
      break;
    }
  }
}
