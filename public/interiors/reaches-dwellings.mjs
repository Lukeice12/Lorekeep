import { floor } from './model.mjs';
import { onPiece } from './construction.mjs';
import { drawing, exterior, polar, regular } from './reaches-drawing.mjs';

// Each upper lodge or canvas tent has its own entrance and small playable
// interior. A flattened side on the south keeps the door on a real wall.
function dwelling(a, entrance, name, role, canopy, index) {
  const level = floor(name), b = drawing(level);
  const x = a.plan.width/2, y = a.plan.height/2;
  const n = canopy ? 16 : 8, rx = role==='council' ? 13 : 10, ry = canopy ? 9 : 8;
  const corners = regular(x,y,rx,n,180/n,ry);
  const dx = rx*Math.cos(Math.PI/n), dy = ry*Math.cos(Math.PI/n);
  b.poly(canopy ? 'oak' : 'sandstone',corners).layer = 'indoor';
  for (let i=0;i<n;i++) b.wall(corners[i],corners[(i+1)%n]);
  b.door(x,y+dy,0,2.5);
  for (const d of [-1,1]) {
    b.window(x+d*dx,y,90,2.5);
    b.put(canopy?'plant':'barrel',x+d*3,y+dy-2);
    b.light(x+d*2.2,y-dy+1,1.3,canopy?'orb':'lantern');
    b.put(canopy?'hammock':'cot',x+d*(dx-2.7),y+1,canopy?90:0,1.3);
    b.put(canopy?'mushrooms':'travel-pack',x+d*(dx-2.7),y+4);
    b.put(canopy?'bookshelf':'chest',x+d*5,y-dy+3,d*27);
  }
  b.put(canopy ? 'round-rug' : 'rug',x,y,0,canopy?3.2:2.55);
  if (role==='council') {
    b.put(canopy ? 'round-table' : 'judges-bench',x,y-1,0,canopy ? 2 : 1.7);
    for (let i=0;i<8;i++) b.put('high-chair',...polar(x,y-1,4.2,i*45),i*45-90);
    b.put('royal-decree',x,y-1);
    b.put('quill',x+1.5,y-1);
  } else {
    const [main, detail, trade] = role;
    b.put(main,x,y-1,0,1.55);
    b.put(detail,x,y-1,0,1.1);
    b.put(trade,x,y-dy+1.8,0,1.3);
    for (const d of [-1,1]) b.put('stool',x+d*1.35,y+1.35);
    b.put('bench',x,y+3);
  }
  return a.link(entrance,(canopy?'bough-':'wagon-')+index,name,{name,floors:[level]});
}

const lodges = [
  ['The Great Landing','council'],
  ['The rain looms',['workbench','silk-bolts','loom']],
  ['The speaker’s nest',['writing-desk','letters','harp']],
  ['The moss kitchen',['table','feast','oven']],
  ['Seed library',['desk','book','bookshelf']],
  ['Hall of glowcaps',['alchemy','herbs','cauldron']],
  ['Starling lookout',['chart-table','orb','telescope']],
  ['The spring house',['tea-table','tea-service','lotus-font']],
  ['The quiet bower',['table','fiddle','lute']],
];

// The home reached from the atlas occupies the largest deck. The neighboring
// households still vary with the site seed.
const households = {
  'rain-ear':['table','bucket','telescope'],
  'hearth-in-forks':['table','feast','hearth'],
  oriel:['workbench','fiddle','harp'],
  'silken-mile':['workbench','silk-bolts','loom'],
  'pearled-acorn':['workbench','scales','geode'],
  swingdoor:['tea-table','teapot','screen'],
  'marten-rest':['workbench','rope-coil','sawhorse'],
  'thread-of-sun':['table','silk-bolts','spinning-wheel'],
  'twin-seed':['school-desk','chalk-slate','lectern'],
  'borrowed-nest':['workbench','nest','stump'],
  'sweet-fern':['table','herbs','sickbed'],
  'whistle-post':['writing-desk','letters','tavern-sign'],
  'cradle-of-mist':['workbench','herbs','garden'],
  'cracked-cup':['tea-table','tea-service','lotus-font'],
  'loose-leaf':['desk','book-stack','bookshelf'],
  'kettle-brook':['table','pie','oven'],
  'red-squirrel':['table','bread','basket'],
  'blackberry-porch':['table','bottles','cask-rack'],
  'porcelain-owl':['workbench','vase','oven'],
  starmoss:['chart-table','orb','telescope'],
  'green-apron':['table','cheese','bucket'],
  'crescent-raft':['chart-table','rope-coil','ship-wheel'],
  'silver-comb':['workbench','herbs','flowers'],
  woodsmoke:['workbench','pan','anvil'],
  'dry-socks':['bench','folded-towels','bath'],
  'maple-sail':['workbench','silk-bolts','loom'],
  'open-palm':'council',
  downstairs:['tea-table','cider-jug','fireplace'],
  'honey-knot':['table','pie','kitchen-counter'],
  'spider-stair':['workbench','rope-coil','web'],
  'first-welcome':['table','bread','stag-banner'],
};

