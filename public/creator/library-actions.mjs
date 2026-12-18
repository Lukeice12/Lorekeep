import {brewSlot,selectedBrews} from './brew-rules.mjs';
import {brewProblem} from './brew-guide.mjs';
import {thirdSchool} from './original-paths.mjs';
import {selectBackground,selectSpecies,addClass,setRules} from './draft.mjs';
import {availableSpells,classSpellGrant,magicLimits,subclassesFor,totalLevel} from './choices.mjs';
import {spellIndex} from './spells.mjs';
import {classic,subclassAt,classicKnown,classicSpellIndex} from './classic.mjs';
import {featRequirement,meetsRequirements} from './review.mjs';
import {derive} from './mechanics.mjs';
import {catalogItem,entryFor} from './armory.mjs';
import {repeatable} from './feats.mjs';
import {validCopies,recordId} from './library-records.mjs';

const choose=(label,step,apply,params={})=>({label,step,apply,...params});
const disabled=reason=>({reason});
const steps={Class:1,Subclass:1,Feat:1,Spell:1,Background:2,Species:3,Equipment:5,Feature:6};
function spellFor(b,c,entry,grants){
  if(classicSpellIndex.has(entry.name)&&classic(c)!==(entry.year===14))return;
  const n=entry.name,magic=magicLimits(b,c),cantrip=!entry.level;
  const book=magic.book>0&&!cantrip,field=cantrip?'cantrips':book?'book':'spells';
  const learning=book&&!c.book.includes(n);
  const grant=grants.find(g=>g.name===n&&classSpellGrant(c,g));
  if(grant&&!learning)return disabled('Already granted by '+grant.source+'.');
  if(!availableSpells(b,c).some(s=>s.name===n))return;
  if(c[field].includes(n)&&(!book||c.spells.includes(n)))return disabled('Already on '+c.name+'’s spell list.');
  const rule=thirdSchool(c);
  if(!cantrip&&rule&&!rule.schools.includes(entry.spell.school)&&
     c.spells.filter(n=>!rule.schools.includes((classicSpellIndex.get(n)||spellIndex.get(n))?.school)).length>=rule.limit)
    return disabled('All unrestricted spells are chosen. Use '+rule.schools.join(' or ')+'.');
  if(!learning&&c[cantrip?'cantrips':'spells'].length>=(cantrip?magic.cantrips:magic.prepared))
    return disabled(c.name+' has no open '+(cantrip?'cantrip':classicKnown(c)?'known spell':'preparation')+' choices. Free a choice in Manage first.');
  if(learning&&c.book.length>=200)return disabled('This spellbook is full.');
  const label=learning?'Add to spellbook':classicKnown(c)||cantrip?'Learn for '+c.name:'Prepare for '+c.name;
  return choose(label,1,()=>c[learning?'book':cantrip?'cantrips':'spells'].push(n),{expanded:c.name,magic:c.name,spellSearch:n});
}
export function possibleActions(b,entry){
  const {name,kind,year}=entry;
  const existing=b.classes.find(c=>c.name===(entry.base||name));
  const options=(label,mutate,params)=>[choose(label,steps[kind],mutate,params)];
  if(entry.brew){
    const v=entry.brew,problem=brewProblem(v);
    if(problem)return [disabled(problem)];
    if(!b.settings.homebrew)return [disabled('Enable homebrew in Settings first.')];
    const prior=selectedBrews(b).find(r=>brewSlot(r)===brewSlot(v));
    if(prior&&recordId(prior)===entry.id)return [disabled('Already included on this character.')];
    if(!prior&&selectedBrews(b).length>=32)return [disabled('Remove a homebrew option before adding another.')];
    if(kind==='Subclass'){
      if(!existing||classic(existing)!==(v.year===14))return [disabled('Choose '+v.base+' (20'+v.year+') first.')];
      if(existing.level<subclassAt(existing))return [disabled('Available at '+v.base+' level '+subclassAt(existing)+'.')];
    }
    if(kind==='Feat'&&totalLevel(b)<v.min)return [disabled('Available at character level '+v.min+'.')];
    return options((prior?'Replace '+prior.name+' with ':kind==='Feat'?'Add bonus feat · ':'Choose ')+v.name,()=>{
      if(kind==='Subclass')existing.subclass=v.name;
      if(kind==='Species'){selectSpecies(b,v.name);b.size=v.size;}
      if(kind==='Background'){
        selectBackground(b,'Custom Background');
        b.customBackground={name:v.name,feature:'',summary:v.description,benefit:'',equipment:v.equipment};
        b.picks['background.skills']=v.skills.filter(s=>!b.classes.some(c=>c.skills.includes(s)));
        if(v.tool)b.picks[b.settings.rules==='2014'?'background.extra':'background.tool']=[v.tool];
        if(v.feat&&b.settings.rules!=='2014')b.picks['background.feat']=[v.feat];
      }
      b.brews=[...selectedBrews(b).filter(r=>brewSlot(r)!==brewSlot(v)),structuredClone(v)];
    },{expanded:v.base,focusPanel:'brew-'+recordId(v)});
  }
  if(entry.value){
    const records=[...b.libraryCopies||[],entry.value];
    if(b.libraryCopies?.some(r=>recordId(r)===entry.id))return [disabled('Already added in this draft.')];
    return validCopies(records)?[choose('Add a copy',6,()=>{b.libraryCopies=records;})]:[disabled('Save your current changes before adding more copies.')];
  }
  if(kind==='Equipment'){
    const item=catalogItem(entry.gear);
    if(item.service)return [disabled('Pay for this service in Browse equipment.')];
    if(b.items.length>=150)return [disabled('Your inventory is full.')];
    return options('Add to inventory',()=>b.items.push(entryFor(item)),{gearView:'owned'});
  }
  if(kind==='Background'||kind==='Species'){
    if(b[kind.toLowerCase()]===name)return [disabled('Already selected.')];
    if(name==='Custom Background'&&!b.settings.homebrew)return [disabled('Enable homebrew in Settings first.')];
    return options('Choose '+name,()=>kind==='Species'?selectSpecies(b,name):selectBackground(b,name));
  }
  if(kind==='Class'){
    if(existing)return [disabled('Already selected. Change class levels or edition in Manage.')];
    if(totalLevel(b)>=20)return [disabled('This character has all 20 levels.')];
    if(b.classes.length&&b.settings.multiclass){
      const scores=derive(b).scores;
      if(![...b.classes.map(c=>c.name),name].every(n=>meetsRequirements(n,scores)))return [disabled('Multiclass requirements are not met.')];
    }
    return options('Take a level in '+name,()=>{
      if(!b.classes.length)setRules(b,year===14?'2014':'2024');
      const c=addClass(b,name);
      if(year===14)c.edition=2014;else delete c.edition;
    },{expanded:name,addClass:false});
  }
  if(kind==='Subclass'){
    if(!existing)return [disabled('Choose '+entry.base+' as a class first.')];
    if(entry.primary&&classic(existing)!==(entry.year===14)||!subclassesFor(existing.name,existing).includes(name))
      return [disabled('Choose the matching edition of '+existing.name+'.')];
    if(existing.level<subclassAt(existing))return [disabled('Available at '+entry.base+' level '+subclassAt(existing)+'.')];
    if(existing.subclass===name)return [disabled('Already selected.')];
    return options('Choose '+name,()=>{existing.subclass=name;},{expanded:existing.name});
  }
  if(kind==='Feat'){
    if(!b.classes.length)return [disabled('Choose a class first.')];
    const r=derive(b),prior=b.picks['extra.feats']||[];
    if(prior.length>=30)return [disabled('All 30 additional feat choices are filled.')];
    if(prior.includes(name)||r.feats.includes(name)&&!repeatable.has(name))return [disabled('Already granted.')];
    const req=featRequirement(b,r,name);
    if(req)return [disabled('Requires '+req+'.')];
    return options('Add as a bonus feat',()=>{b.picks['extra.feats']=[...prior,name];},{focusPanel:'manage-feats'});
  }
  if(kind==='Spell'){
    const grants=derive(b).grants;
    const actions=b.classes.map(c=>spellFor(b,c,entry,grants)).filter(Boolean);
    return actions.length?actions:[disabled('No eligible class at this level and edition. Check the class, source and subclass in Manage.')];
  }
  return [];
}
export function applyInBuilder(b,ui,entry,slot=0){
  const action=possibleActions(b,entry)[slot];
  if(!action?.apply)throw Error(action?.reason||'Reopen the library and choose an option.');
  action.apply();
  const {step,expanded,magic='',spellSearch='',addClass=false,gearView='owned',focusPanel}=action;
  Object.assign(ui,{step,expanded:expanded||ui.expanded,magic,spellSearch,magicView:'available',spellLevel:'',spellSource:'',addClass,gearView});
  return focusPanel;
}
