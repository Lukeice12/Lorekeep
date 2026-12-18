import { C, E, G, L, P, repeat } from './prop-ink.mjs';
import { at, pt, n, solid, placement, randomFor, leaves, mote, white } from './art-wild-ink.mjs';

// Each crown is built in tiers. The silhouette of each spray has forked
// tips, with shorter, warmer strokes grouped on its sunlit shoulder.
function pad(rng, palette, lit, tooth) {
  const [ink, dark, mid, light, tip] = palette;
  const count = tooth ? 15 : 12;
  const r = Array.from({length:count}, () => 10 + rng() * 4);
  const a = i => 360 * i / count;
  const edge = (i, k, d) => pt(a(i+k),r[i % count] * d);
  const path = 'M' + edge(0,0,.81) + repeat(count, i => {
    const next = edge(i+1,0,.81);
    return tooth ? 'L' + edge(i,.035,1.08) + 'L' + edge(i,.41,.92) + 'L' + edge(i,.55,1.16) + 'L' + next :
      'Q' + edge(i,.04,1.2) + ' ' + edge(i,.48,.99) + 'Q' + edge(i,.87,1.27) + ' ' + next;
  }) + 'Z';
  const face = lit < 0 ? dark : lit < 2 ? mid : light;
  const seam = lit > 1 ? mid : dark;
  const bright = lit < 0 ? mid : lit > 0 ? tip : light;
  let marks = '', flecks = '';
  for (let i=0; i<10; i++) {
    const [x,y] = at(i*139, 2+Math.sqrt(i)*2.15);
    const d = 'M' + x + ' ' + y;
    if (x+y > 3) marks += d + 'q1 2.8 3.2 .1l-.5 2q-3 .8 -4.7 -1.5Z';
    else flecks += d + (i%2 ? 'q-1 -3 2 -3l-2 3.8Z' : 'l-2 -2.7 2.5 1 .8 -1.8Z');
  }
  return P(path,face,ink,.98) +
    solid('M-10 3Q-7 6 -4 5L-4 7Q0 5 1 7Q4 4 5 6L6 3Q10 3 10 -3L11 1Q9 11 1 11Q-8 12 -10 3Z',ink+'62') +
    solid(marks,seam) + solid(flecks,bright) +
    L('M-10 -2q0 -4 3 -4l.2 -1.6M-4 -9q1 -2 3 -1.3M3 -6l2 -1',bright,.84);
}

const barks = {
  old: ['#302223','#67402b','#a86b40','#e9b574'],
  birch: ['#31272c','#867669','#e1d3b9','#fff5dc'],
  char: ['#201921','#352732','#544049','#a89878'],
  frost: ['#292739','#645454','#997763','#e6fbff'],
  bone: ['#342335','#7d6569','#d2a990','#fff3cd'],
  blight: ['#190f20','#431d35','#832c40','#ef7653'],
  cedar: ['#2e1d1b','#733c2c','#ad592f','#eb9650'],
  bog: ['#242226','#4e4532','#7c693d','#b3ac64'],
};

function limb(wood, burnt = false) {
  const [ink,dark,mid,tip] = barks[wood];
  return P('M-4 1Q-9 -6 -5 -12L-7 -19L-14 -24L-16 -32L-20 -36L-14 -33L-12 -27L-10 -32L-11 -25L-6 -23L-6 -29L-2 -32L-3 -39L0 -35L5 -43L3 -36L8 -38L1 -33L-3 -28L-2 -20L2 -15L8 -21L9 -28L14 -33L11 -26L12 -24L18 -27L12 -21L12 -17L7 -15L3 -9L6 -3L5 2Z',dark,ink,1.4) +
    solid('M-3 0L-5 -7L-3 -11L-6 -20L-12 -24L-14 -29L-11 -25L-5 -22L-4 -29L-1 -32L-4 -27Q-5 -23 -1 -17L0 -11Q-3 -5 1 -2Z',mid) +
    L('M-3 -4Q-4 -8 -2 -10L-5 -19M-4 -23L-5 -28M3 -12L9 -19L9 -22',tip,1.05) +
    L('M0 0L-1 -6L1 -10M0 -15L-3 -19M3 -6L2 -8',ink,1) +
    (burnt ? L('M-2 -16L-2 -14L0 -13L-1 -8M5 -14L7 -16M-12 -26L-11 -24','#f16f28',1.25) : '');
}

