import { C, E, G, L, P, repeat } from './prop-ink.mjs';
import { at, pt, n, solid, placement, randomFor, ramps, glint, mote, white, shadow } from './art-wild-ink.mjs';

const stone = ramps({
  flint:'292835 464856 747880 a8ac9f dcd9b7',
  moss:'262f2c 404736 6d754c 9da166 d6ce8e',
  quartz:'37323f 655462 9d8890 d4c2b9 fdecd3',
  granite:'302c36 54474d 887471 b4a28a e4d4b8',
  chalk:'46363b 855f50 bba07f e3c99e fff1c7',
  basalt:'191726 303042 49475b 6d6a80 a297a5',
  slate:'202633 344358 536881 8098aa b8cbd1',
  ochre:'4c3026 845032 ad713d d9a054 f9da8d',
  canyon:'48202b 7d3129 b45132 dd8245 fbc778',
  rust:'392432 642c34 9e4141 d06f55 f8af74',
  jade:'1c3331 245446 417c66 6cb796 c0e5b3',
  coral:'542939 82333a c85644 f48962 ffd2a8',
  ice:'1b354f 276581 4899b5 95d7e8 ecffff',
  frost:'31455f 6389a4 90b6c4 d2e6e9 fffff4',
  amethyst:'281941 472463 7945aa b77df3 f5c9ff',
  emerald:'0e2e38 14514d 0e8979 42d998 b8ffe4',
  sapphire:'161f46 1f3976 2666ae 52c4e7 affffd',
  ruby:'361426 601120 ad152e f5453b ffbb76',
  sun:'542336 943514 d66e1d f5b52b fff8aa',
  rose:'442648 733970 b357a0 f78cc6 ffe5d6',
  opal:'282842 475089 7499c7 97e6e2 fff9ef',
  abyss:'0a0c17 171528 28273b 51476c 827da6',
  salt:'584232 916b5b b3907b e0cda6 fff5d7',
  sulfur:'423329 785622 be8829 f4cf43 fff59b',
  foam:'264657 3f7a94 6ba8b5 a4d8d1 e5fff5',
  clay:'462a24 6e3f28 915436 bc784f e5aa6d',
});

const facets = points => 'M'+points.map(p=>p.join(' ')).join('L')+'Z';
const mix = (p,q,t) => [n(p[0]+(q[0]-p[0])*t),n(p[1]+(q[1]-p[1])*t)];

// The two outlines share vertices. Facets, bedding and cracks follow the
// actual edge of the stone, even on irregular or foreshortened boulders.
function block(rng, palette, count = 8, style = 'rock') {
  const [ink,shade,face,lit,tip] = palette;
  const flat = ['mesa','floe','slab'].includes(style);
  const height = flat ? .78 : style==='spire' ? .34 : .53 + rng()*.16;
  const base=[], top=[];
  const phase = rng()*30;
  for (let i=0;i<count;i++) {
    const a=phase+360*(i+.33*rng())/count, r=16+rng()*4;
    base.push(at(a,r));
    top.push(at(a+4*rng(),r*height,-1.7,-(flat?2:4.7)));
  }
  let body = P(facets(base),shade,ink,1.1);
  for (let i=0;i<count;i++) {
    const j=(i+1)%count, a=base[i], b=base[j], c=top[j], d=top[i];
    const value = (a[0]+a[1]+b[0]+b[1])*.5;
    const fill = value<-8 ? lit : value<3 ? face : value<16 ? shade : ink;
    body += P(facets([a,b,c,d]), fill,ink+'aa',.56);
    if (value>-8) {
      body += solid(facets([a,mix(a,b,.72),c,mix(d,c,.6)]),i%3 ? tip+'2b' : ink+'66');
      if (style==='mesa'||style==='floe'||style==='slab') body += L([.33,.68].map(t=>
        'M'+mix(a,d,t).join(' ')+'L'+mix(b,c,t).join(' ')).join(''),tip+'99',.68);
    }
  }
  body += P(facets(top),lit,ink,.81) +
    solid(facets([top[0],top[1],mix(top[2],top[3],.24),[-3,-4],top[count-2],top[count-1]]),tip+'91') +
    L('M'+top[count-2].join(' ')+'L'+top[count-1].join(' ')+'L'+top[0].join(' ')+'L'+top[1].join(' '),tip,1.1) +
    L('M'+top[2].join(' ')+'l-3 2 -3 -1 -1 3M'+top[count-2].join(' ')+'l3 1 1 2M0 -3l3 -2M-3 -5l2 -1',shade,.82);
  if (style==='snow') body+=P('M-16 -5Q-16 -12 -10 -12Q-5 -19 0 -16Q12 -17 14 -7Q19 -4 13 1L12 6Q8 10 5 5Q2 3 -2 6Q-10 8 -11 1Q-18 2 -16 -5Z','#d4e5e9','#384354',.95)+
    solid('M-14 -6Q-12 -12 -8 -11Q-4 -17 1 -14Q11 -15 12 -7Q5 -10 3 -5Q-5 -7 -8 -3Z','#fffef7')+
    L('M-10 0Q-3 4 0 1M9 4L12 0','#82b0c1',1.2);
  if (style==='ore') body+=L('M-12 5L-6 2L-5 -3L1 -3L4 -9L10 -10M1 -3L7 -2L8 4L14 5',ink,3.8) +
    L('M-12 5L-6 2L-5 -3L1 -3L4 -9L10 -10M1 -3L7 -2L8 4L14 5','#ffa332',2.2)+
    L('M-11 5L-7 2M-5 -3L1 -3L3 -7M8 3L12 4','#ffed7e',.87);
  return body;
}

