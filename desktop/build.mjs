import { build, transform } from 'esbuild';
import { Resvg } from '@resvg/resvg-js';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { verifyCloudflared } from '../lib/cloudflared-binary.mjs';
import { guestModule } from '../lib/guest-assets.mjs';

if (process.platform !== 'win32' || process.arch !== 'x64') throw Error('Run on Windows x64.');
const root = fileURLToPath(new URL('../',import.meta.url));
process.chdir(root);
const cache = resolve('.build-assets/desktop');
const sdk = join(cache,'webview');
const target = resolve('dist');
mkdirSync(target,{recursive:true});
const stage = mkdtempSync(join(target,'stage-'));
const out = join(stage,'Lorekeep');
const app = join(out,'app');
const text = path => readFileSync(path,'utf8');
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
function copy(from,to) {
  mkdirSync(dirname(to),{recursive:true});
  copyFileSync(from,to);
}
function copyTree(folder,allowed) {
  for (const entry of readdirSync(folder,{withFileTypes:true})) {
    if (entry.isSymbolicLink() || entry.name.startsWith('.')) throw Error('Unexpected path: '+entry.name);
    const path = join(folder,entry.name);
    if (entry.isDirectory()) copyTree(path,allowed);
    else if (!entry.isFile() || !allowed.test(entry.name)) throw Error('Unexpected file in package: '+path);
    else copy(path,join(app,path));
  }
}
// Explicitly allow runtime sources only. Never copy the project root or its data.
copyTree('lib',/\.mjs$/);
copyTree('public',/\.(mjs|css|html|woff2|png|svg|txt)$/);
for (const name of ['server.mjs','seed.mjs','desktop/host.mjs']) copy(name,join(app,name));
await verifyCloudflared();
copy('tools/cloudflared.exe',join(app,'tools/cloudflared.exe'));
const nodeSum='9a4eb5f1c29c6a2e93852ead46b999e284a6a5ca8bab4d4e241d587d025a52de';
const node = sha(readFileSync(process.execPath)) === nodeSum ? process.execPath : join(cache,'node.exe');
if (sha(readFileSync(node)) !== nodeSum) throw Error('Unexpected Node executable.');
copy(node,join(out,'runtime/node.exe'));
for (const license of ['node-LICENSE.txt','cloudflared-LICENSE.txt'])
  copy(join(cache,license),join(out,'notices',license));
copy(join(sdk,'LICENSE.txt'),join(out,'notices/WebView2-LICENSE.txt'));
copy('SRD.md',join(out,'notices/SRD.md'));
for (const file of ['Microsoft.Web.WebView2.Core.dll','Microsoft.Web.WebView2.WinForms.dll'])
  copy(join(sdk,'lib/net462',file),join(out,file));
copy(join(sdk,'runtimes/win-x64/native/WebView2Loader.dll'),join(out,'WebView2Loader.dll'));

// Keep the DM bundle separate from the guest server. The PDF reader retains its worker.
const shell = join(app,'shell'), dest = join(shell,'desktop');
const bundle = await build({entryPoints:['public/app.mjs'],bundle:true,format:'esm',splitting:true,
  target:'chrome120',outdir:dest, entryNames:'[name]-[hash]',chunkNames:'part-[hash]',
  minify:true,metafile:true,legalComments:'inline',outExtension:{'.js':'.mjs'},
  plugins:[{name:'pdf',setup(ctx){ctx.onResolve({filter:/pdf\.min\.mjs$/},()=>({path:'/vendor/pdf.min.mjs',external:true}));}}]});
const script = readdirSync(dest).find(n=>/^app-.*\.mjs$/.test(n));
let html = text('public/index.html');
const links = /<link rel="stylesheet" href="\/([^"]+)"\s*\/>/g;
const css = Array.from(html.matchAll(links),m=>text(join('public',m[1])).replace(
  /@import url\('\/(.+?)'\);/g,(_,name)=>text(join('public',name)))).join('\n');
const code = (await transform(css,{loader:'css',minify:true,target:'chrome120'})).code;
const style = 'style-'+sha(code).slice(0,16)+'.css';
writeFileSync(join(dest,style),code);
let first=true;
html=html.replace(links,()=>first?(first=false,'<link rel="stylesheet" href="/desktop/'+style+'">'):'')
  .replace('<body>','<body data-desktop>').replace('src="/app.mjs"','src="/desktop/'+script+'"');
writeFileSync(join(shell,'index.html'),html);
console.log('Compiled',Object.keys(bundle.metafile.inputs).length,'modules and',readdirSync(dest).length,'static files including lazy features.');

