import {mutationPlan} from './mutagen-state.mjs';
import {canCast,ritualAccess,quickSpellRoll} from './spell-casts.mjs';
import {hemocraft,weaponRites} from './hemocraft.mjs';
import {styleAttrs,styleOf,frameArt} from './sheet-style.mjs';
import {cardHP} from './companion-rules.mjs';
import {beastPool,formArmor} from './form-health.mjs';
import {passiveScore,hasFeature,attunementSlots} from './feat-effects.mjs';
import {copper,goldText,price} from './coin-model.mjs';
import {coinIcon,wealth,bagLabel,inventorySummary,itemRule} from './coin-view.mjs';
import {journal,possessions,profile,profileValue,profileText} from './sheet-profile.mjs';
import {sheetBackground} from './sheet-background.mjs';
import {combatActions} from './hero-reference.mjs';
import { actionTimes, relatedRow } from './sheet-links.mjs';
import { h, icon } from './shared.mjs';
import { abilities } from './table-share.mjs';
import { d20, signed, parseDice } from './dice-model.mjs';
import { checks, ranks, modifier } from './sheet-details.mjs';
import { rollMode, modeName, checkDetails } from './check-modes.mjs';
import { equipmentUses,storageLimit,storedLevels } from './item-powers.mjs';
import { slotPools } from './rest-rules.mjs';
import { vitals } from './beyond-sync.mjs';
import { raceReference } from './species.mjs';
import { spellGuide } from './creator/spell-guide.mjs';

const tabs = {
  actions: 'Actions', spells: 'Spells', inventory: 'Inventory', features: 'Features & traits',
  background: 'Background', notes: 'Notes', extras: 'Extras',
};
const label = key => key[0].toUpperCase() + key.slice(1);
const abbr = i => abilities[i].slice(0, 3).toUpperCase();
const show = n => h(n ?? '—');
const bonus = n => Number.isSafeInteger(n) ? signed(n) : '—';
const prose = value => value ? `<p class="hs-text">${h(value)}</p>` : '';
const heading = (name, glyph) => `<h3 class="hs-heading">${glyph ? icon(glyph, 16) : ''}${h(name)}</h3>`;
const fact = (name, value) => value == null || value === '' ? '' :
  `<div class="hs-fact"><span class="hs-label">${h(name)}</span>${prose(String(value))}</div>`;
const title = name => `<h3 class="hs-title">${name}</h3>`;
const empty = text => `<div class="hs-empty">${h(text)}</div>`;

function command(key, glyph, name, disabled = false) {
  return `<button type="button" class="hs-tool" data-hero="${key}" aria-label="${h(name)}" title="${h(name)}"${disabled ? ' disabled' : ''}>
    ${icon(glyph, 16)}${key === 'close' ? '' : '<span>' + h(name) + '</span>'}</button>`;
}

function mast(e, { portrait, player, popped, preview, combatAction, locked, dark }) {
  const sync = e.beyondSync;
  const origin=profileValue(e,'background');
  const originLink=preview?(origin?' · '+h(origin):''):`<button type="button" class="hs-origin-link" data-hero="origin" title="${h(origin?'Open background · '+origin:'Open background')}" aria-label="${h(origin?'Open background · '+origin:'Open background')}">${icon('Feather',13)}<span>${h(origin||'Background')}</span></button>`;
  const status = sync && (sync.paused ? 'Sync paused' : sync.issue ? 'Sync interrupted' : 'Auto-sync on');
  const sub = [[e.species,'Species'],[e.classLevel,'Classes']].filter(([v])=>v).map(([v,k])=>
    preview?h(v):`<span ${infoAttrs({preview},k)}>${h(v)}</span>`).join(' · ');
  const levels = e.classLevel?.split('/').map(s => /\b(\d{1,2})\s*$/.exec(s)?.[1]).map(Number);
  const level = levels?.every(n => n > 0) ? levels.reduce((total, n) => total + n, 0) : null;
  const ornament=frameArt(styleOf(e).frame);
  return `<div class="hs-mast">
    <div class="hs-profile">
      ${preview?`<div class="hs-face">${portrait || icon('UserRound',28)}${ornament}</div>`:
        `<button type="button" class="hs-face" data-hero="portrait" aria-label="Change portrait" title="Change portrait">${portrait||icon('UserRound',28)}${ornament}<span>${icon('ImagePlus',12)}</span></button>`}
      <div class="hs-name">
        <div><h2 title="${h(e.name)}">${h(e.name || 'Adventurer')}</h2>${preview?'':'<button type="button" class="hs-build" data-hero="builder" title="Manage character and level up">Manage</button><button type="button" class="hs-style" data-hero="style" aria-label="Customize sheet and dice" title="Customize sheet and dice">'+icon('Sparkles',14)+'</button>'}${level ? '<span class="hs-level" '+infoAttrs({preview},'Experience')+'>Level ' + level + '</span>' : ''}</div>
        <div class="hs-subline">${sub || 'Player character'}${e.player ? ' · ' + h(e.player) : ''}${originLink}
          ${!preview && status ? `<span class="hs-sync${sync.paused || sync.issue ? ' hs-paused' : ''}">${status}</span>` : ''}</div>
      </div>
    </div>
    <div class="hs-tools">
      ${preview ? '<span class="hs-level">Preview</span>' :
        command('edit', 'Pencil', 'Edit sheet') +
        command('library','BookOpen','Library') +
        command('exportCharacter','FileDown','Export character') +
        (player ? '' : combatAction || '') +
        command('beyond', sync ? 'RefreshCw' : 'Link', sync ? 'Sync now' : 'Link Beyond') +
        command('shortRest', 'FlameKindling', 'Short rest', locked) +
        command('longRest', 'Moon', 'Long rest', locked) +
        command('dice', 'Dices', 'Dice tray') +
        '<button type="button" class="hs-tool hs-theme" data-hero="theme" title="'+(dark?'Light mode':'Dark mode')+'" aria-label="'+(dark?'Light mode':'Dark mode')+'">'+icon(dark?'Sun':'Moon',16)+'</button>' +
        (popped ? '' : command('pop', 'ArrowUpRight', 'Pop out'))}
      ${!player && !popped ? command('close', 'X', 'Close sheet') : ''}
    </div>
  </div>`;
}

