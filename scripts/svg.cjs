'use strict';
const {createCanvas,SvgExportFlag}=require('@napi-rs/canvas');
const fs=require('node:fs'),path=require('node:path');
const {parseArgs}=require('node:util');
const {root,roles,labels,publicThemes,select}=require('../src/catalog.cjs');
const {pptLabels}=require('../src/powerpoint-tools.cjs');
const {artist,draw}=require('../src/collection.cjs');
const {extraRoles,extraById,extraPalettes,paletteFor}=require('../src/extra-catalog.cjs');

// Serialize actual paths and paints in the same 32-unit coordinate space
// used for the Windows frames. No image embedding or bitmap tracing.
function vector(theme,role,frame=6){
 if(!publicThemes.some(t=>t.id===theme)||(!roles.includes(role)&&!extraById.has(role)&&!pptLabels.has(role)))throw Error('Expected a vector theme and role');
 const c=createCanvas(32,32,SvgExportFlag.NoPrettyXML);
 const g=c.getContext('2d');
 const hot=draw(artist(g,theme,frame/120),theme,role,frame,null);
 const title=theme+' / '+role+' · '+(extraById.get(role)?.name??pptLabels.get(role)??labels[roles.indexOf(role)]);
 let source=c.getContent().toString('utf8');
 source=source.replace(/<\?xml[^>]*>/,'').trim().replace('width="32" height="32">',
  'width="48" height="48" viewBox="0 0 32 32" data-hotspot="'+hot.join(' ')+'" data-frame="'+frame+'"><title>'+title+'</title>');
 if(!source.includes('viewBox=')||!source.includes('<path')||/<image|<script|<foreignObject|data:|href=|<text\b/i.test(source))
  throw Error('Expected self-contained vector paths: '+title);
 // Skia numbers clipping paths globally. Give every definition a local,
 // stable ID so one-icon exports and complete exports are byte-identical.
 const ids=new Map();
 for(const [,id] of source.matchAll(/\bid="([^"]+)"/g)){
  if(!ids.has(id))ids.set(id,theme+'-'+role+'-'+frame+'-'+ids.size);
 }
 source=source.replace(/\bid="([^"]+)"/g,(_,id)=>'id="'+ids.get(id)+'"')
  .replace(/url\(#([^)]+)\)/g,(_,id)=>{
   if(!ids.has(id))throw Error('Undefined paint '+id);
   return 'url(#'+ids.get(id)+')';
  });
 return source.replaceAll('><','>\n<')+'\n';
}
function main(){
 const {values}=parseArgs({options:{theme:{type:'string'},role:{type:'string'},frame:{type:'string'}}});
 const frame=Number(values.frame??6);
 if(!Number.isInteger(frame)||frame<0||frame>=120)throw Error('Use a frame number from 0 to 119');
 const out=frame===6?path.join(root,'svg'):path.join(root,'dist','svg','frame-'+frame);
 let count=0;
 const selected=select(publicThemes,values.theme);
 if(values.role&&!roles.includes(values.role)&&!extraById.has(values.role))throw Error('Unknown role '+values.role);
 function write(id,folder,list){
  for(const r of list){
   if(values.role&&r!==values.role)continue;
   const dir=path.join(out,folder);
   fs.mkdirSync(dir,{recursive:true});
   fs.writeFileSync(path.join(dir,r+'.svg'),vector(id,r,frame));
   count++;
  }
 }
 for(const item of selected)write(item.id,item.folder,roles);
 for(const pal of extraPalettes){
  if(selected.some(t=>paletteFor(t.id)===pal))write(pal.theme,'Extras/'+pal.id,extraRoles);
 }
 console.log(count+' SVGs · frame '+frame+' · '+path.relative(root,out));
}
if(require.main===module)main();
module.exports={vector};
