import { h, icon } from './shared.mjs';
import { day, dateText, timeText, worldState, upcomingFestivals } from './world-clock.mjs';
import { coins } from './economy.mjs';
import { legacyState, today, pedigree, understands, person } from './legacy-state.mjs';
import { enact, legacyStats, legacySummary, proceeds, wages, tournamentQueue } from './legacy-rules.mjs';
import { legacyDialog } from './legacy-forms.mjs';

const tabs=[['estates','Castle','Holdings'],['company','UsersRound','Company'],['projects','Clock','Downtime'],
  ['events','CalendarDays','Festivals'],['letters','ScrollText','Letters & lore'],['family','Network','Lineages'],['journal','BookOpen','Chronicle']];
const date=d=>dateText(day*d);
const get=(rows,key)=>rows.find(r=>r.id===key);
const name=(c,key,fallback='Party')=>key?get(c.entries,key)?.name||'Former record':fallback;
const action=(cmd,glyph,label,r={},list='',cls='',extra='')=>
  '<button type="button" class="'+cls+'" data-legacy="'+cmd+'" data-row="'+h(r.id)+'" data-list="'+h(list)+'" '+extra+'>'+
  icon(glyph,15)+'<span>'+h(label)+'</span></button>';
const add=(cmd,label)=>action(cmd,'Plus',label,{},'','gold');
const share=(r,list)=>action('share',r.shared?'Eye':'EyeOff',r.shared?'Shared':'Private',r,list,'subtle',
  'title="'+(r.shared?'Make private':'Share with eligible players')+'"');
const remove=(r,list)=>action('remove','X','Remove',r,list,'subtle');
const detail=key=>action('detail','BookOpen','Open record',{id:key});
const tools=items=>'<div class="row wrap">'+items+'</div>';
const chips=parts=>parts.filter(x=>x!==false && x!==undefined && x!==null && x!=='').map(h).join(' · ');
const p=(text,cls='')=>text?'<p class="prose '+cls+'">'+h(text)+'</p>':'';
const note=text=>text?'<details><summary>Private notes</summary>'+p(text)+'</details>':'';
const card=(glyph,title,meta,body='',buttons='',cls='')=>'<section class="legacy-card '+cls+'"><div class="legacy-id"><i>'+icon(glyph,20)+
  '</i><div><h3>'+h(title)+'</h3><small>'+meta+'</small></div></div>'+body+(buttons?tools(buttons):'')+'</section>';
const section=(heading,buttons,contents,hint='')=>'<div class="legacy-block"><div class="legacy-head"><h2>'+h(heading)+'</h2>'+
  tools(buttons)+'</div>'+(hint?p(hint,'legacy-intro'):'')+contents+'</div>';
