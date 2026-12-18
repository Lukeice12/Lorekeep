import { C, E, G, L, P, R, repeat, wheel, poly, star, stud, nails, roll } from './prop-ink.mjs';
import { at, pt, n, solid, placement, randomFor, glint, ink, white, shadow } from './art-wild-ink.mjs';
import { mirror, band, skull, rune, crest, kit } from './art-depths-ink.mjs';

const liquids = {
  blood:['#450e1ce6','#97172be2','#d54d40'], trail:['#561321','#96172c','#e46c48'],
  smear:['#4c1620','#811224','#de644f'], mud:['#321c14b8','#754126cd','#ae7742'],
  ale:['#743d17ad','#bb741ba6','#f6d884'], scorch:['#160f1ba8','#261d26ae','#a05224'],
  oil:['#111826da','#2a3541d8','#82a997'], water:['#194260ba','#4085a991','#b8e4ed'],
  acid:['#224122b3','#699620cb','#deef77'], ink:['#121026e6','#241633e6','#60568a'],
  wine:['#470d2fcb','#7d1330c7','#c75a6d'], ash:['#33293685','#514348a8','#968589'],
};

function blot(rng,liquid,rough) {
  const count=rough?20:13, [edge,face,tip]=liquid;
  const r=Array.from({length:count},()=>11+rng()*6);
  const a=i=>360*i/count;
  const line='M0 -'+n(r[0])+repeat(count,i=>{
    const d=rough?r[i]*(rng()*.7+1):r[i]+rng()*7;
    return 'Q'+pt(a(i+.4),d)+' '+pt(a(i+1),r[(i+1)%count]);
  })+'Z';
  return P(line,face,edge,1.05)+
    solid('M-12 -2Q-8 -14 4 -11Q-8 -7 -12 -2ZM-12 2L-10 5L-9 3Z',tip+'a0')+
    L('M5 10Q12 8 11 3M6 -8L9 -6',edge,.82);
}

export function stain(kind) {
  const rng=randomFor(kind), liquid=liquids[kind], rough=['scorch','ash','blood','acid'].includes(kind);
  if(kind==='trail')return placement([[-37,9,.28],[-24,2,.56],[-12,-5,.34],[1,1,.69],[14,-6,.62],[27,-5,.4],[36,-11,.53]],i=>
    blot(rng,liquid,true)+C(-3,22,4,liquid[1],'none')+C(11,i%2?24:-22,2.4,liquid[0],'none'));
  if(kind==='smear')return repeat(10,i=>G(0,-24+i*5,
    P('M-41 -1L-14 -4L-9 -3L11 -5L40 0L17 2L12 1L0 4L-12 1L-27 4L-23 0Z',liquid[i%2],'none'),
    -17+rng()*12,.62+rng()*.39,.36+rng()*.65))+G(-20,5,blot(rng,liquid,true),0,1.13);
  const cast=repeat(rough?25:14,i=>{
    const a=137*i+rng()*30, dist=18+rng()*19;
    const [x,y]=at(a,dist);
    return G(x,y,rough?solid('M0 5L-2 -3L0 -6L1 -1L4 -2L0 7Z',liquid[i%2]):
      E(0,0,2,3.8,liquid[i%2],'none'),a,.49+rng()*.88);
  });
  const print=cast + G(-7,1,blot(rng,liquid,rough),0,1.55,1.35)+G(12,5,blot(rng,liquid,rough),65,1.15);
  if(kind==='ale'||kind==='wine')return print + G(17,-9,C(0,0,14,'none',liquid[0],3.7)+C(0,0,11,'none',liquid[2],1.27)+
    repeat(5,i=>C(...at(i*60,9),1.25,liquid[2],'none')));
  if(kind==='ash'||kind==='scorch')return print+repeat(11,i=>G(0,0,
    P('M-3 -10L0 -42L1 -35L5 -38L1 -16Z',liquid[i%2],'none'),i*33+rng()*10,.88,.62+rng()*.43));
  if(kind==='acid')return print+repeat(9,i=>G(...at(i*137,7+2*i),C(0,0,2+rng()*2,'none',liquid[2],1.35)));
  if(kind==='oil')return print+L('M-16 -11Q-3 -16 8 -4M-25 2L-22 -4','#a073b6',1.64)+L('M-15 -9Q-3 -14 5 -4','#5baf92',1.48);
  return print;
}

