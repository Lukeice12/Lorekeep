import { $, asFile, check, field, id, input } from '../shared.mjs';
import { MAP_EDGE, MAP_BYTES, encodeMapPNG } from './map-png.mjs';
import { shape, floor } from './model.mjs';

const png='image/png', jpeg='image/jpeg', webp='image/webp';
export const artworkField=()=>field('PNG, JPEG or WebP · up to 12 MB',
  '<input type="file" name="image" required accept="image/png,image/jpeg,image/webp">');

// Bound source dimensions before asking the platform decoder to allocate a
// bitmap. Read only the frame header, never EXIF text, SVG or embedded HTML.
export function imageDimensions(bytes,type) {
  const view=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
  const u16=(i,little=false)=>view.getUint16(i,little);
  const u32=(i,little=false)=>view.getUint32(i,little);
  if(bytes.length<24) return;
  if(type===png && u32(0)===0x89504e47 && u32(4)===0x0d0a1a0a && u32(12)===0x49484452)
    return [u32(16),u32(20)];
  if(type===webp && u32(0)===0x52494646 && u32(8)===0x57454250 && bytes.length>=30) {
    if(u32(12)===0x56503858) return [1+u16(24,true)+65536*bytes[26],1+u16(27,true)+65536*bytes[29]];
    if(u32(12)===0x56503820) return [u16(26,true)&16383,u16(28,true)&16383];
    if(u32(12)===0x5650384c && bytes[20]===47) {
      const bits=u32(21,true);
      return [(bits&16383)+1,((bits>>>14)&16383)+1];
    }
  }
  if(type===jpeg && u16(0)===0xffd8) {
    let i=2;
    while(i+9<bytes.length && bytes[i]===255) {
      while(bytes[i]===255) i++;
      if(i+8>bytes.length) break;
      const marker=bytes[i++], size=u16(i);
      if(size<2 || marker===218 || marker===217) break;
      if(marker>=192 && marker<=207 && ![196,200,204].includes(marker)) return [u16(i+5),u16(i+3)];
      i+=size;
    }
  }
}
const fits=(w,h)=>w>0 && h>0 && w<=16384 && h<=16384 && w*h<=48_000_000;
async function decode(file,limit) {
  if(!file?.size || file.size>MAP_BYTES || ![png,jpeg,webp].includes(file.type))
    throw Error('Choose a PNG, JPEG or WebP up to 12 MB.');
  const dims=imageDimensions(new Uint8Array(await file.arrayBuffer()),file.type);
  if(!dims) throw Error('This file is not a supported PNG, JPEG or WebP.');
  if(!fits(...dims)) throw Error('Choose an image up to 48 megapixels and 16,384 pixels per side.');
  const bitmap=await createImageBitmap(file).catch(()=>{throw Error('This image could not be opened.');});
  try {
    if(!fits(bitmap.width,bitmap.height)) throw Error('Choose a smaller image.');
    const scale=Math.min(1,limit/Math.max(bitmap.width,bitmap.height));
    const canvas=document.createElement('canvas');
    canvas.width=Math.max(1,Math.round(bitmap.width*scale));
    canvas.height=Math.max(1,Math.round(bitmap.height*scale));
    const g=canvas.getContext('2d');
    g.imageSmoothingQuality='high';
    g.drawImage(bitmap,0,0,canvas.width,canvas.height);
    return canvas;
  } finally {bitmap.close();}
}
export async function artwork(file) {
  const canvas=await decode(file,1536);
  const blob=await new Promise(ok=>canvas.toBlob(ok,file.type===png ? png : webp,.94));
  if(!blob || ![png,webp].includes(blob.type)) throw Error('Unable to prepare artwork. Choose a smaller image.');
  return {image:await asFile(blob),aspect:canvas.height/canvas.width};
}

async function mapImage(source,cols,rows) {
  // Whole pixels per square prevent seams when the server cuts out hidden
  // cells. Keep the final PNG inside the normal campaign upload limit.
  const canvas=document.createElement('canvas');
  for(const ratio of [1,.75]) {
    canvas.width=cols*Math.max(1,Math.min(Math.floor(MAP_EDGE/cols),Math.round(source.width*ratio/cols)));
    canvas.height=rows*Math.max(1,Math.min(Math.floor(MAP_EDGE/rows),Math.round(source.height*ratio/rows)));
    const g=canvas.getContext('2d');
    g.imageSmoothingQuality='high';
    g.drawImage(source,0,0,canvas.width,canvas.height);
    const blob=await encodeMapPNG(canvas);
    if(blob.size<=MAP_BYTES) return asFile(blob);
  }
  throw Error('The saved map would exceed 12 MB. Choose a smaller image.');
}

