import { input, area, select, check, opt, h } from './shared.mjs';
import { dateParts, day, months, dateText } from './almanac.mjs';
import { recurrences, upcomingFestivals, timestamp } from './world-clock.mjs';
import { accounts, coins } from './economy.mjs';
import { legacyState, today, activities, staffRoles, holdings, transport, awards } from './legacy-state.mjs';
import { enact } from './legacy-rules.mjs';

const choices=(rows,selected)=>rows.map(v=>opt(v,v,selected)).join('');
const options=(rows,blank=null,selected='')=>(blank===null?'':opt('',blank,selected))+rows.map(r=>opt(r.id,r.name,selected)).join('');
const text=(k,label,value='',placeholder='',required=false,max=180)=>input(k,label,value,'maxlength="'+max+'" placeholder="'+h(placeholder)+'" '+(required?'required':''));
const name=(label='Name',value='',placeholder='')=>text('name',label,value,placeholder,true);
const n=(k,label,value=0,min=0,max=99999999)=>input(k,label,value,'type="number" step="1" min="'+min+'" max="'+max+'" required');
const split=(a,b)=>'<div class="split">'+a+b+'</div>';
const hint=body=>'<small>'+body+'</small>';
const days=(value=1,min=0,label='Days')=>n('days',label,value,min,36500);
const cost=(label='Cost · cp')=>n('cost',label);
const notes=(value='')=>area('notes','Private notes',value,'Details for the DM',3);
const share=(title,yes=false)=>check('shared',title,yes);
const date=d=>dateText(day*d);
const showFor=(kinds,html)=>'<div class="stack" data-activity="'+kinds.join('|')+'">'+html+'</div>';
export function legacyDialog(host,action,selected) {
  const {campaign,dialog,commit}=host,c=campaign(), book=legacyState(c), d=today(c);
  const rows=type=>c.entries.filter(e=>e.type===type);
  const party=rows('character'), cast=c.entries.filter(e=>['character','npc'].includes(e.type));
  const owner=(label='Owner',allowParty=true,chosen='')=>select('owner',label,options(party,allowParty?'Party treasury':null,chosen));
  const location=(label='Location',chosen='')=>select('location',label,options(rows('location'),'Unspecified',chosen));
  const type=(label,items,chosen=items[0])=>select('kind',label,choices(items,chosen));
  const funds=hint('All prices are in copper pieces. A character pays from their own purse. Party funds · '+coins(accounts(c)[0].balance)+'.');
  const begin=(title,body,save='Save',normalize=v=>v)=>{
    dialog(title,body,v=>commit(draft=>enact(draft,action,normalize({...v,...(selected?{id:selected.id}:{})})),title+' · Saved'),
      save,{cls:'legacy-dialog'});
    return document.querySelector('#form');
  };
  if (['mail','project','honour'].includes(action) && !party.length)
    return dialog('Add a party member','<p>Use Party to create or import a character before assigning this record.</p>');
  switch(action) {
    case 'advance':
      return begin('Advance downtime',days(1,1)+hint('Moves the Living world clock for everyone. Production, wages and projects wait for review. Due letters become readable immediately.'),'Advance clock');
    case 'estate':
      return begin('New holding',split(type('Holding',holdings),owner())+name('Name','','The Copper Lantern')+location()+
        split(cost('Purchase or build · cp'),days(0,0,'Build days · 0 if complete'))+
        '<h3>Daily production per level</h3>'+n('income','Income · cp')+
        split(text('product','Material','','Wheat, timber, herbs…',false,120),n('quantity','Units',0,0,9999))+
        notes()+share('Show name and level to the owner')+funds,'Add holding');
    case 'improve':
      return begin('Upgrade '+selected.name,split(days(7,1),cost())+
        hint('The owner pays now. Collect accrued output before completing level '+(selected.level+1)+'.')+funds,'Begin work');
    case 'manageEstate':
      return begin('Manage holding',name('Name',selected.name)+split(owner('Owner',true,selected.owner),location('Location',selected.location))+
        n('income','Income per day and level · cp',selected.income)+
        split(text('product','Material',selected.product,'',false,120),n('quantity','Daily units per level',selected.quantity,0,9999))+
        notes(selected.notes)+hint('Collect production before changing rates. Transferring ownership makes this record private until shared again.'),'Save holding');
    case 'employee':
      return begin('Add to the company',split(type('Role',staffRoles),owner('Employer'))+
        select('npc','Link to an NPC',options(rows('npc'),'Independent hire'))+
        text('displayName','Name · leave blank to use the NPC name')+
        select('station','Assigned holding',options(book.estates,'Travels with the party'))+
        n('wage','Daily wage · cp')+notes()+funds,'Add person',v=>({...v,name:v.displayName}));
    case 'assign':
      return begin('Assign '+selected.name,split(type('Role',staffRoles,selected.kind),owner('Employer',true,selected.owner))+
        select('station','Assigned holding',options(book.estates,'Travels with the party',selected.station))+
        n('wage','Daily wage · cp',selected.wage)+notes(selected.notes)+hint('Pay outstanding wages first. When a former employer is missing, the new employer inherits the existing debt and wage.'),'Save assignment');
    case 'vehicle':
      return begin('Add transport',split(type('Transport',transport),owner())+name('Name','','Northwind')+location()+
        split(n('speed','Miles per day',24,1,999),n('capacity','Cargo capacity · lb',100,0,99999))+
        cost()+notes()+funds,'Add transport');
    case 'outfit':
      return begin('Tend to '+selected.name,
        split(n('integrity','Condition · %',selected.integrity,0,100),n('load','Cargo · lb',selected.load,0,selected.capacity))+
        cost('Care or repairs · cp')+notes(selected.notes)+funds,'Update condition');
    case 'journey': {
      const form=begin('Travel with '+selected.name,location('Destination',selected.location)+
        split(n('distance','Miles',selected.speed,1,99999),cost('Trip costs · cp'))+
        '<small data-duration></small>'+notes()+hint('Records this transport’s location and advances the shared calendar. Atlas markers stay in place.'),'Make journey');
      const update=()=>{
        const t=Math.ceil(+form.elements.distance.value*day/selected.speed);
        form.querySelector('[data-duration]').textContent=selected.speed+' miles per day · '+Math.floor(t/day)+'d '+Math.floor(t%day/60)+'h '+t%60+'m';
      };
      form.elements.distance.oninput=update;update();return;
    }
    case 'project': {
      const workshops=book.estates.filter(r=>r.kind==='Workshop' && r.level>0);
      const recipes=(c.economy?.catalog||[]).filter(r=>r.material);
      const form=begin('Start downtime',split(owner('Character',false),type('Activity',activities))+
        name('Project','','A morning at the reed beds')+split(days(1,1),cost('Upfront cost · cp'))+
        showFor(['Gather','Study language'],text('output','Material or language','','River reed, Elvish…',false,120))+
        showFor(['Craft'],select('station','Workshop',options(workshops,workshops.length?null:'Create a workshop in Holdings'))+
          select('recipe','Treasury recipe',options(recipes.map(r=>({...r,name:r.name+' · '+r.required+' × '+r.material+' · '+coins(r.fee)})),
            recipes.length?null:'Create a recipe in Treasury'))+
          hint('Ingredients and crafting fees come from this character’s pack on completion.'))+
        showFor(['Gather','Craft'],n('quantity','Units or recipe batches',1,1,9999))+
        showFor(['Work'],n('reward','Payment on completion · cp'))+
        notes()+funds,'Start project');
      const update=()=>{
        for(const row of form.querySelectorAll('[data-activity]')) {
          row.hidden=!row.dataset.activity.split('|').includes(form.elements.kind.value);
          for(const input of row.querySelectorAll('input,select')) input.disabled=row.hidden;
        }
      };
      form.elements.kind.onchange=update;update();return;
    }
    case 'festival':
      return begin('New festival',text('name','Name','','Lantern night',true,160)+
        split(days(0,0,'Days from today'),select('repeat','Repeats',choices(Object.keys(recurrences),'Yearly')))+
        location()+notes()+hint('This observance also appears in the Living world calendar.'),'Add festival');
    case 'tournament': {
      if (cast.length<2) return dialog('Add contestants','<p>Add at least two characters or NPCs in the codex.</p>');
      const festivals=upcomingFestivals(c).filter(r=>r.at!=null).map(r=>({...r,name:r.name+' · '+dateText(r.at)}));
      const form=begin('New tournament',name('Tournament','','The midsummer trials')+
        select('festival','Schedule',options(festivals,'Choose a date below'))+
        '<div data-start>'+days(0,0,'Days from today')+'</div>'+
        split(n('prize','Purse · cp'),text('title','Award title','','Champion',false,120))+
        '<strong>Choose 2–32 contestants</strong><div class="legacy-choice-list">'+cast.map((e,i)=>check('entrant'+i,e.name,false)).join('')+'</div>'+
        hint('The party treasury reserves the purse now. The DM picks each winner. A player champion receives the prize in their own purse and a private title. NPC winnings leave the party treasury.'),
        'Create tournament',v=>({...v,entrants:cast.filter((_,i)=>v['entrant'+i]).map(e=>e.id)}));
      form.elements.festival.onchange=()=>form.querySelector('[data-start]').hidden=!!form.elements.festival.value;
      return;
    }
    case 'mail':
      return begin('Send a letter',split(owner('Recipient',false),text('from','From','','The steward',true))+
        name('Subject')+area('body','Letter','','Write the in-game message…',6)+split(days(1,0,'Delivery days'),cost('Courier · cp'))+
        hint('Only the assigned recipient can read this letter once due. Zero days delivers immediately. Courier fees come from party funds.'),'Dispatch courier');
    case 'inscription':
      return begin('New inscription',name('Heading')+text('language','Language','','Dwarvish',true,120)+
        area('body','Translation','','What a reader of this language can understand…',5)+
        share('Reveal to characters who know this language')+hint('Manage languages in Party. Players who cannot read the language receive no inscription text.'),'Save inscription');
    case 'kin':
      if (cast.length<2) return dialog('Add relatives','<p>Add two people in the codex to begin a family tree.</p>');
      return begin('Add a family tie',name('House or family','','House of the White Oak')+
        split(select('parent','Parent',options(cast)),select('child','Child',options(cast,null,cast[1].id)))+
        notes()+hint('Adds a parent relationship to the codex. Cycles are checked across every house.'),'Add relationship');
    case 'event': {
      const now=dateParts(day*d);
      return begin('Add a historical event',name('Event')+
        '<div class="legacy-date">'+n('date','Day',now.date,1,30)+select('month','Month',months.map((s,i)=>opt(i,s,now.month)).join(''))+
        n('year','Year',now.year,1,9999)+'</div>'+select('record','Linked codex record',options(c.entries,'No link'))+
        area('body','Account','','What happened, and why did it matter?',5),'Add event',
        v=>({...v,day:Math.floor(timestamp(+v.year,+v.month,+v.date,'00:00')/day)}));
    }
    case 'honour':
      return begin('Award an honour',split(owner('Character',false),type('Recognition',awards))+
        name('Name','','Keeper of the Beacon')+notes()+share('Show name and date to the recipient')+
        hint('Recorded on '+date(d)+'. Private notes stay with the DM.'),'Award');
    case 'rule':
      return begin(selected?'Edit table rule':'New table rule',name('Rule',selected?.name)+
        area('body','Ruling',selected?.body||'','Describe how this table handles the rule.',6)+
        share('Show to assigned players',selected?.shared)+hint('Reference text only. Combat calculations stay unchanged.'),'Save rule');
  }
}