// Broad buttresses twist away from the core below the main forks. Leave a
// gap between crown lobes on old trees to reveal these growth lines.
function twist(wood) {
  const [ink,dark,mid,tip] = barks[wood];
  return P('M-8 3Q-3 -6 -11 -15L-14 -24L-21 -31L-13 -27Q-7 -26 -7 -19Q-1 -13 1 -21L0 -29L6 -34L6 -41L10 -35L15 -36L7 -30Q4 -26 11 -23L18 -24L24 -28L19 -21L12 -19L14 -15L6 -17Q1 -10 6 -5L8 4Z',dark,ink,1.35) +
    solid('M-5 3Q-2 -8 -9 -15L-13 -24Q-6 -17 -5 -12C8 -16 -2 -27 8 -31Q1 -17 10 -20Q1 -15 0 -7L2 1Z',mid) +
    L('M-4 -1Q-1 -6 -5 -11M-8 -15L-11 -22M-2 -13Q2 -14 2 -21M10 -21L16 -22',tip,1.05) +
    L('M1 -2Q-1 -9 5 -14M-5 -14L-7 -18M-4 -7L-7 -11',ink,1.04);
}

function heart(wood, cavity) {
  const [ink,dark,mid,tip] = barks[wood];
  return P('M-18 2L-15 -11L-8 -15L0 -14L9 -17L15 -12L16 -4L20 6L13 12L9 16L4 14L-5 17L-8 14L-14 14L-17 8Z',mid,ink,1.5) +
    P('M-15 -3Q-15 -15 1 -13Q14 -15 15 -2Q19 11 4 13Q-15 17 -15 -3Z',cavity?dark:'pine',ink,1.5) +
    (cavity ? E(1,1,11,9,ink,'none') + L('M-10 5Q-4 11 4 9L10 6',mid,1.5) :
      L('M-13 0Q-12 11 1 10Q13 10 12 0Q11 -12 0 -11Q-11 -10 -10 -2Q-8 7 0 7Q8 8 9 2Q10 -7 2 -8Q-5 -9 -6 -2Q-7 5 1 4Q6 4 5 0Q3 -6 0 -4Q-3 -2 1 1M-12 -7L-4 -3L-9 -5M12 7L5 3M5 -12L4 -7',dark,1.15)) +
    L('M-15 1L-14 -6L-11 -11M-8 -12Q-5 -14 0 -13M10 -12L13 -10',tip,1.35);
}

export function bare(seed, wood = 'old', form = 'dead') {
  const rng = randomFor(seed), stump = form === 'stump' || form === 'hollow';
  const count = stump ? 6 : form === 'snag' ? 4 : 6;
  const spin = rng()*70;
  const branch = limb(wood,wood === 'char'), curl = twist(wood);
  const hollow = form !== 'stump';
  return repeat(count,i => {
    const length = (.62+.37*rng()) * (i%3===0 && !stump ? .64 : 1);
    return G(0,0,i%3===0 || stump ? curl : branch, spin + i*360/count+rng()*32, (rng()>.5?-1:1)*(stump ? .92 : .78),length);
  }) + G(0,0,heart(wood,hollow),spin,stump ? 1.32 : .62) +
    (wood === 'char' ? mote(0,0,.72,'fire') + mote(7,-9,.45,'fire') :
      wood === 'frost' ? P('M-13 -2Q-17 -12 -8 -12Q-2 -16 6 -10L3 -6L-5 -8L-11 -1Z','porcelain','#5f7688',1) :
      wood === 'blight' ? E(0,0,5,3,'fire','#211329',1)+E(0,0,1.1,3,'#211329','none') : '');
}