// Keep the dice tray's follow-up damage and Shift/Alt roll behavior available
// on every calculated roll. A blank modifier must never become a +0 roll.
export function roll({ e, preview }, name, value, damage, weapon, mode='normal',caption) {
  const isDamage = typeof value === 'string';
  const display = isDamage ? h(value) : bonus(value);
  if (preview || (!isDamage && !Number.isSafeInteger(value)))
    return `<span class="hs-result">${display}</span>`;
  const formula = isDamage ? value : d20(value);
  const tip = h(name + ' · ' + formula + (mode==='normal'?'':' · '+modeName[mode]));
  return `<button type="button" class="sheet-throw hs-result" data-do="sheetRoll" data-id="${h(formula)}"
    data-person="${h(e.name)}" data-roll-title="${h(name)}" data-roll-mode="${mode}" title="${tip}" aria-label="${tip}"
    ${damage ? `data-follow="${h(damage)}" data-weapon="${h(weapon)}"` : ''}>${caption?h(caption):display}</button>`;
}

// A custom weapon can have conditional damage in its notes. Offer each
// explicit dice formula on its own, without silently adding it to a hit.
export function rollText(ctx,name,value,inline=false) {
  if (!value) return '';
  let html='', start=0, count=0;
  for (const match of value.matchAll(/\b\d{0,3}d\d{1,5}\b(?:[ \t]*[+\-−][ \t]*\d{1,5}\b)?/gi)) {
    if (count>=16 || ctx.preview) break;
    let formula;
    try { formula=parseDice(match[0]).formula; } catch { continue; }
    html+=h(value.slice(start,match.index))+'<span class="hs-inline-dice">'+roll(ctx,name+' · Notes',formula)+'</span>';
    start=match.index+match[0].length;
    count++;
  }
  html+=h(value.slice(start));
  return inline?html:'<p class="hs-text">'+html+'</p>';
}

function abilitiesRow(ctx) {
  return `<div class="sheet-checks hs-abilities" data-order="${(ctx.e.build?.settings||ctx.d.origins?.settings)?.display==='score'?'score':'modifier'}">${abilities.map((name, i) => {
    const score = ctx.e.scores?.[i];
    return `<div class="hs-frame hs-ability">
      <span class="hs-label" ${infoAttrs(ctx,name)} title="${name}"><span>${name}</span><b>${abbr(i)}</b></span>
      ${roll(ctx, name + ' check', modifier(score),undefined,undefined,ctx.e.mutation?.modes[i])}
      <strong>${show(score)}</strong></div>`;
  }).join('')}</div>`;
}

function inspiration({ d, preview }) {
  const tip = d.inspiration ? 'Use inspiration' : 'Gain inspiration';
  const body = `${icon('Star', 24)}<span class="hs-label">Inspiration</span>`;
  return preview
    ? `<div class="hs-frame hs-star" data-lit="${!!d.inspiration}">${body}</div>`
    : `<button type="button" class="hs-frame hs-star" data-hero="inspiration" aria-pressed="${!!d.inspiration}"
        title="${tip}" aria-label="${tip}">${body}</button>`;
}

function hitPoints({ hp, maxHp, temporary, live, locked, preview, beast }) {
  const numeric = (key, name, value, max) => {
    if (preview) return `<strong>${show(value)}</strong>`;
    return `<input type="number" inputmode="numeric" min="${key === 'amount' ? 1 : 0}" max="${h(max)}" step="1"
      aria-label="${name}" title="${name}" data-hp-input="${key}" value="${h(value)}" placeholder="${key === 'amount' ? '1' : '—'}"
      ${locked ? 'disabled' : ''} class="${String(value ?? '').length >= 5 ? 'hs-big-number' : ''}">`;
  };
  const hasMax = maxHp > 0;
  const description = locked ? 'DM controls HP' : beast ? 'Wild Shape HP' : live ? 'Live hit points' : 'Hit points';
  return `<div class="hs-frame hs-health">
    ${preview ? '' : `<div class="hs-adjust">
      <button type="button" data-hero="heal" ${locked ? 'disabled' : ''}>${icon('Plus', 12)}Heal</button>
      ${numeric('amount', 'Healing or damage amount', '', vitals.hp)}
      <button type="button" data-hero="damage" ${locked ? 'disabled' : ''}>${icon('Minus', 12)}Damage</button>
    </div>`}
    <div class="hs-pool">
      <div><span class="hs-label">Current</span>${numeric('hp', 'Current HP', hp, hasMax ? maxHp : vitals.hp)}</div>
      <span class="hs-divider">/</span>
      <div><span class="hs-label">Max</span>${preview||locked||beast||!hasMax?`<strong>${show(maxHp)}</strong>`:`<button type="button" class="hs-max" data-hero="changeMax" title="Temporary change to maximum HP"><strong>${show(maxHp)}</strong></button>`}</div>
      <div><span class="hs-label">Temp</span>${numeric('temporary', 'Temporary HP', temporary ?? 0, vitals.temporary)}</div>
      <div class="hs-hp-label" ${infoAttrs({preview},'Hit points')}>${locked ? icon('Lock', 11) : icon('Heart', 12)}${description}</div>
    </div>
  </div>`;
}

function top(ctx) {
  const { e } = ctx;
  const speed = String(e.speed || '—');
  return `<div class="hs-top">${abilitiesRow(ctx)}
    <div class="hs-essentials">
      <div class="hs-frame hs-stat" ${infoAttrs(ctx,'Proficiency')}><span class="hs-label">Proficiency</span><strong>${bonus(e.proficiency)}</strong><span>Bonus</span></div>
      <div class="hs-frame hs-stat" ${infoAttrs(ctx,'Speed')}><span class="hs-label">Speed</span>
        <strong class="${speed.split(',')[0].length > 8 ? 'hs-speed-long' : ''}" title="${h(speed)}">${h(speed.split(',')[0])}</strong>${speed.includes(',')?'<span>+ movement</span>':icon('Footprints', 14)}</div>
      ${inspiration(ctx)}
    </div>
    ${hitPoints(ctx)}
  </div>`;
}

