import {h} from '../shared.mjs';
import {group,button,hint,badge,row} from './controls.mjs';
import {recordId} from './library-records.mjs';
import {brewSummary,partSummary} from './brew-guide.mjs';
import {selectedBrews,brewLevel} from './brew-rules.mjs';

export const findBrew=(b,kind,base='')=>selectedBrews(b).find(v=>v.brew===kind&&(!base||v.base===base));
export function brewPanels(b,kind,base=''){
  return selectedBrews(b).filter(v=>v.brew===kind&&(!base||v.base===base)).map(v=>{
    const level=brewLevel(b,v);
    return group('brew-'+recordId(v),v.name,'Homebrew · '+brewSummary(v),
      hint(v.description)+[...v.parts].sort((a,b)=>a.level-b.level).map(part=>{
        const unlock=Math.max(part.level,v.min||1),ready=unlock<=level;
        return '<div class="cb-brew-line">'+row(badge('Level '+unlock,ready?'ready':'')+
          '<b>'+h(partSummary(part))+'</b>')+hint(part.meta?.description)+(!ready?hint('Available at '+(base||'character')+' level '+unlock+'.'):'')+'</div>';
      }).join('')+row(button('library','Open library','','cb-link','BookOpen')+
        button('removeBrew','Remove from character',String(b.brews.indexOf(v)),'cb-link','X')));
  }).join('');
}
