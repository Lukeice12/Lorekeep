import { C, E, G, L, P, R, repeat, wheel, poly, star, stud } from './prop-ink.mjs';
import { at, solid, glint, ink, white } from './art-wild-ink.mjs';

export const mirror = body => body+G(0,0,body,0,-1,1);
export const orbit = (count,r,paint,a=0) => wheel(count,i=>G(0,-r,paint(i)),0,0,a);
export const band = (r,metal='brass',w=3) => C(0,0,r,'none',ink,w+1.9)+C(0,0,r,'none',metal,w);
export const studs = (r,count=8,size=1.5,angle=0) => orbit(count,r,()=>stud(0,0,size),angle);
export const setGem = (x,y,r,hue,metal='gold')=>C(x,y,r+1.8,metal,ink,1.3)+
  C(x,y,r,hue,ink,.88)+glint(x-r*.38,y-r*.39,r*.081);
export const framed = (x,y,w,h,body,edge='brass',d=4) =>
  R(x,y,w,h,edge,d,ink,1.85)+R(x+3,y+3,w-6,h-6,body,d*.62,ink,1.2) +
  [x+4,x+w-4].map(a=>[y+4,y+h-4].map(b=>stud(a,b,1.55)).join('')).join('');
export const filigree = (r,count,metal) => orbit(count,r,()=>
  P('M0 4Q-7 0 0 -7Q7 0 0 4Z',metal,ink,.85)+L('M-1 -3L0 1',white,.8));
export const rune = (i,hue=white) => L([
  'M-2 3V-3L2 1V-3','M0 4V-4L3 -1L0 1L-3 -1','M0 -3V3M-3 -1L0 -3L3 -1M-2 1L0 3L2 1',
  'M-3 2L0 -3L3 2L0 1Z','M-2 -3L2 3M2 -3L-2 3M-2 0H2','M-3 -1L0 -3L2 0L0 3L-3 -1',
  'M-2 -3V3L2 1L-2 -1L2 -3','M0 -4V4M-2 -2L0 0L3 -3',
][i%8],hue,1.23);

export function cog(r,teeth=12,metal='brass',inner='coal') {
  return G(0,0,wheel(teeth,()=>P('M-5 -15L-3 -20L3 -20L4 -15Z',metal,ink,1.2),0,0)+
    C(0,0,16.3,metal,ink,1.2)+C(0,0,12.7,inner,ink,1.25)+
    wheel(5,()=>R(-1.6,-14,3.2,15,metal,.6,ink,.95),0,0)+
    poly(0,0,6.6,6,metal,0,ink,1)+stud(0,0,2.7),0,r/20);
}
export function skull(hue='coal') {
  return P('M-11 0Q-16 -14 0 -15Q16 -14 11 0L13 3L8 7L6 7L5 14L-5 14L-6 7L-12 4Z','bone',ink,1.5)+
    mirror(P('M2 -1Q6 -8 10 -4Q12 1 7 3L3 3Z',hue,ink,1.2)+L('M2 -7L9 -10',white,1.32))+
    P('M-2 7L0 2L2 7Z',ink,ink,.75)+L('M-6 9L0 10L6 9M-2 10V13M2 10V13M-4 -14L-1 -11L-3 -8','#65422f',.95);
}
export function wing(armor='gold') {
  return P('M1 1Q3 -10 12 -11L23 -14L19 -7L11 -5L22 -8L14 0L7 1L16 0L10 6L1 5Z',armor,ink,1.12)+
    L('M5 -4L10 -8L19 -11M6 0L14 -4M6 3H10',white,.83);
}