function checkLabel(ctx,key,text,cls='') {
  const {badge,conditional,selected,sources,explanation}=rollMode(ctx.d,key);
  const mark=selected || sources.length ? `<i class="hs-mode" data-mode="${badge}" data-conditional="${conditional}" aria-label="${modeName[badge]}${conditional?' when applicable':''}">${modeName[badge][0]}</i>` : '';
  const content=`<span class="${cls}">${text}</span>${mark}`;
  if (ctx.preview) return `<span class="hs-check-name">${content}</span>`;
  const tip=(explanation?explanation+'\n':'')+(conditional?'Conditional · Choose when to apply. ':'')+'Roll options for '+label(key);
  return `<button type="button" class="hs-check-name" data-hero="checkMode" data-value="${key}" title="${h(tip)}" aria-label="${h(tip)}">${content}</button>`;
}
function checkRoll(ctx,key,name,n) {
  return roll(ctx,name,n,undefined,undefined,rollMode(ctx.d,key).mode);
}
function check(ctx, group, key, index) {
  const saving = group === 'saves';
  const row = ctx.d[group]?.[key];
  index=row?.stat??index;
  const n = modifier(ctx.e.scores?.[index], ctx.e.proficiency, row);
  const name = label(key) + (saving ? ' save' : ' check');
  const rank = row?.rank || 0;
  const info = [name, rank ? ranks.get(rank) : 'Not proficient',
    row?.override != null ? 'Override ' + bonus(n) : row?.bonus && bonus(row.bonus) + ' bonus'].filter(Boolean).join(' · ');
  return `<div class="hs-check" title="${h(info)}">
      <i class="hs-dot" data-rank="${h(rank)}" role="img" aria-label="${h(info)}"></i>
      ${saving ? checkLabel(ctx,key,abbr(index),'hs-label') : '<span class="hs-label">'+abbr(index)+'</span>'+checkLabel(ctx,key,label(key))}
      ${checkRoll(ctx,key,name,n)}
    </div>`;
}

function skills(ctx) {
  return `<div class="hs-frame hs-skills">
    <div class="hs-check hs-label"><span title="Proficiency">Prof</span><span>Mod</span><span>Skill</span><span>Bonus</span></div>
    ${Object.entries(checks.skills).map(([key, i]) => check(ctx, 'skills', key, i)).join('')}
    ${title('Skills')}
  </div>`;
}

function senses(ctx) {
  const {e,d}=ctx;
  const scores = ['perception', 'investigation', 'insight'].map(key => {
    const mod = modifier(e.scores?.[d.skills?.[key]?.stat??checks.skills[key]], e.proficiency, d.skills?.[key]);
    const score = passiveScore(e,key,mod);
    const mode=rollMode(d,key).mode;
    const change=mode==='advantage'?5:mode==='disadvantage'?-5:0;
    return `<div class="hs-sense" ${infoAttrs(ctx,'Passive '+label(key))}><strong>${show(score==null?null:score+change)}</strong>Passive ${label(key)}</div>`;
  });
  return `<div class="hs-frame hs-senses">${scores.join('')}
    ${d.senses ? '<div class="hs-scroll" '+infoAttrs(ctx,'Senses')+'>' + prose(d.senses) + '</div>' : ''}
    <h3 class="hs-title" ${infoAttrs(ctx,'Senses')}>Senses</h3></div>`;
}

function training(ctx) {
  const {e,d}=ctx;
  const lines = [
    ['Armor, weapons & tools', d.proficiencies],
    ['Languages', d.languages || e.knownLanguages],
    ['Hit dice', d.hitDice],
    ['Experience', d.xp == null ? null : d.xp.toLocaleString() + ' XP'],
  ];
  return `<div class="hs-frame hs-training"><div class="hs-scroll">${lines.map(([k, v], i) =>
    detailFact(ctx,i < 2 ? v || '—' : v,k)).join('')}</div><h3 class="hs-title" ${infoAttrs(ctx,'Armor, weapons & tools')}>Proficiencies & training</h3></div>`;
}

function sidebar(ctx) {
  return `<div class="hs-sidebar">
    <div class="hs-frame hs-saves"><div>
      ${[0, 3, 1, 4, 2, 5].map(i => check(ctx, 'saves', abilities[i].toLowerCase(), i)).join('')}
    </div>${title('Saving throws')}</div>
    ${senses(ctx)}${training(ctx)}
  </div>`;
}

function combat(ctx) {
  const { d, e, hp, ac, success, failure, exhaustion, conditions, focus } = ctx;
  const effects = [[...new Set([...(conditions||[]),...(d.conditions||[])])].join(', '), exhaustion && 'Exhaustion ' + exhaustion, focus && 'Concentrating on ' + focus,
    (hp === 0 || success || failure) && `Death saves · ${success || 0} ✓ / ${failure || 0} ×`].filter(Boolean);
  return `<div class="hs-combat">
    <div class="hs-initiative">${checkLabel(ctx,'initiative','Initiative','hs-label')}${checkRoll(ctx,'initiative','Initiative',e.initiativeBonus)}</div>
    <div class="hs-shield" ${infoAttrs(ctx,'Armor Class')}>
      <svg aria-hidden="true" viewBox="0 0 80 86" fill="none">
        <path d="M40 2Q54 9 73 10L78 21Q78 69 40 84Q2 69 2 21L7 10Q26 9 40 2Z" fill="#fffbef" stroke="#ab3535" stroke-width="3"/>
        <path d="M40 7Q56 14 70 14L74 22Q74 65 40 79Q6 65 6 22L10 14Q24 14 40 7Z" stroke="#ba8d5b"/>
      </svg><span class="hs-label">Armor</span><strong>${show(ac)}</strong><span class="hs-label">Class</span>
    </div>
    <div class="hs-frame hs-effects">
      ${detailFact(ctx,d.defenses || 'None listed','Defenses')}${detailFact(ctx,effects.join('\n') || 'None','Conditions')}
    </div>
  </div>`;
}