export function treehouses(options) {
  const hub = options.site.hub, w = hub ? 164 : 96, h = hub ? 132 : 76;
  const a = exterior(options,w,h,'pine',hub ? 'The high canopy' : 'The rope walks');
  const { put, poly, oval, random, pick, span } = a;
  const center = [w/2,h/2,hub ? 17 : 12];
  const platforms = hub
    ? [[30,24,11],[79,19,10],[136,24,12],[146,68,10],[128,108,11],[75,111,12],[27,105,10],[18,62,11]]
    : [[17,19,9],[79,17,9],[78,59,8],[17,59,9]];
  const offset = hub ? 0 : Math.floor(random()*(lodges.length-1));
  if (!hub) for (const p of platforms) {
    p[0] += Math.round(random()*6-3);
    p[1] += Math.round(random()*4-2);
  }
  for (const [x,y,r] of [...platforms,center]) {
    oval('mossland',x,y,r+5,r+4).blend = .8;
    oval('needles',x,y,r+1,r+1);
  }
  const walks = [];
  function connect([x,y,r],[u,v,s]) {
    const angle = Math.atan2(v-y,u-x)*180/Math.PI;
    const path = span(polar(x,y,r-1,angle),polar(u,v,s-1,angle+180),3.7,'boardwalk',25);
    path.name = 'Rope walk';
    walks.push(path);
    for (const d of [-1,1]) {
      const [a,b] = polar(path.x,path.y,d*1.7,angle+90);
      Object.assign(put('railing',a,b,angle),{w:path.w,h:.38,cover:'half'});
    }
  }
  for (const [i,p] of platforms.entries()) {
    if (i%2 || !hub) connect(center,p);
    if (hub || i%2===0) connect(p,platforms[(i+1)%platforms.length]);
  }
  if (hub) {
    const east = span([154,66],[w,66],6,'boardwalk',25);
    east.name = 'The Rootspan landing';
    walks.push(east);
  }
  // Keep the understory clear of playable walks and decks. Irregular clumps
  // of mature trees frame bright planks high above the dark forest floor.
  const decks = [center,...platforms];
  for (let i=0;i<(hub ? 515 : 168);i++) {
    const x = 6+random()*(w-12), y = 6+random()*(h-12);
    if (decks.some(([u,v,r])=>Math.hypot(u-x,v-y)<r+4.5)) continue;
    if (walks.some(o=>onPiece({...o,w:o.w+7,h:o.h+7},{x,y}))) continue;
    put(pick(['tree','tree','tree','pine','shrub']),x,y,0,1.7+random()*1.7);
    if (random()<.2) put('mushrooms',x+2.5,y+2,0,1.2);
  }
  for (const [i,[x,y,r]] of decks.entries()) {
    const [name,role] = i===0 ? (hub ? lodges[0] :
      [options.site.name,households[options.site.key.slice(6)] || lodges[1][1]]) :
      lodges[1+(i-1+offset)%(lodges.length-1)];
    poly('walnut',regular(x,y,r,16,11.25));
    const deck = poly('oak',regular(x,y,r-.7,16,11.25));
    Object.assign(deck,{structure:'platform',elevation:25,walkable:true,name});
    poly('boardwalk',regular(x,y,r*.79,16,11.25));
    for (let j=0;j<8;j++) {
      const [u,v] = polar(x,y,r-1,j*45+22.5);
      if (j%2) a.light(u,v,1.35,'orb');
      else put('flowers',u,v,j*45+112.5,1.35);
    }
    put('tree',x,y-r*.27,0,r*.31).name = 'Living heartwood';
    put(i%3===2 ? 'bench':'hammock',x-r*.52,y+1,70,r*.14);
    put(role==='council' ? 'hearth':role[2],x+r*.48,y+1.4,0,r*.13);
    put('rope-coil',x-r*.35,y+r*.48);
    put('mushrooms',x+r*.28,y+r*.38,0,1.5);
    const ladder = put('ladder',x,y+r*.45,0,r*.16);
    ladder.structure = 'stairs';
    dwelling(a,ladder,name,role,true,i);
  }
  return a.plan;
}

const rigs = [
  ['The brass judgment rig','council'],
  ['The rain cistern',['table','bucket','tub']],
  ['Axle works',['workbench','chain','grindstone']],
  ['The tally wagon',['chart-table','quill','safe-deposit']],
  ['The salt kitchen',['table','bread','hearth']],
  ['The last infirmary',['table','medicine-case','sickbed']],
  ['The canopy menders',['workbench','silk-bolts','spinning-wheel']],
];