export function mapBackground(art,plan) {
  const {width:w,height:h}=plan;
  return shape('floor',w/2,h/2,w,h,0,{name:'Map background',layer:'ground',style:'stone',locked:true,artId:art.id});
}
export function importedPlan(art,fog=true) {
  const level=floor('Ground floor');
  const plan={id:id(),name:art.name,width:art.w,height:art.h,floors:[level]};
  level.objects.push(mapBackground(art,plan));
  if(fog) level.exploration={mode:'manual',radius:8,movement:'dm'};
  return plan;
}

export function importBattleMap(host) {
  const squares=(key,label,value)=>input(key,label,value,'type="number" step="1" min="10" max="512" required');
  let loading,source,revision=0,autoHeight=true,suggestedName='';
  host.dialog('Import battle map',
    '<p>Create a new map with your image beneath every room, wall and token. Your current map stays intact.</p>'+
    artworkField()+input('name','Map name','','maxlength="160" required')+
    '<div class="workshop-split">'+squares('width','Squares across',32)+squares('height','Squares down',24)+'</div>'+
    '<div class="map-preview"><canvas id="grid-preview" hidden aria-label="Battle map with a square grid"></canvas>'+
    '<output id="grid-caption" aria-live="polite">Choose a file to preview the grid. Each square is 5 feet.</output></div>'+
    check('fog','Start covered by fog',true)+
    '<small>Reveal squares in Explore. With fog off, players see the map as soon as you share this floor. Use a player-safe image without secret labels. Maps save at up to 2,048 pixels per side.</small>',
    async values=>{
      const ticket=revision;
      await loading;
      const name=values.name.trim(), w=+values.width,h=+values.height;
      if(!source || ticket!==revision || values.image.name!==file.files[0]?.name) throw Error('Choose a valid battle map image first.');
      if(!name) throw Error('Give the map a name.');
      if(![w,h].every(n=>Number.isInteger(n) && n>=10 && n<=512)) throw Error('Use 10 to 512 squares on each side.');
      const art={id:id(),kind:'battlemap',name,w,h,image:await mapImage(source,w,h)};
      if(!file.isConnected || !file.closest('dialog[open]')) return;
      if(ticket!==revision) throw Error('The image changed. Check the preview and save again.');
      const plan=importedPlan(art,!!values.fog);
      await host.commit(c=>{
        (c.builderAssets??=[]).push(art);
        (c.interiors??=[]).push(plan);
      },'Battle map created',()=>host.open(plan.id,plan.floors[0].id));
    },'Create battle map');
  const file=$('dialog [name=image]'), name=$('dialog [name=name]'), w=$('dialog [name=width]'), h=$('dialog [name=height]');
  const preview=$('#grid-preview'), caption=$('#grid-caption');
  function draw() {
    const cols=w.valueAsNumber,rows=h.valueAsNumber;
    if(!source) return;
    if(!w.validity.valid || !h.validity.valid) {
      caption.textContent='Use 10 to 512 whole squares per side.';
      preview.hidden=true;
      return;
    }
    const px=Math.min(900/cols,460/rows);
    preview.width=Math.max(1,Math.round(cols*px));
    preview.height=Math.max(1,Math.round(rows*px));
    preview.hidden=false;
    const g=preview.getContext('2d');
    g.drawImage(source,0,0,preview.width,preview.height);
    const stride=px<5?10:px<9?5:1;
    g.beginPath();
    for(let i=stride;i<cols;i+=stride) {g.moveTo(i*px,0);g.lineTo(i*px,preview.height);}
    for(let i=stride;i<rows;i+=stride) {g.moveTo(0,i*px);g.lineTo(preview.width,i*px);}
    for(const [color,line] of [['#10151190',2.5],['#ffffffe0',1]]) {g.strokeStyle=color;g.lineWidth=line;g.stroke();}
    caption.textContent=cols*5+' × '+rows*5+' feet · '+(stride===1?'5 feet per square':'Preview lines every '+stride+' squares')+
      (Math.abs(cols/rows*source.height/source.width-1)>.05?' · Image stretches to fit this grid.':'');
  }
  function suggest() {
    if(source && autoHeight && w.validity.valid)
      h.value=Math.min(512,Math.max(10,Math.round(w.valueAsNumber*source.height/source.width)));
    draw();
  }
  w.oninput=suggest;
  h.oninput=()=>{autoHeight=false;draw();};
  file.onchange=()=>{
    const selected=file.files[0],ticket=++revision;
    if(!name.value || name.value===suggestedName)
      name.value=suggestedName=(selected?.name||'').replace(/\.[^.]+$/,'').slice(0,160);
    preview.hidden=true; source=null;
    caption.textContent='Preparing image…';
    loading=decode(selected,MAP_EDGE).then(canvas=>{
      if(ticket!==revision) return;
      source=canvas;
      suggest();
    }).catch(error=>{if(ticket===revision) caption.textContent=error.message;});
  };
}