const rockGroups = {
  solitary:[[-1,0,2.1],[-32,21,.58],[21,27,.57],[33,18,.4]],
  twins:[[13,-9,1.54],[-17,4,1.38],[5,26,.76],[-27,29,.46],[30,12,.62]],
  cairn:[[-18,14,1.06],[15,9,1.24],[4,-9,1.41],[-15,-8,1.29],[0,2,1.34],[-4,-3,.94]],
  ridge:[[-33,6,.68],[-17,0,1.12],[23,-6,1.1],[1,8,1.25],[4,-12,.89],[33,9,.64],[-20,18,.64]],
  shelf:[[-26,-14,.86],[-6,-17,1.12],[21,-16,.96],[-22,10,1.18],[18,10,1.45],[-2,17,1.22]],
  trail:[[-33,18,.57],[-24,-8,.89],[-6,10,.75],[8,-13,.86],[22,10,.85],[34,-12,.58]],
  stack:[[0,2,2.12],[-4,-3,1.6],[0,-7,1.25],[-7,-9,.82]],
};
export function rocks(seed, hue, group = 'twins', style = 'rock') {
  const rng=randomFor(seed);
  return placement(rockGroups[group], i=> G(rng()*3-1.5,rng()*3-1.5,
    block(rng,stone[hue],6+(i+seed.length)%4,style), rng()*22-11, .96, .77+rng()*.23));
}

export function gravel(seed, hue, count = 14, kind = 'chips') {
  const rng = randomFor(seed), palette = stone[hue];
  return repeat(count,i => {
    const a = i*137+rng()*50, r=35*Math.sqrt(i/count);
    const [x,y] = at(a,r);
    const piece = kind==='shell' ?
      P('M-3 6L-7 -1Q-8 -7 -4 -6Q0 -10 3 -6Q8 -7 8 -2L4 6Z',palette[3],palette[0],1) +
      L('M0 5L-5 -3M0 4L-1 -5M1 4L4 -4',palette[1],1.1)+L('M-3 6H3',palette[4],1.4) :
      kind==='splinter' ?
        P('M-4 4L-2 -10L5 -2L3 6L-2 8Z',palette[2],palette[0],1) +
        solid('M-3 4L-2 -9L2 -2L1 4Z',palette[4]) :
        P('M-6 1L-3 -5L2 -6L7 -1L5 4L0 6L-5 4Z',palette[1],palette[0],1.08)+
        solid('M-5 1L-2 -4L2 -5L6 -1L2 2L-4 3Z',i%3?palette[3]:palette[2]) +
        L('M-3 0L-1 -3L3 -3',palette[4],1.27);
    return G(x,y,piece,a,.57+rng()*.89,.64+rng()*.61);
  });
}