const grid=(contents,empty)=>contents?'<div class="legacy-grid">'+contents+'</div>':'<div class="legacy-empty">'+h(empty)+'</div>';
const meter=(num,max,label)=>'<div class="legacy-meter"><small>'+h(label)+'</small><progress max="'+max+'" value="'+num+'"></progress></div>';
const icons={House:'House',Stronghold:'Castle',Farm:'LandPlot',Workshop:'Hammer',Business:'Building2',Mount:'Footprints',Cart:'Package',Ship:'Ship'};
const tabsFor=(c,l,d)=>({
  estates() {
    return section('Property & production',add('estate','New holding'),grid(l.estates.map(r=>{
      const output=proceeds(c,r), ready=r.ready!==null && r.ready<=d;
      const available=!!(output.income || output.quantity);
      const label=chips([output.income && coins(output.income) || '',output.quantity && output.quantity+' × '+r.product || '']);
      const rate=[r.income && coins(r.income),r.quantity && r.quantity+' × '+r.product].filter(Boolean).join(' + ');
      return card(icons[r.kind],r.name,chips([r.kind,r.level?'Level '+r.level:'Under construction',name(c,r.owner),r.location && name(c,r.location)]),
        p(rate && rate+' per level each day')+
        p(r.ready===null?'':ready?'Construction ready for review':'Work due '+date(r.ready),ready?'due':'')+
        (available?'<strong class="due">'+label+' ready · '+output.days+'d</strong>':'')+note(r.notes),
        (available?action('collect','Gem','Collect',r,'estates','gold'):'')+
        (ready?action('complete','Check','Complete level '+(r.level+1),r,'estates','gold'):
          r.ready===null && r.level<20?action('improve','Hammer','Upgrade',r,'estates'):'')+
        action('manageEstate','Settings','Manage',r,'estates')+(r.owner?share(r,'estates'):'')+remove(r,'estates'));
    }).join(''),'Start with a house, business, stronghold, farm or workshop. Choose an owner and set the daily output.'),
      'Collect goods into the owner’s pack or the party treasury. Changes to the campaign calendar determine what is ready.');
  },
  company() {
    return section('Retainers & staff',add('employee','Add person'),grid(l.staff.map(r=>{
      const due=wages(c,r);
      return card('UsersRound',r.name,chips([r.kind,name(c,r.owner),r.station && get(l.estates,r.station)?.name]),
        p(r.wage?coins(r.wage)+' per day · '+coins(due.amount)+' due':'No daily wage',due.amount?'due':'')+note(r.notes),
        (due.amount?action('payroll','Gem','Pay '+coins(due.amount),r,'staff','gold'):'')+
        action('assign','Settings','Assign',r,'staff')+(r.npc && person(c,r.npc)?detail(r.npc):'')+remove(r,'staff'));
    }).join(''),'Bring in an NPC or hire a new retainer. Assign a workplace and agree a daily wage.'))+
      section('Mounts, carts & ships',add('vehicle','Add transport'),grid(l.fleet.map(r=>card(icons[r.kind],r.name,
        chips([r.kind,name(c,r.owner),r.location && name(c,r.location)]),
        meter(r.integrity,100,'Condition · '+r.integrity+'%')+p(r.load+' / '+r.capacity+' lb · '+r.speed+' mi/day · '+r.distance+' miles travelled')+note(r.notes),
        (r.integrity?action('journey','Route','Travel',r,'fleet'):'')+action('outfit','Settings','Manage',r,'fleet')+remove(r,'fleet'))).join(''),
      'Record cargo, condition and range, then plan travel on the campaign clock.'));
  },
  projects() {
    const active=l.projects.filter(p=>p.finished===null), done=l.projects.filter(p=>p.finished!==null);
    const render=r=>{
      const ready=r.finished===null && r.day<=d, station=get(l.estates,r.station);
      const recipe=c.economy?.catalog.find(i=>i.id===r.recipe);
      return card(r.finished!==null?'Check':'Clock',r.name,chips([r.kind,name(c,r.owner),station?.name]),
        (r.finished!==null?p('Finished '+date(r.finished)):meter(Math.min(r.day-r.started,Math.max(0,d-r.started)),r.day-r.started,
          ready?'Ready to finish':'Due '+date(r.day)+' · '+(r.day-d)+'d left'))+
        p(r.kind==='Craft'?r.quantity+' batches · '+(recipe?.name || 'Missing recipe'):
          r.kind==='Gather'?r.quantity+' × '+r.output:r.reward?coins(r.reward):r.output)+note(r.notes),
        (ready?action('finish','Check','Finish project',r,'projects','gold'):'')+remove(r,'projects'));
    };
    return section('Active projects',add('project','Start downtime'),grid(active.map(render).join(''),
      'Gather a material, craft a treasury recipe, take paid work, study a language, research or train.'),
      'One project per adventurer at a time. Review completed work before spending materials or granting rewards.')+
      (done.length?section('Finished projects','',grid(done.map(render).join(''))):'');
  },
  events() {
    return section('Festivals',add('festival','New festival'),grid(upcomingFestivals(c).map(r=>card('CalendarDays',r.name,
      chips([r.repeat,r.at===null?'Beyond calendar':dateText(r.at),r.locationId && name(c,r.locationId)]),note(r.detail),
      action('world','CalendarDays','Living world'))).join(''),'Set a recurring date in the Living world calendar.'))+
      section('Tournaments',add('tournament','New tournament'),grid(l.tournaments.map(r=>{
        const queue=tournamentQueue(r), finished=queue.length===1;
        const winner=k=>action('win','Crown',name(c,k),r,'tournaments','','data-winner="'+h(k)+'" data-match="'+r.wins.length+'"');
        return card('Crown',r.name,chips([date(r.day),coins(r.prize),r.entrants.length+' contestants',r.title]),
          (finished?p('Champion · '+name(c,queue[0]),'due'):'<strong>Match '+(r.wins.length+1)+'</strong>'+
            (r.day<=d?p('Choose the winner')+tools(queue.slice(0,2).map(winner).join('')):p(queue.slice(0,2).map(k=>name(c,k)).join(' vs ')))+
            (queue.length>2?p('Waiting · '+queue.slice(2).map(k=>name(c,k)).join(', ')):''))+
            (r.wins.length?'<details><summary>Match history</summary>'+p(r.wins.map((k,i)=>(i+1)+'. '+name(c,k)).join('\n'))+'</details>':''),
          remove(r,'tournaments'));
      }).join(''),'Reserve a purse, enter contestants and resolve each match at the next festival or on a day you choose.'));
  },
  letters() {
    return section('Courier post',add('mail','Send a letter'),grid(l.mail.map(r=>card('ScrollText',r.name,
      chips([r.from+' → '+name(c,r.owner),r.day<=d?'Delivered '+date(r.day):'Due '+date(r.day)]),
      p(r.body),remove(r,'mail'))).join(''),'Deliver an in-game letter to one character. No external message is sent.'))+
      section('Inscriptions',add('inscription','New inscription'),grid(l.inscriptions.map(r=>{
        const readers=c.entries.filter(e=>e.type==='character' && understands(e,r.language)).map(e=>e.name);
        return card('BookOpen',r.name,h(r.language),p(r.body)+p('Readers · '+(readers.join(', ')||'None')),
          share(r,'inscriptions')+remove(r,'inscriptions'));
      }).join(''),'Shared translations appear only for characters whose recorded languages match.'))+
      section('Homebrew rules',add('rule','New rule'),grid(l.rules.map(r=>card('BookOpen',r.name,r.shared?'Shared with players':'DM only',
        p(r.body),action('rule','Pencil','Edit',r,'rules')+share(r,'rules')+remove(r,'rules'))).join(''),'Write down rulings and share selected rules with the table.'));
  },
  family() {
    const houses=[...new Set(l.kin.map(r=>r.name))];
    const tree=houses.map(house=>{
      const rows=l.kin.filter(r=>r.name===house), level=pedigree(rows);
      const members=[...level.keys()].sort((a,b)=>level.get(a)-level.get(b));
      const generations=[...new Set(members.map(k=>level.get(k)))];
      return '<section class="legacy-card legacy-tree"><h3>'+h(house)+'</h3>'+
        generations.map(n=>'<div><small class="caps">Generation '+(n+1)+'</small><div class="legacy-branch">'+
          members.filter(k=>level.get(k)===n).map(k=>'<div><b>'+h(name(c,k))+'</b>'+
            rows.filter(r=>r.child===k).map(r=>'<small>Child of '+h(name(c,r.parent))+'</small>').join('')+'</div>').join('')+'</div></div>').join('')+
        '<details><summary>Family ties · '+rows.length+'</summary>'+rows.map(r=>'<div class="legacy-tie"><div>'+h(name(c,r.parent))+' → '+h(name(c,r.child))+p(r.notes)+'</div>'+
          remove(r,'kin')+'</div>').join('')+'</details></section>';
    }).join('');
    return section('Families & noble houses',add('kin','Add family tie'),grid(tree,'Connect parents and children from the codex. Each family forms its own tree across generations.'))+
      section('Achievements & titles',add('honour','Award honour'),grid(l.titles.map(r=>card('Crown',r.name,
        chips([r.kind,name(c,r.owner),date(r.day)]),note(r.notes),share(r,'titles')+remove(r,'titles'))).join(''),
        'Award a title or recognise an achievement. Share the result only with the recipient.'));
  },
  journal() {
    const s=legacyStats(c),summary=legacySummary(c);
    const stats=[['Adventurers',s.heroes],['Sessions played',s.sessions],['Quests completed',s.completed+' / '+s.quests],
      ['Private DCs met',s.passed+' / '+s.checks],['Fleet miles',s.miles],['Projects finished',s.projects],['Holdings',s.properties],['Honours',s.titles]];
    return section('Campaign summary',action('summary','BookOpen','Draft session recap'),
      '<div class="legacy-stats">'+stats.map(([label,value])=>'<div><b>'+value+'</b><small>'+h(label)+'</small></div>').join('')+
      '</div><details class="legacy-summary"><summary>Read the DM summary</summary>'+p(summary)+'</details>')+
      section('World timeline',add('event','Add event'),l.events.length?'<div class="legacy-timeline">'+
        [...l.events].sort((a,b)=>b.day-a.day).map(r=>'<div><small>'+h(date(r.day))+(r.day>d?' · Upcoming':'')+'</small><article><h3>'+h(r.name)+'</h3>'+
          p(r.body)+tools((r.record && get(c.entries,r.record)?detail(r.record):'')+remove(r,'events'))+'</article></div>').join('')+'</div>':
        grid('','Add a historic turning point or link a session. Finished projects, titles, travel and construction add milestones here.'));
  },
});

