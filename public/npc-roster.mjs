// DM roster. Use placements from the current revision, never a second saved list.
import { $, h, icon, btn, held, opt } from './shared.mjs';
import { portrait } from './interiors/people.mjs';
import { layerHidden } from './interiors/construction.mjs';
import { npcLocations } from './npc-locations.mjs';

const face = e => portrait(e).replace('<img ', '<img loading="lazy" decoding="async" ');
const at = p => p.plan.name+' · '+p.level.name;
const point = p => '('+p.token.x+', '+p.token.y+')';
const where = p => at(p)+' '+point(p);
const placeHint = r => (r.scheduled?'Scheduled':'Assigned')+' · '+r.location.name;
const battle = r => r.fighter?'In combat':'Reinforcement';
const scope = ui => ui.page==='builder'?ui.builder:{};
const byName = new Intl.Collator(undefined,{numeric:true,sensitivity:'base'});

function roster(c,ui) {
  const {bid,fid}=scope(ui);
  const rank=p=>p.plan.id!==bid?2:p.level.id===fid?0:1;
  const rows=npcLocations(c);
  for(const r of rows) {
    r.tokens.sort((a,b)=>rank(a)-rank(b));
    r.here=!!r.tokens.length && rank(r.tokens[0])===0;
    r.rank=r.here?0:r.fighter?1:r.reserve?2:r.tokens.length?3+rank(r.tokens[0]):6;
  }
  return rows.sort((a,b)=>a.rank-b.rank || byName.compare(a.entry.name,b.entry.name));
}
function action(r,kind,p) {
  return `type="button" data-do="npcSpot" data-id="${h(r.entry.id)}" data-kind="${kind}"`+
    (p?` data-map="${h(p.plan.id)}" data-floor="${h(p.level.id)}" data-token="${h(p.token.id)}"`:'');
}
function row(r) {
  const {entry:e,tokens,here}=r, first=tokens[0], fight=r.fighter||r.reserve;
  const label=first ? (here?'Here · '+first.level.name:at(first)) : fight?battle(r):placeHint(r);
  const tip='Locate '+e.name+' · '+(first?where(first):label);
  const secret=!e.visible||first?.hidden;
  const primary=first?'token':fight?'combat':'location';
  const multiple=tokens.length>1;
  const more=multiple?'See all '+tokens.length+' placements of '+e.name:'Open record for '+e.name;
  return `<div class="cast-row${here?' local':''}" data-npc="${h(e.id)}">
    <button class="cast-target" ${action(r,primary,first)} title="${h(tip)}" aria-label="${h(tip)}">
      <span class="cast-face">${face(e)}</span>
      <span class="cast-text"><b>${h(e.name)}</b><small>${h(label)}</small></span>
      ${fight?icon('Swords',14):secret?icon('EyeOff',13):icon('LocateFixed',15)}
    </button>
    <button class="cast-more" type="button" data-do="${multiple?'npcDirectory':'npcInfo'}" data-id="${h(e.id)}"
      title="${h(more)}" aria-label="${h(more)}">${multiple?'+'+(tokens.length-1):icon('BookOpen',14)}</button>
  </div>`;
}

// Scroll only the roster, so selecting a token cannot move the map or the page.
export function highlightNPC(id) {
  const list=$('.npc-roster .cast-scroll');
  if(!list)return;
  const current=$('[aria-current]',list);
  if(current?.dataset.npc===id)return;
  current?.removeAttribute('aria-current');
  if(!id)return;
  const active=$('[data-npc="'+CSS.escape(id)+'"]',list);
  if(!active)return;
  active.setAttribute('aria-current','true');
  const box=list.getBoundingClientRect(), item=active.getBoundingClientRect();
  if(item.top<box.top)list.scrollTop+=item.top-box.top;
  else if(item.bottom>box.bottom)list.scrollTop+=item.bottom-box.bottom;
  if(item.left<box.left)list.scrollLeft+=item.left-box.left;
  else if(item.right>box.right)list.scrollLeft+=item.right-box.right;
}

export function mountNpcRoster(c,ui) {
  if(ui.player)return;
  const session=$('#session-rail');
  const end=session?$('.sr-foot',session):ui.page==='builder'?$('.build-sidebar .shelf-end'):$('aside .bottom-nav');
  if(!end)return;
  const old=$('.npc-roster',end.parentElement), scroller=old&&$('.cast-scroll',old);
  const scroll=scroller?.scrollTop||0, x=scroller?.scrollLeft||0;
  const rows=roster(c,ui);
  const section=document.createElement('section');
  section.className='npc-roster';
  section.setAttribute('aria-label','NPCs in play');
  const folded=!!(ui.castFolded&&rows.length);
  const hint=rows.length?'Search NPCs and all their locations':'Browse campaign NPCs';
  section.innerHTML=`<div class="cast-head">
    <button class="cast-open" type="button" data-do="npcDirectory" title="${hint}">
      ${icon('UsersRound',16)} <span>NPCs in play</span> <b>${rows.length}</b> ${icon('Search',15)}
    </button>${rows.length?btn('npcFold',folded?'ChevronUp':'ChevronDown','','','subtle',folded?'Show NPCs':'Collapse NPCs'):''}
  </div>${!folded&&rows.length?'<div class="cast-scroll">'+rows.map(row).join('')+'</div>':''}`;
  $('[data-do="npcFold"]',section)?.setAttribute('aria-expanded',String(!folded));
  if(old)old.replaceWith(section);
  else end.before(section);
  const list=$('.cast-scroll',section);
  if(list) {
    list.scrollTop=scroll;list.scrollLeft=x;
    const {selected,fid,bid}=scope(ui);
    if(selected?.size===1) {
      const active=rows.find(r=>r.here&&r.tokens.some(p=>p.plan.id===bid&&p.level.id===fid&&selected.has(p.token.id)));
      if(active)highlightNPC(active.entry.id);
    }
  }
}

