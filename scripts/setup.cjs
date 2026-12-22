'use strict';
const fs=require('node:fs');
const path=require('node:path');
const {root,directory,roles,systemRoles}=require('../src/catalog.cjs');
const {digest}=require('./build.cjs');
function windowText(file,bom=false){
 const source=fs.readFileSync(path.join(root,'windows',file),'utf8').replace(/^\uFEFF/,'');
 return Buffer.from((bom?'\uFEFF':'')+source.replace(/\r?\n/g,'\r\n'),'utf8');
}
function checkedFiles(item,w){
 const folder=directory(item,w),raw=fs.readFileSync(path.join(folder,'manifest.json'));
 const meta=JSON.parse(raw);
 if(meta.id!==item.id||meta.width!==w||meta.number!==item.slot||meta.name!==item.name||
    Object.keys(meta.roles).length!==roles.length)throw Error('Unexpected theme: '+folder);
 const files=new Map([['manifest.json',raw]]);
 for(const r of roles){
  const spec=meta.roles[r];
  if(spec.system!==systemRoles.includes(r)||spec.frames!==120||spec.jiffies!==1)throw Error('Invalid role: '+r);
  for(const [file,hash] of [[r+'.ani',spec.sha256],['Static/'+r+'.cur',spec.curSha256]]){
   const data=fs.readFileSync(path.join(folder,file));
   if(digest(data)!==hash)throw Error('Corrupt file: '+path.join(folder,file));
   files.set(file,data);
  }
 }
 return files;
}
function indexFor(items,sizes,layout='collection',multiHash){
 if(!items.length||!sizes.length||(layout==='single'&&items.length!==1))throw Error('Invalid selection');
 const themes=items.map(t=>{
  const hashes=Object.fromEntries(sizes.map(w=>[w,digest(fs.readFileSync(path.join(directory(t,w),'manifest.json')))]));
  return {id:t.id,number:t.slot,name:t.name,hashes,multiHash};
 });
 return {schema:1,layout,sizes,defaultSize:sizes.includes(48)?48:sizes[0],multi:!!multiHash,themes};
}
function setupFiles(index){
 const files=new Map([
  ['Setup/Apply.ps1',windowText('Apply.ps1',true)],
  ['Setup/Catalog.json',Buffer.from(JSON.stringify(index,null,2)+'\n')]
 ]);
 if(index.layout==='collection'){
  files.set('Apply-or-Restore.cmd',windowText('Apply-or-Restore.cmd'));
  files.set('Guide.txt',windowText('Guide.txt',true));
  files.set('LICENSE',fs.readFileSync(path.join(root,'LICENSE')));
 }
 return files;
}
function writeTree(dest,files){
 for(const [relative,data] of files){
  const file=path.join(dest,relative);
  fs.mkdirSync(path.dirname(file),{recursive:true});
  fs.writeFileSync(file,data);
 }
}
module.exports={windowText,checkedFiles,indexFor,setupFiles,writeTree};
