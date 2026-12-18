import {art,C,E,G,L,P,R,poly,repeat,star,stud,wheel} from './prop-ink.mjs';

// The symbols are editing handles only. The public renderer draws the effect
// itself and never needs to retrieve a character, map or campaign by ID.
const motifs = [
  ['flame','Dancing flame',1.5,1.8,'fire candle',P('M-3 -27Q4 -8 12 -11L13 -20Q36 22 0 25Q-31 16 -13 -14L-9 -4Z','fire')+P('M-5 18Q-12 8 2 -4L10 15Z','pearl')],
  ['embers','Rising embers',2,2.4,'forge sparks',repeat(6,i=>G(13*Math.sin(i*1.6),20-8*i,star(0,0,i%2?7:4,'amber')+L('M-1 5L-5 12','#ef8544',2)))],
  ['smoke','Chimney smoke',2,4,'fire cloud',repeat(4,i=>C(9*Math.sin(i*3),17-i*12,8+i*2,'slate'))],
  ['steam','Curling steam',2,3,'heat vapour',repeat(3,i=>G(i*17-17,0,L('M0 24C-21 1 17 4 0 -21','#eae5da',5)))],
  ['cogs','Meshed gears',2.4,2.4,'clock factory',G(-8,-5,poly(0,0,22,32,'brass',0,'#2c1f24',1,17)+C(0,0,9,'iron'))+G(15,13,poly(0,0,14,24,'steel',0,'#241720',1,9))],
  ['clock','Clock hands',2,2,'time tower',C(0,0,26,'linen')+wheel(12,()=>L('M0 -24V-19','#5f4339',2),0,0)+L('M-10 -13L0 0L17 -10','#2b1f26',3)+stud(0,0,3)],
  ['pendulum','Pendulum swing',1.6,2.8,'time clock',G(0,-24,L('M0 0V39','#f9d684',4)+C(0,39,11,'gold'),-17)],
  ['sign','Swinging sign',2.5,2,'tavern inn',L('M-15 -24V-7M15 -24V-7','#eac472',3)+R(-26,-9,52,30,'oak',3)+star(0,6,12)],
  ['flag','Windblown flag',3,2,'banner pennant',L('M-22 -26V26','#efd4a7',4)+P('M-20 -21Q6 -29 25 -17L11 -6L25 6Q0 -4 -20 11Z','velvet')+star(-5,-8,8)],
  ['curtain','Breezy curtains',3,3,'silk drape',R(-27,-24,54,5,'gold',2)+[-1,1].map(s=>G(0,0,P('M0 -20Q2 4 14 12L4 25H25V-20Z','velvet'),0,s,1)).join('')],
  ['leaves','Falling leaves',5,5,'autumn wind',repeat(4,i=>G(14*Math.sin(i*1.6),18-i*12,P('M-9 5Q-16 -9 12 -8Q16 10 -9 5Z',i%2?'leaf':'terra')+L('M-9 5L8 -5','#fadc9d'),i*70))],
  ['petals','Drifting petals',5,5,'spring blossom',wheel(5,()=>E(0,-12,8,14,'plum'),0,0)+stud(0,0,6)],
  ['snow','Snow flurries',6,6,'winter weather',wheel(6,()=>L('M0 0V-26M-7 -19L0 -12L7 -19','#c4f4ff',3),0,0)],
  ['rain','Slanting rain',6,6,'storm weather',repeat(5,i=>L(`M${-19+i*10} ${i%2?-22:-11}l-9 27`,'#90daec',2.7))],
  ['splash','Rain splashes',4,4,'storm water',E(0,13,27,9,'none','#a0ecff',3)+P('M-17 8L-26 -8L-9 -1L0 -22L8 -2L25 -10L17 9Z','water')],
  ['lightning','Lightning arc',3,5,'storm electricity',P('M7 -29L-19 4H-4L-13 30L23 -6H4L18 -29Z','ice')],
  ['mist','Rolling mist',6,4,'fog cloud',repeat(4,i=>G(4*Math.sin(i*2),i*10-16,L('M-23 0Q-12 -7 0 0T23 0','#b6c8c0',4)))],
  ['dust','Dust motes',4,4,'sunlight sparkle',repeat(10,i=>C(Math.cos(i*8)*22,Math.sin(i*7)*22,2+i%3,'gold'))],
  ['sunbeam','Sun shafts',3,5,'daylight window',C(-10,-13,13,'gold')+repeat(3,i=>L(`M${-18+i*9} -2l15 24`,'#fff1c1',3))],
  ['current','River current',5,2.5,'stream water',repeat(3,i=>G(0,i*15-15,L('M-26 0Q-13 -6 0 0T24 0M16 -6L26 0L16 7','#85dce6',3)))],
  ['ripple','Surface ripples',3,3,'water pond',repeat(3,i=>E(0,0,9+i*9,5+i*6,'none','#8ed8eb',2.4))],
  ['falls','Waterfall',3,4,'water cascade',P('M-19 -25H16Q7 -7 24 22H-25Q-8 -8 -19 -25Z','water')+repeat(4,i=>C(12*i-18,18,8,'ice'))],
  ['drip','Falling droplets',1.4,2.4,'cave water',P('M0 -28Q-33 10 0 14Q33 10 0 -28Z','water')+E(0,19,21,5,'none','#d2ffff',2)],
  ['bubbles','Drifting bubbles',3,3,'water underwater',repeat(4,i=>G((i%2?1:-1)*10,20-13*i,C(0,0,6+i*1.5,'glass')+C(-3,-4,2,'pearl','none')))],
  ['fireflies','Dancing fireflies',4,4,'night insects',repeat(3,i=>G(14*Math.cos(i*2),17*Math.sin(i*2),C(0,0,8,'leaf')+star(-4,-5,6,'pearl')))],
  ['fairies','Fairy flight',4,4,'fae wings',wheel(4,()=>E(0,-14,8,15,'crystal'),0,0,45)+star(0,0,12,'pearl')],
  ['crystal','Crystal pulse',2,2,'magic gem',P('M0 -28L19 -5L15 12L0 28L-15 12L-19 -5Z','crystal')+L('M0 -28V25M-19 -5H19M-15 12L0 -5L15 12','#deecff')],
  ['runes','Turning runes',3,3,'ritual spell',C(0,0,24,'none','#87e7cb',2)+wheel(6,()=>L('M-4 -9L3 -15L-3 -19V-10','#abf7df',2),0,0)],
  ['portal','Portal vortex',3,3,'teleport magic',C(0,0,26,'plum')+wheel(4,()=>L('M0 0Q-23 -21 0 -22','#daf2ff',2),0,0)],
  ['arcana','Spell sparks',3,3,'magic arcane',star(0,0,25,'crystal',7)+star(-18,-16,9,'pearl')],
  ['spin','Solar halo',3,3,'rotating magic sun',star(0,0,28,'gold',12)+C(0,0,13,'amber')],
  ['birds','Bird flock',7,4,'sky flying',repeat(3,i=>G(12*i-12,14*Math.cos(i*2),P('M0 7Q-5 -3 -17 -5Q-8 -9 0 -3Q8 -9 17 -5Q5 -3 0 7Z','bone')))],
  ['bats','Circling bats',4,4,'swarm cave night',P('M0 -6L5 -12L7 -5L19 -15L30 5Q18 -2 17 10Q7 7 0 20Q-5 6 -15 10Q-18 -1 -30 5L-19 -15L-7 -5L-5 -12Z','violet')],
  ['locomotive','Passing locomotive',12,3,'railway steam train',R(-25,-13,22,25,'iron',3)+R(-6,-9,32,19,'brass',2)+R(11,-22,9,16,'steel',1)+repeat(3,i=>C(-15+i*16,12,7,'slate')+stud(-15+i*16,12,3))],
];

export const motionEffects = Object.fromEntries(motifs.map(([id,name])=>[id,name]));
export const motionArt = motifs.map(([effect,name,w,h,tags,glyph]) => ({
  id:'fx-'+effect, name:'FX · '+name, category:'Animated effects', role:'effect',
  w,h,layer:'detail',tags:['effect','animation',effect,...tags.split(' ')],
  effect, invisible:true, fxAnchor:true,
  draw:()=>art(100*w/Math.min(w,h),100*h/Math.min(w,h),G(50*w/Math.min(w,h),50*h/Math.min(w,h),
    poly(0,0,47,8,'slate',22.5)+C(0,0,39,'#171f27','#e5b968',2)+
    wheel(4,()=>stud(0,-42,2),0,0)+glyph)),
}));