export function crown(seed, leaf, form = 'adult', wood = 'old', trim = '') {
  const rng = randomFor(seed);
  const palette = leaves[leaf];
  const sparse = form === 'sapling' || form === 'young' || form === 'windswept';
  const giant = form === 'giant', shrub = form === 'shrub';
  const t = ['birch','flame','gold','jungle','palm','blood','sea'].includes(leaf);
  const count = ({sapling:4,young:6,windswept:5,shrub:5,giant:13,open:7,adult:9})[form];
  const spin = rng() * 72;
  const stem = limb(wood), trunk = twist(wood);
  let trunks = '', sprays = '';
  for (let i=0; i<count; i++) {
    const a = spin + i*360/count + rng()*18;
    const r = (shrub ? 15 : giant ? 23 : 21) + rng()*(giant ? 8 : 7);
    const [x,y] = at(a,r);
    const s = (giant ? .76 : shrub ? 1.37 : sparse ? .76 : .93) + .23*rng();
    if (!shrub) trunks += G(0,0,giant || i%3===0 ? trunk : stem,a+5,.54+.26*rng(),r/37);
    if (giant && (i===2 || i===3 || i===10)) continue;
    sprays += G(x,y,pad(rng,palette, x+y>7 ? -1 : 0,t),rng()*33-16,s,s*(.75+.28*rng()));
  }
  const frontCount = giant ? 7 : form==='open' ? 3 : sparse ? 2 : 5;
  for (let i=0; i<frontCount; i++) {
    const a = spin - 36 + i*360/frontCount + rng()*15;
    const [x,y] = at(a,(giant?19:shrub?9:13)+rng()*3,-1,-1);
    if (giant && (i===2||i===6)) continue;
    sprays += G(x,y,pad(rng,palette,x+y<5 ? 2 : 1,t),rng()*30-15,giant?.99:1.15);
  }
  if (!sparse && !giant && form!=='open') sprays += G(-1,-3,pad(rng,palette,2,t),0,1.06);
  if (giant) {
    const [x,y] = at(spin-49,13);
    sprays += G(x,y,pad(rng,palette,2,t),-18,1.17);
  }
  if (trim === 'willow') {
    sprays += repeat(12,i => {
      const [x,y] = at(i*30,22);
      return G(x,y,P('M0 0Q10 -8 19 -3Q14 -2 13 0Q6 2 0 0Z',leaf==='moon'?'luxice':palette[3],palette[0],.72)+
        L('M2 -1Q10 -4 15 -3M2 2Q9 6 19 1M3 4Q12 8 15 6',palette[4],1),i*30-22);
    });
  } else if (trim) {
    const luminous = ['light','emerald','crystal','plum'].includes(trim);
    sprays += repeat(shrub?8:13,i=>{
      const [x,y] = at(137*i,6+rng()*24);
      return luminous ? mote(x,y,.4+.4*rng(),trim) :
        G(x,y,C(-2,1.2,2.4,trim,palette[0],.72)+C(2,0,2.7,trim,palette[0],.8)+
          C(1.2,-1,.88,white,'none')+C(-2.6,.6,.7,white,'none'),rng()*360,.8+rng()*.52);
    });
  }
  return trunks + (shrub ? '' : G(0,0,heart(wood,true),0,giant?.79:.64)) + sprays;
}

export function needles(seed, leaf, form = 'adult', snow = false) {
  const rng = randomFor(seed);
  const [ink,deep,mid,light,tip] = leaves[leaf];
  const count = ({sapling:5,young:7,adult:9,giant:12,open:6})[form];
  const tiers = form==='giant'?4:form==='sapling'?2:3;
  const spin = rng()*60;
  let tree = '';
  for (let layer=0;layer<tiers;layer++) {
    const branches = count-layer;
    tree += repeat(branches,i=>{
      const a = spin + i*360/branches + layer*23 + rng()*18;
      const [x,y] = at(a,1);
      const bright = (a+45)%360>260 || (a+45)%360<67;
      const face = layer===0&&!bright ? deep : layer<2&&!bright ? mid : light;
      const len = (.66+rng()*.33)*(1-layer*.62/(tiers-1));
      const width = len*(form==='giant' ? .88 : form==='sapling' ? .82 : 1.14);
      const branch = P('M0 1L-7 -4L-6 -8L-13 -17L-9 -16L-12 -23L-7 -21L-10 -32L-5 -27L-6 -38L-3 -35L0 -46L3 -36L6 -39L5 -29L10 -33L7 -24L12 -26L8 -16L12 -18L7 -9L8 -7Z',face,ink,1.3) +
        solid('M0 -43L3 -34L6 -37L4 -27L8 -30L6 -22L10 -24L7 -15L10 -16L6 -8L7 -7L0 0Z',ink+'64') +
        solid('M-8 -21L-3 -16L-6 -29L-2 -24L-3 -35L0 -39L0 -12L-5 -9L-4 -12L-9 -17L-5 -15Z',tip+'80') +
        L('M0 -3V-38M0 -9L-9 -18M1 -11L7 -20M0 -22L-6 -28M1 -24L5 -30M-1 -16L-6 -22M1 -18L8 -26',ink+'bc',1.05) +
        L('M-1 -28L-3 -33M-4 -20L-6 -25M-3 -13L-7 -17M0 -40V-43',tip,1.25) +
        (snow ? P('M-5 -31Q-7 -34 -3 -35Q-5 -40 0 -42L4 -35L2 -32Q9 -28 6 -25L2 -26Q4 -21 0 -20Q-2 -23 -4 -21Q-11 -22 -7 -27L-3 -26Z','#d4e5e9','#4f7588',1) +
          L('M-4 -31L-1 -34L0 -39M-5 -24L-3 -25L1 -24M3 -30L4 -29','#fffef6',2.4) : '');
      return G(x,y,branch,a,width,len);
    });
  }
  return tree + G(0,0,pad(rng,leaves[snow?'snow':leaf],2,true),0,.6);
}

