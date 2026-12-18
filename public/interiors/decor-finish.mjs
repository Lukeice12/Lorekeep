// Finishes are compact, deterministic presentation choices. They never
// change an object's rules, hidden status, durability, footprint or value.
import {G,C,E,L,P,star,repeat,dice} from './prop-ink.mjs';
export const finishes={
  oak:'Oak', walnut:'Walnut', birch:'Birch', mahogany:'Mahogany', bamboo:'Bamboo', pine:'Pine',
  iron:'Wrought iron', brass:'Old brass', steel:'Silvered steel', stone:'Stone', marble:'Ivory marble', crystal:'Crystal',
};
export const conditions={
  pristine:'Brand new', used:'Used', worn:'Worn', broken:'Broken', abandoned:'Abandoned',
  burnt:'Burnt', frozen:'Frozen', overgrown:'Overgrown', bloodstained:'Bloodstained',
};
export const textiles={
  linen:'Natural linen', velvet:'Ox-blood velvet', red:'Vermilion', teal:'Sea glass', blue:'Midnight blue',
  moss:'Sage', violet:'Mulberry', silk:'Emerald silk', leather:'Cognac',
};
export const paintFields={finish:finishes,wear:conditions,fabric:textiles};
export const validFinish=o=>Object.entries(paintFields).every(([k,choices])=>
  o[k]===undefined || ['prop','wall','window','door'].includes(o.kind) && typeof o[k]==='string' && Object.hasOwn(choices,o[k]));
export function dressObject(o,appearance){
  const copy={...o};
  for (const [k,d] of Object.entries(paintFields)) {
    if(typeof appearance?.[k]==='string' && Object.hasOwn(d,appearance[k]))copy[k]=appearance[k];
    else delete copy[k];
  }
  return copy;
}
const wood=/url\(#(?:oak|pine|walnut|bark|bamboo|birch|mahogany)\)/g;
const hard=/url\(#(?:brass|iron|steel|stone|slate|marble|gold|bone|terra|crystal|porcelain)\)/g;
const soft=/url\(#(?:linen|velvet|red|teal|blue|moss|violet|silk|leather)\)/g;
export function paintOptions(drawing){
  const body=drawing.body??drawing;
  const woodFirst=body.match(wood);
  const surface=woodFirst||body.match(hard);
  return {finish:surface?.length>0,fabric:!!body.match(soft)};
}
function patina(style,key){
  const rng=dice([...key].reduce((n,c)=>n*31+c.charCodeAt(0)|0,991)),r=(n=1)=>rng()*n;
  const crack=(x,y,n=1)=>G(x,y,L('M-16 -21L-4 -9L-8 -8L3 1L0 9L11 21M3 1L11 -5L18 -2M0 9L-8 12L-14 20','#271517d4',2.2)+
    L('M-14 -21L-2 -9L-5 -8L5 1L2 9L12 20M11 -4L18 -1','#f5dac790',.85),r(100)-50,n);
  const wear=(n)=>repeat(n,()=>G(12+r(74),13+r(72),L('M-4 0Q-1 1 4 -1','#32141194',1.45)+L('M-3 1L4 0','#ffe2ab89',.75),r(160),.4+r(.9)));
  switch(style){
    case 'pristine': return star(24,22,6,'pearl')+star(31,15,2.1,'pearl')+star(76,66,3,'pearl');
    case 'used': return wear(8)+C(61,56,8,'none','#652d1457',1.6)+C(60,55,7,'none','#ffe5a440',1);
    case 'worn': return wear(26)+crack(30,34,.5);
    case 'broken':return wear(12)+crack(56,44,1.65)+crack(28,66,.68)+P('M33 35L39 49L45 51L42 45L40 31Z','#160e13d5','none');
    case 'abandoned':return wear(15)+G(16,19,repeat(6,i=>L('M0 0L'+(38*Math.cos(i*.32))+' '+(38*Math.sin(i*.32)),'#fff8e9b5',.6))+
      repeat(5,i=>G(0,0,L('M35 0Q29 4 33.2 11Q26 13 28 21Q19 22 20 29Q15 26 10 34Q7 30 0 36','#e9ede692',.8),0,.23+.185*i)));
    case 'burnt':return repeat(17,()=>E(30+r(38),25+r(43),3+r(12),4+r(6),'#18141ac4','none'))+
      repeat(12,()=>L('M'+(31+r(36))+' '+(27+r(43))+'l-3 5','#ffa865aa',.85))+crack(54,52);
    case 'frozen':return repeat(3,i=>G(23+i*23,18+(i%2)*4,P('M-13 3Q-12 -6 -5 -4Q-4 -10 3 -6T12 -1L13 5L8 4L6 15L3 5L0 6L-2 23L-6 5Z','ice','#4995b4',.8)+
      L('M-10 1Q-9 -4 -4 -2Q-4 -7 2 -4M-2 4V14','#fff',1.3),i*6-7))+repeat(5,()=>star(16+r(65),40+r(39),1+r(3),'pearl'));
    case 'overgrown':return repeat(3,i=>G(i===2?78:26+i*15,14,L('M3 0Q-6 8 0 14T-1 33Q-9 42 -3 56','#354024',1.8)+
      repeat(8,j=>G(Math.sin(j*1.1)*3,5+j*6,P('M0 0Q7 -4 9 8Q1 8 0 0Z',j%3?'jade':'leaf','#354125',.55)+L('M1 1L6 5','#e7db8996',.63),r(20),j%2?-.9:.9,.8)),i*12-9,.74+r(.4)));
    case 'bloodstained':return G(50,49,P('M-12 -9L-9 -6Q7 -14 10 0L26 10L7 6Q-3 13 -9 3L-23 1L-7 -1Z','#6a0811e6','none')+
      repeat(27,()=>G(0,0,E(0,-11-r(23),.6+r(1.7),.7+r(3),'#77121ac9','none'),r(360)))+L('M-4 -4Q-1 -8 3 -6','#f8816866',1),-26);
    default:return '';
  }
}
export function finishDrawing(drawing,meta,paint){
  if(!paint?.wear&&!paint?.finish&&!paint?.fabric)return drawing;
  const {w=100,h=100}=drawing;
  let body=drawing.body??drawing;
  if(Object.hasOwn(finishes,paint.finish)){
    const selected=body.match(wood)?wood:hard;
    body=body.replace(selected,'url(#'+paint.finish+')');
  }
  if(Object.hasOwn(textiles,paint.fabric))body=body.replace(soft,'url(#'+paint.fabric+')');
  if(Object.hasOwn(conditions,paint.wear)){
    if(paint.wear==='burnt')body=body.replace(wood,'url(#coal)').replace(soft,'url(#bark)');
    if(paint.wear==='frozen')body=body.replace(soft,'url(#ice)').replace(wood,'url(#slate)');
    if(paint.wear==='worn'||paint.wear==='abandoned')body=body.replace(/url\(#(?:gold|steel)\)/g,'url(#brass)');
    body+=G(0,0,patina(paint.wear,meta.id),0,w/100,h/100);
  }
  return {w,h,body};
}