function counter({ preview }, type, key, name, spent, max) {
  if (max == null && spent == null) return '';
  spent ??= 0;
  const button = (index, used, symbol = '') => {
    const tip = h((used ? 'Restore ' : 'Use ') + name);
    return `<button type="button" class="hs-pip" data-hero="${type}" data-${type === 'feature' ? 'row' : 'level'}="${h(key)}"
      data-index="${index}" title="${tip}" aria-label="${tip}" aria-pressed="${used}">${symbol}</button>`;
  };
  // Slots have counts, not identities. Large pools use the same commands
  // at the boundary between spent and available instead of hundreds of pips.
  const large = max > 10;
  const pips = preview || !max ? '' : large
    ? (spent ? button(spent - 1, true, '−') : '') + (spent < max ? button(spent, false, '+') : '')
    : Array.from({ length: max }, (_, i) => button(i, i < spent)).join('');
  return `<div class="hs-counter${large ? ' hs-large' : ''}">
    ${pips}<span>${h(spent)}${max == null ? '' : ' / ' + h(max)} used</span>
  </div>`;
}

function slots(ctx) {
  const rows = slotPools(ctx.e).filter(row => row.max != null || row.used != null);
  if (!rows.length) return '';
  return `<section class="hs-limited">${heading('Spell slots', 'WandSparkles')}
    <div class="hs-slots">${rows.map(row =>
      `<div><b>${row.pact?'Pact · ':''}Level ${h(row.level)}</b>${counter(ctx, row.pact?'pact':'slot', row.level, (row.pact?'Pact Magic ':'')+'level ' + row.level + ' spell slot', row.used, row.max)}</div>`
    ).join('')}</div></section>`;
}

