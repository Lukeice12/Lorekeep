import { $, h, id, icon, input, check, opt, select } from '../shared.mjs';
import { layerOfObject, layersOf, landing, isRoofPiece } from './construction.mjs';
import { canLink, fitsStamp, itemName } from './model.mjs';
import { openPassage, travelMaps, floorRules } from './explore.mjs';
import { constructionTools, conditions, scatterSets, makePrefab, stampVariant, floorVariant, connectMaps } from './workshop.mjs';
import { artwork, artworkField, importBattleMap, mapBackground } from './artwork-import.mjs';
import { isGround } from './outdoors.mjs';

const options=(items,chosen) => Object.entries(items).map(([v,n])=>opt(v,n,chosen)).join('');
const kinds={furniture:'Furniture',decor:'Sticker / decor',reveal:'Reveal art · place hidden',terrain:'Terrain',token:'Token'};
const num=(name,label,value,min,max,step='1')=>input(name,label,value,
  'type="number" step="'+step+'" min="'+min+'" max="'+max+'" required');
const smallButton = (button,action,glyph,title,id='') => button(action,glyph,title,id,'create-person');

export function workshopShelf(c,v,button,level) {
  const action=(key,glyph,label,id)=>smallButton(button,key,glyph,label,id);
  const map=action('mapImport','Map','Import battle map');
  const count=level?.objects.filter(o=>o.artId && o.kind==='prop').length;
  const reveals=count?action('reveals','Eye','Reveal or hide art · '+count):'';
  if(v.tab==='build') {
    const saved=c.prefabs || [];
    return '<div class="workshop-kit">'+map+reveals+
      '<div class="shelf-label">My layouts</div>'+
      '<div class="workshop-split">'+action('prefabs','Blocks','Prefabs · '+saved.length)+action('layers','Layers3','Layers')+'</div>'+
      '<div class="workshop-split"><select aria-label="Layout condition" id="stamp-variant">'+options(conditions,v.variant)+'</select>'+
      action('variant','Copy','Copy floor')+'</div>'+
      '<small>Applies to room kits, prefabs, placed buildings and floor copies.</small>'+
      '<div class="shelf-label">Structures</div><div class="construct">'+
      Object.entries(constructionTools).map(([k,[glyph,name]])=>button('tool',glyph,name,k,v.tool===k?'lit':'')).join('')+
      '</div></div>';
  }
  const art=(c.builderAssets||[]).filter(a => (v.tab==='terrain'?a.kind==='terrain':v.tab==='people'?
    a.kind==='token':['decor','reveal','furniture'].includes(a.kind)) && a.name.toLowerCase().includes(v.q.toLowerCase()));
  return '<div class="workshop-kit">'+(v.tab==='people'?'':map)+
    (v.tab==='props'?'<div class="workshop-split">'+action('stickerImport','Plus','Import sticker')+
      action('revealImport','EyeOff','Import reveal art')+'</div>'+reveals:'')+
    '<div class="workshop-split">'+
    action('artLibrary','FolderOpen','My artwork')+
    (v.tab==='people'?action('artImport','Plus','Import token','token'):action('scatter','Trees','Scatter'))+'</div>'+
    (art.length?'<div class="asset-cards">'+art.slice(0,12).map(a =>
      '<button class="asset-card" type="button" data-w="placeArt" data-id="'+h(a.id)+'"><img loading="lazy" src="'+h(a.image)+'" alt=""><span>'+(a.kind==='reveal'?'Hidden · ':'')+h(a.name)+'</span></button>').join('')+'</div>':'')+
    '</div>';
}

