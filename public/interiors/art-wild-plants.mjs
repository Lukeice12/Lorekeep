import { C, E, G, L, P, repeat } from './prop-ink.mjs';
import { at, n, solid, placement, randomFor, leaves, mote, glint, ink, white, shadow, spray } from './art-wild-ink.mjs';

function leaf(palette, style, light) {
  const [line,deep,face,lit,edge] = palette;
  const color = light ? lit : face;
  if (style === 'fern') {
    const fringe = 'M0 0' + repeat(6,i=>{
      const y = -i*5.7, w = 12-i*1.35;
      return 'Q'+ n(-w*1.02)+' '+n(y+1)+' '+n(-w)+' '+n(y-9)+'Q-4 '+n(y-9)+' 0 '+n(y-4);
    }) +'Q-4 -38 1 -44Q5 -37 0 0Z';
    return P(fringe,color,line,1.15) + G(0,0,P(fringe,light?face:deep,line,1),0,-1,.94) +
      L('M0 3Q-1 -16 1 -40M-1 -5L-9 -8M-1 -11L-8 -14M0 -17L-8 -20M0 -22L-6 -25M0 -28L-4 -31',edge,1.12);
  }
  if (style === 'grass' || style === 'kelp') {
    const wavy = style==='kelp';
    return P(wavy ? 'M0 3C-15 -1 4 -14 -7 -23Q-16 -32 -3 -46Q-4 -31 5 -29C17 -17 -5 -12 3 2Z' :
      'M0 2Q-8 -8 -6 -21Q-5 -32 -11 -43Q7 -28 3 -5L5 -2Z', color,line,1.18) +
      L(wavy ? 'M0 0C-8 -10 8 -17 -1 -26Q-8 -33 -5 -39' : 'M0 -1Q-5 -10 -4 -21T-8 -38',edge,1.2) +
      solid(wavy ? 'M1 -4Q-4 -11 4 -20Q10 -23 0 -29Q10 -26 7 -18Q0 -8 1 -4Z' :
        'M1 0Q-3 -8 -1 -24L-7 -37Q5 -25 2 -6Z',line+'70');
  }
  const split = style === 'split', blade = style === 'blade', thorn = style === 'thorn';
  const d = split ? 'M0 2C-6 2 -17 -6 -15 -19L-5 -17L-16 -23Q-15 -32 -11 -36L-5 -29L-8 -37L0 -44Q11 -42 12 -33L6 -28L15 -31L17 -20L8 -15L16 -16Q17 -4 0 2Z' :
    blade ? 'M0 3Q-11 -7 -7 -20L1 -44L8 -19Q9 -5 0 3Z' :
    thorn ? 'M0 0Q-7 -3 -6 -12L-11 -18L-6 -15L-7 -26L-11 -30L-6 -28L1 -45L4 -28L9 -31L6 -24L8 -15L11 -17L7 -7L2 1Z' :
    'M0 1C-11 -2 -16 -18 -9 -28Q-4 -34 3 -43Q15 -30 11 -16Q10 -5 0 1Z';
  return P(d,color,line,1.35) + solid(blade||thorn?'M0 1Q-2 -12 1 -41L6 -18L5 -8Z':
    'M0 0Q-2 -14 2 -39L8 -28L7 -23L11 -18L6 -12L8 -10Z',line+'68') +
    L(blade||thorn?'M0 -2Q-2 -12 1 -40M-3 -12L-4 -19':'M0 -2Q-2 -12 2 -39M0 -9L-9 -17M0 -19L-6 -27M1 -24L6 -29M0 -13L8 -22',edge,1.23);
}

