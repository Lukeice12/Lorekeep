import { h, icon, clamp, id, opt } from '../shared.mjs';
import { walkRange, walkAllowance, spendSteps } from './march.mjs';
import { shapes, covered, validTemplate, angle } from './areas.mjs';
import { layerLocked, activeObjects } from './construction.mjs';
import { estimateCover } from './cover.mjs';
import { noteBattle, ensureEncounter } from '../battle.mjs';
export { shapes, covered, validTemplate };
function marker(g, a, px, shared) {
  g.save();
  g.translate(a.x,a.y);
  const r = a.size/2;
  g.beginPath();
  const color = a.type === 'measure' ? '#fff1be' : shared ? '#f5ae5d' : '#89efd8';
  g.lineWidth = 2/px;
  g.lineJoin = 'round';
  g.strokeStyle = color;
  g.fillStyle = color + '34';
  if (a.type === 'ping') {
    g.arc(0,0,Math.max(14/px,.6),0,Math.PI*2);
    g.stroke();
    g.beginPath();
    g.arc(0,0,5/px,0,Math.PI*2);
  } else if (a.type === 'circle') g.arc(0,0,r,0,Math.PI*2);
  else if (a.type === 'cube') g.rect(-r,-r,2*r,2*r);
  else if (a.type === 'measure') {
    g.moveTo(0,0); g.lineTo(a.endX-a.x,a.endY-a.y);
    g.setLineDash([6/px,3/px]);
  } else {
    g.rotate(angle(a));
    if (a.type === 'cone') {
      g.moveTo(0,0); g.lineTo(2*r,-r);g.lineTo(2*r,r);g.closePath();
    } else g.rect(0,-.5,2*r,1);
  }
  g.fill(); g.stroke(); g.restore();
  g.save();
  const text = a.name || (a.type === 'ping' ? 'Here' : a.type === 'measure'
    ? Math.round(Math.hypot(a.endX-a.x,a.endY-a.y)*5*10)/10 + ' ft'
    : shapes[a.type]+' · '+(a.type === 'circle' ? 'r ' + r*5 : a.size*5)+' ft');
  g.translate(a.type === 'measure' ? a.endX : a.x, a.type === 'measure' ? a.endY : a.y);
  g.scale(1/px,1/px);
  g.font = '600 13px system-ui';
  g.textAlign = 'center';
  const w = g.measureText(text).width + 16;
  g.fillStyle = '#091512ee'; g.fillRect(-w/2,-41,w,23);
  g.fillStyle = color; g.fillText(text,0,-25);
  g.beginPath(); g.arc(0,0,3,0,Math.PI*2); g.fill();
  g.restore();
}
const button = (cmd, glyph, label, value='', cls='') =>
  '<button type="button" class="'+cls+'" data-tactic="'+cmd+'" data-value="'+h(value)+'" title="'+h(label)+'" aria-label="'+h(label)+'">'+icon(glyph,16)+'</button>';