function addEntry(ctx,list,kind,label) {
  return ctx.preview?'':`<button type="button" class="hs-manage" data-hero="custom" data-list="${list}" data-row="-1" data-value="${kind}">${icon('Plus',13)}${label}</button>`;
}
function editName(ctx,list,row,name,extra='') {
  if (ctx.preview) return `<b>${h(name)}</b>`;
  return `<button type="button" class="hs-edit-name" data-hero="inspect" data-list="${list}" data-row="${row}"
    title="View ${h(name)}" aria-label="View ${h(name)}"><b>${h(name)}${extra}</b></button>`;
}
function flagButton(ctx,list,row,key,active,labels) {
  const title=labels[active?1:0];
  return ctx.preview ? (active?`<span>${h(title)}</span>`:'') :
    `<button type="button" data-hero="toggle" data-list="${list}" data-row="${row}" data-value="${key}" aria-pressed="${!!active}" class="hs-switch">${active?icon('Check',12):''}${h(title)}</button>`;
}
function effectRolls(ctx,row,dice=row.meta,hints=[]) {
  const m=row.meta||{};
  const description=[m.damageType,...hints].filter(Boolean).join(' · ');
  if (!Number.isInteger(dice?.hit) && !dice?.dc && !dice?.damage && !description) return '';
  return `<div class="hs-spell-rolls">${Number.isInteger(dice?.hit)?roll(ctx,row.name+' · To hit',dice.hit,dice.damage,row.name):''}
    ${dice?.dc?`<b>${m.save?h(m.save.slice(0,3).toUpperCase())+' ':''}DC ${h(dice.dc)}</b>`:''}
    ${dice?.damage?roll(ctx,row.name+' · Effect',dice.damage):''}
    <span>${h(description)}</span></div>`;
}
function mutagenStrip(ctx){
  if(ctx.preview)return '';
  const plan=mutationPlan(ctx.e);
  if(!plan)return '';
  const {active,prepared,spent,suppressed}=plan.state,fx=plan.effects;
  const text=[fx.critical===19?'Weapon critical on 19–20':'',fx.bonusAttack?'Extra weapon attack as a bonus action':'',
    fx.sunlight?'Direct sunlight · Alt for disadvantage on attacks and sight checks':'',
    fx.deathDisadvantage?'Death saves at disadvantage':'',suppressed?'Suppressed · '+suppressed:''].filter(Boolean).join(' · ');
  return `<div class="hs-mutagen">
    <button class="hs-switch" type="button" data-hero="mutagen">Mutagencraft · ${prepared.filter((n,i)=>n&&!spent.includes(i)).length} ready</button>
    <b>${h(active.join(' + '))}</b>${text?'<span>'+h(text)+'</span>':''}</div>`;
}
export function bloodControls(ctx,row,drawer=false) {
  const f=ctx.d?.features?.[row];
  if(!ctx.preview&&drawer&&f&&(f.meta?.source==='Mutagencraft'||['Mutagencraft','Strange Metabolism','Exalted Mutation'].includes(f.name))&&mutationPlan(ctx.e))
    return '<div class="hd-actions"><button type="button" data-hero="mutagen" class="hd-primary">Manage mutagens</button></div>';
  const info=!ctx.preview&&hemocraft(ctx.e,row);
  if(!info)return '';
  const wrap=drawer?'hd-actions':'hs-blood-actions';
  if(info.active)return `<div class="${wrap}"><span>Rite active · until next rest</span></div>`;
  return `<div class="${wrap}">${info.options.map(({op,label,enabled})=>
    `<button type="button" class="${drawer?'hd-primary':'hs-switch'}" data-hero="blood" data-row="${row}" data-value="${op}"
      ${enabled?'':'disabled'}>${h(label)}</button>`).join('')}</div>`;
}
export function weaponRiteControls(ctx,item,drawer=false){
  if(ctx.preview)return '';
  return weaponRites(ctx.e,item).map(({row,active,effect,label})=>`<div class="${drawer?'hd-links':'hs-weapon-rite'}">
    <button type="button" class="${drawer?'':'hs-switch'}" data-hero="inspect" data-list="features" data-row="${row}"
      title="${h(label)}">${h(effect.name)} · ${active?'Active':'Activate'}</button>
    ${active?roll(ctx,label+' · '+effect.name+' · '+effect.meta.damageType,effect.meta.damage)+`<small>${h(effect.meta.damageType)}</small>`:''}</div>`).join('');
}
function features(ctx, section='all') {
  const pins=new Set(ctx.e.attacks?.map(a=>a.meta?.ref).filter(Boolean));
  return (ctx.d.features || []).map((row, i) => {
    const m=row.meta||{};
    const track = counter(ctx, 'feature', i, row.name, row.uses, row.max);
    if (section==='limited'&&!track) return '';
    if (section==='active' && ((!m.activation&&!track)||pins.has(m.ref)||
        (ctx.filter!=='all' && ctx.filter!==(m.activation||'other')))) return '';
    return `<div class="hs-item"><div>${editName(ctx,'features',i,row.name)}
      ${m.activation?`<span>${actionTimes[m.activation]}</span>`:''}${track}</div>
      ${bloodControls(ctx,i)}${effectRolls(ctx,row,m,[m.range])}${rollText(ctx,row.name,row.notes)}${rollText(ctx,row.name,m.description)}
      ${m.recovery&&track?`<small class="hs-recovery">${m.recovery==='short'?'Short or long rest':m.recovery==='long'?'Long rest':'Manual recovery'}</small>`:''}</div>`;
  }).join('');
}
function attacks(ctx) {
  const rows = ctx.e.attacks || [];
  const content=rows.map((row,i)=>{
    const source=relatedRow(ctx.e,'attacks',i);
    const m=source.item.meta||{};
    if (!['all','attack',m.activation||'action'].includes(ctx.filter)) return '';
    const kind=m.kind||'attack', melee=m.mode==='melee', ranged=m.mode==='ranged';
    const glyph=kind==='unarmed'?'Hand':kind==='spell'?'WandSparkles':kind==='weapon'?'Swords':
      m.damageType==='Fire'?'Flame':ranged?'Crosshair':'Sword';
    const label=kind==='weapon'?(melee?'Melee weapon':ranged?'Ranged weapon':'Weapon'):
      melee?'Melee attack':ranged?'Ranged attack':kind==='spell'?'Spell':'';
    const description=[label,m.base&&m.base!==row.name?m.base:'',m.customized&&kind!=='spell'?'Customized':'',m.mastery?'Mastery':''].filter(Boolean).join(' · ');
    const feature=source.list==='features'?source.item:null;
    const track=feature?.max ? counter(ctx,'feature',source.row,row.name,feature.uses,feature.max) : '';
    const notes=`${rollText(ctx,row.name,row.notes,true)}${track?`<div class="hs-in-attack"><span>1 use (${feature.max-(feature.uses||0)}/${feature.max})</span>${track}</div>`:''}`;
    const star=m.customized && kind==='weapon'?'*':'';
    const rangeLabel=melee?'Reach':ranged&&/ft/.test(row.range)?'Range':'';
    return `<div class="hs-attack sheet-attack">
      <div class="hs-weapon">${icon(glyph,16)}<div>${editName(ctx,'attacks',i,row.name,star)}
        ${description?`<small>${h(description)}</small>`:''}</div></div>
      <span>${h(row.range||'—')}${rangeLabel?`<small>${rangeLabel}</small>`:''}</span>
      <div>${Number.isInteger(row.hit)?roll(ctx,row.name+' · To hit',row.hit,row.damage,row.name):row.dc==null?'—':''}
        ${row.dc==null?'':'<span>DC '+h(row.dc)+'</span>'}</div>
      <div>${row.damage?roll(ctx,row.name+' · Damage',row.damage):'—'}
        ${row.damage&&m.damageType?`<small>${h(m.damageType)}</small>`:''}</div><div class="hs-attack-notes">${notes}${kind==='weapon'||kind==='unarmed'?weaponRiteControls(ctx,source.item):''}</div>
    </div>`;
  }).join('');
  return content ? `<div class="hs-attack-list">
    <div class="hs-attack hs-label"><span>Attack</span><span>Range</span><span>Hit / DC</span><span>Damage</span><span>Notes</span></div>
    ${content}</div>`:'';
}
function formActions(ctx){
  const form=ctx.e.wildShape;
  if(!form)return '';
  const rows=form.lines.filter(a=>{
    if(ctx.filter==='all')return true;
    if(ctx.filter==='attack')return a.hit!=null;
    return a.section.toLowerCase().replace(/s$/,'').split(' ')[0]===ctx.filter;
  });
  if(!rows.length)return '';
  return `<section class="hs-form-options">
    <button type="button" class="hs-manage" data-hero="companion" data-row="${form.row}">${icon('BookOpen',14)}${h(form.name)} · Wild Shape</button>
    ${rows.map(({name,hit,dice=[],desc})=>{
      const title=form.name+' · '+name;
      return `<div class="hs-form-action"><details><summary>${h(name)}</summary><p>${h(desc)}</p></details>
        <div>${hit==null?'':roll(ctx,title+' to hit',hit,dice[0],name)}${dice.map((v,i)=>roll(ctx,title+(i?' · '+(i+1):''),v)).join('')}</div></div>`;
    }).join('')}
  </section>`;
}
function actions(ctx) {
  ctx.filter??='all';
  const all=ctx.filter==='all', limited=ctx.filter==='limited', onlyAttacks=ctx.filter==='attack';
  const casting = all||limited?slots(ctx):'';
  const other = onlyAttacks?'':features(ctx,limited?'limited':'active');
  const { features: abilities, supplies } = ctx.e.playbook || {};
  const filters = Object.entries({all:'All',attack:'Attack',...actionTimes,limited:'Limited use'});
  const group = h('hs-action-' + ctx.e.id);
  const table=attacks(ctx);
  const manage=ctx.preview?'':`<button type="button" data-hero="manage" class="hs-manage">${icon('Settings2',13)}Manage custom</button>`;
  return `<div class="hs-actions">
    <div class="hs-filters" role="group" aria-label="Show actions">
      ${filters.map(([key, name]) => `<label><input type="radio" name="${group}" value="${key}" ${key === ctx.filter ? 'checked' : ''}><span>${name}</span></label>`).join('')}
    </div>
    ${formActions(ctx)}
    <div class="hs-action-line"><div><strong>${ctx.e.wildShape?'Character attacks':'Attacks'}</strong><span>Attacks per action · <b>${h(ctx.d.attacksPerAction??1)}</b></span></div>${manage}</div>
    ${mutagenStrip(ctx)}
    ${table?`<section class="hs-attacks">${table}</section>`:all||onlyAttacks?empty('No attacks recorded.'):''}
    ${casting}
    ${other?`<section class="hs-limited">${heading(limited?'Limited use':all?'Actions & limited use':actionTimes[ctx.filter],'Sparkles')}${other}</section>`:''}
    ${!all&&!onlyAttacks&&!table&&!other&&!casting?empty('No entries in this category.'):''}
    ${(all||ctx.filter==='other')&&(abilities || supplies) ? `<section class="hs-quick">${heading('Abilities','BookOpen')}${prose(abilities)}${fact('Resources',supplies)}</section>` : ''}
    ${all||ctx.filter==='action'?`<section class="hs-reference">${heading('Actions in combat', 'Shield')}
      <div class="hs-combat-links">${Object.keys(combatActions).map(key=>ctx.preview?h(key):`<button type="button" data-hero="info" data-value="${h(key)}">${h(key)}</button>`).join(', ')}</div>
      ${ctx.preview ? '' : '<div class="hs-tip">' + icon('Dices', 16) + 'Choose a modifier to roll. Hold Shift for advantage or Alt for disadvantage.</div>'}
    </section>`:''}
  </div>`;
}

