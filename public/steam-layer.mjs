import { plates, steamWidth, steamHeight } from './steam-atlas.mjs';

import { h } from './shared.mjs';
import { steamLore } from './steam-lore.mjs';

// Surveyed in the same coordinate system as the atlas, from the coastlines,
// streets and walls. An entire district is selectable even with its pin offscreen.
export const cityBounds={
  kana:'0,172 52,178 78,229 135,213 204,271 226,314 257,346 251,401 326,460 313,495 365,555 411,660 373,760 398,840 226,913 47,876 0,856 0,439 83,363 0,313',
  'sky-tower':'58,228 64,134 85,46 108,144 124,226 84,259',
  graindonedain:'174,110 290,65 472,59 538,34 597,3 666,28 745,75 907,60 964,102 877,142 714,167 545,162 485,178 351,156 239,176',
  granda:'331,264 383,212 431,191 463,255 442,302 378,284',
  ahenia:'412,385 449,351 503,350 533,376 503,413 444,412 417,399',
  'great-scar':'552,177 596,162 578,227 544,299 517,361 479,337 508,273',
  akhmedella:'634,240 726,205 836,150 902,146 941,188 924,236 860,257 794,292 697,287',
  'holy-city':'542,372 592,341 647,317 673,279 695,320 773,355 745,406 675,446 567,425',
  'city-of-rain':'759,403 836,366 913,329 929,376 1027,399 995,466 875,447 755,465',
  'city-of-blood':'945,512 1001,456 1089,396 1135,426 1199,478 1158,539 1064,556',
  nym:'1036,110 1138,66 1187,6 1224,37 1272,42 1337,100 1239,143 1121,146',
  'drowned-eye':'1022,176 1051,150 1090,150 1105,185 1081,202 1043,207',
  vernie:'1090,312 1130,227 1174,198 1223,244 1282,265 1345,283 1350,335 1249,315 1165,334',
  zenopolitan:'1438,184 1486,125 1550,78 1614,101 1652,152 1622,220 1512,253 1430,207',
  purlpurn:'1259,446 1311,419 1364,373 1438,392 1518,446 1488,505 1380,536 1308,501',
  leinum:'615,620 643,577 715,564 797,545 816,584 742,626 663,646',
  xinagaom:'430,786 471,745 562,696 645,731 674,782 599,814 500,803',
  satus:'753,785 776,744 827,719 844,676 866,678 862,731 911,750 870,800 813,810',
  lilium:'986,667 1088,634 1136,576 1170,623 1262,634 1243,696 1138,755 1050,716',
  dashnormantica:'1270,778 1312,710 1384,645 1460,670 1551,659 1636,690 1631,803 1470,847 1377,814',
};

// Numbered by the matching landmark in each street plan. Opening a marker
// resolves the actual destination floor in this campaign, including saved edits.
export const doors={
  kana:[[0,202,658],[1,89,469]], graindonedain:[[0,600,62]],
  granda:[[0,412,230]], ahenia:[[0,467,368]], akhmedella:[[0,712,242],[2,873,187]],
  'holy-city':[[2,672,340],[1,607,395]], 'city-of-rain':[[1,824,409],[2,962,420]],
  'city-of-blood':[[1,1101,453],[2,1028,487]], leinum:[[1,670,604]],
  xinagaom:[[2,558,732]], satus:[[2,803,758]], lilium:[[1,1139,648],[2,1054,661]],
  vernie:[[0,1164,260],[1,1287,303]], purlpurn:[[0,1401,472]],
  nym:[[0,1144,120],[2,1245,65]], zenopolitan:[[0,1491,192],[2,1587,147]],
  dashnormantica:[[0,1410,709],[2,1532,763]],
};

// Station lamps, palace windows, the fires of the foundries and two pools of
// crystal light. Coordinates follow the same rooftops as the door shortcuts.
const nightLights={
  kana:[[87,232,28],[131,283,20],[147,390,36],[229,632,56],[139,656,39],[258,689,33],[58,782,30],[288,542,24]],
  graindonedain:[[595,60,55,'ice'],[253,113,26],[497,121,29],[875,95,24],[670,102,19]],
  'sky-tower':[[85,131,19]],akhmedella:[[870,183,52],[793,226,33]],
  'holy-city':[[672,300,58],[634,376,25]],'city-of-rain':[[905,374,19],[849,415,19]],
  'city-of-blood':[[1107,501,62,'ember']],dashnormantica:[[1413,697,41],[1491,748,32],[1376,776,23]],
  lilium:[[1148,690,46,'ice']], vernie:[[1165,270,27,'ice']], purlpurn:[[1404,468,40]],
};
const glows=[['lamp','#ffc05b'],['ice','#85eeff'],['ember','#ff4130']].map(([key,color])=>
  `<radialGradient id="steam-${key}"><stop stop-color="#fff5ce" stop-opacity=".85"/><stop offset=".13" stop-color="${color}" stop-opacity=".66"/><stop offset="1" stop-color="${color}" stop-opacity="0"/></radialGradient>`).join('');