function prism(palette, style, tall) {
  const [ink,shade,face,lit,tip]=palette;
  const glow = palette===stone.sun?'light':palette===stone.amethyst?'luxviolet':palette===stone.rose?'luxrose':
    palette===stone.emerald?'luxjade':[stone.sapphire,stone.opal].includes(palette)?'luxice':lit;
  const cap=style==='obelisk' ? -36 : -42;
  return P('M-7 5L-10 -25L-6 -33L2 '+cap+'L10 -30L9 -4L4 6Z',face,ink,1.4) +
    solid('M-6 4L-9 -25L-4 -28L0 -22L0 4Z',glow) +
    solid('M0 4L0 -22L6 -26L9 -29L8 -4L3 5Z',shade) +
    solid('M1 1L1 -21L6 -25L5 -6Z',face) +
    P('M-10 -25L-6 -33L2 '+cap+'L10 -30L0 -22Z',glow,ink,.98) +
    solid('M-9 -26L-6 -32L2 '+cap+'L0 -23Z',tip) +
    solid('M0 -23L2 '+cap+'L7 -31L5 -27Z',face) +
    L('M-7 -24L-5 -4M-2 -20L-1 -15M4 -16L5 -22M-7 -29L-3 -34',tip,1.25) +
    solid('M-7 -10L6 -21L6 -17L-6 -5ZM-8 -14L-2 -19L-5 -14Z',tip+'88') +
    (tall ? glint(-4,-30,.94,tip):'');
}

export function crystals(seed, hue, group = 'fan') {
  const rng = randomFor(seed), radial=group==='bloom', thin=group==='needles';
  const base = stone[hue];
  const count=group==='obelisk'?3:thin?13:radial?10:7;
  const root=radial ? 0 : 7;
  return G(0,root,repeat(count,i=>{
    const a=radial?360*i/count+rng()*18:(i%2?-1:1)*(122-i*111/count+rng()*8);
    const len=(radial?.66:.43)+rng()*(radial?.34:.24);
    return G(0,0,prism(base,group,false),a,len*(thin?.53:1),len);
  }) + G(0,0,prism(base,group,true),rng()*26-13,group==='obelisk'?1.5:.94,1.07) +
    G(-2,1,prism(base,group,true),-46,.6,.77) +
    G(3,3,prism(base,group,false),63,.72,.68) +
    G(1,2,prism(base,group,true),166,.72,.56));
}

function outline(rng, count, jagged) {
  const p = Array.from({length:count},(_,i)=>at(360*(i+.33*rng())/count,35+rng()*9));
  if (jagged) return facets(p);
  const half = i => mix(p[i%count],p[(i+1)%count],.5).join(' ');
  return 'M'+half(count-1)+repeat(count,i=>'Q'+p[i].join(' ')+' '+half(i))+'Z';
}

export function basin(seed, edge, fill, style = 'pool') {
  const rng=randomFor(seed), palette=stone[edge];
  const lava=style==='lava', crag=style==='pit'||style==='geode'||style==='ice';
  const hole = outline(rng,crag?20:15,crag);
  const bank = G(0,2,P(hole,shadow,'none'),0,1.04) + P(hole,palette[2],palette[0],1.75) +
    G(-1,-1,P(hole,palette[3],palette[1],1.27),0,.94) +
    G(0,0,P(hole,fill,palette[0],2.1),0,.85);
  const inside = crag ? L('M-29 -6L-25 -14L-21 -23L-6 -30L4 -28M-30 4L-28 11L-22 16M5 30L15 25L19 24L27 12',palette[3],1.62) :
    L('M-31 -1Q-28 -18 -14 -24M-9 -28L-3 -29M14 25Q25 23 30 8M23 13L20 16M-24 13Q-18 22 -13 22',
      lava?'#ffcd32':'#cef1d8b8',1.75);
  const spin = rng()*360;
  const stones = repeat(style==='spring'?6:11,i=>{
    const a=spin+(i<5?-72+i*18:54+i*18)+rng()*8;
    const [x,y] = at(a,37+rng()*2);
    return G(x,y,block(rng,palette,6),rng()*24,.21+rng()*.23,.21+rng()*.19);
  });
  const waves = L('M-24 -6q5 -3 10 -1t11 0M-4 8q5 3 10 0t13 0M-14 16q5 -2 9 -1M7 -16q6 -2 10 0M-18 5l4 -1',
    '#c4f6ddab',1.55);
  const hot = L('M-26 5L-14 -1L-6 4L7 -6L15 -4L27 -13M-12 -22L-7 -13L-14 -1M-6 4L-10 13L-6 25M7 -6L4 -16L10 -22M14 -3L10 6L18 17', '#ffed81',2.55) +
    L('M-24 1L-15 -4L-10 -13M-7 8L4 0M16 7L13 5L16 0','#b9331d',1.87)+
    repeat(8,i=>mote(...at(i*45,17+rng()*8),.53,'fire'));
  if (style==='geode') return bank+inside+repeat(15,i=>G(...at(i*24,31),prism(stone[fill==='wine'?'ruby':fill==='emerald'?'emerald':'amethyst'],style,i%4===0),i*24+169+rng()*20,.42,.33+rng()*.28));
  if (style==='pit') return bank+inside + G(1,-2,P(hole,'#0d0b18',palette[1],1.6),0,.62)+
    repeat(11,i=>G(...at(i*33,33),P('M-4 0L-1 13L2 3L7 -3Z',palette[1],palette[0],1) + L('M-3 0L-1 6',palette[3],1.25),i*33)) + stones;
  if (style==='ice') return bank+inside+solid('M-25 -11L-6 -26L-10 -4L-19 6ZM-8 -6L6 -23L22 -13L8 -7L2 19Z','#b7fdff66') +
    L('M-27 4L-13 0L-8 -8L1 -5L10 -11L19 -9L25 -15M-13 0L-7 8L-11 19M1 -5L4 4L14 7L13 21M4 4L0 10','#dbffff',1.6)+stones;
  if (style==='whirl') return bank + inside + L('M-23 13C-42 -15 6 -42 23 -16C39 9 10 37 -13 20C-33 5 -11 -24 9 -16C31 -6 15 20 -4 12C-20 5 -5 -15 6 -6Q13 4 0 4','#d4ffea',2.2) + E(1,0,6,5,'pool',palette[0],1.2);
  return bank+inside+(lava?hot:waves)+stones + (style==='spring'?glint(-7,-8,1.56,'#ecffff')+glint(8,5,.8):'');
}