export function palm(seed, leaf, form = 'adult') {
  const rng = randomFor(seed), [ink,dark,mid,light,tip] = leaves[leaf];
  const count = form==='sapling'?5:form==='fan'?12:9;
  return repeat(count,i=>{
    const a = i*360/count+rng()*24;
    const size = .78+rng()*.2;
    const flat = form==='fan';
    return G(0,0,P(flat ?
      'M0 0L-10 -27L-7 -35L-3 -24L-4 -38L1 -43L4 -41L4 -29L7 -40L12 -35L7 -21L13 -28Q14 -11 0 0Z' :
      'M0 0Q-11 -6 -8 -17L-3 -14L-8 -21L-7 -29L-3 -23L-5 -32Q-1 -40 9 -45L6 -40L8 -32L2 -29L8 -30L9 -23L2 -19L9 -20L7 -12Q6 -8 0 0Z',
      i%3===0?dark:i%3===1?mid:light,ink,1.25) +
      (flat ? L('M0 -2L-7 -31M0 -2L0 -39M0 -2L3 -26M0 -2L9 -35',tip,1.2) :
        solid('M0 -2Q-2 -27 8 -44Q-3 -39 -4 -32L-1 -19L-7 -26L-6 -21L-1 -11L-7 -15Z',tip+'6c')+
        L('M0 -3Q-1 -30 7 -41M-1 -24L-3 -30M0 -13L-6 -20M2 -26L8 -31M2 -17L7 -22',ink,.94)+
        L('M-2 -15Q-2 -33 7 -42',tip,1.15)),a,size,size*(i%3===0?.85:1));
  }) + repeat(3,i=>G(0,0,P('M0 5Q-8 -6 -2 -22Q7 -18 0 5Z',light,ink,1.2) + L('M0 1L-2 -20',tip,1.2),36+i*120)) +
    placement([[-3,1,.9],[3,-2,.75],[2,4,1]],()=>C(0,0,3.8,'walnut',ink,1)+C(-1,-1,.91,white,'none'));
}

// Splintered ends, peeled bark and knots distinguish trunks from cut lumber.
export function log(seed, wood = 'old', coat = 'moss') {
  const rng = randomFor(seed), [ink,dark,mid,tip] = barks[wood];
  const forks = repeat(3,i=> G(i*23-24,0,limb(wood,wood==='char'),i%2?151:18,.46,.73+rng()*.23));
  const grain = repeat(13,i=>{
    const x = n(-39 + rng()*50), y=n(-12+i*1.93);
    return 'M'+x+' '+y+'q7 -2 13 .2t'+n(8+rng()*13)+' -.5';
  });
  return forks + P('M-40 -11L-17 -14L-8 -12L8 -14L31 -11L43 -15L39 -7L46 -4L36 0L43 5L38 8L44 14L22 11L16 14L-15 12L-26 14L-40 12Z',mid,ink,2) +
    solid('M-39 4Q-8 9 15 5L28 9L41 6L37 9L42 13L23 10L16 13L-39 11Z',dark) +
    L(grain,ink+'ac',1) + L('M-37 -9L-16 -11L-12 -9L6 -10M9 -9L30 -8M37 -4L44 -5',tip,1.35) +
    E(-39,0,6,12.5,'pine',ink,1.7)+ E(-39,0,3.8,9,'none',dark,1) + E(-39,1,1.6,4,dark,'none') +
    E(9,-1,7,3.7,mid,dark,1.3) + E(9,-1,4,1.7,dark,ink,.8) +
    (coat==='plain'?'':repeat(4,i=>G(-28+13*i,-6+rng()*9,pad(rng,leaves[coat],i%2+1,false),rng()*24,.56,.43)));
}

export function roots(seed, wood = 'old', sprouts = 'oak') {
  const rng = randomFor(seed), [ink,dark,mid,tip] = barks[wood];
  return repeat(5,i=>G(-21+10*i,1,i%2 ? twist(wood) : limb(wood),i%2 ? 144+rng()*20 : 6+rng()*30,.57,.68+rng()*.16)) +
    P('M-46 -5Q-32 -19 -20 -10Q-9 -1 4 -11Q14 -19 25 -14L44 -18L31 -9L43 -4L22 -4Q10 4 24 7L45 21L31 16L25 20L30 14L17 11Q0 5 -10 16L-23 23L-18 16L-30 18Q-19 10 -10 5Q-22 8 -31 2L-41 8L-37 -2Z',dark,ink,1.75) +
    solid('M-39 -6Q-30 -15 -21 -7Q-8 2 6 -10Q19 -18 31 -12L14 -8Q6 -6 5 0Q-1 0 -14 12L-9 4L-19 3Q-24 -4 -33 -4Z',mid) +
    L('M-35 -7Q-30 -10 -22 -6Q-11 0 0 -6M-9 3Q-3 2 5 -5L14 -9M13 -12L22 -13M10 4L21 8',tip,1.3) +
    L('M-28 -5Q-22 2 -8 1M-20 15L-9 8M16 -5L26 -7M13 3Q4 0 14 -5',ink,1.1) +
    repeat(4,i=>G(i*17-26,(i%2?-6:7)+rng()*2,pad(rng,leaves[sprouts],i%3,false),i*60,.52));
}