// Decorative engraving of a walled town. The clock and ledger remain text.
const skyline='<svg class="legacy-sky" viewBox="0 0 360 128" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.25">'+
  '<circle cx="238" cy="50" r="37" fill="#edc58b1a"/><circle cx="238" cy="50" r="31" opacity=".45"/>'+
  '<path d="M22 97L118 44l63 36 17-11 38 14 67-49 57 34M44 99l74-49-6 15 9-5 8 8-7-15m150 7 30-19-4 14 8-4 13 9M65 107q51-32 106-21t100-7 89-11" opacity=".5"/>'+
  '<g fill="#203932"><path d="M83 106V79h21V65l11-10 11 10v19h19V48l12-25 12 25v29h11V36l16-24 16 24v45h10V57l11-19 11 19v27h14V72l12-13 12 13v29z"/>'+
  '<path d="M99 77h30v-6h8v6h12v-6h9v6h13v-6h8v6h14v-6h8v6h16v-6h8v6h18v-6h10v32H99z"/>'+
  '<path d="M96 105V65h-5V55h7v4h8v-4h7v4h8v-4h7v10h-5v40m116 0V64h-4V54h7v4h8v-4h7v4h8v-4h7v10h-5v41"/>'+
  '<path d="M145 48h24m11-12h32m10 21h22m-48-45V0l17 5-17 4M95 65h28m116-1h28m-111-6v8m36-22v9m9-9v9m-91 19v9m142-9v9m-102 21V90q13-20 26 0v12"/>'+
  '<path d="M6 121q50-22 146-19t132-2 76 7v25H6z"/></g><path d="M39 121q74-20 150-10t128-3M123 120q41-6 85 1" opacity=".65"/></svg>';
