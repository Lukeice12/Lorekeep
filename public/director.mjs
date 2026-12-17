import { $, h, id, icon } from './shared.mjs';
import { publicWeather } from './almanac.mjs';
import { paintings, soundscapes } from './ambience-state.mjs';
import { sceneCard, artStyle, audioControls, silence } from './atmosphere.mjs';

export function director(page,host) {
  const camp=host.campaign(), {weather,time,date} = publicWeather(camp);
  const a=camp.atmosphere || {sound:'quiet',effects:true};
  const form=host.ui.atmosphere;
  if(form.campaignId!==camp.id) {
    Object.assign(form,{campaignId:camp.id,art:a.cue?.art??0,title:a.cue?.title||'',
      body:a.cue?.body||'',sound:a.sound,effects:a.effects,dirty:false});
  }
  if(!form.dirty) Object.assign(form,{sound:a.sound,effects:a.effects});
  function render() {
    page.innerHTML=`<article class="wide director">
      <div class="row spread wrap"><div><small class="caps">DM tools</small><h1>Atmosphere</h1></div>
      <button type="button" class="sky-link" data-do="nav" data-id="world">${icon('CloudSun')} ${h(weather)} · ${h(time)}<small>${h(date)}</small></button></div>
      <div class="scene-live"><div>${icon('MonitorUp')}<span>${a.cue?'On stage · '+h(a.cue.title||paintings[a.cue.art][0]):'No card on stage'}<small> ${h(soundscapes[a.sound])} · Weather effects ${a.effects?'on':'off'}</small></span></div>
      ${a.cue||a.sound!=='quiet'?'<button type="button" data-scene="stop">End scene</button>':''}</div>
      <div class="director-grid">
        <section><h2>Choose a setting</h2><p>Choose an illustration to pair it with a soundscape. Your draft stays private until you share it.</p>
        <div class="paintings">${paintings.map(([label],i)=>`<button type="button" data-art="${i}" aria-pressed="${form.art===i}">
          <span class="scene-art" style="${artStyle(i)}"></span><span>${label}</span>${form.art===i?icon('CircleCheck'):''}</button>`).join('')}</div>
        </section>
        <section class="panel stack">
          <h2>Scene card</h2>
          <label class="field"><span>Title</span><input maxlength="100" data-field="title" value="${h(form.title)}" placeholder="${paintings[form.art][0]}"></label>
          <label class="field"><span>Read aloud</span><textarea rows="4" maxlength="800" data-field="body" placeholder="What does the party see, hear or smell?">${h(form.body)}</textarea></label>
          <label class="field"><span>Soundscape</span><select data-field="sound">${Object.entries(soundscapes).map(([k,name])=>'<option value="'+k+'" '+(form.sound===k?'selected':'')+'>'+name+'</option>').join('')}</select></label>
          <div class="sound-preview"></div>
          <label class="row"><input type="checkbox" data-field="effects" ${form.effects?'checked':''}> Animate weather on maps</label>
          <small>Each listener controls sound and volume on their device. Players see cards on the shared map.</small>
          <div class="row wrap"><button type="button" data-scene="preview">${icon('Eye')} Preview</button>
            <button type="button" data-scene="show" class="gold">${icon('MonitorUp')} Show to players</button>
            <button type="button" data-scene="mix">Apply sound &amp; weather only</button></div>
        </section>
      </div>
    </article>`;
    if(form.sound!=='quiet') audioControls($('.sound-preview',page),form.sound);
    else silence();
  }
  const cue=()=>({id:id(),art:form.art,title:form.title.trim(),body:form.body.trim()});
  page.oninput=e=>{
    const f=e.target.dataset.field;
    if(!f) return;
    form[f]=f==='effects'?e.target.checked:e.target.value;
    form.dirty=true;
    if(f==='sound') render();
  };
  page.onclick=async e=>{
    const button=e.target.closest('button');
    if(!button) return;
    const {art,scene}=button.dataset;
    if(art!==undefined){
      form.art=Number(art);form.sound=paintings[form.art][1];form.dirty=true;
      return render();
    }
    if(!scene) return;
    if(scene==='preview') return sceneCard(cue(),true);
    try {
      button.disabled=true;
      await host.commit(c=>{
        const stop=scene==='stop';
        c.atmosphere={sound:stop?'quiet':form.sound,effects:stop?a.effects:form.effects};
        if(scene==='show') c.atmosphere.cue=cue();
        if(scene==='mix' && a.cue) c.atmosphere.cue=a.cue;
      }, scene==='stop'?'Stopped sound and removed the card':scene==='mix'?'Sound and weather updated':'Scene shared with the table',()=>{
        form.dirty=false;host.redraw();
      });
    } catch (error) {button.disabled=false;host.report(error);}
  };
  render();
}
