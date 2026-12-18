import {h,icon} from './shared.mjs';
import {portrait} from './interiors/people.mjs';
import {panel} from './hero-editor.mjs';
import {palettes,frames,backdrops,diceFinishes,frameArt,defaultStyle,styleOf,styleVars,firstSet} from './sheet-style.mjs';

const sections={palette:'Colors',frame:'Frames',backdrop:'Backgrounds',dice:'Dice'};
const data={palette:palettes,frame:frames,backdrop:backdrops,dice:diceFinishes};
const label=(key,i)=>Array.isArray(data[key][i])?data[key][i][0]:data[key][i];
const colors=(a,b,c)=>`<i class="look-colors" style="--one:${a};--two:${b};--three:${c}"></i>`;
function sample(k,i){
  if(k==='frame')return `<span class="look-mini-icon">${frameArt(i)||'<i></i>'}</span>`;
  if(k==='backdrop')return `<i class="look-paint look-swatch" data-backdrop="${i}"></i>`;
  if(k==='palette'){
    const [,night,body,,,trim]=palettes[i];
    return colors(night,body,trim);
  }
  return `<img class="look-die" alt="" data-finish="${i}" width="46" height="46">`;
}
export function chooseStyle(model,save){
  const sheet=model.sheet,s={...styleOf(sheet)};
  const win=panel('Sheet and dice',`
    <div class="look-live">
      <div class="look-paint look-example">
        <div class="look-nameplate"><div class="look-portrait">${portrait(sheet)}<div class="look-ornament"></div></div>
          <div><h3>${h(sheet.name)}</h3><span>${h([sheet.species,sheet.classLevel].filter(Boolean).join(' · '))}</span></div></div>
        <div class="look-chips">
          <div>Hit Points<b>${h(sheet.maxHp??'—')}</b></div>
          <div>Armor Class<b>${h(sheet.ac??'—')}</b></div>
          <div>Speed<b>${h(sheet.speed||'—')}</b></div></div>
        <div class="look-board"><canvas aria-hidden="true"></canvas>
          <button type="button" data-preview title="Preview dice in motion" aria-label="Preview dice in motion">${icon('Dices',16)}</button></div>
      </div>
      <p class="look-caption" aria-live="polite"></p>
    </div>
    <div class="look-controls">
      <div class="look-tabs" role="group" aria-label="Appearance options">
        ${Object.entries(sections).map(([k,title])=>`<button type="button" data-style-tab="${k}">${title}</button>`).join('')}
      </div>
      <div class="look-find">
        <div><input type="search" data-find maxlength="80" autocomplete="off" aria-label="Find a style">
          <output aria-live="polite"></output></div>
        <select data-ensemble aria-label="Apply a matching set" title="Change all four styles together">
          <option value="" disabled>Matching sets</option>
          ${palettes.slice(firstSet).map(([name],i)=>`<option value="${i+firstSet}">${h(name)}</option>`).join('')}
        </select>
      </div>
      <div class="look-grid" role="group"></div>
      <p class="look-empty" hidden>No styles match. Try a name or theme.</p>
      <div class="look-bottom"><button type="button" data-reset>Restore defaults</button>
        <small>Saved on this character for you and the DMs. Light and dark mode stay local to each device.</small></div>
    </div>`,'Save appearance');
  const {form,dialog}=win,$=q=>form.querySelector(q);
  dialog.classList.add('look-chooser');
  let active='palette',dispose,sequence=0,visible=false;
  const example=$('.look-example'),grid=$('.look-grid');
  const search=$('[data-find]'),ensemble=$('[data-ensemble]'),canvas=$('canvas');
  const resources=import('./dice-physics.mjs');
  const thumbs=new IntersectionObserver(async entries=>{
    const {finishSwatch}=await resources;
    for(const {target,isIntersecting} of entries) if(isIntersecting && target.isConnected && dialog.open) {
      thumbs.unobserve(target);
      target.src=finishSwatch(+target.dataset.finish);
    }
  },{root:grid,rootMargin:'32px 0px'});
  function live(){
    const css=styleVars(s);
    example.setAttribute('style',css);
    grid.setAttribute('style',css);
    example.dataset.backdrop=s.backdrop;
    $('.look-ornament').innerHTML=frameArt(s.frame);
    $('.look-caption').textContent=Object.keys(data).map(k=>label(k,s[k])).join('  ·  ');
    ensemble.value=s.palette>=firstSet && Object.values(s).every(i=>i===s.palette)?String(s.palette):'';
    for(const n of grid.children)n.setAttribute('aria-pressed',String(Number(n.dataset.styleOption)===s[active]));
  }
  async function dice(animate){
    const token=++sequence;
    dispose?.();dispose=null;
    if(!visible || document.hidden)return;
    const {throwDice}=await resources;
    if(!dialog.open||token!==sequence)return;
    canvas.dataset.finish=s.dice;
    dispose=throwDice(canvas,[20,12,8].map(sides=>({sides,value:sides})),{
      reducedMotion:!animate||matchMedia('(prefers-reduced-motion: reduce)').matches,finish:s.dice});
  }
  const watch=new IntersectionObserver(([entry])=>{
    visible=entry.isIntersecting;
    dice(false);
  });
  watch.observe(canvas);
  const visibility=()=>dice(false);
  document.addEventListener('visibilitychange',visibility);
  function filter(){
    const words=search.value.toLowerCase().trim().split(/\s+/);
    let count=0;
    for(const card of grid.children){
      const i=+card.dataset.styleOption;
      const titles=i>=firstSet?Object.keys(data).map(k=>label(k,i)).join(' '):label(active,i);
      card.hidden=!words.every(word=>titles.toLowerCase().includes(word));
      if(!card.hidden) count++;
    }
    $('.look-find output').textContent=count+' / '+data[active].length;
    $('.look-empty').hidden=!!count;
    grid.hidden=!count;
    grid.scrollTop=0;
  }
  function locate(){
    const card=grid.querySelector('[aria-pressed=true]');
    if(!card || card.hidden)return;
    grid.scrollTop=Math.max(0,card.offsetTop-(grid.clientHeight-card.offsetHeight)/2);
  }
  function show(k){
    active=k;
    search.value='';
    search.placeholder='Find a style';
    search.setAttribute('aria-label','Find '+sections[k].toLowerCase());
    for(const tab of form.querySelectorAll('[data-style-tab]'))tab.setAttribute('aria-pressed',String(tab.dataset.styleTab===k));
    thumbs.disconnect();
    grid.setAttribute('aria-label',sections[k]);
    grid.dataset.mode=k;
    grid.innerHTML=data[k].map((_,i)=>`<button type="button" data-style-option="${i}">
      ${sample(k,i)}<span>${h(label(k,i))}</span>${icon('Check',13)}</button>`).join('');
    live();filter();locate();
    for(const img of grid.querySelectorAll('img.look-die'))thumbs.observe(img);
  }
  search.oninput=filter;
  search.onkeydown=e=>{
    if(e.key==='Escape' && search.value) {
      e.preventDefault();e.stopPropagation();search.value='';filter();locate();
    }else if(e.key==='Enter'){
      e.preventDefault();grid.querySelector('button:not([hidden])')?.focus();
    }
  };
  ensemble.onchange=()=>{
    const id=Number(ensemble.value);
    if(id<firstSet || !palettes[id])return;
    for(const k of Object.keys(data))s[k]=id;
    search.value='';live();filter();locate();dice(false);
  };
  form.addEventListener('click',e=>{
    const d=e.target.closest('button')?.dataset;
    if(!d)return;
    if(d.styleTab)return show(d.styleTab);
    if(d.styleOption!=null){
      s[active]=Number(d.styleOption);live();
      if(active==='dice')dice(false);
    }
    if(d.reset!=null){Object.assign(s,defaultStyle);show(active);dice(false);}
    if(d.preview!=null)dice(true);
  });
  form.onsubmit=e=>{e.preventDefault();win.submit(()=>save({action:'cosmetics',value:{...s}},model,true));};
  dialog.addEventListener('close',()=>{
    sequence++;dispose?.();watch.disconnect();thumbs.disconnect();
    document.removeEventListener('visibilitychange',visibility);
  },{once:true});
  show(active);
}