export function plume(seed, palette, style = 'fern', count = 7, trim = '') {
  const rng = randomFor(seed), colors = leaves[palette];
  const spin = rng()*45;
  const spread = ['grass','kelp'].includes(style) ? 265 : 360;
  const leafA = leaf(colors,style,true), leafB = leaf(colors,style,false);
  const crown = repeat(count,i => {
    const a=spin+spread*(i/count-.5)+rng()*28;
    return G(0,spread<360?5:0,i%3 ? leafB : leafA,a,(i%3===0?-.92:.94)*(.71+rng()*.33),.71+rng()*.26);
  }) + repeat(Math.ceil(count*.6),i=>G(0,1,i%3 ? leafA : leafB,spin-99+i*137,.61,.38+rng()*.25));
  return crown + (trim ? flower(0,0,1.03,trim,7) :
    G(0,0,leafA,-24,.49,.35)+G(0,0,leafB,16,.47,.3)+G(0,0,leafA,134,.32,.28));
}

export function flower(x, y, s, hue = 'pink', petals = 6, form = 'petal') {
  const [line,dark,mid,light,tip] = leaves[hue];
  const pointed = form==='star', narrow=petals>8;
  const w = narrow ? .63 : 1;
  const path = pointed ? 'M0 1L-4 -7L0 -15L4 -7Z' :
    'M0 2C-2 -1 -8 -6 -4 -11Q-2 -14 0 -11Q5 -14 5 -8Q5 -4 0 2Z';
  return G(x,y,repeat(petals,i=>G(0,0,
    P(path,i%3?mid:light,line,.85) + solid('M-3 -9L0 -6L2 -10L0 -1Z',tip+'ad'),
    360*i/petals,w,i%2?1:.9)) +
    C(0,0,narrow?5.7:4,hue==='sea'?'luxice':'amber',dark,1.1) +
    L('M-2 0L-1 -2M1 1L2 0',white,1.35),0,s);
}

export function blooms(seed, hue, palette = 'oak', count = 6, style = 'petal') {
  const rng = randomFor(seed), spin=rng()*90;
  const petals = style==='daisy'?11:style==='star'?6:5;
  return repeat(count+3,i=> {
    const [x,y] = at(137*i+spin,8+rng()*6);
    return G(x,y,leaf(leaves[palette],'broad',i%3),spin+i*137,.55+rng()*.25,.45+rng()*.33);
  }) + repeat(count,i=>{
    const [x,y] = at(i*137+spin, count===1 ? 0 : Math.sqrt(i/count)*29);
    return G(x,y,flower(0,0,count===1 ? 1.94 : (1.22+rng()*.36)/(1+i*.11),hue,petals,style),i*32);
  });
}

export function grasses(seed, palette, trim = 'wheat') {
  const rng = randomFor(seed), [line,deep,face,lit,tip] = leaves[palette];
  const ears = trim === 'rush' ? P('M-2 1L-3 -11Q-1 -17 2 -13L3 -1Z','walnut',line,1) + L('M0 -2L-1 -11','#d08a56',1.25) :
    trim === 'fluff' ? P('M-1 0Q-9 -1 -6 -7L-4 -8Q-4 -15 1 -11Q6 -12 6 -6Q9 -1 1 0Z','porcelain',line,1) + L('M-3 -6L-1 -3M2 -9L0 -4','#baa98b',1.2) :
    trim === 'wheat' ? P('M0 1L-4 -4L-1 -3L-4 -10L-2 -9L0 -18L2 -9L4 -12L3 -6L5 -8L4 -4Z','straw',line,1) + L('M0 -3V-14M-2 -4L-3 -8',white,1) :
    trim === 'plain' ? '' : flower(0,0,.58,trim,5,'star');
  return repeat(3,k=>{
    const [x,y] = [[-15,-2],[14,1],[-3,18]][k];
    return G(x,y,repeat(8,i=>{
      const a=i*44+rng()*29;
      return G(0,0,P('M0 0Q-7 -12 -3 -18Q-1 -22 -3 -32Q8 -20 2 -1Z',i%3?face:lit,line,1.2)+
        L('M0 -2Q-2 -11 0 -16L-2 -28',tip,1),a,.71,.46+.32*rng());
    }) + repeat(3,i=>G(0,0,L('M0 1Q-2 -12 0 -22',line,2.1)+L('M-.4 1Q-3 -12 -.5 -22',lit,.95)+G(0,-21,ears),
      -41+i*42+rng()*16,.93,.72+rng()*.23)),k===2?24:-14+k*26);
  });
}

