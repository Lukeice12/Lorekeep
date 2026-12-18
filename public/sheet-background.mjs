import {backgrounds,label,languages,stats as abilities} from './creator/catalog.mjs';
import {profileValue} from './sheet-profile.mjs';

const join=items=>[...new Set(items.filter(Boolean))].join(', ');
const lookup=name=>Object.hasOwn(backgrounds,name)?backgrounds[name]:undefined;

// Keep the character's own title on their sheet. The builder needs a
// distinct option key when two editions or a custom origin share that title.
export function backgroundForBuilder(sheet) {
  const name=profileValue(sheet,'background')||'',info=sheet.details?.backgroundInfo;
  if (!name||info?.name!==name) return name;
  if (info.custom&&sheet.build?.background==='Custom Background') return 'Custom Background';
  if (info.custom) return lookup(name)?name+' (custom)':name;
  const legacy=name+' (2014)',older=lookup(legacy);
  if (older&&(info.source?.startsWith('PHB-2014')||info.feature&&older.feature===info.feature)) return legacy;
  return name;
}

// The tab and information drawer read the same benefits. A source may supply
// a free-form name, a legacy feature, or different proficiencies from the
// default package. Never apply the rules of an unrelated custom namesake.
export function sheetBackground(sheet) {
  const name=profileValue(sheet,'background')||'';
  if (!name) return {name:'',gains:[],facts:[]};
  const d=sheet.details||{},saved=d.backgroundInfo;
  const linked=!saved||saved.name===name;
  const info=(linked&&saved)||{};
  const key=backgroundForBuilder(sheet);
  const build=sheet.build?.background===key?sheet.build:undefined;
  const picks=build?.picks||{};
  const picked=key=>picks['background.'+key]||[];
  const bg=lookup(key);
  const local=linked?d.origins:undefined;
  const scores=build?.origin||local?.increases;
  const gains=scores?.reduce((a,v)=>a+v,0)===3?scores.flatMap((v,i)=>v?[abilities[i]+' +'+v]:[]):[];
  const options=info.abilities||(build?.settings?.rules!=='2014'&&bg?.stats?.map(i=>abilities[i]).join(', '));
  const skills=join(picked('skills').map(label))||info.skills||join((local?.background||[]).map(label))||join((bg?.skills||[]).map(label));
  const extra=picked('extra');
  const tools=join([...picked('tool'),...extra.filter(v=>!languages.includes(v)),...bg?.tools||[]]);
  const trained=picked('tool').length||extra.length?tools:info.tools||join([bg?.tool,tools]);
  const known=join([...picked('languages'),...extra.filter(v=>languages.includes(v)),...bg?.fixedLanguages||[]])||info.languages;
  const feat=picked('feat')[0]||info.feat||(!info.feature&&bg?.feat)||'';
  const feature=picked('local')[0]||info.feature||(!info.feat&&bg?.feature)||'';
  const source=info.source||(!info.custom&&bg?.source)||'';
  const facts=[
    [gains.length?'Ability increases':'Ability choices',gains.join(' · ')||options],
    ['Skills',skills],['Tools',trained],['Languages',known],
    ['Origin feat',[feat,feat===bg?.feat&&bg?.school].filter(Boolean).join(' · '),feat],
    ['Feature',feature,feature],
  ].filter(([,v])=>v);
  return {name,source,custom:info.custom,summary:info.summary,feat,feature,benefit:info.benefit,
    equipment:info.equipment,spells:bg?.spells,gains,facts};
}
