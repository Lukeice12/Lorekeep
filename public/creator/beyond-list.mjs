// Compare visible character-builder item names locally. A name match is not
// evidence of an account entitlement. No login, cookies or character data.
import {equipmentMatch} from './gear-match.mjs';
export {equipmentMatch};
import {h} from '../shared.mjs';
import {button} from './controls.mjs';

export function readEquipmentNames(source) {
  const text=source.replace(/\r/g,'').trim();
  if(!text)return [];
  if(text.length>500000)throw Error('Compare up to 500,000 characters at once.');
  const page=/^ADD$/im.test(text);
  let rows;
  if(page){
    const list=text.split(/Filter By Source Category/i).at(-1).split(/\nCurrency\s*\n/i)[0];
    rows=list.split(/\n\s*ADD\s*(?:\n|$)/i).map(s=>s.trim().split('\n').map(l=>l.trim()).filter(Boolean))
      .filter(parts=>parts.length>1&&!/^(?:load more|amount to add|filter)$/i.test(parts[0]))
      .map(parts=>[parts[0],parts.includes('Legacy')?14:24]);
  }else{
    rows=text.split('\n').filter(l=>l.trim()).map(line=>{
      const [name,edition]=line.trim().split('\t');
      return [name.replace(/\s+Legacy$/i,'').trim(),/2014|legacy/i.test(edition||line)?14:/2024/.test(edition)?24:0];
    });
  }
  if(rows.length>5000||rows.some(([n])=>!n||n.length>120||/[\x00-\x1f]/.test(n)))throw Error('Paste up to 5,000 equipment names, one per line.');
  return rows;
}
export function compareGear(text){
  const found=[],other=[],missing=[];
  for(const [name,year] of readEquipmentNames(text)){
    const row=equipmentMatch(name,year);
    if(!row)missing.push({name,year});
    else if(year&&row.year!==year)other.push({name,year,row});
    else found.push({name,year,row});
  }
  return {found,other,missing};
}
export function comparisonForm(){
  return `<details class="cb-compare"><summary>Check a D&amp;D Beyond equipment list</summary>
    <p>Paste just the item list under Add Items, or one name per line. The comparison stays in this window. It won’t change your inventory.</p>
    <textarea data-list-compare rows="4" maxlength="500000" aria-label="Equipment names to compare" placeholder="Hew&#10;Plate Armor&#10;Staff of Defense"></textarea>
    <div>${button('compareGear','Compare list','','cb-primary','Search')}${button('compareClear','Clear','','cb-link')}</div>
    <section data-list-report aria-live="polite"></section></details>`;
}
export function compareReport(text){
  const {found,other,missing}=compareGear(text);
  const review=(title,rows)=>rows.length?`<details><summary>${h(title)} · ${rows.length}</summary>
    <div class="cb-review-list">${rows.map(({name,year,row})=>`<div>${h(name)}${year?' · 20'+year:''}
    ${row?button('compareJump',row.name+' · 20'+row.year,row.id,'cb-link'):''}</div>`).join('')}</div></details>`:'';
  return `<p>${found.length} matched · ${other.length} in another edition · ${missing.length} missing</p>`+
    review('No match',missing)+review('Different edition',other)+review('Matching equipment',found);
}