function cap(palette, type, i) {
  const [line,dark,face,lit,tip] = leaves[palette];
  const spots = 'M-6 1l2 -3l3 2l-2 3ZM2 5l2 -2l1 3l-2 1ZM3 -3l1 -3l2 1l-1 3ZM-8 4l1 2l-2 1Z';
  const lamellae = repeat(14,k=>{
    const a = k*360/14;
    return 'M'+at(a,5).join(' ')+'L'+at(a+14,11).join(' ');
  });
  return E(1,3,12.5,11,shadow,'none') +
    P('M-12 -4Q-7 -13 3 -12Q11 -11 12 -2Q16 6 6 10Q-3 15 -10 8Q-15 3 -12 -4Z',i%3 ? face : lit,line,1.35) +
    (type==='cup' ? L(lamellae,tip,1.05)+E(0,-1,7,6,dark,line,1.1)+E(0,-1,4,3,line,'none') :
      solid('M-12 2Q3 12 11 -5Q15 6 6 10Q-6 15 -12 2Z',line+'70') +
      (type==='spotted'?solid(spots,white):L(lamellae,tip+'99',.86)) +
      (type==='glow'?mote(0,0,.97,palette==='amethyst'?'plum':'emerald'):E(-1,-2,2,1.5,tip,'none'))) +
    L('M-10 -3Q-8 -8 -4 -9M-2 -10L1 -10',tip,1.7);
}

export function fungi(seed, palette, type = 'spotted', count = 5) {
  const rng = randomFor(seed), spin=rng()*360;
  const ring = type === 'ring';
  return repeat(count,i=>{
    const a = spin + (ring?i*360/count:i*137);
    const r = ring ? 36 : 6+26*Math.sqrt(i/count);
    const [x,y] = at(a,r);
    const s = ring ? .48+rng()*.31 : (1.5+rng()*.31)/(1+i*.24);
    return G(x,y,cap(palette,ring?'spotted':type,i),rng()*65,s);
  }) + (ring ? repeat(10,i=>mote(...at(i*36+spin+18,31),.48,'light')) : '');
}

export function lily(seed, palette, hue, one = false) {
  const rng = randomFor(seed);
  return repeat(one?1:6,i=>{
    const [x,y] = at(i*137+25,one?0:30*Math.sqrt(i/6));
    return G(x,y, P('M-2 2L13 11Q10 17 2 17L0 15L-1 17Q-13 18 -17 7L-16 5L-18 4Q-21 -10 -7 -16Q1 -20 9 -15L8 -13L11 -14Q22 -7 16 6Z',leaves[palette][i%2?2:3],leaves[palette][0],1.4) +
      solid('M-16 5Q-4 14 2 9L10 13Q7 17 0 14L-3 16Q-15 14 -16 5Z',leaves[palette][0]+'59') +
      L('M-1 2L-9 -11M0 1L8 -11M-2 1L-15 1M-2 2L-8 10M-1 1L4 13',leaves[palette][1],.96)+
      L('M-15 -2Q-14 -11 -6 -14M-3 -14L1 -15',leaves[palette][4],1.4),rng()*360,one?2.2:1.07-i*.057);
  }) + flower(-4,-2,one?1.95:1.33,hue,10,'star')+flower(-4,-2,one?1.35:.86,hue,7,'star');
}

