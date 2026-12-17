import { createHash, randomUUID } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { readFileSync, readdirSync, writeFileSync, statSync } from 'node:fs';
import { basename, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createReadStream } from 'node:fs';

process.chdir(fileURLToPath(new URL('../',import.meta.url)));
const version=JSON.parse(readFileSync('desktop/package.json','utf8')).version;
const selected=readFileSync('dist/latest.txt','utf8').trim();
if (!/^stage-[\w-]+$/.test(selected)) throw Error('Run the build first.');
const stage=resolve('dist',selected), app=join(stage,'Lorekeep');
const wix=resolve('.build-assets/desktop/wix/tools');
const output=resolve('dist','Lorekeep-'+version+'-win-x64');
const id=s=>'K'+createHash('sha256').update(s).digest('hex').slice(0,30);
// A component identity must be stable across upgrades and unique to this
// per-user install location. A file with an HKCU key path needs an explicit GUID.
function componentId(key) {
  const bytes=createHash('sha256').update('Lorekeep/Windows/x64/'+key).digest('hex');
  return [bytes.slice(0,8),bytes.slice(8,12),'8'+bytes.slice(13,16),'a'+bytes.slice(17,20),bytes.slice(20,32)].join('-');
}
const source=join(stage,'package.wxs');
function xml(s) { return s.replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;'); }
function directory(dir){
  return readdirSync(dir,{withFileTypes:true}).map(entry=>{
    const path=join(dir,entry.name), key=id(relative(app,path)), title=xml(entry.name);
    if(entry.isSymbolicLink() || /^(data|\.env.*|\.codex|.*\.sqlite.*|node_modules)$/i.test(entry.name))throw Error('Unexpected packaged file '+path);
    if(entry.isDirectory())return `<Directory Id="D${key}" Name="${title}">${directory(path)}</Directory>`;
    return `<Component Id="C${key}" Guid="${componentId(key)}" Win64="yes">
      <File Id="F${key}" Source="${xml(path)}" Name="${title}" />
      <RegistryValue Root="HKCU" Key="Software\\Lorekeep\\Files" Name="${key}" Type="integer" Value="1" KeyPath="yes"/>
    </Component>`;
  }).join('\n');
}
const tree=directory(app);
const folders=['Programs',...Array.from(tree.matchAll(/<Directory Id="(D\w+)"/g),m=>m[1])];
writeFileSync(source,`<?xml version="1.0" encoding="UTF-8"?>
<Wix xmlns="http://schemas.microsoft.com/wix/2006/wi">
  <Product Id="*" Name="Lorekeep" Manufacturer="Lorekeep" Language="1033" Version="${version}" UpgradeCode="F180B05F-2AF5-481E-A2B5-7BFC6FAFA8C2">
    <Package InstallerVersion="500" Compressed="yes" InstallScope="perUser" Platform="x64" />
    <MajorUpgrade Schedule="afterInstallInitialize" DowngradeErrorMessage="A newer version of Lorekeep is already installed." />
    <MediaTemplate EmbedCab="yes" CompressionLevel="medium"/>
    <Icon Id="Lorekeep.exe" SourceFile="${xml(join(stage,'Lorekeep.ico'))}" />
    <Property Id="ARPPRODUCTICON" Value="Lorekeep.exe"/>
    <Directory Id="TARGETDIR" Name="SourceDir">
      <Directory Id="LocalAppDataFolder"><Directory Id="Programs" Name="Programs">
        <Directory Id="INSTALLFOLDER" Name="Lorekeep">
          ${tree}
          <Component Id="DesktopLink" Guid="81E4D7B3-2E1E-49DA-B9D2-527B2CAFA607" Win64="yes">
            <Shortcut Id="LaunchLorekeepDesktop" Directory="DesktopFolder" Name="Lorekeep" Description="Open Lorekeep" Target="[INSTALLFOLDER]Lorekeep.exe" WorkingDirectory="INSTALLFOLDER" Icon="Lorekeep.exe" />
            <RegistryValue Root="HKCU" Key="Software\\Lorekeep" Name="DesktopShortcut" Type="integer" Value="1" KeyPath="yes"/>
          </Component>
          <Component Id="StartLink" Guid="4E60916F-139E-4102-91BB-EF1B52C82B26" Win64="yes">
            <Shortcut Id="LaunchLorekeep" Directory="ProgramMenuFolder" Name="Lorekeep" Target="[INSTALLFOLDER]Lorekeep.exe" WorkingDirectory="INSTALLFOLDER" Icon="Lorekeep.exe" />
            <RegistryValue Root="HKCU" Key="Software\\Lorekeep" Name="Installed" Type="string" Value="${version}" KeyPath="yes"/>
            <RemoveFolder Id="RemoveApplicationFolder" On="uninstall"/>
            ${folders.map(d=>'<RemoveFolder Id="Remove'+d+'" Directory="'+d+'" On="uninstall"/>').join('\n')}
          </Component>
        </Directory>
      </Directory></Directory>
      <Directory Id="ProgramMenuFolder" />
      <Directory Id="DesktopFolder" />
    </Directory>
    <Feature Id="Application" Title="Lorekeep" Level="1"><ComponentRef Id="StartLink"/>
      <ComponentRef Id="DesktopLink"/>
      ${[...tree.matchAll(/<Component Id="(C\w+)"/g)].map(m=>'<ComponentRef Id="'+m[1]+'"/>').join('\n')}
    </Feature>
  </Product>
</Wix>`);
const run=(exe,args,opts={})=>execFileSync(exe,args,{stdio:'inherit',windowsHide:true,...opts});
const obj=join(stage,'package.wixobj');
run(join(wix,'candle.exe'),['-nologo','-arch','x64','-out',obj,source]);
// ICE91 warns about per-user paths in packages that support a machine install.
// The only supported installation context here is per-user.
run(join(wix,'light.exe'),['-nologo','-spdb','-sice:ICE91','-out',output+'.msi',obj]);
const archive=join(stage,randomUUID()+'.zip');
run('powershell.exe',['-NoProfile','-NonInteractive','-Command',
  'Add-Type -AssemblyName System.IO.Compression.FileSystem; [System.IO.Compression.ZipFile]::CreateFromDirectory($env:LOREKEEP_PAYLOAD,$env:LOREKEEP_ZIP,[System.IO.Compression.CompressionLevel]::Optimal,$true)'],
  {env:{...process.env,LOREKEEP_PAYLOAD:app,LOREKEEP_ZIP:archive}});
const {copyFileSync}=await import('node:fs');
copyFileSync(archive,output+'.zip');
let checks='';
for(const file of [output+'.msi',output+'.zip']){
  const hash=createHash('sha256');
  for await (const chunk of createReadStream(file))hash.update(chunk);
  checks+=hash.digest('hex')+'  '+basename(file)+'\n';
  console.log(file,statSync(file).size);
}
writeFileSync('dist/Lorekeep-'+version+'-SHA256.txt',checks);
console.log(checks);