export function mountLegacy(root,host) {
  const {campaign,ui,go,confirmAction,commit,report}=host;
  if (ui.player) {root.replaceChildren();return;}
  const c=campaign(), l=legacyState(c), d=today(c), s=legacyStats(c);
  if (ui.legacy?.campaign!==c.id) ui.legacy={campaign:c.id,tab:'estates'};
  const state=ui.legacy;
  function paint() {
    const clock=worldState(c);
    root.innerHTML='<article class="wide legacy-page"><div class="page-title"><h1>Estates &amp; downtime</h1>'+
      tools(action('treasury','Gem','Treasury')+action('world','CalendarDays','Calendar')+action('advance','Clock','Advance days',{},'','gold'))+'</div>'+
      '<section class="legacy-hero">'+skyline+'<div><small class="caps">Campaign ledger</small><h2>'+h(date(d))+' · '+h(timeText(clock.now))+'</h2>'+
      '<p>'+chips([s.properties+' holdings',s.ready+' ready to finish',coins(s.due)+' wages due'])+'</p></div></section>'+
      '<div class="legacy-tabs" aria-label="Campaign ledger sections">'+tabs.map(([k,g,label])=>action('tab',g,label,{id:k},'',k===state.tab?'selected':'',
        'aria-pressed="'+(k===state.tab)+'"')).join('')+'</div>'+tabsFor(c,l,d)[state.tab]()+'</article>';
  }
  root.onclick=async ev=>{
    const button=ev.target.closest('[data-legacy]');
    if (!button || !root.isConnected || ui.player) return;
    const {legacy:cmd,row:key,list,winner,match}=button.dataset;
    const r=list?get(l[list],key):null;
    const save=(values={})=>commit(draft=>enact(draft,cmd,{id:key,list,...values}),'Ledger updated');
    try {
      if(cmd==='tab') {state.tab=key;paint();return;}
      if(['world','treasury'].includes(cmd)) return go(cmd);
      if(cmd==='summary') return host.editEntry(null,{type:'session',name:'Campaign recap · '+date(d),notes:legacySummary(c),visible:false,status:'Played'});
      if(cmd==='detail') return host.detail(key);
      if(cmd==='remove') return confirmAction('Remove '+r.name+'?',
        list==='tournaments' && tournamentQueue(r).length>1 ? 'The reserved prize returns to party funds.' :
        'This removes the record. Past transactions, delivered goods and completed work are kept.',()=>save(),'Remove');
      if(cmd==='win') return confirmAction('Confirm '+name(c,winner)+' as winner?',
        tournamentQueue(r).length===2?'Settle the final and release the tournament purse.':'Advance this contestant to the next round.',
        ()=>save({winner,match}),'Confirm winner');
      if(cmd==='share' && !r.shared) return confirmAction('Share '+r.name+'?',
        list==='inscriptions'?'Characters who know this language will receive the translation.':list==='rules'?
          'All assigned characters will receive this rule.':'The assigned character will see this record. Private notes stay with the DM.',()=>save(),'Share');
      if(['finish','collect','payroll','complete','share'].includes(cmd)) return await save();
      legacyDialog(host,cmd,r);
    } catch (error) {report(error);}
  };
  paint();
}