function itemSpells(ctx) {
  const entries=(ctx.d.inventory||[]).map((r,i)=>{
    if(r.quantity===0)return '';
    const actions=equipmentUses(r,ctx.e).filter(o=>/^(power|release|restore)-/.test(o.op));
    const capacity=storageLimit(r);
    if(!capacity&&!actions.length)return '';
    const summary=[...new Set(actions.map(x=>x.label))].join(' · ');
    const m=r.meta||{};
    const state=[m.canAttune&&!r.attuned?'Attune first':'',
      capacity?storedLevels(r)+' / '+capacity+' levels stored':m.chargeMax?(m.chargeMax-(m.chargesUsed||0))+' / '+m.chargeMax+' charges':''].filter(Boolean).join(' · ');
    return `<div class="hs-item hs-spell"><div>${editName(ctx,'inventory',i,r.name)}<span>${h(state)}</span></div>
      <div>${h(summary||'Store a spell')}</div></div>`;
  }).join('');
  return entries?heading('Item powers','Sparkles')+entries:'';
}

function spells(ctx) {
  const { d, e } = ctx;
  const base = modifier(e.scores?.[checks.saves[d.spellAbility]], e.proficiency, { rank: 1 });
  const dc = d.spellDc ?? (base == null ? null : 8 + base);
  const casting = slots(ctx);
  const book = (d.spellbook||[]).map((s,i)=>[s,i])
    .filter(([s])=>e.build?.settings?.showUnprepared!==false||s.prepared!==false||s.level===0||s.meta?.granted||ritualAccess(e,s).ritual)
    .sort(([a],[b]) => (a.level ?? 10) - (b.level ?? 10));
  return `<div class="hs-spell-stats">
      ${detailFact(ctx,d.spellAbility ? label(d.spellAbility) : '—','Spellcasting','Ability')}
      ${detailFact(ctx,dc ?? '—','Spellcasting','Save DC')}
      <div class="hs-fact"><span class="hs-label">Spell attack</span>${roll(ctx, 'Spell attack', d.spellAttack ?? base)}</div>
    </div>
    ${casting || heading('Spell slots', 'WandSparkles') + empty(ctx.preview ? 'No spell slots recorded.' : 'Set maximum spell slots in Edit sheet → Spellcasting & spellbook.')}
    ${itemSpells(ctx)}
    <div class="hs-section-tools">${heading('Spellbook', 'BookOpen')}
      ${ctx.preview?'':'<button type="button" class="hs-switch" data-hero="builder" data-value="spells">Manage spells</button>'}
      ${addEntry(ctx,'spellbook','spell','Add spell')}</div>
    ${book.map(([row,i])=>{
      const m=row.meta||{}, linked=relatedRow(e,'spellbook',i).attack;
      const dice=quickSpellRoll(e,row,linked||m);
      const ritualOnly=ritualAccess(e,row).only;
      const hints=[dice.castHint,m.activation&&actionTimes[m.activation],m.range,m.duration,m.components,m.concentration&&'Concentration',m.ritual&&'Ritual'].filter(Boolean);
      return `<div class="hs-item hs-spell"><div>${editName(ctx,'spellbook',i,row.name)}
        <span>${row.level==null?m.customized?'Custom':'':row.level?'Level '+row.level:'Cantrip'}</span>
        ${ritualOnly&&m.granted?'<span>Ritual only</span>':m.granted||m.alwaysPrepared?'<span>Always prepared</span>':m.managed&&row.level===0?'<span>Learned</span>':flagButton(ctx,'spellbook',i,'prepared',row.prepared,['Prepare','Prepared'])}
        ${!ctx.preview&&canCast(e,row)?`<button type="button" class="hs-cast" data-hero="cast" data-row="${i}">Cast</button>`:''}</div>
        ${effectRolls(ctx,row,dice,hints)}
          ${rollText(ctx,row.name,row.notes?.split(' · ').filter(t=>!hints.includes(t)).join(' · '))}${rollText(ctx,row.name,m.description||(m.managed&&!m.customized&&!m.legacy?spellGuide.get(row.name):''))}</div>`;
    }).join('')}
    ${prose(e.playbook?.spells) || (!book.length ? empty('No spells recorded.') : '')}
    ${fact('Resources', e.playbook?.supplies)}`;
}

