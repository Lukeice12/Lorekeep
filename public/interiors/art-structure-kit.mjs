import { R,C,P,L,G,wheel,repeat,stud,star,poly } from './prop-ink.mjs';

export const edge = '#2c1f24', pale = '#fff2c6ac', dark = '#190f2084';
export const pair = fn => fn(-1)+fn(1);
export const pins = (n,x,y,w,r=1.5) => repeat(n,i => stud(x+i*w/(n-1),y,r));
export const ring = (radius,color,width=2) =>
  C(0,0,radius,'none',edge,width+1.6)+C(0,0,radius,'none',color,width);
export const trim = (d,paint,width=4) =>
  L(d,edge,width+2)+L(d,paint,width)+L(d,pale,.82);
export const panel = (x,y,w,h,paint,trimColor='brass') =>
  R(x,y,w,h,paint,2,edge,1.9)+R(x+3,y+3,w-6,h-6,'none',1,trimColor,1)+
  L(`M${x+3} ${y+h-5}V${y+4}H${x+w-5}`,pale,.8);

export function seal(kind,paint='brass',radius=10) {
  const motifs = {
    sun: () => star(0,0,9,'gold',8)+C(0,0,3.8,'amber',edge,1),
    star: () => star(0,0,10,'pearl',5),
    leaf: () => P('M-6 7Q-12 -1 7 -8Q12 8 -6 7Z','jade',edge,1)+L('M-7 8L5 -5M-1 2V-3M1 0L6 0',pale,.9),
    eye: () => P('M-10 0Q0 -10 10 0Q0 10 -10 0Z','bone',edge,1)+C(0,0,4,'crystal',edge,1)+C(0,0,2,edge,'none'),
    moon: () => P('M3 -8Q-4 -1 6 6Q-7 12 -8 0Q-8 -8 3 -8Z','pearl',edge,.9)+star(5,-3,3,'pearl'),
    skull: () => P('M-5 3Q-12 -6 0 -8Q12 -6 5 3L4 8H-4Z','bone',edge,1)+
      pair(s=>C(3.1*s,-1,2.2,edge,'none'))+L('M-1 8V5M2 8V5',edge,1),
    gear: () => poly(0,0,9,24,'brass',0,edge,1,7)+C(0,0,4,'iron',edge,1)+stud(0,0,2),
    lock: () => L('M-4 0V-4A4 4 0 0 1 4 -4V0','#f5e1ac',2)+R(-7,-2,14,10,'brass',2,edge,1)+C(0,2,1.8,edge,'none')+L('M0 2V6',edge,1.7),
    gem: () => poly(0,0,9,6,'crystal',0,edge,1)+L('M0 -7L0 6M-6 -3L5 3M5 -3L-6 3',pale,.9),
    rune: () => L('M-3 8V-8L5 -3L-4 4M-8 -1L4 7',edge,3)+L('M-3 8V-8L5 -3L-4 4M-8 -1L4 7','#b2f3dd',1.8),
    rose: () => wheel(6,()=>P('M0 1Q-7 -4 0 -9Q7 -4 0 1Z','velvet',edge,1),0,0)+stud(0,0,3),
    anchor: () => L('M0 -6V7M-5 -3H5M-8 2Q0 13 8 2','#c0e0df',2.2)+C(0,-6,2,'none','#d2eae4',1.5),
  };
  return G(0,0,C(0,0,12,paint,edge,1.6)+C(0,0,9.7,'#29162285','#ffdc9a',.7)+(motifs[kind]?.()||stud(0,0,5)),0,radius/12);
}

export function register(pack, category, role, rows, painter, defaults) {
  for (const [key,name,material,w,h,tags='',extra={}] of rows) {
    const id = (role==='roof' ? 'roof-build-' : 'build-') + key;
    pack.push({
      id, name, category, role, material, w, h, layer:'prop',
      tags:['construction', role, material, ...tags.split(' ').filter(Boolean)], ...defaults, ...extra,
      draw:() => painter(key,material,w,h),
    });
  }
}
