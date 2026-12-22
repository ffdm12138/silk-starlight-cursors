'use strict';
// Optional local collection. Never included by the release packager.
const fs=require('node:fs'),path=require('node:path');
const {parseArgs}=require('node:util');
const {catalog,roles,sizes,dataDir,directory}=require('../src/catalog.cjs');
const {ani,cur}=require('../src/encoder.cjs');
const {readani}=require('../src/formats.cjs');
const {digest}=require('./build.cjs');
const {extraPalettes}=require('../src/extra-catalog.cjs');
const {styleSheet,checkedExtras}=require('./extras.cjs');
const {checkedFiles,indexFor,setupFiles,writeTree,windowText}=require('./setup.cjs');
function file(dir,rel){
 const dst=path.join(dir,rel);
 if(fs.existsSync(dst)){
  const st=fs.lstatSync(dst);
  if(!st.isFile()||st.isSymbolicLink()||st.nlink!==1||fs.realpathSync(dst)!==dst)throw Error('Not a regular file: '+dst);
 }
 return dst;
}
// M is the older multi-image ANI. Rebuild a changed state from the
// same native frames, keeping the original resolution order and timing.
function multiRole(item,role,widths){
 if(!widths.length||widths[0]!==48||widths.some(w=>!sizes.includes(w)))throw Error('Unknown legacy sizes');
 const hotspots={};
 const layers=widths.map(w=>{
  const dir=directory(item,w);
  const meta=JSON.parse(fs.readFileSync(path.join(dir,'manifest.json')));
  const spec=meta.roles[role],file=fs.readFileSync(path.join(dir,role+'.ani'));
  if(digest(file)!==spec.sha256)throw Error('Invalid native file: '+role);
  const seq=readani(file);
  if(seq.n!==120||seq.steps!==120||seq.speed!==1||seq.frames.some(f=>
    f.w!==w||f.h!==w||f.x!==spec.hotspot[0]||f.y!==spec.hotspot[1]))throw Error('Unexpected native frame: '+role);
  hotspots[w]=spec.hotspot;
  return seq.frames;
 });
 const frames=layers[0].map((_,i)=>cur(layers.map(series=>series[i])));
 return {data:ani(frames,1),hotspots};
}
function main(){
 const {values}=parseArgs({options:{update:{type:'string'}}});
 const root=values.update?fs.realpathSync(path.resolve(values.update)):path.join(dataDir(true),'collection');
 const studio=path.join(dataDir(true),'studio');
 const backup=path.join(dataDir(true),'backup',new Date().toISOString().replace(/[:.]/g,'-'));
 if(path.relative(dataDir(),root).split(path.sep)[0]!=='..')throw Error('Choose a private destination outside dist');
 const input=fs.readdirSync(studio);
 const plan=catalog.map(t=>{
  const preview=t.folder+'.html';
  if(!input.includes(preview))throw Error('Build the local preview first');
  let dest=t.slot+' '+t.name;
  if(values.update){
   const matches=fs.readdirSync(root).filter(n=>n.startsWith(dest));
   if(matches.length!==1)throw Error('Expected one existing folder for '+t.slot);
   dest=matches[0];
  }
  const dir=path.join(root,dest,'Cursors'),legacy=file(dir,'Setup/Cursor-Manifest.json');
  let old;
  if(values.update&&!fs.existsSync(legacy))throw Error('Missing original theme manifest: '+dest);
  if(fs.existsSync(legacy)){
   const meta=JSON.parse(fs.readFileSync(legacy,'utf8').replace(/^\uFEFF/,''));
   if(!meta[t.id]||Object.keys(meta).length!==1)throw Error('Unexpected original theme');
   for(const r of roles){
    const spec=meta[t.id].roles[r];
    for(const [name,sha] of [[r+'.ani',spec.sha256],['48px/'+r+'.ani',spec.desktopSha256],['Static/'+r+'.cur',spec.curSha256]]){
     if(digest(fs.readFileSync(file(dir,name)))!==sha)throw Error('Locally modified file: '+name);
    }
   }
   old=meta;
  }
  return {t,dir,dest,old,preview};
 });
 if(!input.includes('Preview.html'))throw Error('Missing full preview');
 // Save a copy of each file to be replaced in an explicit update.
 function write(relative,data){
  const out=file(root,relative);
  if(fs.existsSync(out)){
   if(fs.readFileSync(out).equals(data))return;
   if(values.update){
    const save=path.join(backup,relative);
    fs.mkdirSync(path.dirname(save),{recursive:true});
    fs.copyFileSync(out,save,fs.constants.COPYFILE_EXCL);
   }
  }
  writeTree(root,new Map([[relative,data]]));
 }
 for(const {t,dest,old,preview} of plan){
  const writeCursor=(name,bytes)=>write(path.join(dest,'Cursors',name),bytes);
  const changes=new Set();
  for(const w of sizes){
   const files=checkedFiles(t,w);
   const meta=JSON.parse(files.get('manifest.json'));
   const prior=path.join(root,dest,'Cursors',w+'px','manifest.json');
   if(old&&old[t.id].sizes.includes(w)&&fs.existsSync(prior)){
    const manifest=JSON.parse(fs.readFileSync(prior));
    for(const r of roles)if(manifest.roles[r].sha256!==meta.roles[r].sha256)changes.add(r);
   }
   for(const [name,bytes] of files)writeCursor(w+'px/'+name,bytes);
   if(w===48&&old){
    for(const r of roles){
     const spec=old[t.id].roles[r];
     if(spec.desktopSha256!==meta.roles[r].sha256)changes.add(r);
     spec.desktopSha256=meta.roles[r].sha256;
     spec.curSha256=meta.roles[r].curSha256;
     writeCursor('Static/'+r+'.cur',files.get('Static/'+r+'.cur'));
    }
   }
  }
  for(const role of changes){
   const {data,hotspots}=multiRole(t,role,old[t.id].sizes);
   const native=JSON.parse(fs.readFileSync(path.join(directory(t,48),'manifest.json'))).roles[role];
   Object.assign(old[t.id].roles[role],{hotspots,hotspot:native.hotspot,symmetry:native.symmetry,sha256:digest(data)});
   writeCursor(role+'.ani',data);
  }
  const multi=old?Buffer.from(JSON.stringify(old,null,2)+'\n'):null;
  if(multi)writeCursor('Setup/Cursor-Manifest.json',multi);
  const index=indexFor([t],sizes,'single',multi?digest(multi):undefined);
  for(const [name,bytes] of setupFiles(index))writeCursor(name,bytes);
  const launcher=windowText('Apply-or-Restore.cmd').toString().replace('.\\Setup\\','.\\Cursors\\Setup\\');
  if(!values.update)write(path.join(dest,'应用或恢复.cmd'),Buffer.from(launcher));
  write(path.join(dest,'动态预览.html'),fs.readFileSync(path.join(studio,preview)));
  console.log('OK',t.folder,sizes.join('/'));
 }
 write('扩展指针/README.md',fs.readFileSync(path.join(__dirname,'..','docs','EXTRAS.md')));
 for(const w of sizes){
  for(const pal of extraPalettes)for(const [name,bytes] of checkedExtras(pal,w)){
   write(path.join('扩展指针',pal.id,w+'px',name),bytes);
  }
  for(const {t,dest} of plan){
   const base='../'+encodeURIComponent(dest)+'/Cursors';
   write('扩展指针/'+t.folder+'-'+w+'px.css',styleSheet(t,w,base));
  }
 }
 write('00 全套预览.html',fs.readFileSync(path.join(studio,'Preview.html')));
}
if(require.main===module)main();
module.exports={multiRole};
