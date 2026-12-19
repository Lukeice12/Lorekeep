import { $, h, mapOf, icon } from './shared.mjs';
import { groundRecord } from './atlas-scale.mjs';
import { kingdomsFor } from './kingdoms.mjs';
import { livery } from './heraldry.mjs';
import { charted, handles, plate, validSurvey } from './frontier-boundaries.mjs';
import { frontierLayer, onPlate, positionSurvey } from './frontier-layer.mjs';

const hint = 'Drag a point to move both sides of a border. Drag a name to move its label.';
const directions = {ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]};
const defaults = new Map(handles.map(p => [p.key,p.point]));
const tool = (id,glyph,label) =>
  `<button type="button" class="subtle" data-survey="${id}">${icon(glyph,16)}${label}</button>`;

export function editFrontier({campaign,mapId,dialog,commit}) {
  const c=campaign(), record=groundRecord(c,mapId), initial=record.frontierSurvey || {};
  const history=[initial];
  let at=0, drag=null;
  const verify = latest => {
    const current = latest && groundRecord(latest,mapId);
    if (!charted(current) || latest.id!==c.id || mapOf(latest,mapId).image!==mapOf(c,mapId).image ||
        JSON.stringify(current.frontierSurvey || {})!==JSON.stringify(initial))
      throw Error('This atlas changed. Reopen the border editor to see the latest map.');
    return current;
  };
  const handlesHTML=handles.filter(p=>!p.label).map(({key,point},i)=>
    `<button type="button" class="frontier-vertex" aria-label="Border point ${i+1}" data-node="${key}" style="${onPlate(initial[key] || point)}"></button>`
  ).join('');
  dialog('Edit borders and labels',
    `<div class="frontier-tools"><small role="status">${hint}</small>
      ${tool('undo','Undo2','Undo')}${tool('redo','Redo2','Redo')}${tool('reset','RotateCcw','Reset')}</div>
    <div class="frontier-draft">
      <img draggable="false" alt="" src="${h(mapOf(c,mapId).image)}">
      ${frontierLayer(record,kingdomsFor(c,mapId),{livery,editing:true})}${handlesHTML}
    </div>`,
    async () => {
      if (drag || !validSurvey(history[at])) throw Error('Finish moving the point before saving.');
      await commit(latest => {
        const updated=verify(latest);
        if (Object.keys(history[at]).length) updated.frontierSurvey=history[at];
        else delete updated.frontierSurvey;
      }, 'Atlas borders saved', null, verify);
    }, 'Save borders', {cls:'frontier-editor'});

  const root=$('dialog.frontier-editor'), stage=$('.frontier-draft',root);
  const undo=$('[data-survey=undo]',root), redo=$('[data-survey=redo]',root), reset=$('[data-survey=reset]',root);
  const message=$('[role=status]',root);
  const nodes=[...stage.querySelectorAll('[data-node]')];
  const current=key=>history[at][key] || defaults.get(key);
  function paint(changes, only) {
    positionSurvey(stage,changes);
    for (const n of only ? [only] : nodes) {
      const key=n.dataset.node;
      n.style.cssText=onPlate(changes[key] || defaults.get(key));
    }
  }
  function show(index, notice=hint) {
    at=index;
    paint(history[at]);
    undo.disabled=at===0;
    redo.disabled=at===history.length-1;
    reset.disabled=!Object.keys(history[at]).length;
    message.textContent=notice;
  }
  function store(changes) {
    if (!validSurvey(changes)) return show(at, 'Keep points on land, names inside their kingdoms and borders clear of one another.');
    if (JSON.stringify(changes)===JSON.stringify(history[at])) return show(at);
    history.splice(at+1,history.length,changes);
    if (history.length>100) history.shift();
    show(history.length-1);
  }
  function move(key,x,y) {
    const next={...history[at]}, original=defaults.get(key);
    const point=[x,y].map((v,i)=>Math.min(plate[i],Math.max(0,Math.round(v))));
    if (point[0]===original[0] && point[1]===original[1]) delete next[key];
    else next[key]=point;
    return next;
  }
  undo.onclick=()=>show(at-1);
  redo.onclick=()=>show(at+1);
  reset.onclick=()=>store({});
  stage.onpointerdown=e=>{
    const node=e.target.closest('[data-node]');
    if (!node || e.button || drag) return;
    const key=node.dataset.node;
    node.focus({preventScroll:true});
    stage.setPointerCapture(e.pointerId);
    drag={key,node,id:e.pointerId,x:e.clientX,y:e.clientY,point:current(key),box:stage.getBoundingClientRect()};
    node.classList.add('in-hand');
  };
  function preview(e) {
    const {key,x,y,point,box}=drag;
    return move(key,point[0]+(e.clientX-x)*plate[0]/box.width,point[1]+(e.clientY-y)*plate[1]/box.height);
  }
  stage.onpointermove=e=>{
    if (drag && drag.id===e.pointerId) paint(preview(e),drag.node);
  };
  stage.onpointerup=stage.onpointercancel=stage.onlostpointercapture=e=>{
    if (!drag || drag.id!==e.pointerId) return;
    const next=e.type==='pointerup' ? preview(e) : null;
    drag.node.classList.remove('in-hand');
    drag=null;
    if (next) store(next);
    else show(at);
  };
  stage.onkeydown=e=>{
    const key=e.target.dataset.node;
    if (!key || !Object.hasOwn(directions,e.key) || drag) return;
    e.preventDefault();
    const [dx,dy]=directions[e.key], [x,y]=current(key), step=e.shiftKey?10:1;
    store(move(key,x+step*dx,y+step*dy));
  };
  show(0);
}