function track(type) {
  const skin=type==='bloody'?'#831729cf':type==='snow'?'#7690a1df':'#3b2519d8';
  const rim=type==='snow'?'#ecffff':'#261721b5';
  if(type==='hoof')return P('M-8 9Q-16 -12 0 -12Q17 -12 8 9L3 8Q10 -7 0 -7Q-9 -7 -3 8Z',skin,rim,1)+
    C(0,-3,2,skin,'none');
  if(type==='paw'||type==='snow')return P('M-8 6Q-8 1 -3 -1Q0 -7 4 -1Q13 4 7 9L0 8Q-6 12 -8 6Z',skin,rim,.92)+
    placement([[-8,-5,1,-34],[-3,-10,1,-11],[3,-10,1,11],[8,-5,1,34]],()=>
      E(0,0,2.5,4,skin,rim,.82));
  if(type==='claw')return P('M0 10L-12 -6L-4 -1L-1 -16L3 -1L11 -8L4 8Z',skin,rim,.75)+
    L('M-10 -8L-14 -13M1 -16L2 -21M10 -10L13 -15',skin,1.9);
  return P('M-6 3L-9 -7Q-8 -16 0 -15Q9 -14 9 -7L6 3Z M-6 6L5 5L6 12Q-1 16 -6 13Z',skin,rim,.94)+
    L('M-6 -8L-1 -6L6 -8M-5 -3L-1 -1L5 -3M-4 9H4','#f3d9a262',1.45);
}

export function tracks(type) {
  if(type==='cart')return mirror(repeat(10,i=>G(24,-39+i*8.6,
    P('M-3 -3L3 -4L4 2L-3 4Z','#412c1bbf','none')+L('M-2 -1L3 -2','#b87d45',.82),i*2-8)));
  if(type==='drag')return repeat(5,i=>G(0,-20+i*10,
    solid('M-43 0L-29 -2L-33 -4L-22 -2L-6 -4L12 -2L22 -5L42 0L25 1L15 0L-5 3L-19 1L-38 4Z',i%2?'#53301cba':'#7f48288e'),i-7))+
    G(24,16,track('boot'),72,.82,.59);
  return placement([[-32,15,.71,68],[-17,-15,.79,86],[0,13,.74,79],[17,-16,.71,103],[30,12,.72,67]],
    i=>G(0,0,track(type),i%2?9:-6,1,type==='claw'?.93:1.13));
}

function paperMarks(seed,count) {
  const rng=randomFor(seed);
  return repeat(count,i=>G(-22,-16+6*i,L(repeat(4,j=>{
    const dx=j*11;
    return 'M'+dx+' 0q1 -3 3 0l2 -2l'+n(1+3*rng())+' 2';
  }),'#56302b',1.22),rng()*4-2,i===count-1?.63:1,1));
}
export function note(type) {
  const torn=type==='torn', map=type==='map';
  const seal=G(17,17,C(0,0,8,'velvet','#542020',1.24)+C(0,0,5,'red','#78221e',1)+star(0,0,4,'gold',5));
  const paper=P(torn?'M-32 -30L33 -30L31 -9L21 -6L23 1L18 6L25 11L16 11L9 22L5 18L-8 29L-15 24L-31 31Z':
    'M-32 -29L6 -32L32 -27L30 21L19 31L-33 29Z','paper','#553428',1.8)+
    L('M-28 25L-29 -25L8 -28M-26 -21L-20 -24','#fff5d4',1.55);
  let body;
  if(type==='letter') body=R(-38,-26,76,52,'paper',3)+
    L('M-35 22L-7 -4L36 24','#895135',1.67)+P('M-36 -23H36L0 6Z','paper','#865130',1.46)+G(-17,-13,seal);
  else if(type==='warning') body=paper+P('M-21 17L0 -20L21 17Z','straw','#8b2827',2.4)+
    P('M-3 -8H3L1 5H-1Z','#8a1f22','none')+C(0,10,2.34,'#8a1f22','none');
  else if(map) body=paper+L('M-30 -8Q-15 -12 -7 -25M-28 11L-13 8L-6 -1L-13 -6L-7 -19L7 -17L26 -22M-9 26L0 13L16 17L24 10','#8b633d',1.41)+
    L('M-23 -26Q-11 -7 3 -6T21 26','#527d84',1.96)+
    L('M-20 18L-16 13M-10 10L-5 6M2 4L8 0M12 -4L15 -7M9 -17L21 -6M10 -5L20 -17','#922821',2.34)+
    star(-19,-15,6,'brass',8);
  else body=paper+G(-1,0,paperMarks(type,torn?5:7),0,torn?.72:1,1)+
    (torn?G(-8,-13,stain('blood'),12,.35):type==='receipt'?
      L('M11 -23V23M-24 13H23M-2 18L-1 22L9 16','#972427',1.85):seal);
  return G(0,0,body,type==='receipt'?12:-11);
}

