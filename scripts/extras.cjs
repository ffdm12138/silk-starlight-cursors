'use strict';
// Extras are shared by colour family, independent of character artwork.
const fs=require('node:fs'),path=require('node:path');
const {parseArgs}=require('node:util');
const {Painter}=require('../src/collection.cjs');
const {dataDir,dimensions,publicThemes,directory,roles}=require('../src/catalog.cjs');
const {extras,extraRoles,extraPalettes,paletteFor,cssRoles}=require('../src/extra-catalog.cjs');
const {produce,digest}=require('./build.cjs');
const extraPath=(pal,w)=>path.join(dataDir(),'Extras',pal.id,w+'px');
const {setImmediate:yieldToCanvas}=require('node:timers/promises');
async function build(pal,w){
 const start=Date.now(),out=extraPath(pal,w),p=new Painter({},w);
 const meta={id:pal.id,name:pal.name,width:w,roles:{}};
 if(!publicThemes.some(item=>item.id===pal.theme&&!item.portrait))throw Error('Expected a public palette');
 fs.mkdirSync(path.join(out,'Static'),{recursive:true});
 const failed=[];
 for(const {id,group} of extras){
  try{
   const {animated,still,spec}=produce(p,{id:pal.theme},id);
   fs.writeFileSync(path.join(out,id+'.ani'),animated);
   fs.writeFileSync(path.join(out,'Static',id+'.cur'),still);
   meta.roles[id]={group,...spec};
   // Allow native pixel buffers to be released before the next 120 frames.
   await yieldToCanvas();
  }catch(e){
   const reason=[pal.id,w,id,e.message].join(' / ');
   failed.push(reason);console.error(reason);
  }
 }
 if(failed.length)throw Error('Incomplete palette, '+failed.length+' failed');
 fs.writeFileSync(path.join(out,'manifest.json'),JSON.stringify(meta,null,2)+'\n');
 console.log(pal.id,w+' px',extras.length+' animations + static cursors',Math.round((Date.now()-start)/1000)+'s');
}
function manifest(pal,w){
 const folder=extraPath(pal,w),raw=fs.readFileSync(path.join(folder,'manifest.json'));
 const meta=JSON.parse(raw);
 if(meta.id!==pal.id||meta.name!==pal.name||meta.width!==w||
    Object.keys(meta.roles).join()!==extraRoles.join())throw Error('Unexpected palette: '+folder);
 for(const {id,group,name} of extras){
  const spec=meta.roles[id];
  if(spec.system!==false||spec.frames!==120||spec.jiffies!==1||spec.staticFrame!==6||
     spec.group!==group||spec.label!==name||spec.hotspot.length!==2||
     !spec.hotspot.every(k=>Number.isInteger(k)&&k>=0&&k<w))throw Error('Invalid tool: '+id);
 }
 return {raw,meta,folder};
}
function* checkedExtras(pal,w,lazy=false){
 const {raw,meta,folder}=manifest(pal,w);
 yield ['manifest.json',raw];
 for(const r of extraRoles){
  const spec=meta.roles[r];
  for(const [name,hash] of [[r+'.ani',spec.sha256],['Static/'+r+'.cur',spec.curSha256]]){
   const read=()=>{
    const data=fs.readFileSync(path.join(folder,name));
    if(digest(data)!==hash)throw Error('Corrupt tool: '+path.join(folder,name));
    return data;
   };
   yield [name,lazy?read:read()];
  }
 }
}
// CSS uses the actual static CUR and its pixel hotspot. The browser's
// semantic keyword remains available if it cannot display a custom cursor.
function styleSheet(item,w,base='../Cursors/'+item.folder){
 const pal=paletteFor(item.id),tools=manifest(pal,w).meta.roles;
 const main=JSON.parse(fs.readFileSync(path.join(directory(item,w),'manifest.json'))).roles;
 const lines=['/* Silk & Starlight | '+item.id+' | '+w+' px */'];
 for(const [keyword,id] of Object.entries(cssRoles)){
  const basic=roles.includes(id);
  const src=(basic?base:'./'+pal.id)+'/'+w+'px/Static/'+id+'.cur';
  const spec=(basic?main:tools)[id];
  if(!spec)throw Error('Unmapped cursor '+id);
  lines.push('.silk-'+keyword+' { cursor: url("'+src+'") '+spec.hotspot.join(' ')+', '+keyword+'; }');
 }
 lines.push('.silk-auto { cursor: auto; }','.silk-none { cursor: none; }');
 return Buffer.from(lines.join('\n')+'\n');
}
async function main(){
 const {values}=parseArgs({options:{size:{type:'string'},palette:{type:'string'}}});
 const chosen=extraPalettes.filter(p=>!values.palette||values.palette===p.id);
 if(!chosen.length)throw Error('Unknown palette: '+values.palette);
 let failures=0;
 for(const w of dimensions(values.size))for(const pal of chosen){
  try{await build(pal,w)}catch(e){failures++;console.error(e.message)}
 }
 if(failures)process.exitCode=1;
}
if(require.main===module)main().catch(e=>{console.error(e);process.exitCode=1});
module.exports={extraPath,manifest,checkedExtras,styleSheet};
