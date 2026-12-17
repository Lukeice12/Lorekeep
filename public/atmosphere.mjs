import { $, h, icon } from './shared.mjs';
import { soundscapes, paintings } from './ambience-state.mjs';
import { isOutdoor } from './interiors/outdoors.mjs';

export const mountAtmosphere = async (page, host) => {
  const { director } = await import('./director.mjs');
  if (page.isConnected) director(page,host);
};
export const artStyle = n => 'background-position:' + (n%3*50) + '% ' + (Math.floor(n/3)*50) + '%';

let music, request = 0, enabled = false, remembered = '', volume = .32;
let motion, visibleCard, nowPlaying;
const userMotion = () => motion ?? !matchMedia('(prefers-reduced-motion: reduce)').matches;
export function silence() {
  request++;
  music?.stop();
  music = null;
  nowPlaying = '';
}
async function play(track) {
  if (nowPlaying === track && music) return;
  silence();
  if (!enabled || track === 'quiet' || !track) return;
  const number = request;
  const { soundBed } = await import('./sound-bed.mjs');
  if (number !== request) return;
  music = soundBed(track,volume);
  nowPlaying = track;
  await music.ready;
}
export function audioControls(el,track) {
  const paint = () => {
    el.innerHTML = '<button type="button" class="listen" aria-pressed="'+enabled+'">'+icon(enabled?'Pause':'Play',15)+
      (enabled?'Mute':'Listen')+'</button><input type="range" min="0" max="100" step="1" value="'+Math.round(volume*100)+'" aria-label="Ambience volume">';
    $('.listen',el).onclick = () => {
      enabled=!enabled;
      paint(); sync();
    };
    $('input',el).oninput = e => {
      volume = Number(e.target.value)/100;
      music?.level(volume);
    };
  };
  function sync() {
    play(track).catch(() => {
      silence(); enabled=false;
      el.textContent = 'Sound unavailable on this device.';
    });
  }
  paint(); sync();
}
export function sceneCard(cue, preview=false) {
  visibleCard?.remove();
  const el=document.createElement('dialog');
  el.className='arrival';
  el.setAttribute('aria-label',preview?'Private preview':'Shared scene');
  el.innerHTML='<div class="scene-art" style="'+artStyle(cue.art)+'" role="img" aria-label="'+
    h(paintings[cue.art][0])+'"></div><div class="arrival-copy"><small class="caps">'+
    (preview?'Private preview':'At the table')+'</small><h2>'+h(cue.title||paintings[cue.art][0])+'</h2>'+
    (cue.body?'<p>'+h(cue.body)+'</p>':'')+'<button type="button" class="gold">'+
    (preview?'Back to editor':'Return to map')+'</button></div>';
  $('button',el).onclick=()=>el.close();
  el.onclose=()=>{el.remove();if (visibleCard===el) visibleCard=null;};
  document.body.append(el);
  visibleCard=el;
  el.showModal();
}
export function showAtmosphere(root,mood,player=false,page='') {
  const sameCard = player && mood?.cue?.id && mood.cue.id===remembered && visibleCard?.open;
  if (!sameCard) {
    visibleCard?.remove();
    visibleCard=null;
  }
  const frame=root && (page==='builder' ? $('.stage',root) : page==='atlas' ? $('.atlas',root) : null);
  if (!frame || !mood) {
    if (page!=='atmosphere') silence();
    return;
  }
  const layer=document.createElement('div'), dock=document.createElement('details');
  layer.className='weather-layer';
  layer.setAttribute('aria-hidden','true');
  dock.className='atmo-dock';
  const sound = mood.sound !== 'quiet';
  const cue = mood.cue;
  dock.innerHTML='<summary title="Table atmosphere" aria-label="Table atmosphere">'+
    icon(sound?'Music':'CloudSun',16)+'<span>'+h(mood.time)+' · '+h(mood.weather)+'</span></summary>'+
    '<div class="atmo-settings"><b>'+h(mood.date)+'</b><small>'+h(mood.phase)+' · '+h(mood.weather)+'</small>'+
    (sound?'<b>'+h(soundscapes[mood.sound])+'</b><div class="sound-preview"></div>':'')+
    (mood.effects?'<button type="button" class="motion-switch"></button>':'')+
    (cue?'<button type="button" class="replay">View scene card</button>':'')+
    (!player?'<button type="button" data-do="nav" data-id="atmosphere">Edit atmosphere</button>':'')+'</div>';
  function show() {
    const on=userMotion();
    layer.dataset.weather=mood.effects && on ? mood.weather : '';
    const button=$('.motion-switch',dock);
    if (button) {
      button.textContent=on?'Pause weather':'Animate weather';
      button.onclick=()=>{motion=!on;show();};
    }
  }
  show();
  frame.append(layer,dock);
  if(page==='builder') frame.querySelector('canvas')?.dispatchEvent(new Event('weatherchange'));
  for (const type of ['pointerdown','wheel','dblclick','click']) dock.addEventListener(type,e=>{
    if(!e.target.closest('[data-do]')) e.stopPropagation();
  });
  if (sound) audioControls($('.sound-preview',dock),mood.sound);
  else silence();
  if(cue) {
    $('.replay',dock).onclick=()=>sceneCard(cue);
    if(player && remembered!==cue.id && !document.querySelector('dialog[open]')) {
      remembered=cue.id;
      sceneCard(cue);
    }
  }
}

// Use the last world transform so the rain stays outside while the DM pans.
// The climate control remains available even inside a building.
const screenCorners = [[0,0],[1,0],[1,1],[0,1]];
export function shelter(stage,scene,view) {
  const layer=stage.querySelector('.weather-layer');
  if (!layer) return;
  const {w,h,sorted}=scene, {px,cx,cy}=view.cam;
  if (layer.current===sorted && layer.camera===px+' '+cx+' '+cy+' '+w+' '+h) return;
  layer.current=sorted;
  layer.camera=px+' '+cx+' '+cy+' '+w+' '+h;
  layer.hidden=!sorted.some(isOutdoor);
  if (layer.hidden) return;
  let path='M0 0H'+w+'V'+h+'H0Z';
  for(const o of sorted) {
    if ((o.kind!=='floor' && o.kind!=='room') || isOutdoor(o)) continue;
    const x=(o.x-cx)*px+w/2, y=(o.y-cy)*px+h/2;
    const radius=(o.w+o.h)*px/2;
    if (x+radius<0 || y+radius<0 || x-radius>w || y-radius>h) continue;
    const a=o.angle*Math.PI/180, cos=Math.cos(a)*px, sin=Math.sin(a)*px;
    let first=true;
    for (const [u,v] of o.outline||screenCorners) {
      const dx=(u-.5)*o.w, dy=(v-.5)*o.h;
      path+=(first?'M':'L')+Math.round(x+dx*cos-dy*sin)+' '+Math.round(y+dx*sin+dy*cos);
      first=false;
    }
    path+='Z';
  }
  layer.style.clipPath='path(evenodd, "' + path + '")';
}
