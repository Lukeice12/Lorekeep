import { mapSource,eachVisibleRect } from './map-visibility.mjs';
import { MAP_EDGE } from './map-png.mjs';

// DM-side Player view and the local Present popup have no guest listener.
// Crop in the DM window before handing anything to a presentation window.
const previews=new WeakMap();
export function previewMap(art,source) {
  const mask=mapSource(art);
  if(!mask || !source) return source;
  if(previews.has(art)) return previews.get(art);
  const w=source.naturalWidth,h=source.naturalHeight;
  if(!w || !h || w>MAP_EDGE || h>MAP_EDGE) return null;
  const canvas=document.createElement('canvas');
  canvas.width=w; canvas.height=h;
  const g=canvas.getContext('2d');
  eachVisibleRect(mask,w,h,(x,y,a,b)=>g.drawImage(source,x,y,a,b,x,y,a,b));
  previews.set(art,canvas);
  return canvas;
}

async function prepare(art) {
  const image=new Image();
  image.src=mapSource(art).image;
  await image.decode();
  const canvas=previewMap(art,image);
  if(!canvas) return null;
  return new Promise(ok=>canvas.toBlob(ok,'image/png'));
}

export function mapPresenter(send,encode=prepare) {
  let generation=0,previous;
  function clear() {
    if(previous?.url) URL.revokeObjectURL(previous.url);
    previous=null;
  }
  return {
    stop() {generation++;clear();},
    async publish(view,revision) {
      const current=++generation;
      const art=view.builderAssets?.find(a=>mapSource(a));
      if(!art) {clear();return send(view,revision);}
      const key=JSON.stringify(mapSource(art));
      if(previous?.key!==key) {
        clear();
        previous={key,pending:encode(art).catch(()=>null)};
      }
      const blob=await previous.pending;
      if(current!==generation) return;
      if(blob) previous.url??=URL.createObjectURL(blob);
      // Suppress failures and unexpected extra backgrounds. Never fall back
      // to the private image, even for one frame or an obsolete projection.
      const builderAssets=view.builderAssets.flatMap(a=>!mapSource(a) ? [a] :
        a===art && blob ? [{id:a.id,image:previous.url}] : []);
      send({...view,builderAssets},revision);
    }
  };
}