const motes=(x,y,w,h,n,tint)=>Array.from({length:n},(_,i)=>{
  const a=i*2.39996, r=Math.sqrt((i+.4)/n);
  const u=x+w*r*Math.cos(a), v=y+h*r*Math.sin(a);
  return `<g transform="translate(${u.toFixed(1)} ${v.toFixed(1)})"><g class="steam-spark" style="animation-delay:-${i%17*.31}s">
    <circle r="${6+i%5}" fill="url(#steam-${tint})"/><circle r="${1+i%3*.38}" fill="#ffffec"/></g></g>`;
}).join('');

function special(slug) {
  switch(slug) {
    case 'holy-city': return `<g transform="translate(672 300)">
      <g class="sun-halo" stroke="#fff499" opacity=".8">${Array.from({length:12},(_,i)=>`<path d="M0 -16 L0 -${i%2?19:24}" transform="rotate(${i*30})" stroke-width="1.3"/>`).join('')}</g>
      <g class="sun-stone"><path d="M0 -14 12 0 0 14 -12 0Z" fill="#ffb512" stroke="#fffab4"/>
      <path d="M0 -13 3 0 0 13 -4 0Z" fill="#fff"/><path d="M0 -13 -11 0 -4 0Z" fill="#fff5aa"/><path d="M3 0 11 0 0 13Z" fill="#f6971f"/></g></g>`;
    case 'city-of-rain':
      return `<g class="steam-rain" stroke="#e5f4ff" stroke-width="1.05" opacity=".59">${Array.from({length:66},(_,i)=>
        `<path d="M${799+(i*89)%196} ${327+(i*43)%96}l-4 ${8+(i%7)}"/>`).join('')}</g>`;
    case 'lilium': return motes(1132,674,105,47,22,'ice');
    case 'leinum': return motes(708,593,93,42,18,'lamp')+motes(634,673,47,55,11,'lamp');
    case 'xinagaom': return motes(560,754,89,51,17,'lamp');
    default: return '';
  }
}

const slugOf=e=>e.atlasKey?.startsWith('steam-') ? e.atlasKey.slice(6) : '';
export function steamPin(e) {
  const slug=slugOf(e), plate=plates[slug];
  if (!Array.isArray(plate)) return;
  const small=['great-scar','sky-tower','drowned-eye'].includes(slug);
  return {kind:small?'curiosity':'city',drop:plate[2]};
}

// No city artwork is overlaid here. The underlying map already contains the
// streets, buildings and railways. The SVG is for interaction and weather.
export function steamLayer(points,cam={}) {
  const zones=[], landmarks=[], weather=[];
  for (const e of points) {
    const slug=slugOf(e);
    if(!Object.hasOwn(cityBounds,slug))continue;
    const [x,y]=plates[slug];
    // An edited pin remains independently usable without a second, stale target.
    if (Math.abs(e.x*steamWidth/100-x)>.1 || Math.abs(e.y*steamHeight/100-y)>.1) continue;
    if (cam.hidden && !e.visible) continue;
    const lamps=nightLights[slug] || (doors[slug] ? [[x,y,27]] : []);
    for (const [u,v,r,tint='lamp'] of lamps)
      weather.push(`<circle class="window-light" cx="${u}" cy="${v}" r="${r}" fill="url(#steam-${tint})"/>`);
    weather.push(special(slug));
    if (cam.pins===false || (cam.category && (cam.category==='Cities' ? !doors[slug] :
        cam.category!=='Dungeons' || !['sky-tower','drowned-eye'].includes(slug)))) continue;
    zones.push(`<polygon data-site="${h(e.id)}" points="${cityBounds[slug]}" vector-effect="non-scaling-stroke"><title>${h(e.name)}</title></polygon>`);
    if(!cam.labels || cam.travel || cam.journey || cam.political)continue;
    for(const [index,u,v] of doors[slug]||[]) {
      const door=h(steamLore[slug].landmarks[index]);
      landmarks.push(`<button type="button" class="steam-door" style="left:${100*u/steamWidth}%;top:${100*v/steamHeight}%" data-do="steamDoor" data-door="${door}" data-id="${h(e.id)}" aria-label="${door}"><span>${door}</span></button>`);
    }
  }
  return `<svg class="steam-layer${cam.limits?' limits':''}" aria-hidden="true" viewBox="0 0 ${steamWidth} ${steamHeight}" preserveAspectRatio="none">
    <defs>${glows}</defs>${weather.join('')}${zones.join('')}</svg>${landmarks.join('')}`;
}