// Body, fitting, lining, jewel, emblem and the switchable light pigment.
const themes = {
  ancient:'stone brass bark amber sun light',
  castle:'slate steel red glass sword luxice',
  prison:'coal iron bark berry bars fire',
  necromancer:'coal bone violet emerald skull luxjade',
  vampire:'bark iron velvet wine bat luxrose',
  elven:'jade gold moss emerald leaf luxjade',
  dwarven:'slate brass coal amber hammer fire',
  goblin:'oak iron moss emerald bomb luxjade',
  orc:'bark iron leather berry tusk fire',
  dragon:'coal gold red amber dragon fire',
  spider:'violet steel coal plum web luxviolet',
  cult:'violet brass velvet plum eye luxviolet',
  demon:'coal iron red wine horns fire',
  celestial:'marble gold blue pearl wings light',
  ice:'slate steel blue glass snow luxice',
  volcano:'coal brass red amber flame fire',
  crystal:'violet steel blue crystal prism luxviolet',
  underwater:'teal brass silk pearl shell luxice',
  sunken:'walnut brass teal glass anchor luxjade',
  organic:'velvet bone red wine eye luxrose',
  mushroom:'moss bone teal emerald cap luxjade',
  laboratory:'iron brass jade glass flask luxjade',
  clockwork:'walnut brass iron amber gear light',
  academy:'marble gold violet crystal book luxviolet',
  sewer:'stone iron moss emerald grate luxjade',
  thieves:'walnut iron leather amber key light',
  desert:'stone gold teal amber scarab light',
  shrine:'marble brass silk pearl moon luxice',
  void:'coal steel violet plum vortex luxviolet',
  factory:'iron brass coal berry gear fire',
};
export function kit(key) {
  const [body,metal,cloth,gem,mark,glow] = themes[key].split(' ');
  return {body,metal,cloth,gem,mark,glow};
}