export function workshopInspector(c,level,selection,button) {
  const one=selection.length===1, o=selection[0], layer=layerOfObject(level,o);
  const action=(key,glyph,label,val='')=>button(key,glyph,label,val,'inspect-wide');
  const target=one && landing(c,o);
  const maker=selection.some(x=>x.kind!=='token');
  let html='<div class="workshop-actions">'+action('physics','Layers3',one?
    (layer?.locked?'Locked · ':'')+(layer?.name||'Layer')+' · Object rules':'Layers & object rules');
  if(one && o.durability) html+='<div class="workshop-split">'+
    action('damage','Hammer',o.durability.hp+' / '+o.durability.max+' HP')+action('repair','CircleCheck','Repair')+'</div>';
  if(one && o.bundleId) html+=action('bundle','Blocks','Select whole structure');
  if(maker) html+=action('savePrefab','Save','Save as prefab');
  if(one && o.kind==='prop' && o.artId)
    html+=action('hide',o.hidden?'Eye':'EyeOff',o.hidden?'Reveal artwork':'Hide artwork');
  if(one && o.kind==='token') html+=action('tokenArt','UserRound','Token artwork');
  if(one && (canLink(o) || o.destination || o.structure || ['floor','room','prop'].includes(o.kind))) {
    html+=action('linkMaps','Route',target?'Edit map passage':'Link to another map');
    if(target) {
      html+=action('visitMap','DoorOpen','Go to '+target.plan.name+' · '+target.level.name);
      if(!o.hidden && (o.kind!=='door'||openPassage(o))) html+=action('travelMap','Footprints','Take party through');
    }
  }
  return html+'</div>';
}