export function tacticalTools(api, host = {}) {
  const {stage,canvas,signal,view,scene,paint,world} = api;
  const dm = !!host.commit;
  const tool = document.createElement('div');
  tool.className = 'tactics';
  stage.append(tool);
  let mode = '', drag = null, preview = null, distance = 20;
  const getTurn = () => {
    const battle = host.campaign().combat;
    return battle.combatants[battle.turn];
  };
  const entry = id => host.campaign().entries.find(e => e.id === id);
  const tokens = () => activeObjects(scene().level).filter(o => o.kind === 'token');
  const fixed = token => token.locked || token.request || layerLocked(scene().level,token);
  let route, destination;
  const activeToken = () => tokens().find(t=>t.entryId===getTurn()?.entryId);
  const allowance = () => walkAllowance(getTurn(),entry(getTurn().entryId),host.campaign().combat.round);
  function planWalk() {
    const token=activeToken();
    destination=route=null;
    if(!token || fixed(token)) {
      view.tacticPanel='battle';
      return;
    }
    const {left,rough}=allowance();
    const {plan,level}=scene();
    route=walkRange(plan,level,token,left,rough);
  }
  const moveSummary = () => {
    const {speed,spent,left,rough}=allowance(), token=activeToken();
    return '<div class="tactic-move"><div class="row spread"><strong>'+left+' ft left</strong><small>'+spent+' of '+speed+' ft used</small></div>'+
      '<button data-tactic="walk" type="button" '+(fixed(token) ? 'disabled':'')+'>'+icon('Footprints',16)+' Movement range</button>'+
      (fixed(token)?'<small>Unlock this token and its layer, or resolve its pending move first.</small>':'')+
      '<details><summary>Movement settings</summary><label>Speed in ft<input data-walk="walkSpeed" aria-label="Speed in feet" type="number" min="0" max="999" value="'+speed+'"></label>'+
      '<label>Spent this round<input data-walk="feetMoved" aria-label="Feet used" type="number" min="0" max="99999" value="'+spent+'"></label>'+
      '<label><input type="checkbox" data-walk="ignoreTerrain" '+(rough?'':'checked')+'> Ignore difficult terrain</label>'+
      '<small>Each step costs 5 ft, including diagonals. Rough ground costs twice as much. Adjust spent feet for exceptions.</small></details></div>';
  };
  const inside = area => tokens().filter(t=>covered(area,t)).map(t=>entry(t.entryId)?.name).filter(Boolean);
  function pinned(level) {
    if (!dm) return '';
    const b=host.campaign().combat;
    return (level.areas||[]).map(a=>{
      const owner=b.combatants.find(f=>f.id===a.owner);
      return '<div class="pinned-area"><div class="row spread"><b>'+h(a.name)+'</b><div class="row">'+
        button('visibility',a.shared?'Eye':'EyeOff',a.shared?'Make area private':'Show area to players',a.id)+
        button('removeArea','X','End '+a.name,a.id)+'</div></div><small>'+
        h([a.shared?'Shared':'DM only', owner?.name, a.until?'Until round '+a.until:'Ongoing'].filter(Boolean).join(' · '))+
        '</small><small>Inside · '+h(inside(a).join(', ') || 'None')+'</small></div>';
    }).join('');
  }
  function pinControls(shape) {
    if (!dm || !preview || ['ping','measure'].includes(shape)) return '';
    const b=host.campaign().combat;
    return '<details class="pin-tools"><summary>Keep as a lasting area</summary>'+
      '<label>Label<input data-pin-name maxlength="100" placeholder="'+shapes[shape]+'"></label>'+
      '<label>Owner<select data-pin-owner>'+opt('','None',getTurn()?.id || '')+
      b.combatants.map(a=>opt(a.id,a.name,getTurn()?.id)).join('')+'</select></label>'+
      '<label>Rounds · 0 for ongoing<input type="number" min="0" max="999" value="0" data-pin-rounds required></label>'+
      '<label><input type="checkbox" data-pin-share> Show shape to players</label>'+
      '<button type="button" data-tactic="pin" class="gold">Keep area</button></details>';
  }
  function coverPicker() {
    const start=activeToken(), targets=tokens().filter(o=>o!==start);
    if (!start || !targets.length) return '';
    return '<label class="cover-picker">Cover<select data-cover>'+opt('','Target from '+getTurn().name,'')+
      targets.map(t=>opt(t.id,entry(t.entryId)?.name||'Token','')).join('')+'</select></label><small data-cover-note hidden></small>';
  }
  function layout() {
    const { level } = scene();
    let panel = '';
    if (view.tacticPanel === 'measure') {
      const shape = mode || 'measure';
      const hits = preview && dm && mode !== 'measure' ?
        inside(preview) : [];
      panel = '<section><strong>Ruler &amp; spell areas</strong><select aria-label="Area shape" data-area>' +
        Object.entries({measure:'Measure distance', ...shapes}).map(([k,n]) =>
          '<option value="'+k+'" '+(shape===k?'selected':'')+'>'+n+'</option>').join('') + '</select>'+
        (!['measure','ping'].includes(shape) ? '<label>'+(shape==='circle'?'Radius':shape==='cube'?'Edge':'Length')+' in ft<input aria-label="Area size in feet" type="number" step="5" min="5" max="300" value="'+distance+'" data-size></label>':'')+
        '<small>'+(shape==='measure'?'Drag across the map. One square is 5 ft.':shape==='ping'?'Click a point on the map.':'Click to place. Drag to aim. The highlighted area is a preview.')+'</small>'+
        (hits.length ? '<small class="area-hits">Inside · '+h(hits.join(', '))+'</small>' : '')+
        pinControls(shape)+
        '<div class="row wrap">'+(dm && preview && mode!=='measure' ? '<button data-tactic="share" type="button" class="gold">Share area</button>' : '')+
        (dm && level.template ? '<button data-tactic="unshare" type="button">Remove shared area</button>':'')+
        '<button type="button" data-tactic="close">Done</button></div>'+pinned(level)+'</section>';
    } else if (dm && view.tacticPanel === 'walk' && route) {
      const {left}=allowance();
      panel='<section><strong>'+h(getTurn().name)+' · '+left+' ft left</strong>'+
        '<small>Choose a highlighted square. Amber tiles cost double. Walls and shut doors block movement. The DM rules on obstacles and hazards.</small>'+
        (left>180?'<small>Showing the next 180 ft.</small>':'')+
        (destination?.cost ? '<div class="row spread"><b>'+destination.cost+' ft</b><small>'+(left-destination.cost)+' ft remaining</small></div>':'')+
        '<div class="row wrap"><button type="button" data-tactic="battle">Back</button>'+
        (destination?.cost?'<button class="gold" type="button" data-tactic="step">Move '+destination.cost+' ft</button>':'')+'</div></section>';
    } else if (dm && view.tacticPanel === 'battle') {
      const { round, combatants, turn, reserves=[], strictTurn, strictMovement, dmOverride } = host.campaign().combat;
      const available = [...new Set(tokens().map(t => t.entryId))].filter(id => entry(id) && !combatants.some(a=>a.entryId===id) && !reserves.some(r=>r.fighter.entryId===id));
      panel = '<section><div class="row spread"><strong>Round '+round+'</strong><div class="row">'+
        (combatants.length ? button('prev','ChevronLeft','Previous turn')+button('next','ChevronRight','Next turn','','gold') : '')+button('close','X','Close combat')+'</div></div>'+
        (combatants.length ? combatants.map((a,i)=>'<div class="tactic-actor '+(i===turn?'current':'')+'">'+
          '<button type="button" data-tactic="center" data-value="'+h(a.id)+'" title="Find token"><strong>'+h(a.name)+'</strong><small>'+a.hp+' / '+a.maxHp+' HP · AC '+a.ac+(a.temporary ? ' · +'+a.temporary+' temp':'')+'</small>'+
          (a.conditions?.length || a.focus || a.concealed ? '<small>'+h([a.concealed && 'Hidden', a.focus, ...a.conditions].filter(Boolean).join(' · '))+'</small>':'')+
          (a.focusChecks?.length?'<small class="area-hits">Concentration · DC '+a.focusChecks[0].dc+'</small>':'')+'</button>'+
          button('damage','Minus','Damage '+a.name,a.id)+button('heal','Plus','Heal '+a.name,a.id)+button('edit','Pencil','Edit '+a.name,a.id)+'</div>').join('') :
          '<small>Add a token below or select one on the floor to start initiative.</small>')+
        (getTurn()?'<div class="row turn-spend">'+['Action','Bonus','Reaction'].map(key=>
          '<button type="button" data-do="battle'+key+'" data-id="'+h(getTurn().id)+'" class="'+(getTurn()['spent'+key]?'spent':'')+'">'+
          (getTurn()['spent'+key]?'✓ ':'')+key+'</button>').join('')+'</div>':'')+
        (getTurn() && activeToken() ? moveSummary()+coverPicker() : '')+
        '<button type="button" data-do="battleRules">'+icon('Settings',14)+' '+(dmOverride?'DM override ready':
          [strictTurn&&'Turn order',strictMovement&&'Distance limit'].filter(Boolean).join(' · ')||'Encounter settings')+'</button>'+
        (available.length ? '<select aria-label="Add token to initiative" data-add><option value="">Add from this floor…</option>'+available.map(k=>'<option value="'+h(k)+'">'+h(entry(k).name)+'</option>').join('')+'</select>' : '')+
        '<button type="button" data-tactic="tracker">Combat tracker '+icon('ArrowRight',14)+'</button></section>';
    }
    const current = dm && getTurn();
    tool.innerHTML = '<div class="tactics-row">'+button('measure','Ruler','Ruler and spell areas','',view.tacticPanel==='measure'?'lit':'')+
      (dm ? button('battle','Swords',current ? 'Combat · '+current.name : 'Map combat','',view.tacticPanel==='battle'?'lit':''):'')+'</div>'+panel;
    tool.classList.toggle('open',!!panel);
  }
  function toggle(panel) {
    if (panel === view.tacticPanel) panel = '';
    view.tacticPanel = panel;
    drag = preview = destination = route = null;
    if (panel==='walk' && dm) planWalk();
    mode = panel==='measure'?'measure':'';
    if ((mode || panel==='walk') && dm) api.setTool('select');
    layout(); paint();
  }
  const normalized = p => ({ x:clamp(p.x,0,scene().plan.width), y:clamp(p.y,0,scene().plan.height) });
  function update(p) {
    const {x,y} = normalized(p);
    preview = {type:mode, x:drag.x, y:drag.y, endX:x, endY:y, size:distance/(mode==='circle'?2.5:5)};
    paint();
  }
  function focus(actor) {
    const target = tokens().find(o=>o.entryId===actor?.entryId);
    if (!target) return host.notify('No token for this combatant on this floor.');
    view.autoFit = false;
    Object.assign(view.cam,{cx:target.x,cy:target.y,px:Math.max(view.cam.px,23)});
    paint();
  }
  tool.onchange = e => {
    if (e.target.matches('[data-area]')) {
      mode=e.target.value; preview=null; layout();paint();
    } else if (e.target.matches('[data-size]')) {
      distance=clamp(Math.round(+e.target.value/5)*5 || 5,5,300);
      if (preview) preview.size = distance/(mode==='circle'?2.5:5);
      layout(); paint();
    } else if (dm && e.target.matches('[data-cover]')) {
      const to=tokens().find(t=>t.id===e.target.value), note=tool.querySelector('[data-cover-note]');
      note.hidden=!to;
      if (to) {
        const {cover,bonus}=estimateCover(activeObjects(scene().level),activeToken(),to);
        note.textContent='Estimate · '+(cover==='none'?'no cover':cover+' cover')+(bonus?' (+'+bonus+' AC / Dex saves)':'')+
          '. Five sight lines check walls and furniture. The DM decides.';
      }
    } else if (dm && e.target.matches('[data-walk]') && getTurn()) {
      const key=e.target.dataset.walk;
      if (!['walkSpeed','feetMoved','ignoreTerrain'].includes(key) || !e.target.reportValidity()) return;
      const value=key==='ignoreTerrain'?e.target.checked:Number(e.target.value);
      host.commit(c=>{
        const actor=c.combat.combatants[c.combat.turn];
        actor[key]=value;
        if(key==='feetMoved') actor.walkRound=c.combat.round;
      }).catch(host.report);
    } else if (dm && e.target.matches('[data-add]') && entry(e.target.value)) {
      host.actor(null,entry(e.target.value),true);
      e.target.value='';
    }
  };
  tool.onclick = async e => {
    const target = e.target.closest('[data-tactic]');
    if (!target) return;
    const {tactic:key,value} = target.dataset;
    if (key==='measure' || (dm && ['battle','walk'].includes(key))) return toggle(key);
    if (key==='close') return toggle('');
    if (!dm) return;
    try {
      if (key==='tracker') return host.go('combat');
      if (key==='step' && destination?.cost && activeToken()) {
        const {plan,level}=scene(), token=activeToken(), point=destination;
        view.tacticPanel='battle';
        return await host.commit(c=>{
          const floor=c.interiors?.find(p=>p.id===plan.id)?.floors.find(f=>f.id===level.id);
          const moved=floor?.objects.find(o=>o.id===token.id);
          const actor=c.combat.combatants[c.combat.turn];
          if (!moved || moved.locked || layerLocked(floor,moved) || moved.request || moved.x!==token.x || moved.y!==token.y ||
              actor?.entryId!==moved.entryId || point.cost>walkAllowance(actor,entry(moved.entryId),c.combat.round).left)
            throw Error('The active token changed. Reopen movement range.');
          moved.x=point.x;moved.y=point.y;
          spendSteps(c.combat,point.cost);
        });
      }
      const actor = host.campaign().combat.combatants.find(a=>a.id===value);
      if (key==='center') return focus(actor);
      if (key==='edit' && actor) return host.actor(actor,null,true);
      if ((key==='damage'||key==='heal') && actor) return host.hpForm(actor.id,key==='heal');
      if (key==='next'||key==='prev') return await host.turn(key);
      if (['pin','visibility','removeArea'].includes(key)) {
        const {plan,level}=scene();
        const rounds=tool.querySelector('[data-pin-rounds]');
        if (key==='pin' && (!validTemplate(preview) || !rounds?.reportValidity())) return;
        return await host.commit(c=>{
          const f=c.interiors?.find(p=>p.id===plan.id)?.floors.find(f=>f.id===level.id);
          if (!f) throw Error('Save this map first.');
          if (key==='pin') {
            if ((f.areas?.length||0)>=32) throw Error('End a lasting area before adding another.');
            const name=tool.querySelector('[data-pin-name]').value.trim()||shapes[preview.type];
            const duration=+rounds.value;
            if (duration && !c.combat.combatants.length) throw Error('Start initiative before using a round timer.');
            (f.areas??=[]).push({...preview,id:id(),name,owner:tool.querySelector('[data-pin-owner]').value,
              shared:tool.querySelector('[data-pin-share]').checked,
              until:duration?c.combat.round+duration:null,encounterId:duration?ensureEncounter(c.combat):''});
            noteBattle(c,'Placed '+name+' · '+f.name);
          } else {
            const area=f.areas?.find(a=>a.id===value);
            if (!area) throw Error('This area has ended.');
            if (key==='visibility') area.shared=!area.shared;
            else f.areas=f.areas.filter(a=>a!==area);
            noteBattle(c,(key==='visibility'?(area.shared?'Shared ':'Made private · '):'Ended ')+area.name);
          }
        });
      }
      if (key==='share'||key==='unshare') {
        const {plan,level}=scene();
        const value = preview;
        if (key==='share' && !validTemplate(value)) return;
        view.tacticPanel='';
        await host.commit(c=>{
          const f=c.interiors?.find(p=>p.id===plan.id)?.floors.find(f=>f.id===level.id);
          if (!f) throw Error('Save this map first.');
          if(key==='share') f.template=value; else delete f.template;
        }, key==='share'?'Shared on this floor':'Area removed');
      }
    } catch (e) { host.report(e); }
  };
  const on = (el,key,fn) => el.addEventListener(key,fn,{signal});
  on(canvas,'pointermove',e=>{ if (drag?.id===e.pointerId) update(world(e)); });
  on(canvas,'pointerup',e=>{ if (drag?.id===e.pointerId) {update(world(e));drag=null; layout();} });
  on(canvas,'pointercancel',()=>{drag=preview=null;paint();});
  on(document,'keydown',e=>{ if(e.key==='Escape' && !document.querySelector('dialog[open]') && view.tacticPanel) toggle(''); });
  if (view.tacticPanel === 'measure') mode='measure';
  if (dm && view.tacticPanel === 'walk') planWalk();
  layout();
  return {
    dismiss(){if(view.tacticPanel) toggle('');},
    intercept(e,p) {
      if(dm && view.tacticPanel==='walk' && route && e.button===0) {
        destination=route.at(p.x,p.y);layout();paint();return true;
      }
      if (!mode || e.button!==0) return false;
      if(drag) return true;
      canvas.setPointerCapture(e.pointerId);
      drag={...normalized(p),id:e.pointerId};
      update(p); return true;
    },
    refresh() {
      if (view.tacticPanel==='measure' && view.tool!=='select') toggle('');
      else if (dm && view.tacticPanel==='walk') {
        if(view.tool!=='select') toggle('');
        else {planWalk();layout();}
      }
      else if (dm && view.tacticPanel==='battle') layout();
    },
    draw(g, {level}, v) {
      const px=v.cam.px;
      if (level.template && validTemplate(level.template)) marker(g,level.template,px,true);
      for (const a of level.areas||[]) if (validTemplate(a)) marker(g,a,px,!dm||a.shared);
      if (preview) marker(g,preview,px,false);
      if(dm && view.tacticPanel==='walk' && route) {
        for(const cell of route.cells.values()) {
          if(!cell.cost) continue;
          g.fillStyle=cell.hard?'#ffbf4773':'#76ffe34a';
          g.fillRect(cell.x-.47,cell.y-.47,.94,.94);
        }
        if(destination?.cost) {
          g.beginPath();
          for(let a=destination;a;a=a.prev) g.lineTo(a.x,a.y);
          g.lineWidth=3/px;g.strokeStyle='#fff4c4';g.stroke();
          g.strokeRect(destination.x-.48,destination.y-.48,.96,.96);
        }
      }
      if (!dm || view.tacticPanel!=='battle') return;
      const active=getTurn();
      if(!active?.entryId) return;
      for(const token of level.objects) if(token.kind==='token' && token.entryId===active.entryId) {
        g.beginPath(); g.arc(token.x,token.y,token.w*.56 + 3/px,0,Math.PI*2);
        g.strokeStyle='#ffde88';g.lineWidth=3/px;g.stroke();
      }
    },
  };
}
