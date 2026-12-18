import { C, E, G, L, P, R, repeat, wheel, poly, star, stud, nails, planks, bottle, taper } from './prop-ink.mjs';
import { at, solid, placement, randomFor, glint, ink, white, shadow } from './art-wild-ink.mjs';
import { rocks, gravel, basin } from './art-wild-earth.mjs';
import { plume, flower, blooms } from './art-wild-plants.mjs';
import { mirror, band, studs, framed, crest, kit, skull } from './art-depths-ink.mjs';
import { bones, hoard, restraints, web } from './art-depths-relics.mjs';
import { banner, bundle } from './art-field-camp.mjs';
import { stain, note, scraps, tracks } from './art-field-traces.mjs';

export function weapon(kind) {
  const grip=R(-2.2,15,4.4,22,'leather',1.8,ink,1.3)+repeat(4,i=>L('M-2 '+(18+4*i)+'l4 -2','#ffb772',.95));
  const guard=P('M-16 13L-10 15L0 12L9 15L16 11L13 19L0 17L-13 20Z','gold',ink,1.47)+
    stud(0,16,3.54)+C(0,38,4,'brass',ink,1.28);
  if(kind==='arrow')return R(-1.5,-30,3,68,'oak',1,ink,1.19)+
    P('M-6 -26L0 -43L6 -26L0 -29Z','steel',ink,1.21)+L('M0 -39L0 -27',white,1.12)+
    mirror(P('M0 22L5 29V41L0 36Z','red',ink,1.07));
  if(kind==='spear')return G(0,0,R(-4,-29,8,72,'oak',2,ink,1.7)+
    P('M0 -46L12 -28L3 -18H-3L-12 -28Z','steel',ink,1.52)+L('M0 -39V-21',white,1.4)+
    P('M3 -18L14 -15L28 -17L24 -10L31 -6L16 -7L2 -11Z','velvet',ink,1.45)+
    R(-6,-21,12,8,'brass',1,ink,1.24)+R(-5,31,10,10,'iron',1,ink,1.25),14);
  if(kind==='bow')return P('M-23 -40Q35 -30 20 -3L19 4Q27 33 -23 40Q17 20 13 3L13 -4Q20 -25 -23 -40Z','walnut',ink,1.75)+
    R(12,-10,9,20,'leather',2,ink,1.27)+L('M-23 -40L-24 40','#57473e',1.47)+
    L('M-14 -36Q19 -28 18 -15M18 14Q16 28 -12 34','#f5c27e',1.38);
  if(kind==='shield'||kind==='broken-shield')return C(0,0,40,'bark',ink,1.9)+C(0,0,38,'red',ink,1)+band(34,'iron',4)+studs(34,12,1.78)+
    mirror(L('M9 -28V28M19 -22V22','#6d2023',1.3))+crest(kit('castle'),25)+
    (kind==='broken-shield'?P('M-9 -39L-8 -20L2 -13L-2 0L6 4L5 14L21 33L17 23L24 25L9 2L5 -12L-4 -21Z','#241824',ink,1.07)+
      L('M-6 -36L-1 -23L8 -14L11 -5M-4 3L1 8L0 14','#eda15b',1.68):'');
  if(kind==='helmet')return P('M-29 17Q-38 -6 -23 -24Q0 -43 23 -24Q37 -6 30 17L20 30L0 21L-20 30Z','iron',ink,1.9)+
    mirror(P('M-28 1L0 8V20L-18 25L-25 16Z','coal',ink,1.35)+L('M-24 -7Q-16 -23 -5 -21',white,1.69)+
      R(-23,4,29,5,'steel',1,ink,1.16)+stud(-17,5,2.1))+
    P('M-3 -32H3L7 21L0 34L-7 21Z','brass',ink,1.52)+stud(0,8,3.7);
  const blade = kind==='broken'?'M-4 14V-8L0 -13L3 -8L5 -14L4 14Z':
    kind==='knife'?'M-5 13Q-16 -15 5 -33Q1 -20 6 -10L5 13Z':'M-5 14L-5 -29L0 -44L5 -29L5 14Z';
  return G(0,0,grip+P(blade,'steel',ink,1.35)+L(kind==='broken'?'M0 12V-8':'M0 12V-25','#557582',1.08)+guard+
    (kind==='broken'?G(12,-25,P('M-5 13L-4 -9L0 -18L5 -9L6 13L2 17L-1 10Z','steel',ink,1.18),29):''),27);
}

export function monument(kind) {
  const cross=kind==='cross'||kind==='war';
  const base=kind==='open'?G(0,7,basin('grave','clay','pool','pit'),0,.79,.92):
    kind==='slab'?framed(-31,-41,62,82,'stone','slate',7)+G(0,8,crest(kit('shrine'),15)):
      G(0,7,E(0,0,31,37,'#74452dcc','#492c25',1.49)+
        G(0,0,gravel(kind,'clay',13),0,.68,.84));
  const head=cross?G(0,-16,R(-5,-28,10,57,'walnut',1.5)+R(-20,-14,40,9,'oak',1.5)+stud(0,-10,2.8)):
    G(0,-28,R(-25,-13,50,24,'slate',5)+R(-23,-14,46,19,'stone',4)+
      G(0,-4,crest(kit(kind==='slab'?'shrine':'castle'),7.6))+
      mirror(L('M5 0L17 -1M7 -4L19 -5','#6d554b',1.18)));
  const extras={
    roses:()=>G(2,15,blooms('grave','flame','pine',5),0,.51),
    war:()=>G(7,11,weapon('helmet'),6,.56),
    candle:()=>G(2,11,taper(0,0,1.17))+G(-20,17,taper(0,0,.68)),
    spider:()=>G(4,3,web(kit('spider'),'rest','thick'),0,.83),
    open:()=>G(28,9,gravel(kind,'clay',17),0,.48,.78),
    old:()=>G(-18,-11,plume('ivy','fern','broad',7),0,.49)+
      G(18,18,plume('ivy','olive','grass',6),0,.35),
  };
  return base+head+(extras[kind]?.()||'');
}