export function chooseTravellers(level,entries) {
  const present = new Set(level.objects.filter(o=>o.kind==='token').map(o=>o.entryId));
  const party=entries.filter(e=>e.type==='character'&&present.has(e.id));
  if(!party.length) throw Error('Place a party member on this floor first.');
  return {
    html:party.map((e,i)=>check('traveller'+i,e.name,true)).join(''),
    selected:values=>new Set(party.filter((e,i)=>values['traveller'+i]).map(e=>e.id)),
  };
}
export function workshopCommands(api) {
  const {host,v,button,scene,chosen,ensure,write,setTool,preview,transform,refresh,saveObjects}=api;
  const campaign=()=>host.campaign(), findArt=key=>campaign().builderAssets?.find(a=>a.id===key);
  const layerForm=()=>{
    const {plan,level}=scene(), layers=structuredClone(layersOf(level));
    const fixed=new Set(layersOf().map(l=>l.id));
    const count=id=>level.objects.filter(o=>layerOfObject(level,o)?.id===id).length;
    host.dialog('Layers · '+level.name,
      '<small>Front layers appear first. Hidden layers are removed from the map and player views. A lock protects every object on that layer.</small>'+
      '<div id="layer-list"></div><div class="workshop-split"><input type="text" aria-label="New layer" maxlength="80" placeholder="New layer name" id="new-layer">'+
      '<button type="button" id="add-layer">'+icon('Plus')+' Add layer</button></div>',
      async()=>{
        if(layers.some(l=>!l.name.trim())) throw Error('Name each layer.');
        const floors=plan.floors.map(f=>f===level?{...f,layers}:f);
        await write({...plan,floors},[],[],()=>{v.undo=[];v.redo=[];});
      },'Apply layers');
    const list=$('#layer-list');
    const draw=()=>{
      list.innerHTML=layers.map((l,i)=>{
        const n=count(l.id);
        const ctrl=(cmd,glyph,label,disabled=false)=>'<button type="button" class="ico" data-layer-cmd="'+cmd+'" title="'+h(label)+'" aria-label="'+h(label)+'" '+(disabled?'disabled':'')+'>'+icon(glyph,16)+'</button>';
        return '<div class="builder-layer" data-layer="'+i+'"><div class="row">'+
          ctrl('up','ChevronUp','Bring '+l.name+' forward',i===layers.length-1)+
          ctrl('down','ChevronDown','Send '+l.name+' back',i===0)+
          '<input maxlength="100" aria-label="Layer name" value="'+h(l.name)+'" data-setting="name">'+
          '<small>'+n+'</small>'+(!fixed.has(l.id)?ctrl('remove','Trash2','Delete empty layer',!!n):'')+'</div>'+
          '<div class="row"><label><input type="checkbox" data-setting="locked" '+(l.locked?'checked':'')+'> Lock</label>'+
          '<label><input type="checkbox" data-setting="hidden" '+(l.hidden?'checked':'')+'> Hide</label>'+
          '<input type="range" min="1" max="100" data-setting="opacity" aria-label="'+h(l.name)+' opacity" value="'+l.opacity+'"><output>'+l.opacity+'%</output></div></div>';
      }).reverse().join('');
    };
    list.oninput=e=>{
      const el=e.target,k=el.dataset.setting;if(!k)return;
      const layer=layers[+el.closest('[data-layer]').dataset.layer];
      layer[k]=el.type==='checkbox'?el.checked:k==='opacity'?+el.value:el.value;
      if(k==='opacity') el.nextElementSibling.textContent=el.value+'%';
    };
    list.onclick=e=>{
      const key=e.target.closest('[data-layer-cmd]')?.dataset.layerCmd;
      if(!key)return;
      const i=+e.target.closest('[data-layer]').dataset.layer;
      const [moved]=layers.splice(i,1);
      if(key!=='remove') layers.splice(i+(key==='up'?1:-1),0,moved);
      draw();
    };
    $('#add-layer').onclick=()=>{
      const field=$('#new-layer');
      if(!field.value.trim()||layers.length>=64) return host.notify('Enter a name. Each floor supports up to 64 layers.');
      layers.push({id:id(),name:field.value.trim(),locked:false,hidden:false,opacity:100});
      field.value='';draw();list.firstElementChild.scrollIntoView({block:'nearest'});
    };
    draw();
  };
  function rulesDialog() {
    const {level}=scene(), set=chosen(), o=set[0], one=set.length===1;
    const layerList=layersOf(level), layer=layerOfObject(level,o);
    if(layer?.locked) return layerForm();
    const obstacles=one && ['prop','wall','room','floor'].includes(o.kind);
    const defaultWall=o.kind==='wall'||o.kind==='room';
    const structure=one && ['prop','floor','room'].includes(o.kind);
    const roof=isRoofPiece(o);
    const strength=one && o.kind!=='token' && o.kind!=='text';
    host.dialog('Layers & object rules',
      select('layerId','Drawing layer',opt('',one?'Automatic':'Keep current layers',one?o.layerId||'':'')+
        layerList.map(l=>opt(l.id,l.name+(l.locked?' · locked':l.hidden?' · hidden':''),one?o.layerId:'')).join(''))+
      (one?num('elevation','Elevation in feet',o.elevation??(roof?10:0),-500,500):'')+
      (structure?select('structure','Structure',options({'':'None',platform:'Raised platform',cliff:'Cliff',bridge:'Bridge',balcony:'Balcony',stairs:'Stairs',roof:'Roof'},o.structure||''))+
        check('autoHide','Hide this roof when a player enters',o.autoHide!==false)+
        check('walkable','Allow tokens on top of this roof',!!o.walkable)+
        '<small>Give a token the roof’s elevation to walk on top. Steps over 5 feet need stairs or a bridge.</small>':'')+
      (obstacles?'<div class="split">'+check('blocksMove','Blocks movement',o.blocksMove??defaultWall)+check('blocksSight','Blocks sight and light',o.blocksSight??defaultWall)+'</div>'+
        select('cover','Cover',options({none:'None',half:'Half', 'three-quarters':'Three-quarters',total:'Total'},o.cover||'none')):'')+
      (strength?num('max','Structure HP · 0 disables damage',o.durability?.max||0,0,99999):'')+
      (one && o.kind==='floor'?num('blend','Edge blending (%)',Math.round((o.blend||0)*100),0,100):'')+
      (one && o.kind==='door'?check('arch','Permanent open arch',o.arch):''),
      values=>transform(x=>{
        if(one || values.layerId) x.layerId=values.layerId||undefined;
        if(one) x.elevation=+values.elevation||undefined;
        if(structure) {
          x.structure=values.structure||undefined;
          x.autoHide=!!values.autoHide;
          x.walkable=!!values.walkable;
        }
        if(obstacles) Object.assign(x,{blocksMove:!!values.blocksMove,blocksSight:!!values.blocksSight,cover:values.cover});
        if(strength) {
          const max=+values.max;
          if(max) x.durability={max,hp:Math.min(max,x.durability?.hp??max)};
          else delete x.durability;
        }
        if(one && o.kind==='floor') x.blend=+values.blend/100||undefined;
        if(one && o.kind==='door') {x.arch=!!values.arch;if(x.arch)x.doorState='open';}
        return x;
      },true),'Apply rules');
  }
  function mapDialog() {
    const {plan,level}=scene(), o=chosen()[0], d=o.destination;
    const choices=campaign().interiors.filter(p=>p.id!==plan.id||p.floors.length>1);
    if(!choices.length) return host.notify('Add a second map or floor first.');
    host.dialog('Map passage',
      select('bid','Destination map',choices.map(p=>opt(p.id,p.name,d?.bid||choices.find(p=>p!==plan)?.id)).join(''))+
      select('fid','Destination floor','')+select('anchorId','Arrival point','')+
      '<div class="split" id="landing-coords">'+num('x','Landing X',d?.x??0,0,512,'any')+num('y','Landing Y',d?.y??0,0,512,'any')+'</div>'+
      check('returnLink','Create a return passage at the arrival point',!d)+
      '<small>A coordinate return creates a portal. An existing arrival object keeps its position. The DM chooses when to move the party and share the new scene.</small>'+
      (d?button('unlinkMap','X','Unlink this passage','','danger'):''),
      async values=>{
        const source={bid:plan.id,fid:level.id,anchorId:o.id};
        const destination={bid:values.bid,fid:values.fid,...(values.anchorId?{anchorId:values.anchorId}:{x:+values.x,y:+values.y})};
        await host.commit(c=>connectMaps(c,source,destination,!!values.returnLink),'Passage saved');
      },'Link passage');
    const bid=$('dialog [name=bid]'),fid=$('dialog [name=fid]'),anchor=$('dialog [name=anchorId]');
    const selected=()=>choices.find(p=>p.id===bid.value);
    bid.onchange=()=>{
      fid.innerHTML=selected().floors.filter(f=>bid.value!==plan.id || f.id!==level.id)
        .map(f=>opt(f.id,f.name,d?.fid)).join('');
      fid.onchange();
    };
    fid.onchange=()=>{
      const p=selected(), f=p.floors.find(f=>f.id===fid.value);
      anchor.innerHTML=opt('','Coordinates',d?.anchorId)+f.objects.filter(t=>t.kind!=='token'&&(canLink(t)||t.name))
        .map(t=>opt(t.id,itemName(t)+' · '+t.x.toFixed(1)+', '+t.y.toFixed(1),d?.anchorId)).join('');
      for (const [k,length] of [['x',p.width],['y',p.height]]) {
        const el=$('dialog [name='+k+']');
        el.max=length;
        el.value=d?.bid===p.id && d.fid===f.id && d[k]!=null?d[k]:length/2;
      }
      anchor.onchange();
    };
    anchor.onchange=()=>{$('#landing-coords').hidden=!!anchor.value;};
    bid.onchange();
  }
  function travelDialog() {
    const {plan,level}=scene(), o=chosen()[0], target=landing(campaign(),o);
    if(!target) throw Error('Link a destination before moving the party.');
    const party=chooseTravellers(level,campaign().entries);
    host.dialog('Take party to '+target.plan.name+'?',
      '<p>Choose who travels to '+h(target.level.name)+'. Only their previous positions there will be replaced.</p>'+party.html+
      '<small>'+(floorRules(target.level).mode==='open'?'The destination has no fog.':'Fog is enabled there.')+
      ' Sharing stays on the current scene until you choose a new one.</small>'+
      (host.share?check('shareFloor','Review sharing the destination after moving',false):''),
      async values=>{
        await host.commit(c=>travelMaps(c,plan.id,level.id,o.id,party.selected(values)),'Party moved',()=>host.open(target.plan.id,target.level.id));
        if(values.shareFloor) await host.share();
      },'Move party');
  }
  const artLibrary=()=>host.dialog('My artwork',
    '<div class="workshop-split">'+button('artImport','Plus','Import artwork')+button('mapImport','Map','Import battle map')+'</div>'+
    '<small>Artwork is stored once per campaign. Placed objects stay editable. Only artwork used by a visible object is shared.</small>'+
    (campaign().builderAssets||[]).map(a=>'<div class="workshop-asset"><img src="'+h(a.image)+'" loading="lazy" alt=""><div><b>'+
      h(a.name)+'</b><small>'+(a.kind==='battlemap'?'Battle map':kinds[a.kind])+' · '+a.w+' × '+a.h+'</small></div>'+
      button('placeArt','Plus',a.kind==='battlemap'?'Set ground':a.kind==='token'?'Assign':'Place',a.id)+button('removeArt','Trash2','',a.id,'danger','Remove artwork')+'</div>').join(''));
  function artImport(kind) {
    host.dialog(kind==='reveal'?'Import reveal art':kind==='decor'?'Import sticker':kind==='token'?'Import token':'Import artwork',
      artworkField()+
      input('name','Artwork name','','maxlength="160" required')+
      select('kind','Library',options(kinds,kind||(v.tab==='terrain'?'terrain':v.tab==='people'?'token':'furniture')))+
      num('width','Width in squares',2,.25,128,'.25')+
      '<small>Choose the saved thumbnail to place it. Reveal art starts hidden. Show it from the inspector or the artwork list. A revealed sticker is shared only when fully visible. Players can keep images they’ve already seen.</small>'+
      '<small>Transparent edges and proportions are preserved up to 1,536 pixels. Tokens use their character’s size.</small>',
      async values=>{
        const {image,aspect}=await artwork(values.image);
        const record={id:id(),kind:values.kind,name:values.name.trim(),w:+values.width,h:Math.max(.05,Math.round(+values.width*aspect*100)/100),image};
        if(!record.name) throw Error('Give the artwork a name.');
        if(record.h>512) throw Error('Choose a smaller width for this tall image.');
        v.tab=record.kind==='terrain'?'terrain':record.kind==='token'?'people':'props';
        v.q='';v.scroll=0;
        await host.commit(c=>(c.builderAssets??=[]).unshift(record),'Select '+record.name+' in the library to '+(record.kind==='token'?'assign it':record.kind==='reveal'?'place it hidden':'place it'));
      },'Add to library');
    $('dialog [name=image]').onchange=e=>{
      const field=$('dialog [name=name]');
      if(!field.value) field.value=(e.target.files[0]?.name||'').replace(/\.[^.]+$/,'').slice(0,160);
    };
  }
  function placeArt(key) {
    const art=findArt(key);
    if(!art)return;
    if(art.kind==='battlemap') {
      const {plan,level}=scene();
      return host.confirm('Set this floor’s background?',art.name+' will fit the '+plan.width+' × '+plan.height+
        ' grid on '+level.name+'. This replaces the existing ground and keeps rooms, objects and fog.',
        ()=>saveObjects([mapBackground(art,plan),...level.objects.filter(o=>!isGround(o))]),'Set background');
    }
    if(art.kind==='token') {
      const {people,level}=scene();
      if(!people.size)return host.notify('Create a person before assigning token artwork.');
      host.dialog('Assign '+art.name,select('entryId','Character or NPC',
        [...people].map(([key,e])=>opt(key,e.name,chosen()[0]?.entryId)).join(''))+
        '<small>Existing tokens on this floor keep their position. Otherwise click to place the new token.</small>',
        async values=>{
          const token=level.objects.find(o=>o.entryId===values.entryId);
          if(token) return saveObjects(level.objects.map(o=>o===token?{...o,artId:key}:o),[token.id]);
          host.dismiss();setTool('token',values.entryId);v.pendingArt=key;
        },'Assign artwork');
    } else {host.dismiss();setTool('artwork',key);}
  }
  function reveals() {
    const {level}=scene();
    const items=level.objects.filter(o=>o.kind==='prop' && o.artId);
    host.dialog('Reveal or hide artwork',
      '<small>Changes affect this copy only. Fog, hidden rooms and hidden layers still apply. Players can keep images they have already seen.</small>'+
      items.map(o=>{
        const art=findArt(o.artId),layer=layerOfObject(level,o);
        return '<div class="workshop-asset"><img src="'+h(art.image)+'" alt=""><div><b>'+h(o.name||art.name)+'</b><small>'+
          h(layer?.name||'')+' · '+o.x.toFixed(1)+', '+o.y.toFixed(1)+' · '+(o.hidden?'Hidden':'Revealed')+'</small></div>'+
          (layer?.hidden || layer?.locked ? button('layers','Layers3','Edit layer') :
            button('revealPiece',o.hidden?'Eye':'EyeOff',o.hidden?'Reveal':'Hide again',o.id))+'</div>';
      }).join(''));
  }
  function prefabs() {
    host.dialog('My prefabs',
      '<small>Save a room and its contents, a wing or a selection from the inspector. People and passages stay on the original map.</small>'+
      select('variant','Place as',options(conditions,v.variant))+
      (campaign().prefabs||[]).map(p=>'<div class="workshop-asset"><div><b>'+h(p.name)+'</b><small>'+
        p.objects.length+' objects · '+Math.ceil(p.w)+' × '+Math.ceil(p.h)+'</small></div>'+
        button('placePrefab','Plus','Place',p.id)+button('removePrefab','Trash2','',p.id,'danger','Delete prefab')+'</div>').join(''));
  }
  return {
    layers:layerForm, physics:rulesDialog, artLibrary, artImport, placeArt, prefabs,
    mapImport:()=>importBattleMap(host), stickerImport:()=>artImport('decor'), revealImport:()=>artImport('reveal'), reveals,
    revealPiece:key=>{
      const {level}=scene(), piece=level.objects.find(o=>o.kind==='prop' && o.artId && o.id===key);
      if(piece) return saveObjects(level.objects.map(o=>o===piece?{...o,hidden:!o.hidden}:o),[key]);
    },
    tokenArt:()=>{
      const o=chosen()[0];
      host.dialog('Token artwork',select('artId','Portrait on this floor',opt('','Use character portrait',o.artId)+
        (campaign().builderAssets||[]).filter(a=>a.kind==='token').map(a=>opt(a.id,a.name,o.artId)).join(''))+
        button('artImport','Plus','Import token','token'),values=>transform(x=>({...x,artId:values.artId||undefined}),true));
    },
    removeArt:key=>{
      const c=campaign(), used=rows=>rows.some(o=>o.artId===key);
      if(c.interiors?.some(p=>p.floors.some(f=>used(f.objects))) || c.prefabs?.some(p=>used(p.objects)))
        throw Error('Remove this artwork from placed objects and prefabs first.');
      return host.confirm('Delete artwork?',findArt(key).name,()=>host.commit(c=>{
        c.builderAssets=c.builderAssets.filter(a=>a.id!==key);
        v.undo=[];v.redo=[];
      },'Artwork removed'));
    },
    savePrefab:()=>host.dialog('Save as prefab',input('name','Layout name',chosen()[0]?.name||'','required autofocus maxlength="160"')+
      '<small>Save a reusable copy of this selection without tokens or passage links. Private notes stay with the layout.</small>',
      async values=>{
        const stamp=makePrefab(chosen(),values.name);
        if(v.sample) await ensure();
        await host.commit(c=>(c.prefabs??=[]).push(stamp),'Saved in Build → Prefabs');
      },'Save prefab'),
    placePrefab:key=>{
      const stamp=campaign().prefabs.find(p=>p.id===key), {plan}=scene();
      v.variant=$('dialog [name=variant]').value;
      const rotation=fitsStamp(plan,stamp.w,stamp.h)?0:90;
      if(!fitsStamp(plan,stamp.w,stamp.h,rotation)) throw Error('Expand this map to fit the layout.');
      host.dismiss();
      v.pendingBuilding=stampVariant(stamp,v.variant);
      setTool('kit','building');v.angle=rotation;
      preview({x:v.cam.cx,y:v.cam.cy});
    },
    removePrefab:key=>host.confirm('Delete prefab?','Placed copies stay on their maps.',
      ()=>host.commit(c=>{c.prefabs=c.prefabs.filter(p=>p.id!==key);},'Prefab removed')),
    variant:()=>{
      const {plan,level}=scene();
      host.dialog('Copy this floor',select('condition','Condition',options(conditions,v.variant))+
        '<small>The copy uses new object IDs. People, fog, combat areas and links remain on the original floor.</small>',
        async values=>{
          const next=floorVariant(level,values.condition);
          await write({...plan,floors:[...plan.floors,next]});
          host.open(plan.id,next.id);
        },'Create floor');
    },
    scatter:()=>host.dialog('Scatter brush',
      select('group','Objects',Object.entries(scatterSets).map(([key,[name]])=>opt(key,name,v.scatter.group)).join(''))+
      '<div class="split">'+num('radius','Radius in squares',v.scatter.radius,1,24,'.5')+
        num('density','Objects per dab',v.scatter.density,1,60)+'</div>'+
      '<div class="split">'+num('scale','Scale',v.scatter.scale,.25,4,'.25')+
        num('spacing','Spacing',v.scatter.spacing??.75,.25,2,'.05')+'</div>'+
      '<div class="split">'+check('rotate','Vary rotation',v.scatter.rotate!==false)+
        check('vary','Vary size',v.scatter.vary!==false)+'</div>'+
      '<div class="split">'+check('roads','Keep paths clear',v.scatter.roads!==false)+
        check('rooms','Skip buildings',v.scatter.rooms!==false)+'</div>'+
      '<small>Click or drag to scatter a varied mix. Each stroke is one undo step. Objects remain individually editable.</small>',
      values=>{
        v.scatter={group:values.group,radius:+values.radius,density:+values.density,scale:+values.scale,
          rotate:!!values.rotate,vary:!!values.vary,rooms:!!values.rooms,roads:!!values.roads,spacing:+values.spacing};
        host.dismiss();setTool('scatter');
      },'Start painting'),
    damage:()=>{
      const o=chosen()[0];
      host.dialog('Damage structure',num('amount','Damage',o.durability.hp,0,99999)+
        '<small>At zero HP the structure becomes rubble and stops blocking sight and movement.</small>',
        values=>transform(x=>({...x,durability:{...x.durability,hp:Math.max(0,x.durability.hp-values.amount)}}),true),'Apply damage');
    },
    repair:()=>transform(x=>({...x,durability:{...x.durability,hp:x.durability.max}}),true),
    bundle:()=>{
      const key=chosen()[0]?.bundleId;
      if(key)v.selected=new Set(scene().sorted.filter(o=>o.bundleId===key).map(o=>o.id));
      refresh();
    },
    linkMaps:async()=>{await ensure();mapDialog();},
    unlinkMap:()=>transform(x=>{delete x.destination;return x;},true),
    visitMap:()=>{
      const target=landing(campaign(),chosen()[0]);
      if(target) host.open(target.plan.id,target.level.id);
    },
    travelMap:travelDialog,
  };
}