function destination(r,kind,glyph,name,sub,p) {
  return `<button class="cast-place" ${action(r,kind,p)}>
    ${icon(glyph,16)}<span><b>${h(name)}</b><small>${h(sub)}</small></span>
    ${icon('ChevronRight',15)}</button>`;
}
function card(r,canPlace) {
  const {entry:e,tokens,location}=r;
  const places=tokens.map((p,i)=>{
    const info=[r.here&&i===0?'Here':'',point(p),layerHidden(p.level,p.token)?'Layer hidden':p.hidden?'Hidden token':''];
    return destination(r,'token','LocateFixed',at(p),info.filter(Boolean).join(' · '),p);
  });
  const fight=r.fighter||r.reserve;
  if(fight)places.push(destination(r,'combat','Swords',battle(r),fight.name+' · '+fight.hp+' / '+fight.maxHp+' HP'));
  if(location)places.push(destination(r,'location','MapPin',placeHint(r),held(location)?'Show atlas pin':'Open location · No atlas pin'));
  return `<section class="cast-card">
    <div>${face(e)}<span><b>${h(e.name)}</b><small>${h([e.role||e.species,!e.visible?'Private record':''].filter(Boolean).join(' · '))}</small></span>
      ${btn('npcInfo','BookOpen','',e.id,'subtle','Open record for '+e.name)}</div>
    ${places.join('')||(canPlace?btn('npcPlace','MapPinPlus','Place on this floor',e.id):'<small>No placement or assigned location.</small>')}
  </section>`;
}
function directory(host,key) {
  const {campaign,dialog,ui}=host, c=campaign(), {bid,fid}=scope(ui);
  const rows=roster(c,ui), linked=new Set(rows.map(r=>r.entry.id));
  const idle=c.entries.filter(e=>e.type==='npc'&&!linked.has(e.id))
    .map(entry=>({entry,tokens:[]})).sort((a,b)=>byName.compare(a.entry.name,b.entry.name));
  const canPlace=!!c.interiors?.some(p=>p.id===bid&&p.floors.some(f=>f.id===fid));
  const target=key&&rows.find(r=>r.entry.id===key);
  const filters=[
    ['active','In play',rows],
    ...(bid?[['here','This floor',rows.filter(r=>r.here)]]:[]),
    ['placed','On maps',rows.filter(r=>r.tokens.length)],
    ['fight','Combat',rows.filter(r=>r.fighter||r.reserve)],
    ['assigned','Assigned',rows.filter(r=>r.location)],
    ['all','All NPCs',rows.concat(idle)],
  ];
  const initial=rows.length?'active':'all';
  dialog(target?target.entry.name:'Find an NPC',
    target?card(target,canPlace)+btn('npcDirectory','UsersRound','All NPCs in play'):
    `<div class="cast-fields"><input type="search" aria-label="Find NPCs" placeholder="Name, role, map or floor…" autofocus>
    <select aria-label="NPCs to show">${filters.map(([k,label,a])=>opt(k,label+' · '+a.length,initial)).join('')}</select></div>
    <div class="cast-results"></div>`,
    null,'',{cls:'drawer cast-directory'});
  if(target)return;
  const search=$('.cast-fields input'), filter=$('.cast-fields select'), results=$('.cast-results');
  function show() {
    const terms=search.value.toLowerCase().trim().split(/\s+/);
    const [,label,list]=filters.find(([k])=>k===filter.value);
    const found=list.filter(r=>{
      const e=r.entry, text=[e.name,e.role,e.species,e.unknownAs,r.location?.name,r.fighter?.name,r.reserve?.name,...r.tokens.map(at)].join(' ').toLowerCase();
      return terms.every(t=>text.includes(t));
    });
    results.innerHTML=found.map(r=>card(r,canPlace)).join('')||
      '<p class="muted">'+(terms[0]?'No matching NPCs. Try a different name or filter.':label==='In play'?'No NPCs are in play yet.':'No NPCs in this group.')+'</p>';
    $('.cast-directory .modal-body').scrollTop=0;
  }
  search.oninput=filter.onchange=show;
  search.onkeydown=e=>{
    if(e.key==='Enter'){e.preventDefault();$('.cast-place',results)?.click();}
  };
  show();
}

export function npcRosterActions(host) {
  const {ui,campaign,notify}=host;
  const guard=fn=>(...args)=>{if(!ui.player&&!host.tableKey&&!host.busy())return fn(...args);};
  return {
    npcFold:guard(()=>{ui.castFolded=!ui.castFolded;mountNpcRoster(campaign(),ui);}),
    npcDirectory:guard(key=>directory(host,key)),
    npcInfo:guard(key=>host.detail(key)),
    npcPlace:guard(key=>host.place(key)),
    npcSpot:guard((key,b)=>{
      const r=npcLocations(campaign()).find(r=>r.entry.id===key);
      if(!r)return notify('This NPC is no longer in play.');
      const {kind,map,floor,token}=b.dataset;
      if(kind==='token') {
        const site=r.tokens.find(p=>p.plan.id===map&&p.level.id===floor&&p.token.id===token);
        if(site)return host.focus(site);
      }
      if(kind==='combat'&&(r.fighter||r.reserve))return host.combat(r);
      if(kind==='location'&&r.location)return held(r.location)?host.pin(r.location):host.detail(r.location.id);
      notify('This location changed. Reopen the NPC list.');
    }),
  };
}
