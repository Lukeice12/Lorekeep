// Bake small, independently decodable pages. Keep the original sheet for
// classic maps, so an unchanged room fetches no expansion textures.
import { createRequire } from 'node:module';
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { decorPacks } from '../public/interiors/decor-packs.mjs';
import { propSVG } from '../public/interiors/props.mjs';
import * as previous from '../public/interiors/decor-sheets.mjs';
const { chromium }=createRequire(import.meta.url)('playwright');
const browser=await chromium.launch({channel:'chrome',headless:true});
const pages=[], cells={},miniCells={},old=previous.pages;
const jobs=[];
for(const pack of decorPacks)for(let i=0;i<pack.length;i+=156)
  jobs.push({block:pack.slice(i,i+156),side:120,gap:4,width:1536});
// A map covering the whole district should not decode eighteen high-resolution
// pages merely to draw a tiny lamp or fieldstone from each one.
const all=decorPacks.flat();
for(let i=0;i<all.length;i+=2400)
  jobs.push({block:all.slice(i,i+2400),side:36,gap:2,width:2048,small:true});
const file=n=>new URL('../public/art/decor-'+n+'.png',import.meta.url);
try {
  const page=await browser.newPage();
  // Group by collection to minimize pages touched on themed maps.
  for(const {block,side,gap,width,small} of jobs){
    const n=pages.length;
    const source=block.map(row=>[row.id,propSVG(row.id)]);
    const digest=createHash('sha256').update(small?'mini'+side+':'+gap+':'+width:'').update(JSON.stringify(source)).digest('hex');
    let png,boxes;
    if(old[n]?.hash===digest&&!process.argv.includes('--force')){
      const prior=small?previous.miniCells:previous.decorCells;
      try{png=await readFile(file(n))}catch{}
      if(prior&&png&&createHash('sha256').update(png).digest('hex')===old[n].png)
        boxes=Object.fromEntries(block.map(({id})=>[id,prior[id].slice(0,4)]));
    }
    if(!boxes){
      const built=await page.evaluate(async({rows,side,gap,width})=>{
        const canvas=document.createElement('canvas');
        const entries=rows.map(([key,svg])=>{
          const [,w,h]=svg.match(/width="(\d+)" height="(\d+)"/),ratio=side/Math.max(+w,+h);
          return {key,svg,w:Math.round(w*ratio),h:Math.round(h*ratio)};
        }).sort((a,b)=>b.h-a.h||b.w-a.w);
        canvas.width=width;
        let x=gap,y=gap,line=0;
        const boxes={};
        for(const {key,w,h} of entries) {
          if(x+w+gap>canvas.width){y+=line+2*gap;x=gap;line=0}
          boxes[key]=[x,y,w,h];x+=w+2*gap;line=Math.max(h,line);
        }
        canvas.height=y+line+gap;
        const ctx=canvas.getContext('2d',{willReadFrequently:true});
        for(let base=0;base<entries.length;base+=12){
          await Promise.all(entries.slice(base,base+12).map(async({key,svg})=>{
            const img=new Image();
            img.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg);
            try{await img.decode()}catch{throw Error('Invalid decoration '+key)}
            ctx.drawImage(img,...boxes[key]);
            img.removeAttribute('src');
          }));
        }
        return {boxes,url:canvas.toDataURL('image/png')};
      },{rows:source,side,gap,width});
      png=Buffer.from(built.url.split(',')[1],'base64');
      await writeFile(file(n),png);
      boxes=built.boxes;
    }
    for(const {id} of block)(small?miniCells:cells)[id]=[...boxes[id],n];
    pages.push({w:png.readUInt32BE(16),h:png.readUInt32BE(20),hash:digest,png:createHash('sha256').update(png).digest('hex')});
    console.log('Page',n,block[0].id,'to',block.at(-1).id,Math.round(png.length/1024)+' KiB');
  }
  const header='// Generated from the decoration packs by scripts/build-decor-sheets.mjs.\n';
  await writeFile(new URL('../public/interiors/decor-sheets.mjs',import.meta.url),header+
    'export const pages='+JSON.stringify(pages,null,2)+';\nexport const decorCells={\n'+
    [cells,miniCells].map(table=>Object.entries(table).map(([k,box])=>'  '+JSON.stringify(k)+': '+JSON.stringify(box)+',').join('\n')).join('\n};\nexport const miniCells={\n')+'\n};\n');
  console.log(Object.keys(cells).length,'decorations in',pages.length,'pages');
}finally{await browser.close()}
