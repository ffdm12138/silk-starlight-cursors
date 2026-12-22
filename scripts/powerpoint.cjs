'use strict';
// The Office adapter is optional and independent of the seven Windows theme ZIPs.
const fs=require('node:fs'),path=require('node:path'),JSZip=require('jszip');
const {Readable}=require('node:stream');
const {pipeline}=require('node:stream/promises');
const {root,roles,sizes,dataDir}=require('../src/catalog.cjs');
const {extraRoles,extraPalettes}=require('../src/extra-catalog.cjs');
const {checkedExtras}=require('./extras.cjs');
const {windowText,writeTree}=require('./setup.cjs');
const {produce,digest}=require('./build.cjs');
const {vector}=require('./svg.cjs');
const {Painter}=require('../src/collection.cjs');
const {pptLabels}=require('../src/powerpoint-tools.cjs');

const modules=['PPINTL.DLL','OART.DLL','MSORES.DLL','MSO99LRES.DLL','RICHED20.DLL'];
const source=['AddIn.cs','Cursors.cs','Native.cs'];
const stamp=new Date('2000-01-01T00:00:00Z');
function parseMap(text){
 const rows=new Map();
 for(const line of text.split(/\r?\n/)){
  if(!line.trim()||line.startsWith('#'))continue;
  const [module,role,...ids]=line.trim().split(/\s+/);
  if(!modules.includes(module)||(!roles.includes(role)&&!extraRoles.includes(role)&&!pptLabels.has(role))||!ids.length)
   throw Error('Unknown Office mapping '+line);
  for(const id of ids){
   const key=module+':'+id;
   if(!/^[1-9][0-9]{1,4}$/.test(id)||+id>65535||rows.has(key))throw Error('Invalid resource '+key);
   rows.set(key,role);
  }
 }
 return rows;
}
const officeFolder=(p,w)=>path.join(dataDir(),'PowerPointTools',p.id,w+'px');
async function buildTools(){
 for(const w of sizes)for(const p of extraPalettes){
  const painter=new Painter({},w),dir=officeFolder(p,w);
  const meta={palette:p.id,width:w,roles:{}};
  fs.mkdirSync(path.join(dir,'Static'),{recursive:true});
  for(const [role,label] of pptLabels){
   try{
    const {animated,still,spec}=produce(painter,{id:p.theme},role);
    fs.writeFileSync(path.join(dir,role+'.ani'),animated);
    fs.writeFileSync(path.join(dir,'Static',role+'.cur'),still);
    meta.roles[role]={...spec,label};
    await new Promise(setImmediate);
   }catch(err){throw Error([p.id,w,role,err.message].join(' / '),{cause:err})}
  }
  fs.writeFileSync(path.join(dir,'manifest.json'),JSON.stringify(meta,null,2)+'\n');
  console.log('PowerPoint',p.id,w+'px',pptLabels.size,'vector tools');
 }
}
function* allTools(p,w){
 yield* checkedExtras(p,w,true);
 const dir=officeFolder(p,w),meta=JSON.parse(fs.readFileSync(path.join(dir,'manifest.json')));
 if(meta.palette!==p.id||meta.width!==w)throw Error('Wrong PowerPoint palette');
 for(const [role,label] of pptLabels){
  const spec=meta.roles[role];
  if(spec.label!==label||spec.frames!==120||spec.system!==false)throw Error('Bad PowerPoint role '+role);
  for(const [name,hash] of [[role+'.ani',spec.sha256],['Static/'+role+'.cur',spec.curSha256]]){
   yield [name,()=>{
    const bytes=fs.readFileSync(path.join(dir,name));
    if(digest(bytes)!==hash)throw Error('Corrupt PowerPoint tool '+name);
    return bytes;
   }];
  }
 }
}
async function assets(target){
 const map=windowText('powerpoint/Map.txt'),records=parseMap(map.toString());
 const tools=new Set([...records.values()].filter(role=>!roles.includes(role)));
 const zip=new JSZip(),opts={date:stamp,createFolders:false};
 const index=[];
 if(extraPalettes.map(p=>p.id+'-'+p.theme).join()!=='Jade-Firefly-Pure,Rose-Cyrene-Pure,Frost-Frost-Pure')
  throw Error('Only the three public palettes can be packaged');
 for(const p of extraPalettes)for(const w of sizes){
  for(const [name,read] of allTools(p,w)){
   if(name==='manifest.json')continue;
   const file=path.posix.basename(name);
   if(!tools.has(file.split('.')[0]))continue;
   const key=p.id+'/'+w+'/'+file;
   // The .NET loader checks this entry and its hotspot before calling User32.
   const data=Readable.from((function*(){const b=read();index.push(key+' '+digest(b));yield b})(),{objectMode:false});
   zip.file(key,data,opts);
  }
 }
 const count=2*tools.size*extraPalettes.length*sizes.length;
 if(Object.keys(zip.files).length!==count)throw Error('Incomplete Office cursor library');
 zip.file('Map.txt',map,opts);
 zip.file('Index.txt',Readable.from((function*(){
  if(index.length!==count)throw Error('Incomplete Office file list');
  yield Buffer.from(index.join('\n')+'\n');
 })(),{objectMode:false}),opts);
 fs.mkdirSync(path.dirname(target),{recursive:true});
 await pipeline(zip.generateNodeStream({compression:'DEFLATE',compressionOptions:{level:6}}),fs.createWriteStream(target));
 console.log('PowerPoint:',records.size,'resources,',tools.size,'extra tools,',count,'cursor files');
}
function setup(archive){
 const entries=new Map([['PowerPoint.cmd',windowText('PowerPoint.cmd')],
  ['PowerPoint/Setup.ps1',windowText('powerpoint/Setup.ps1',true)],
  ['PowerPoint/Tools.zip',archive],
  ['PowerPoint/Tools.sha256',Buffer.from(digest(archive)+'\r\n')],
  ['LICENSE',fs.readFileSync(path.join(root,'LICENSE'))],
  ['PowerPoint.md',fs.readFileSync(path.join(root,'docs','POWERPOINT.md'))]]);
 for(const file of source)entries.set('PowerPoint/'+file,windowText('powerpoint/'+file));
 for(const p of extraPalettes)for(const role of pptLabels.keys())
  entries.set('Vector/'+p.id+'/'+role+'.svg',Buffer.from(vector(p.theme,role)));
 return entries;
}
async function powerpointFiles(){
 await buildTools();
 const target=path.join(dataDir(),'PowerPoint','Tools.zip');
 await assets(target);
 const entries=setup(fs.readFileSync(target));
 writeTree(dataDir(),entries);
 return entries;
}
if(require.main===module)powerpointFiles().catch(e=>{console.error(e);process.exitCode=1});
module.exports={parseMap,buildTools,assets,setup,powerpointFiles};
