// Local hooks on the signing PC only. Changing a campaign, building a ZIP or
// checking out a branch must never publish a release.
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { assertPublicRepositories } from './publish.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const origin = 'https://github.com/Lukeice12/Lorekeep.git';
const versions = ['desktop/package.json','desktop/package-lock.json','desktop/Lorekeep.cs',
  'desktop/Lorekeep.manifest','desktop/RELEASE.md'];
const gitPath = 'C:\\Program Files\\Git\\cmd\\git.exe';
const read = file => readFileSync(join(root,file),'utf8');
const env = { ...process.env, GIT_TERMINAL_PROMPT:'0', GCM_INTERACTIVE:'0' };
function check(ok,message) { if (!ok) throw Error(message); }
function git(...args) {
  return execFileSync(gitPath,args,{cwd:root,env,encoding:'utf8',windowsHide:true,maxBuffer:16*1024*1024}).trim();
}
function run(file,...args) {
  execFileSync(file,args,{cwd:root,env,windowsHide:true,stdio:'inherit'});
}
function node(...args) { run(process.execPath,...args); }
function names(...args) { return git(...args).split('\0').filter(Boolean); }

export function appChange(files) {
  return files.some(f=>/^(?:lib\/|public\/|server\.mjs$|seed\.mjs$|desktop\/(?:[^/]+\.(?:cs|manifest)|update-key\.xml|host\.mjs|package(?:-lock)?\.json|package\.mjs|build\.mjs|prepare\.ps1)$)/.test(f));
}
export function releaseVersion(previous, proposed) {
  const valid = value => {
    const parts = value.split('.').map(Number);
    return parts.length===3 && parts.join('.')===value &&
      parts.every((n,i)=>Number.isInteger(n) && n>=0 && n<=[255,255,65535][i]);
  };
  check(valid(previous) && valid(proposed),'Invalid three-part MSI version.');
  const old=previous.split('.').map(Number), next=proposed.split('.').map(Number);
  if(previous===proposed) {
    if(++next[2]>65535) { next[2]=0; if(++next[1]>255){ next[1]=0; next[0]++; } }
  }
  const difference=next.findIndex((n,i)=>n!==old[i]);
  check(valid(next.join('.')) && difference>=0 && next[difference]>old[difference],
    'The release version must increase.');
  return next.join('.');
}
function assertOrigin() {
  check(git('remote','get-url','--push','--all','origin')===origin &&
    git('remote','get-url','origin')===origin,'Unexpected origin. No automatic push.');
}
function checkPaths(paths) {
  for (const file of paths) {
    check(!/(^|\/)(?:data|\.env[^/]*|node_modules|\.codex|\.test-output|\.build-assets|dist)(\/|$)|\.(?:sqlite.*|key|pem|pfx|dpapi|exe|msi|zip)$/i.test(file),
      'Private/generated path in release. Review staged files.');
    check(/^(?:(?:desktop|lib|public|tests|scripts)\/|[A-Za-z0-9._ -]+$)/.test(file) &&
      (file.includes('/') || /\.(?:mjs|cmd|md|json)$|^\.git(?:attributes|ignore)$/.test(file)) && file!=='AGENTS.md',
      'Unexpected path in release. Review staged files.');
  }
}
function prepare() {
  if(!appChange(names('diff','--cached','--name-only','-z','HEAD'))) return;
  check(!git('diff','--name-only','--',...versions),'Finish or stage edits to the version files before committing.');
  const previous = JSON.parse(git('show','HEAD:desktop/package.json')).version;
  const target = releaseVersion(previous,JSON.parse(read(versions[0])).version);
  const updated=versions.map((file,i)=>{
    const text=read(file);
    const result=i<2 ? text.replace(/("name": "lorekeep-windows",\s*"version": ")([^"]+)"/g,
        (match,prefix,value)=>value===previous ? prefix+target+'"' : match)
      : i===4 ? text.replaceAll('Lorekeep-'+previous+'-win-x64','Lorekeep-'+target+'-win-x64')
      : text.replaceAll('"'+previous+'.0"','"'+target+'.0"');
    const ok=i<2 ? JSON.parse(result).version===target && (i===0||JSON.parse(result).packages[''].version===target)
      : i===4 ? ['zip','msi'].every(ext=>result.includes('Lorekeep-'+target+'-win-x64.'+ext))
      : result.includes('"'+target+'.0"');
    check(ok,'Update the release version in '+file);
    return result;
  });
  versions.forEach((file,i)=>{ if(read(file)!==updated[i]) writeFileSync(join(root,file),updated[i]); });
  git('add','--',...versions);
  console.log('Prepared Lorekeep '+target+' for Windows.');
}
function install() {
  const hooks = resolve(root,git('rev-parse','--git-path','hooks'));
  check(hooks===resolve(root,'.git','hooks'),'Refusing to replace a custom hooks directory.');
  const commands = { 'pre-commit':'prepare','post-commit':'after-commit' };
  const quote = value => "'"+value.replaceAll('\\','/').replaceAll("'", "'\\''")+"'";
  const lines = ['#!/bin/sh','# Lorekeep local release v1',
    'test "$LOREKEEP_SKIP_RELEASE" != 1 || exit 0',
    'test -f desktop/ship.mjs || exit 0'];
  if (process.env.NODE_PATH) lines.push('export NODE_PATH='+quote(process.env.NODE_PATH));
  for (const file of Object.keys(commands)) {
    const path=join(hooks,file);
    check(!existsSync(path)||readFileSync(path,'utf8').startsWith('#!/bin/sh\n# Lorekeep local release v1\n'),
      'Existing Git hook at '+path+'. Left it untouched.');
  }
  mkdirSync(hooks,{recursive:true});
  for (const [file,action] of Object.entries(commands))
    writeFileSync(join(hooks,file),[...lines,'exec '+quote(process.execPath)+' desktop/ship.mjs '+action,''].join('\n'),{mode:0o755});
  console.log('Enabled Lorekeep releases on this checkout of main.');
}
async function ship(retry) {
  const files=names('diff','--name-only','-z','HEAD^','HEAD');
  if (!retry && !appChange(files)) return;
  const commit=git('rev-parse','HEAD');
  const current=JSON.parse(read(versions[0])).version;
  check(current===releaseVersion(JSON.parse(git('show','HEAD^:desktop/package.json')).version,current),
    'No new release version in this commit.');
  checkPaths(names('ls-files','-z'));
  const ready=()=>{
    check(git('rev-parse','HEAD')===commit && !git('status','--porcelain','--untracked-files=no') &&
      !git('ls-files','--others','--','public','lib'),'Release files changed. Finish the edits and retry.');
    assertOrigin();
  };
  ready();
  // WiX generates a different product ID on each build. Resume an interrupted
  // upload with the exact same verified artifacts, never a rebuilt namesake.
  const stamp=join(root,'dist','verified-commit');
  if (!retry || !existsSync(stamp) || readFileSync(stamp,'utf8')!==commit) {
    console.log('Testing Lorekeep '+current+' before publishing.');
    node('--test','tests/*.test.mjs');
    for (const test of ['browser','dice-browser','dice-physics-browser','beyond-browser','hero-browser','hero-custom-browser','inspect-browser','creator-browser']) node('tests/'+test+'.mjs');
    ready();
    node('desktop/build.mjs');
    node('desktop/package.mjs');
    ready();
    run(join(process.env.WINDIR,'System32/WindowsPowerShell/v1.0/powershell.exe'),'-NoProfile','-NonInteractive',
      '-ExecutionPolicy','Bypass','-File','desktop/sign-release.ps1');
  }
  node('desktop/publish.mjs','--verify-only');
  ready();
  writeFileSync(stamp,commit);
  await assertPublicRepositories();
  git('push','origin',commit+':refs/heads/main');
  node('desktop/publish.mjs',...(retry?['--resume']:[]));
  const receipt={commit,version:current,
    release:'https://github.com/Lukeice12/Lorekeep/releases/tag/v'+current,
    downloads:'https://github.com/Lukeice12/Lorekeep-Downloads/releases/tag/v'+current,
    installer:'https://github.com/Lukeice12/Lorekeep-Downloads/releases/latest/download/Lorekeep-Setup-x64.msi'};
  writeFileSync(join(root,'dist','published.json'),JSON.stringify(receipt,null,2)+'\n');
}
async function main(mode) {
  check(process.platform==='win32' && ['prepare','after-commit','retry','install'].includes(mode),'Use the Windows release checkout.');
  if (git('branch','--show-current')!=='main' || process.env.LOREKEEP_SKIP_RELEASE==='1') return;
  if(mode==='install') {assertOrigin(); return install();}
  if(mode==='prepare') return prepare();
  await ship(mode==='retry');
}
if (import.meta.main) main(process.argv[2]).catch(error=>{
  console.error('Lorekeep release stopped. '+error.message);
  if(process.argv[2]!=='prepare') console.error('Review the error, then retry with node desktop/ship.mjs retry.');
  process.exitCode=1;
});