export function cleft(seed, hue, fill, kind='crack') {
  const rng=randomFor(seed), [ink,shade,face,lit,tip]=stone[hue];
  const deep=kind==='rift';
  const points=[[-46,7],[-31,-3],[-25,-2],[-16,-12],[-6,-1],[6,-8],[13,2],[27,-5],[36,3],[46,-2]];
  const lower = points.map(([x,y],i)=>[x+n(2*rng()),y+(i===0||i===9?1:deep?12:5)+n(4*rng())]);
  let body=P(facets([...points,...lower.slice().reverse()]),fill,ink,1.55);
  for(let i=1;i<points.length-1;i++) {
    const top=points[i], end=points[i+1], down=lower[i], bottom=lower[i+1];
    const edge=[top,end,[end[0]-2,end[1]-4],[top[0]+3,top[1]-10]];
    body+=P(facets(edge),i%2?face:lit,ink,.91)+
      L('M'+top.join(' ')+'L'+end.join(' '),tip,1.25)+
      P(facets([down,bottom,[bottom[0]-4,bottom[1]+7],[down[0],down[1]+3]]),i%2?shade:face,ink,.91);
  }
  return body + L('M-31 -3L-32 -16L-40 -22L-38 -28M-16 -12L-7 -21L-9 -33L-2 -38M-7 -21L6 -26M-6 6L-9 20L-3 27L-7 38M-9 20L-22 24L-27 33M13 8L22 23L21 33M22 23L32 27M27 -5L32 -17L27 -26L36 -33',ink,2.15) +
    L('M-29 -6L-30 -16M-13 -12L-5 -21L-7 -32M-7 11L-7 19L-1 26M17 11L24 22M29 -6L34 -16',lit,1.45) +
    (fill==='fire' ? L('M-31 0L-26 3L-16 -7L-6 4L4 -3L13 7L28 -1L35 6','#ffdb5b',2.25) : '');
}

export function ripples(seed, hue, type = 'dunes') {
  const rng=randomFor(seed), [ink,shade,face,lit,tip] = stone[hue];
  return repeat(5,i=> {
    const x=(rng()-.5)*8, y=-29+i*14;
    const s=i===2?1:.54+rng()*.33;
    return G(x,y,solid('M-42 6Q-29 0 -23 -6Q-5 -13 11 -3T41 -4Q21 10 2 4Q-13 -2 -22 2Z',face+'b0')+
      solid('M-40 5Q-18 -14 -2 -8Q11 -3 20 -2Q-8 -6 -15 -3Z',lit)+
      L('M-31 0Q-17 -11 -4 -7T15 -1M20 0L29 -1',tip,1.64) +
      L('M-19 4Q-12 1 -4 5T17 7M-32 6L-26 5',shade+'c9',1.38) +
      (type==='surf'?L('M-22 -5Q-21 -13 -14 -11Q-11 -15 -6 -10M12 -3Q14 -9 18 -5Q24 -7 25 -4',tip,2.2):''),0,s,.84);
  });
}