export function cactus(seed, palette, style) {
  const rng = randomFor(seed), [line,dark,face,lit,tip] = leaves[palette];
  const barrel = style === 'barrel';
  const pad = (i) => E(0,0,14,15,dark,line,1.5) + E(-1,-1,12,13,face,'none') +
    (barrel ? repeat(10,k=> G(0,0, P('M0 0Q-6 -5 0 -14Q4 -6 0 0Z',k%2?face:lit,line,.55) +
      L('M0 -5L-2 -8M0 -8L1 -12',tip,1.35),36*k)) :
      L('M-6 -10Q-13 0 -6 10M-1 -12Q-6 0 -1 12M4 -10Q0 0 4 10',lit,2.2)+
      L('M-9 -6l-2 -3m2 3l1 -3M-4 3l-2 -4m2 4l2 -3M3 -3l-2 -4m2 4l2 -3M6 7l-2 -3m2 3l1 -3',tip,1.05)) +
    (i%2===0 ? flower(-2,-6,.62,style==='pear'?'flame':'pink',6) : C(0,0,2.4,lit,line,1.1));
  if (style==='column') return repeat(4,i=>G(0,0,
    P('M-5 5Q-10 -14 -7 -26L-3 -34L6 -30Q7 -6 4 4Z',face,line,1.8) +
    L('M-3 -4Q-6 -11 -3 -28M2 -4L3 -26',lit,1.6)+G(0,-28,pad(i),0,.72),i*91+rng()*30,1,.71+rng()*.35)) +
    G(0,0,pad(0),0,1.37);
  return placement(barrel?[[16,19,1.25],[-14,-8,1.83],[28,-14,.78],[-22,25,.75]]:
    [[-21,-16,.8,-26,1.14],[13,-19,1.06,22,1.35],[26,11,.95,68,1.17],[-17,17,1.15,28,1.53],[1,1,.98,0,1.32]],pad);
}

export function litter(seed, hue, type = 'leaf', count = 14) {
  const rng = randomFor(seed), palette = leaves[hue];
  const items = {
    leaf: i=>G(0,0,leaf(palette,i%2 ? 'broad' : 'split',i%3),0,.35,.37),
    acorn: i=> E(0,1,5,7,'oak',ink,1.1)+P('M-6 0Q-7 -6 -2 -7L-1 -10L1 -8L1 -7Q7 -6 6 0Z',palette[1],ink,1)+
      L('M-4 -3L-2 -1M-1 -5L1 -2M-2 2L-1 5',white,.98),
    cone: i=>P('M0 -11Q12 0 5 7Q0 11 -5 7Q-12 0 0 -11Z','walnut',ink,1)+
      L('M-4 -4L0 -1L4 -4M-6 0L-3 3L0 0L3 3L6 0M-4 4L0 7L4 4',palette[4],1.5),
    tuft: i=>P('M0 3Q-6 0 -7 -6L-2 -2L0 -10L2 -2L7 -7Q6 1 0 3Z',palette[2],palette[0],.95) +
      L('M0 2L0 -6M-1 1L-4 -3',palette[4],.9),
    flake: i=>P('M0 -8L2 -3L7 -4L4 0L7 4L2 3L0 8L-2 3L-7 4L-4 0L-7 -4L-2 -3Z',palette[3],palette[0],.91) + glint(0,0,.88),
    petal: i=>P('M0 7Q-10 -1 -4 -7L0 -5L4 -7Q9 0 0 7Z',palette[i%2?2:3],palette[0],1) + L('M-3 -4L0 3',palette[4],1.35),
    twig: i=>P('M-3 9L-1 1L-5 -5L0 -2L2 -10L3 -5L7 -6L3 -3L0 6Z',palette[2],palette[0],1)+L('M0 0L2 -6',palette[4],1),
  };
  return spray(seed,count,type==='leaf'?30:33,.65,1.4,items[type]) +
    repeat(count,i=> {
      const [x,y] = at(i*137,7+rng()*35);
      return G(x,y,solid('M-1 -1L2 0L0 2Z',palette[i%3+1]),rng()*360);
    });
}