export function scraps(type) {
  const rng=randomFor(type);
  if(type==='papers')return placement([[-8,-13,.79,17],[12,7,.82,-24],[-14,13,.75,-2]],i=>note(['orders','receipt','torn'][i]));
  if(type==='cloth'||type==='rags')return repeat(type==='cloth'?1:4,i=>G(...at(i*99,i*8),
    P('M-30 -16L-13 -28L8 -15L21 -24L27 -7L36 -2L22 7L28 21L10 15L5 29L-12 19L-29 21L-20 4L-37 -2Z',
      type==='cloth'?'velvet':i%2?'linen':'moss',ink,1.52)+
    solid('M-25 -14L-12 -25L-4 -1L14 12L4 24L-5 4Z','#fff2c64f')+
    L('M-19 3Q-9 3 -15 -15M8 -11L17 4L4 8M21 -16Q17 -10 29 -3','#652d31b8',1.47),
    rng()*39,type==='cloth'?1:.45+rng()*.27));
  const glass=type==='glass', timber=type==='splinters', tile=type==='tile';
  return repeat(glass||timber?17:11,i=>{
    const [x,y]=at(i*137,5+Math.sqrt(i/(glass||timber?17:11))*27);
    const piece=timber?
      P('M-2 -12L2 -17L1 -7L3 -2L0 15L-3 7Z','oak','#582a22',1.17)+L('M-1 -6L0 6','#ffdb84',1.08):
      glass?P('M-6 7L0 -12L5 -4L2 7Z','glass','#1a474a',1.06)+L('M-4 4L0 -9L2 -5','#d7feff',1.33):
      P(i%2?'M-9 -5Q0 -12 9 -8L6 2L-3 9L-8 1Z':'M-6 -8L7 -5L10 3L0 8L-10 5Z',tile?'porcelain':'terra',ink,1.14)+
        L('M-7 -3Q0 -7 6 -4M-3 3L2 5',tile?'#37618a':'#ffe49e',1.37);
    return G(x,y,piece,rng()*360,timber?.53+rng()*.4:.66+rng()*.56);
  })+(glass?glint(14,-18,.9,'#f8ffff')+glint(-15,8,1.21,'#f8ffff'):!tile&&!timber?
    G(1,-13,P('M-19 -4Q-4 -18 13 -7L9 1Q-9 -3 -15 6Z','terra',ink,1.58)+L('M-14 -3Q-3 -11 9 -6',white,1.62),-31):'');
}

export function warning(type) {
  if(type==='wire') return G(0,0,
    L('M-41 0Q-5 -5 39 2',ink,2.76)+L('M-41 0Q-5 -5 39 2','#bdb8ae',1.23)+
    mirror(R(33,-14,8,32,'oak',2,ink,1.34)+R(30,-3,15,7,'iron',1,ink,1.15)+stud(37,0,2.2))+
    G(-18,-1,glint(0,0,1.5,'#ffffe8'))+glint(16,-1,.87),0,1,1.3);
  if(type==='chalk')return P('M0 -38L35 25L-35 25Z','none','#54362aa1',5.7)+
    L('M-36 26L0 -39L35 25L-37 25M-32 31L34 29','#fff7cc',3.3)+G(0,7,skull(),0,1.08);
  if(type==='claw')return repeat(4,i=>G(-22+i*14,0,P('M-3 32Q0 -14 -10 -40Q10 -20 2 17Z','#321f21bb','#331916',1.12)+
    L('M-2 26Q3 -15 -8 -34','#edb277',1.49),33,.91,1-i*.069));
  return repeat(3,i=>G(0,-21+i*21,
    P('M-36 -3L-21 -10L-3 -5L8 -9L31 -3L43 1L21 0L9 4L-15 1L-22 8Z','#432b229b','#4a291c',.97)+
    L('M-24 5L-14 -1L8 2L19 -3M-1 -5L6 -8','#d0a570',1.58),6-i*8,.89+i*.04));
}