// The guest window loads trusted, installed UI at the table's origin. Only
// the approved data routes go over the network. The guest bundle mirrors
// substitutions made by the guest HTTP server even before authentication.
const guest = join(shell,'guest');
const playerBundle = await build({entryPoints:['public/guest.mjs'],bundle:true,format:'esm',splitting:true,
  target:'chrome120',outdir:guest,entryNames:'guest-[hash]',chunkNames:'part-[hash]',
  minify:true,metafile:true,legalComments:'inline',outExtension:{'.js':'.mjs'},
  plugins:[{name:'table',setup(ctx){
    ctx.onResolve({filter:/\.mjs$/},args=>{
      if (args.kind==='entry-point') return;
      const path='/'+relative(resolve('public'),resolve(args.resolveDir,args.path)).replaceAll('\\','/');
      if (path==='/app.mjs') return {path:'/desktop/'+script,external:true};
      if (path==='/vendor/pdf.min.mjs') return {path,external:true};
      const resource=guestModule(path);
      if (!resource) {
        if (args.kind==='dynamic-import') return {path:'/guest/unavailable.mjs',external:true};
        throw Error('Private reference imported by the guest client: '+path);
      }
      if (resource!==path) return {path:resolve('public',resource.slice(1))};
    });
  }}]});
const guestScript=readdirSync(guest).find(n=>/^guest-.*\.mjs$/.test(n));
if (!guestScript || !script) throw Error('Missing desktop client.');
first=true;
const guestHtml=text('public/join.html')
  .replace(links,()=>first?(first=false,'<link rel="stylesheet" href="/desktop/'+style+'">'):'')
  .replace('<body data-guest="welcome">','<body data-guest="welcome" data-table-app>')
  .replace('src="/guest.mjs"','src="/guest/'+guestScript+'"');
if (!guestHtml.includes('data-table-app') || !guestHtml.includes('/guest/'+guestScript))
  throw Error('Missing in-app guest entry point.');
writeFileSync(join(guest,'index.html'),guestHtml);
console.log('Compiled the isolated guest client from',Object.keys(playerBundle.metafile.inputs).length,'modules.');

// Resource conversion of the existing vector mark for Explorer, taskbar and Alt+Tab.
const sizes = [16,24,32,48,64,128,256];
const images = sizes.map(size=>new Resvg(text('public/mark.svg').replace('viewBox="0 0 64 68"','viewBox="-2 0 68 68"'),
  {fitTo:{mode:'width',value:size}}).render().asPng());
const ico = Buffer.alloc(6+16*sizes.length);
ico.writeUInt16LE(1,2);ico.writeUInt16LE(sizes.length,4);
let offset = ico.length;
images.forEach((bytes,i)=>{
  const p=6+i*16;
  ico[p]=ico[p+1]=sizes[i]%256;
  ico.writeUInt16LE(1,p+4);ico.writeUInt16LE(32,p+6);
  ico.writeUInt32LE(bytes.length,p+8);ico.writeUInt32LE(offset,p+12);
  offset+=bytes.length;
});
const icon = join(stage,'Lorekeep.ico');
writeFileSync(icon,Buffer.concat([ico,...images]));
const compiler=join(process.env.WINDIR,'Microsoft.NET/Framework64/v4.0.30319/csc.exe');
const helper=join(stage,'Lorekeep.Apply.exe');
const common=['/nologo','/target:winexe','/codepage:65001','/optimize+','/platform:x64',
  '/resource:'+resolve('desktop/update-key.xml')+',Lorekeep.UpdateKey'];
execFileSync(compiler,[...common,'/out:'+helper,resolve('desktop/UpdatePackage.cs'),resolve('desktop/ApplyUpdate.cs')],{stdio:'inherit',windowsHide:true});
execFileSync(compiler,[...common,
  '/resource:'+helper+',Lorekeep.Installer','/r:System.Net.Http.dll','/r:System.Runtime.Serialization.dll',
  '/r:System.Security.dll','/r:System.Web.Extensions.dll',
  '/win32icon:'+icon,'/win32manifest:'+resolve('desktop/Lorekeep.manifest'),'/out:'+join(out,'Lorekeep.exe'),
  '/r:System.Windows.Forms.dll','/r:System.Drawing.dll','/r:System.dll','/r:System.Core.dll',
  '/r:'+join(out,'Microsoft.Web.WebView2.Core.dll'),'/r:'+join(out,'Microsoft.Web.WebView2.WinForms.dll'),
  resolve('desktop/UpdatePackage.cs'),resolve('desktop/Updates.cs'),resolve('desktop/GitHubUpdates.cs'),
  resolve('desktop/TableWindow.cs'),resolve('desktop/Lorekeep.cs')],{stdio:'inherit',windowsHide:true});
writeFileSync(join(target,'latest.txt'),relative(target,stage));
console.log(out);