export function sign(kind) {
  if(kind==='cairn')return rocks('waystone','flint','cairn','slab')+G(0,-7,
    L('M-9 4L0 -7L9 4M0 -7V11','#dfd8b7',2));
  if(kind==='pole')return R(-4,-41,8,82,'oak',1)+P('M-2 -38Q14 -29 34 -34L23 -21L28 -13L13 -9L-2 -16Z',
    'velvet',ink,1.67)+L('M1 -34L23 -29M4 -16L13 -12','#fad27b',1.59)+stud(0,-33,2.4);
  const arrow=P('M-41 -11H19L21 -17L43 0L22 16L20 10H-41Z','oak',ink,1.79)+
    L('M-36 -8H20L31 -2M-31 6H14','#ffd994',1.45)+L('M-30 -3L-9 -2M-32 2L-15 2','#6e2e20',1.45)+stud(0,0,3.44);
  return R(-5,-40,10,82,'walnut',1.6)+
    (kind==='crossroads'?G(0,-13,arrow,-7)+G(0,16,arrow,5,-.88,.94):
      kind==='warning'?G(0,-11,framed(-34,-26,68,52,'oak','walnut',3)+
        G(0,1,bones(kit('prison'),'danger','dead'),0,.57,.55)):
        kind==='marker'?G(0,-10,R(-18,-21,36,42,'red',2)+L('M-10 0L0 -13L10 0M0 -13V15','#fffce4',3.3)+stud(0,16,1.96)):
          G(0,-7,arrow,-9));
}

export function scattered(kind) {
  const list={
    arrows:()=>placement([[-8,2,.97,43],[-6,-4,.79,17],[10,7,.92,61]],()=>weapon('arrow')),
    volleys:()=>placement([[-19,-10,.81,32],[-3,-7,.89,41],[5,11,.77,56],[17,-2,.94,24],[-11,14,.67,-11]],()=>weapon('arrow')),
    duel:()=>G(-8,6,weapon('sword'),12,.89)+G(8,-5,weapon('sword'),-86,.97),
    armour:()=>G(-10,1,weapon('broken-shield'),0,.77)+G(15,-9,weapon('helmet'),27,.81)+G(2,2,weapon('broken'),-74,1),
    skeleton:()=>bones(kit('prison'),'soldier','ribs')+G(28,11,weapon('sword'),-14,.65),
    bones:()=>bones(kit('necromancer'),'carrion','ossuary'),
    ash:()=>stain('ash')+G(1,0,bones(kit('orc'),'fire','dead'),0,.72),
    burial:()=>G(0,0,bones(kit('castle'),'burial','ribs'),0,.9)+G(8,5,scraps('cloth'),21,.8),
    battle:()=>stain('blood')+G(-12,-7,weapon('broken-shield'),33,.65)+G(8,4,weapon('broken'),-57,.98)+G(22,-6,weapon('arrow'),21,.73),
    victory:()=>G(0,10,weapon('shield'),0,.82)+G(-9,-7,banner(kit('castle')),0,.91)+G(14,0,weapon('sword'),9,.91),
    theft:()=>G(9,3,hoard(kit('thieves'),'crime','loose'),0,.86)+
      G(-17,4,P('M-15 -15L-3 -14L-6 -25L8 -23L4 -15Q25 6 8 20Q-11 30 -22 15L-12 5L-19 2Z','leather',ink,1.52)+
        P('M2 -13L-6 4L6 1L-14 16L-5 0Z',ink,ink,1.07)+R(-7,-16,16,4,'straw',1,ink,1.12),25)+
      G(13,0,weapon('knife'),54,.78),
    abandoned:()=>G(-7,1,bundle('pack'),-24,.8)+G(18,7,note('torn'),-13,.61),
    coins:()=>hoard(kit('thieves'),'camp','loose'),
    spill:()=>stain('ale')+G(-20,-8,bottle(0,0,1.22,'emerald'),-21)+G(13,9,scraps('glass'),0,.65),
    writing:()=>G(0,2,note('orders'),0,.94)+G(-11,-1,stain('ink'),12,.73)+G(23,-14,bottle(0,0,.91,'pool')),
    shackles:()=>G(0,0,restraints(kit('castle'),'pair'))+G(1,9,weapon('knife'),35,.86),
    boneset:()=>G(-13,8,bones(kit('orc'),'beast','dead'),-45,.68)+G(14,-7,bones(kit('orc'),'trophy','dead'),35,.73),
  };
  return list[kind]();
}