function inventory(ctx) {
  const {d}=ctx;
  const items=d.inventory||[],load=inventorySummary(ctx.e);
  const pounds=n=>Number(n.toFixed(3));
  const stack=entry=>{
    const {index:i,children,count,rule,capacity,contents,insideUnknown}=entry;
    const row=items[i],m=row.meta||{},g=itemRule(row);
    const container=m.isContainer&&m.ref;
    const info=container&&[rule?.fixed!=null?'Fixed carried weight '+pounds(entry.weight)+' lb.':'',
      entry.usage,rule?.limit&&(!entry.usage||rule.count==='efficient')?rule.limit:'',
      entry.unclassified?'Check the compartment for unclassified items.':''].filter(Boolean).join(' · ');
    const cost=m.costCp??(g?.price==null?null:Math.round(g.price/(g.size||1)));
    const detail=[m.base&&m.base!==row.name?m.base+' · Customized':m.category||g?.group||'',m.magic&&m.rarity,
      storageLimit(row)?storedLevels(row)+' / '+storageLimit(row)+' levels stored':m.chargeMax?(m.chargeMax-(m.chargesUsed||0))+' / '+m.chargeMax+' charges':''].filter(Boolean).join(' · ');
    const labels=[entry.unit==null?'':pounds(entry.weight)+' lb.',cost==null?'':price(cost*count)].filter(Boolean);
    const content=children.map(stack).join('');
    const stowed=d.wallet?.bags?.[m.ref];
    const balance=m.isContainer&&d.wallet?.containers?`<button type="button" class="hs-pocket" ${ctx.preview?'disabled':'data-hero="wallet"'} data-value="${h(m.ref)}">
        ${coinIcon('gp',14)}${goldText(copper(stowed))} gp</button>`:'';
    const card=`<div class="hs-item hs-gear"><div>
      ${editName(ctx,'inventory',i,row.name)}
      ${row.quantity!=null?`<span>×${count}</span>`:''}
      ${m.canEquip!==false||row.equipped?flagButton(ctx,'inventory',i,'equipped',row.equipped,['Equip','Equipped']):''}
      ${m.canAttune||row.attuned||m.canEquip==null?flagButton(ctx,'inventory',i,'attuned',row.attuned,['Attune','Attuned']):''}
      ${balance}<small class="hs-weight">${h(labels.join(' · '))}</small>
      </div>${detail?`<small>${h(detail)}</small>`:''}${info?'<small>'+h(info)+'</small>':''}
      ${effectRolls(ctx,row,relatedRow(ctx.e,'inventory',i).attack||m,[m.range])}
      ${rollText(ctx,row.name,row.notes)}${m.customized?rollText(ctx,row.name,m.description):''}</div>`;
    if (!container) return card;
    const warning=[entry.over?'Over capacity'+(capacity!=null&&contents>capacity?' by '+pounds(contents-capacity)+' lb.':' · Check the item limit.'):'',
      entry.oversize?'An item exceeds the central pouch limit.':'',
      entry.nested?'Nested extradimensional storage may open a gate to the Astral Plane. Check with the DM.':'',
      entry.cycle?'Circular storage link. Counted separately.':'',rule?.danger].filter(Boolean).join(' ');
    return `<section class="hs-container">${card}
      ${warning?'<p class="hs-tip" role="status"><strong>'+h(warning)+'</strong></p>':''}
      <details data-storage="${h(container)}" open><summary>${icon('Backpack',15)}${h(bagLabel(d,container))} · ${children.length} ${children.length===1?'entry':'entries'}
        <span>${pounds(contents)}${insideUnknown?'+':''}${capacity!=null?' / '+capacity:''} lb.</span>${icon('ChevronDown',13)}</summary>
        <div>${content||empty('Move items here from Customize → Location.')}</div></details></section>`;
  };
  const names=items.filter(i=>i.attuned);
  const level=(ctx.e.build?.classes||ctx.d.origins?.classes||[]).find(c=>c.name==='Artificer')?.level||0;
  const limit=attunementSlots(level,hasFeature(ctx.d,'Mystic Conflux'));
  return `${wealth(ctx,load)}
    <div class="hs-section-tools">${heading('Equipment','Backpack')}${ctx.preview?'':`<button type="button" data-hero="armory" class="hs-manage hs-armory">${icon('Search',14)}Browse equipment</button>`}${addEntry(ctx,'inventory','weapon','Add weapon')}${addEntry(ctx,'inventory','item','Add item')}</div>
    ${load.roots.map(stack).join('')||empty('No items recorded.')}
    <section class="hs-attuned">${heading('Attunement · '+names.length+' / '+limit,'Sparkles')}
      ${names.length>limit?'<p role="status">Attunement limit exceeded. Unattune an item unless your table allows more.</p>':''}
      ${names.map(r=>editName(ctx,'inventory',items.indexOf(r),r.name)).join('')||empty('No items attuned.')}</section>
    ${heading('Other possessions','Feather')}${notesView(ctx,possessions)}
    <div class="hs-tip">Sheet coins and equipment are separate from the campaign market.</div>`;
}
const infoAttrs=(ctx,value)=>ctx.preview?'':`role="button" tabindex="0" data-hero="info" data-value="${h(value)}"`;
function detailFact(ctx,value,name,label=name) {
  if (value==null||value==='') return '';
  return `<div class="hs-fact" ${infoAttrs(ctx,name)}><span class="hs-label">${h(label)}</span>${prose(String(value))}</div>`;
}
function notesView(ctx,fields) {
  return Object.entries(fields).map(([k,title])=>{
    const v=profileValue(ctx.e,k);
    return `<div class="hs-note" data-open-detail>${ctx.preview?heading(title):
      `<button type="button" data-hero="info" data-value="${k}">${h(title)}${icon('ChevronRight',15)}</button>`}
      ${prose(v)||(ctx.preview?'':`<small>Add ${h(title.toLowerCase())}</small>`)}</div>`;
  }).join('');
}
function backgroundView(ctx) {
  const {e,d,preview,originFilter='all'}=ctx,b=sheetBackground(e);
  const filters={all:'All',origin:'Background',characteristics:'Characteristics',appearance:'Appearance',backstory:'Backstory'};
  const show=key=>originFilter==='all'||originFilter===key;
  const filterBar=`<div class="hs-filters" role="group" aria-label="Show background sections">
    ${Object.entries(filters).map(([key,title])=>`<label><input type="radio" name="hs-origin-${h(e.id)}" value="${key}" ${key===originFilter?'checked':''}><span>${title}</span></label>`).join('')}
  </div>`;
  const manage=preview?'':`<button type="button" class="hs-manage" data-hero="builder" data-value="background">${icon(b.name?'Settings2':'Plus',13)}${b.name?'Manage background':'Add background'}</button>`;
  const source=[b.custom?'Custom background':'',b.source].filter(Boolean).join(' · ');
  const benefits=b.facts.map(([key,v,feature])=>{
    const i=feature?d.features?.findIndex(f=>f.name===feature):-1;
    const value=!preview&&i>=0?`<button type="button" class="hs-edit-name" data-hero="inspect" data-list="features" data-row="${i}">${h(v)}${icon('ChevronRight',12)}</button>`:h(v);
    return `<div><dt class="hs-label">${h(key)}</dt><dd>${value}</dd></div>`;
  }).join('');
  const card=b.name?`<div class="hs-identity hs-origin" data-open-detail>
    <div class="hs-origin-name" ${infoAttrs(ctx,'background')}>
      ${icon('Feather',21)}<strong>${h(b.name)}</strong>${source?`<small>${h(source)}</small>`:''}${preview?'':icon('ChevronRight',16)}
    </div>
    ${benefits?`<dl>${benefits}</dl>`:''}
    ${b.summary?`<p class="hs-origin-summary">${h(b.summary)}</p>`:''}
    ${b.benefit&&originFilter==='origin'?prose(b.benefit):''}
  </div>`:empty('No personal background recorded.');
  const personal=['alignment','gender','eyes','size','height','faith','hair','skin','age','weight','lifestyle']
    .map(k=>detailFact(ctx,profileText(e,k),k,profile[k])).join('');
  const access=detailFact(ctx,e.originStory,'Campaign background')+detailFact(ctx,e.knownLanguages,'Campaign languages');
  return `<div class="hs-bio">${filterBar}
    ${show('origin')?`<section><div class="hs-section-tools">${heading('Background')}${manage}</div>${card}</section>`:''}
    ${show('characteristics')?`<section>${heading('Characteristics')}
      ${personal?`<div class="hs-identity">${personal}</div>`:''}
      <div class="hs-traits">${notesView(ctx,{traits:profile.traits,ideals:profile.ideals,bonds:profile.bonds,flaws:profile.flaws})}</div>
    </section>`:''}
    ${show('appearance')?notesView(ctx,{appearance:profile.appearance}):''}
    ${show('backstory')?notesView(ctx,{backstory:profile.backstory}):''}
    ${access&&show('origin')?`<section class="hs-handouts">${heading('Handout access')}${access}</section>`:''}
  </div>`;
}

