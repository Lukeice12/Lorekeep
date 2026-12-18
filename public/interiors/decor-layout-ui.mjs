import { $, input, check, opt, select } from '../shared.mjs';
import {catalog} from './model.mjs';
import { regroup,alignRows,captureStyle,applyStyle,canGroup } from './decor-layout.mjs';

export const alignments={left:'Left edges',center:'Horizontal centres',right:'Right edges',top:'Top edges',
  middle:'Vertical centres',bottom:'Bottom edges',columns:'Even gaps across',rows:'Even gaps down'};
const options=(list,selected)=>Object.entries(list).map(([v,n])=>opt(v,n,String(selected))).join('');
const choices={1:'Full square',.5:'Half square',.25:'Quarter square',.125:'Eighth square',0:'Free placement'};
export const layoutInspector=(v,sel,button)=>{
  if(sel.some(o=>o.kind==='token'))return '';
  const count=sel.filter(canGroup).length;
  const grouped=sel.some(o=>o.groupId);
  const same=grouped&&sel.every(o=>o.groupId===sel[0].groupId);
  return '<div class="dc-layout">'+
    (count>1&&!same?button('bind','Blocks','Group','','','Keep together (Ctrl G)'):'')+
    (grouped?button('release','Layers','Ungroup','','','Separate objects (Ctrl Shift G)'):'')+
    (sel.length===1&&catalog.has(sel[0].asset)?button('copyLook','Copy','Copy style','','','Copy finishes and orientation'):'')+
    (v.look&&sel.some(o=>catalog.has(o.asset))?button('pasteLook','Paintbrush','Paste style'):'')+
    (count>1?'<select id="align-group" aria-label="Align and distribute">'+opt('','Align & distribute…','')+options(alignments,'')+'</select>':'')+
    '</div>';
};

export function layoutActions({host,root,v,chosen,scene,saveObjects,fixed,refresh,transform,resetList}) {
  const changeGroup=release=>{
    const {level}=scene(),sel=chosen();
    if(!sel.length||release&&!sel.some(o=>o.groupId))return;
    if(sel.some(o=>!canGroup(o)))return host.notify('Select decor or architecture without the map background or characters.');
    return saveObjects(regroup(level.objects,sel,release,fixed),sel.map(o=>o.id));
  };
  return {
    bind:()=>changeGroup(false),release:()=>changeGroup(true),
    copyLook:()=>{
      v.look=captureStyle(chosen()[0]);
      refresh();host.notify('Copied materials, condition and orientation.');
    },
    pasteLook:()=>v.look&&transform(o=>applyStyle(o,v.look)),
    align:mode=>{
      const sel=chosen().filter(canGroup);
      if(!Object.hasOwn(alignments,mode)||sel.length<2)return;
      if(sel.some(fixed))throw Error('Unlock these pieces before aligning them.');
      if(['columns','rows'].includes(mode)&&sel.length<3)throw Error('Choose at least three pieces to space them evenly.');
      const aligned=alignRows(sel,mode);
      return transform(o=>aligned.get(o.id)||o);
    },
    placement:()=>{
      const cats=[...new Set(scene().level.objects.map(o=>catalog.get(o.asset)?.category).filter(Boolean))].sort();
      const assigning=['prop','artwork','door','window','arch'].includes(v.tool);
      host.dialog('Placement & visibility',
        '<div class="split">'+select('snapStep','Position snapping',options(choices,v.snap?v.snapStep||.5:0))+
        select('turnStep','Turn with [ and ]',options({1:'1 degree',5:'5 degrees',15:'15 degrees',30:'30 degrees',45:'45 degrees',90:'90 degrees'},v.turnStep||15))+'</div>'+
        (assigning?'<div class="split">'+input('angle','Rotation in degrees',v.angle,'type="number" step="any" min="-3600" max="3600" required')+
          (v.tool==='prop'?input('scale','Scale',v.scale,'type="number" min=".1" max="6" step=".05" required'):'')+'</div>':'')+
        check('motion','Animate decorations on this display',v.motion!==false)+
        check('wallSnap','Snap doors, art and furniture to nearby walls',v.wallSnap!==false)+
        check('surfaceSnap','Set small items on tables, counters and shelves',v.surfaceSnap!==false)+
        '<small>Hold Alt for precise placement or to pick a single grouped piece. Press [ or ] to rotate by the chosen increment. R turns by 90°.</small>'+
        (cats.length?'<details class="dc-collapse"><summary>Hide categories on this screen ('+(v.hiddenCats?.length||0)+')</summary>'+
          '<small>Your players’ view stays unchanged.</small><div class="dc-cat-list">'+
          cats.map((k,i)=>check('cat'+i,k,v.hiddenCats?.includes(k))).join('')+'</div></details>':''),
        values=>{
          v.snap=Number(values.snapStep)>0;
          v.snapStep=+values.snapStep||.5;v.turnStep=+values.turnStep||15;
          v.motion=!!values.motion;localStorage.setItem('lorekeep.decor.motion',v.motion?'on':'off');
          v.wallSnap=!!values.wallSnap;v.surfaceSnap=!!values.surfaceSnap;
          if(assigning){
            v.angle=Number(values.angle)%360;
            if(v.tool==='prop')v.scale=Number(values.scale);
          }
          v.hiddenCats=cats.filter((_,i)=>values['cat'+i]);
          host.dismiss();resetList();
          const snap=$('[data-w=snap]',root);
          snap.classList.toggle('lit',v.snap);
          snap.title=v.snap?'Snapping · '+choices[v.snapStep]:'Toggle snapping';
          refresh();
        },'Apply settings');
    }
  };
}