export function crest(k,r=14,lit=false) {
  const m=k.metal, g=lit?k.glow:k.gem;
  const art={
    sun:()=>star(0,0,16,m,10)+setGem(0,0,5,g,m),
    sword:()=>P('M0 -16L4 -10L2 6H8L10 10L2 9L2 15H-2L-2 9L-10 10L-8 6H-2L-4 -10Z',m,ink,1.42)+
      L('M0 -11V4',white,1.25)+setGem(0,7,2.3,g),
    bars:()=>R(-12,-12,24,24,'coal',3,ink,1.25)+repeat(4,i=>R(-10+i*5.7,-13,3,26,m,1,ink,.98))+
      R(-14,-3,28,5,m,1,ink,1)+setGem(0,0,2.2,g),
    skull:()=>skull(g),
    bat:()=>mirror(P('M0 -4L7 -13L18 -14Q11 -7 17 2Q7 -4 5 7L0 13Z',m,ink,1.25)+
      L('M0 0L7 -10L12 -3M7 -10L5 1','#542434',1.04)) + setGem(0,0,3.6,g),
    leaf:()=>P('M-9 12Q-18 -1 -4 -9L10 -16Q17 4 1 10Z',g,ink,1.4)+
      L('M-13 15L8 -13M-7 7L-7 -4M-4 3L7 1M-1 -1L-1 -8',white,1.42),
    hammer:()=>G(0,0,R(-2,-8,4,24,'oak',1,ink,1.1)+P('M-14 -12L-9 -14L10 -14L14 -11L12 -3L7 -1L-9 -1L-14 -4Z',m,ink,1.3)+
      setGem(0,-8,3.3,g),32),
    bomb:()=>L('M2 -6Q9 -22 14 -11','#ac8051',3)+star(13,-11,5,g,5)+C(-2,3,12,'coal',ink,1.4)+
      L('M-10 1Q-9 -5 -4 -6','#dadac5',2)+G(-1,4,skull(),0,.51),
    tusk:()=>mirror(P('M0 6Q14 5 11 -14Q25 1 8 13L0 15Z','bone',ink,1.5)+L('M9 10L14 3','#875733',1.3))+setGem(0,8,4,g,m),
    dragon:()=>mirror(P('M2 -7L10 -15L8 -6L16 -9L13 -1L7 4L5 12L0 15Z',m,ink,1.36)+
      P('M3 -2L11 -5L6 1Z',g,ink,.99)+L('M2 9L4 7',ink,1.3))+P('M0 -14L3 -7L0 5L-3 -7Z',g,ink,.8),
    web:()=>wheel(7,()=>L('M0 0V-16M0 -13Q4 -8 10 -8M0 -7Q2 -4 5.5 -4.4','#dee3ef',1.2),0,0)+setGem(0,0,2.89,g,m),
    eye:()=>P('M-17 0Q0 -18 17 0Q0 18 -17 0Z','bone',ink,1.62)+C(0,0,7,g,ink,1.02)+E(0,0,2,6,'coal',ink,.87)+glint(-3,-2,.54),
    horns:()=>mirror(P('M2 0Q17 5 12 -16Q24 -2 9 10L0 13Z','terra',ink,1.55)+L('M8 3L12 6M12 -1L16 0M14 -5L17 -6',white,1))+
      G(0,3,skull(g),0,.87),
    wings:()=>G(0,0,mirror(wing(m)),0,.78)+star(0,0,11,g,6),
    snow:()=>wheel(6,()=>L('M0 0V-15M-4 -12L0 -8L4 -12','#ddffff',1.8),0,0)+setGem(0,0,4,g,m),
    flame:()=>P('M0 14C-16 12 -12 0 -9 -6L-5 1L0 -16L6 -3L12 -8Q16 10 0 14Z',g,ink,1.4)+
      P('M0 10Q-6 5 0 -5L5 6Z',white,'none'),
    prism:()=>P('M-11 -7L0 -16L11 -7L9 8L0 15L-9 8Z',g,ink,1.42)+L('M-11 -7L0 -3L11 -7M0 -3V14M-4 -10L0 -13',white,1.45),
    shell:()=>repeat(7,i=>G(0,11,P('M0 0Q-9 -23 0 -25Q9 -23 0 0Z',i%2?m:'bone',ink,.98),-51+i*17,.73,.85))+
      setGem(0,6,4,g,m),
    anchor:()=>P('M-2 -10H2V-5H9V-2H2V9L10 4L7 1L16 -1L14 8L12 6L0 16L-12 6L-14 8L-16 -1L-7 1L-10 4L-2 9V-2H-9V-5H-2Z',m,ink,1.3)+
      setGem(0,-10,3.2,g,m),
    cap:()=>P('M-4 -2Q-1 6 -6 12Q1 16 6 12L4 -2Z','bone',ink,1.35)+P('M-16 0Q-7 -22 8 -11L16 0Q-1 7 -16 0Z',g,ink,1.4)+
      C(-5,-5,2.3,white,'none')+C(3,-9,1.6,white,'none')+C(7,-3,1.3,white,'none'),
    flask:()=>P('M-4 -14H4V-5L13 10Q15 14 9 14H-9Q-14 14 -13 10L-4 -5Z','glass',ink,1.35)+
      P('M-5 0L6 1L11 11H-11Z',g,ink,.8)+R(-6,-15,12,4,m,1,ink,.8)+glint(-4,5,.54),
    gear:()=>cog(15,9,m)+setGem(0,0,3.7,g,m),
    book:()=>mirror(P('M0 -8Q8 -14 15 -10V12Q10 10 0 13Z','paper',ink,1.3)+L('M3 -5L12 -7M3 0L12 -2M3 5L12 3','#985631',1.35))+setGem(0,5,2.5,g),
    grate:()=>C(0,0,13,'coal',m,2.4)+repeat(4,i=>G(0,0,R(-1.1,-13,2.2,26,m,0,ink,.8),45*i))+setGem(0,0,3,g,m),
    key:()=>G(0,0,P('M-2 -7H2V7H7V12H2V16H-2Z',m,ink,1.3)+setGem(0,-8,5,g,m),39),
    scarab:()=>mirror(wing(m))+E(0,0,9,13,g,ink,1.2)+C(0,-11,4,m,ink,1)+L('M0 -5V11M-8 -5H8',ink,1.25),
    moon:()=>P('M6 -15C-10 -1 1 14 14 6C-2 27 -28 -6 6 -15Z',m,ink,1.53)+star(8,-5,7,g),
    vortex:()=>wheel(5,()=>P('M0 2Q-3 -10 12 -12Q-10 -12 -3 2Z',m,ink,.94),0,0)+setGem(0,0,5,g,m),
  };
  return G(0,0,art[k.mark](),0,r/(k.mark==='scarab'?23:16));
}
