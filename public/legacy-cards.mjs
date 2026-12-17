import { h, icon } from './shared.mjs';
import { dateText, day } from './almanac.mjs';
export function legacyCards(legacy) {
  if (!legacy) return '';
  const row=(heading,items,subtitle)=>!items.length?'':'<div class="stack"><h3>'+heading+'</h3>'+
    items.map(r=>r.body?'<details class="panel"><summary><b>'+h(r.name)+'</b> · '+h(subtitle(r))+'</summary>'+
    '<p class="prose">'+h(r.body)+'</p></details>':'<div><b>'+h(r.name)+'</b> · '+h(subtitle(r))+'</div>').join('')+'</div>';
  return '<section class="panel stack" data-character-legacy><h2>'+icon('BookOpen')+' Your legacy</h2>'+
    row('Letters',legacy.mail,r=>r.from+' · '+dateText(r.day*day))+
    row('Inscriptions',legacy.inscriptions,r=>r.language)+
    row('Titles & achievements',legacy.titles,r=>dateText(r.day*day))+
    row('Holdings',legacy.houses,r=>r.level?'Level '+r.level:'Under construction')+
    row('Table rules',legacy.rules,()=>'Shared by your DM')+'</section>';
}
