'use strict';
// Optional local collection. Never included by the release packager.
const fs=require('node:fs'),path=require('node:path');
const {parseArgs}=require('node:util');
const {catalog,roles,sizes,dataDir}=require('../src/catalog.cjs');
const {digest}=require('./build.cjs');
const {checkedFiles,indexFor,setupFiles,writeTree,windowText}=require('./setup.cjs');
function file(dir,rel){
 const dst=path.join(dir,rel);
 if(fs.existsSync(dst)){
  const st=fs.lstatSync(dst);
  if(!st.isFile()||st.isSymbolicLink()||st.nlink!==1||fs.realpathSync(dst)!==dst)throw Error('Not a regular file: '+dst);
 }
 return dst;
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
 // Keep the original multi-image animation and its manifest for M.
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
  for(const w of sizes){
   const files=checkedFiles(t,w);
   const meta=JSON.parse(files.get('manifest.json'));
   for(const [name,bytes] of files)writeCursor(w+'px/'+name,bytes);
   if(w===48&&old){
    for(const r of roles){
     const spec=old[t.id].roles[r];
     spec.desktopSha256=meta.roles[r].sha256;
     spec.curSha256=meta.roles[r].curSha256;
     writeCursor('Static/'+r+'.cur',files.get('Static/'+r+'.cur'));
    }
   }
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
 write('00 全套预览.html',fs.readFileSync(path.join(studio,'Preview.html')));
}
if(require.main===module)main();