function companions(ctx) {
  const list=ctx.d.companions||[];
  const add=kind=>ctx.preview?'':`<button type="button" class="hs-manage" data-hero="companionAdd" data-value="${kind||''}">${icon('Plus',14)}Add ${kind||'creature'}</button>`;
  if(!list.length&&ctx.preview)return '';
  return `<div class="hs-section-tools">${heading('Creatures & companions','BookOpen')}${add()}${ctx.d.features?.some(f=>/^Wild Shape/.test(f.name))?add('Wild Shape'):''}</div>`+
    (list.length?list.map((c,i)=>
    `<div class="hs-item" data-open-detail><div>${ctx.preview?`<b>${h(c.name)}</b>`:`<button type="button" class="hs-edit-name" data-hero="companion" data-row="${i}">${h(c.name)}${c.active?' · Active':''}</button>`}
    <span>${h([c.kind,c.species!==c.name?c.species:'',c.armor?'AC '+c.armor:'',cardHP(c)].filter(Boolean).join(' · '))}</span></div></div>`).join(''):
    empty('Add a familiar, mount, companion or transformation to see its stats and rolls here.'));
}

function currentShape(ctx) {
  const row=ctx.d.companions?.findIndex(c=>c.active==='form')??-1;
  if(row<0||ctx.preview)return '';
  const c=ctx.d.companions[row];
  const health=ctx.beast?`Druid · ${ctx.beast.hp} / ${ctx.beast.maxHp} HP`:cardHP(c);
  return `<button type="button" class="hs-form" data-hero="companion" data-row="${row}"><b>Wild Shape · ${h(c.name)}</b><span>AC ${h(c.armor)} · ${h(health)}</span>${icon('ChevronRight',15)}</button>`;
}

function tabContent(ctx, tab) {
  const { e } = ctx;
  switch (tab) {
    case 'actions': return actions(ctx);
    case 'spells': return spells(ctx);
    case 'inventory': return inventory(ctx);
    case 'features': return '<div class="hs-section-tools">'+heading('Features & traits', 'Sparkles') + addEntry(ctx,'features','action','Add action')+'</div>' +
      mutagenStrip(ctx) + (features(ctx) + fact('Abilities', e.playbook?.features) + fact('Resources', e.playbook?.supplies) +
        raceReference(e.species) || empty('No features recorded.'));
    case 'background': return backgroundView(ctx);
    case 'notes': return heading('Character notes','NotebookPen')+notesView(ctx,journal);
    case 'extras': return `<div class="hs-companions">${companions(ctx)}</div>${ctx.extra?`<div class="hs-extras">${ctx.extra}</div>`:''}`;
  }
}

function book(ctx) {
  const active = Object.hasOwn(tabs, ctx.tab) ? ctx.tab : 'actions';
  return `<div class="hs-frame hs-book">
    ${currentShape(ctx)}
    <div class="hs-tabs" role="tablist" aria-label="Character sheet sections">
      ${Object.entries(tabs).map(([key, name]) => `<button type="button" role="tab" data-hero="tab" tabindex="${key === active ? 0 : -1}"
        data-value="${key}" aria-selected="${key === active}">${name}</button>`).join('')}
    </div>
    <div class="hs-content" role="tabpanel" aria-label="${tabs[active]}" tabindex="0">${tabContent(ctx, active)}</div>
  </div>`;
}

// Portrait, combat action and Extras are trusted app markup. Character text is
// escaped here, including values from imported sheets and custom dice labels.
export function heroSheet(e, options = {}) {
  const ctx = {
    hp: e.resources?.hp ?? e.vitals?.hp ?? e.maxHp, maxHp: e.maxHp,
    temporary: e.resources?.temporary ?? e.vitals?.temporary, ac: e.ac,
    ...options, e, d: checkDetails(e),
  };
  if(!ctx.preview&&!ctx.locked){
    ctx.ac=formArmor(e,ctx.ac);
    const form=beastPool(e);
    if(form){
      ctx.beast={hp:ctx.hp,maxHp:ctx.maxHp};
      ctx.hp=form.hp;
      ctx.maxHp=form.maxHp;
    }
  }
  return `<section class="hero-sheet" ${styleAttrs(e)} aria-label="${h(e.name)} character sheet">
    ${mast(e, ctx)}
    <div class="hs-deck">
      ${top(ctx)}
      <div class="hs-body">
        ${sidebar(ctx)}
        ${skills(ctx)}
        <div class="hs-focus">${combat(ctx)}${book(ctx)}</div>
      </div>
    </div>
  </section>`;
}
