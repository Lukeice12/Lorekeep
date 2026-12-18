import {art, G,C,P,R,L,E,star,poly,wheel,repeat,stud,nails,planks,flame,blossom,leaves} from './prop-ink.mjs';
import {twin,reflect,ring,ray,chain,studs,casework,jewel,gear,dial,petal,pillar,snow,wing,blade,sail,canvas,charge,districts} from './art-realms-ink.mjs';
import { uplands, coast, basin } from './art-realms-scenes.mjs';
export const realmArt=[];

function standard(region,i) {
  const [,t,u]=districts[region];
  const hem=[
    'L27 29L0 49L-27 29Z','L27 47L0 26L-27 47Z','L27 31Q0 68 -27 31Z',
    'L27 45L15 34L0 46L-15 34L-27 45Z','L27 28L19 44L5 38L0 51L-5 38L-19 44L-27 28Z',
    'L27 42L18 37L9 43L0 38L-9 43L-18 37L-27 42Z',
  ][i%6];
  const trim=i%3===0?reflect(L('M21 -30Q15 -15 21 -10M22 18Q11 19 11 30L23 24','#fad892',1.8)):
    i%3===1?ray(6,23,P('M-3 -1L0 -5L3 -1L0 2Z',u,'#472e2b',1)):
    G(0,29,repeat(5,k=>G(k*9-18,(2-Math.abs(2-k))*1.6,star(0,0,k===2?4:3,u))));
  return R(-44,-43,88,7,u,2)+twin(s=>G(45*s,-40,poly(0,0,6,6,'gold')+stud(0,0,2.4)))+
    chain('M-36 -34Q-27 -45 -7 -50Q9 -39 31 -42',1.5)+
    P('M-27 -37H27'+hem,t)+reflect(L('M21 -34Q18 -15 23 25','#ffefbc',1.48)+
    P('M25 -36L18 29L27 26V-35Z','#120b2745','none'))+
    repeat(4,k=>R(k*14-24,-44,7,12,u,1,'#291c24',1.1))+trim+G(0,-2,charge(region,17.4));
}
function seal(region,i){
  const [,t,u]=districts[region];
  const n=[12,10,8,6,4,16,12,8,10,6,8,10,8,8,6,12,8][i];
  const turns=360/n;
  let p=poly(0,0,52,n,'stone',180/n)+poly(0,0,49,n,u,180/n,'#423028',1.3)+poly(0,0,46,n,t,180/n);
  const pattern=[
    P('M-8 -4L0 -9L8 -4L0 3Z',u,'#33201c',1)+stud(0,-3,1.8),
    G(0,3,petal(u),0,.38),
    P('M-8 1Q-6 -6 0 -7Q9 -4 9 2L0 -2Z',u,'#412326',1),
    G(0,-2,star(0,0,6.6,u,4)),
    R(-5,-5,10,10,u,2)+C(0,0,2.5,t),
  ];
  p+=ray(n,n===4?25:n===6?32:34,k=>G(0,1,pattern[i%pattern.length],0,n===4?.71:1));
  p+=ring(n===4?20:25.5,u,2.6)+C(0,0,n===4?18:23,'#1912343a','none')+charge(region,n===4?15:19);
  return p;
}
function beacon(region,i){
  const [,t,u,l]=districts[region];
  const stone=()=>pillar(10,u,6,t)+C(0,0,4,l);
  const core=G(0,0,jewel(l,15,6))+star(-3,-6,5,'pearl',4);
  const frame=[
    ()=>gear(48,u,14)+ring(30,t,6)+ray(6,29,stone()),
    ()=>wheel(7,()=>G(0,-14,petal(t),23,1.1),0,0)+ray(7,16,blossom(0,0,.49,'paper')),
    ()=>wheel(6,()=>G(0,0,P('M-8 -15L-15 -28L2 -51L9 -21Z',u)+L('M-3 -21L2 -43','#ffeebb8a',1.6)),0,0)+ring(22,t,6),
    ()=>G(0,0,casework(66,66,t,u,7),45)+studs(30,8,2.5)+ray(4,38,stone()),
    ()=>ray(4,32,G(0,-6,wing(u),83,.72))+ring(28,u,3.8)+ray(4,26,G(0,0,jewel(t,7))),
    ()=>star(0,0,50,u,12)+star(0,0,37,'gold',12)+studs(32,12),
    ()=>ring(37,'iron',6)+ray(4,31,G(0,0,dial(12,t)))+ray(4,34,stone(),45),
    ()=>ray(8,19,P('M-6 2L-10 -7L0 -35L5 -12L-1 -5L8 3Z',u))+ring(23,t,6),
    ()=>reflect(G(6,-6,P('M0 4Q11 -34 39 -30Q54 0 15 11Q46 18 26 33Q13 42 0 7Z',t)+E(27,-14,8,11,'ice')+L('M-2 2L31 -20M0 5L22 20','#d2f8f2',1.3)))+ring(19,u,4),
    ()=>G(0,0,casework(59,76,'paper',u,11)+R(-34,-43,68,9,t,2)+R(-34,34,68,9,t,2)+repeat(7,n=>L('M-26 '+(n*8-24)+'h52','#61352aa1',1.8))+G(0,-45,charge(region,9))),
    ()=>wheel(4,()=>G(0,-21,blade(28,true)),0,0)+ring(23,'stone',3),
    ()=>wheel(8,()=>G(0,-11,petal(u),0,1.24),0,0)+ray(8,32,G(0,0,jewel('ice',6))),
    ()=>star(0,0,50,u,5)+ring(36,u,2)+ray(5,35,jewel(t,8,5)),
    ()=>wheel(5,()=>G(0,-29,charge(region,21)),0,0)+ray(5,20,stud(0,0,4),36),
    ()=>snow(6,47,'#caefff')+ray(6,30,jewel(t,7)),
    ()=>ray(6,31,leaves(0,0,.63,'jade',5))+ray(6,27,pillar(10,u,6,t),30),
    ()=>ray(4,30,gear(16,u,8))+ray(4,29,pillar(12,t),45)+ring(35,'brass',3.3),
  ][i]();
  return frame+ring(17.5,u,4)+core;
}
const names=['Arc dynamo','Silverbough bud','Magma lily','Watch post lantern','Jeweled scarab','Daystar lamp','Four-faced gas clock','Hemlock brazier','Giant winter moth','Snow shrine lamp','Shard of the Fallen','Fae blossom','Student’s five-point lamp','Lantern of first fall','Northern star','Shell-and-frond signal','Munitions warning lamp'];
const profiles=['orb','ice-prism','brazier','lantern','chandelier','chandelier','lantern','lantern','firefly-jar','candelabra','ice-prism','crystals','magic-circle','candelabra','ice-prism','firefly-jar','brazier'];
const regionRows={...uplands,...basin,...coast};
for(const [i,[setting,[locale,t,u]] ]of Object.entries(districts).entries()){
  const one=(key,title,w,h,body,role,tags,extra={})=>{
    const id='realm-'+setting+'-'+key;
    realmArt.push({id,name:locale+' · '+title,setting,w,h,role,
      ...(['castle','palace','cathedral','mountain','hall','keep','tower','school'].includes(role)?{structure:'roof',elevation:10}:{}),
      category:'City collections',tags:[locale,setting,role,t,u,...tags.split(' ').filter(Boolean)],layer:'prop',draw:canvas(body),...extra});
  };
  one('standard','Hanging standard',1.85,2.05,()=>standard(setting,i),'banner','wall flag heraldry castle district',{layer:'detail',effect:'flag'});
  one('roundel','Heraldic inlay',3.5,3.5,()=>seal(setting,i),'mosaic','plaza floor street tile crest heraldry',{layer:'rug'});
  one('beacon',names[i],1.7,1.7,()=>beacon(setting,i),'lamp','street lantern night light',{layer:'detail',light:profiles[i]});
  for(const [key,name,w,h,body,role,tags,more] of regionRows[setting]) one(key,name,w,h,body,role,tags,more);
}