export function caravan(options) {
  const {hub,key} = options.site, w = hub ? 168 : 104, h = hub ? 132 : 78;
  const a = exterior(options,w,h,'dune',hub ? 'The judgment circle' : 'Wagon camp');
  const {put, oval, poly, line, random, pick} = a;
  const cx = w/2, cy = h/2, rx = cx-22, ry = cy-19;
  const offset = hub ? 0 : Math.floor(random()*180);
  for (const s of [-1,1]) {
    const u = s===1 ? w : 0, v = s===1 ? h : 0;
    poly('clay',[[u,v],[u-s*w*.48,v],[u-s*w*.24,v-s*9],[u-s*16,v-s*17],[u,v-s*h*.48]]);
    poly('ashland',[[u,v],[u-s*w*.34,v],[u-s*16,v-s*10],[u-s*12,v-s*18],[u,v-s*h*.37]]);
    a.wall([u-s*3,v-s*14],[u-s*17,v-s*7],1.2).durability = {hp:0,max:45};
    for (let i=0;i<14;i++) {
      const x = u - s*(4+random()*(hub?31:17)), y = v - s*(4+random()*11);
      put(pick(['rubble','stump','stump','boulder','bones']),x,y,random()*135,.9+random()*1.3);
    }
  }
  line('track',8,[0,cy],[12,cy],[cx-10,cy-3],[cx+5,cy+4],[w-12,cy],[w,cy]);
  for (const [tile,r] of [['clay',8],['track',6],['dune',1],['track',-3],['scrub',-5]])
    oval(tile,cx,cy,rx+r,ry+r);
  if (hub) line('track',8,[cx,h],[cx,cy+12]).name = 'The Ashspan approach';
  const count = hub ? 36 : 18;
  const freight = {
    'reach-tin-pilgrims':'shrine','reach-yellow-axle':'foundry-wheel','reach-rain-widows':'barrel',
    'reach-bent-crown':'sun-banner','reach-bone-laundry':'silk-bolts','reach-black-kitchen':'hearth',
    'reach-many-mothers':'school-desk','reach-glass-drovers':'crystals','reach-supper-post':'writing-desk',
    'reach-old-galley':'ship-wheel','reach-elephant-bell':'clock-train',
  }[key];
  for (let i=0;i<count;i++) {
    const angle = offset + (i+.5)*360/count, t = angle*Math.PI/180;
    if (Math.abs(Math.sin(t))*ry<6 || (hub && Math.sin(t)>0 && Math.abs(Math.cos(t))*rx<7)) continue;
    const x = cx+rx*Math.cos(t), y = cy+ry*Math.sin(t);
    const wagon = put('covered-wagon',x,y,angle,hub?2:1.55);
    wagon.cover = 'half';
    const [u,v] = polar(x,y,hub ? 6.7 : 5.2,angle);
    put(i%2 ? 'tent' : (freight || 'cart'),u,v,angle-90,1.6);
    if (i%3===0) {
      put('campfire',...polar(x,y,-5.7,angle),0,1.3);
      put('bedroll',...polar(x,y,-8.2,angle),angle,1.2);
    }
  }
  const locations = hub ? [[cx,cy], ...regular(cx,cy,38,6,0,28)] : [[cx,cy]];
  for (const [i,[x,y]] of locations.entries()) {
    const large = hub && i===0, r = large ? 14 : 8;
    const [title,role] = rigs[hub ? i : 1+Math.floor(random()*(rigs.length-1))];
    if (i) line('dirt',4,[cx,cy],[x,y]);
    oval('gravel',x,y,r+1,r);
    const platform = a.rect('walnut',x,y,r*1.7,r*1.6);
    Object.assign(platform,{structure:'platform',elevation:5,walkable:true});
    put('pavilion',x,y-r*.15,0,r*.32);
    if (hub && i) put(role[2],x+4.5,y+r+1,0,1.45);
    if (large) put('clock-train',x,y-r*.15,0,2.4);
    for (const s of [-1,1]) {
      for (const d of [-1,1]) put('foundry-wheel',x+r*.8*s,y+d*r*.45,0,large?2.45:1.45);
      put('brazier',x+r*.45*s,y+r*.65,0,1.6);
    }
    const passage = put('stairs',x,y+r*.69,0,large?2.6:1.55);
    passage.structure = 'stairs';
    dwelling(a,passage,hub ? title : options.site.name,freight ? [role[0],role[1],freight] : role,false,i);
  }
  for (const s of [-1,1]) for (const d of [-1,1]) {
    const x = cx+s*(hub?41:14), y = cy+d*(hub?16:6);
    put(freight || (s===d?'anvil':'forge'),x,y,0,1.7);
    put('workbench',x,y+3,0,1.4);
    put('chain',x,y+3);
    put('sawhorse',x+5*s,y,90,1.3);
  }
  return a.plan;
}
