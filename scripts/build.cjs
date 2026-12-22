'use strict';
const {createHash}=require('node:crypto');
const fs=require('node:fs'),path=require('node:path');
const {parseArgs}=require('node:util');
const {crc32}=require('node:zlib');
const {setImmediate:yieldToCanvas}=require('node:timers/promises');
const {Painter,prep,sym}=require('../src/collection.cjs');
const {roles,labels,publicThemes,personal,dimensions,systemRoles,select,directory}=require('../src/catalog.cjs');
const {ani,desktopFrames}=require('../src/encoder.cjs');
const {extraById}=require('../src/extra-catalog.cjs');
const {readcur}=require('../src/formats.cjs');
const digest=b=>createHash('sha256').update(b).digest('hex');
const count=120,poster=6;
function produce(p,item,role){
 const w=p.width;
 const frames=Array.from({length:count},(_,i)=>p.paint(item.id,role,i));
 const outlineMoves=['Wait','AppStarting'].includes(role);
 const native=desktopFrames(frames,outlineMoves);
 const {x,y}=frames[0],unique=new Set();
 for(const [k,blob] of native.entries()){
  const f=readcur(blob),d=f.data;
  if(f.w!==w||f.h!==w||f.x!==x||f.y!==y)throw Error('Frame geometry changed');
  if((role==='Crosshair')!==(d[(y*w+x)*4+3]===0))throw Error('Invalid hotspot at frame '+k);
  for(let a=0;a<w;a++){
   if(d[a*4+3]||d[((w-1)*w+a)*4+3]||d[(a*w+w-1)*4+3]||d[a*w*4+3])
    throw Error('Clipped contour at '+k+'/'+a);
  }
  unique.add(crc32(blob));
 }
 if(unique.size!==count)throw Error('Only '+unique.size+' distinct frames');
 const animated=ani(native,1),still=native[poster];
 const spec={label:extraById.get(role)?.name??labels[roles.indexOf(role)],system:systemRoles.includes(role),hotspot:[x,y],
  frames:count,jiffies:1,symmetry:sym(item.id,role)||'free',staticFrame:poster,
  sha256:digest(animated),curSha256:digest(still)};
 return {animated,still,spec};
}
async function main(){
 const {values:opt}=parseArgs({options:{size:{type:'string'},theme:{type:'string'},'local-art':{type:'string'}}});
 const sizes=dimensions(opt.size),local=opt['local-art'];
 if(local==='')throw Error('Specify the local artwork directory');
 const items=select(local?personal:publicThemes,opt.theme);
 const lib=await prep(local,sizes),start=Date.now();
 for(const w of sizes){
  const p=new Painter(lib,w);
  for(const item of items){
   const dir=directory(item,w),meta={id:item.id,number:item.slot,name:item.name,width:w,roles:{}};
   fs.mkdirSync(path.join(dir,'Static'),{recursive:true});
   for(const role of roles){
    try{
     const {animated,still,spec}=produce(p,item,role);
     fs.writeFileSync(path.join(dir,role+'.ani'),animated);
     fs.writeFileSync(path.join(dir,'Static',role+'.cur'),still);
     meta.roles[role]=spec;
     await yieldToCanvas();
    }catch(e){throw Error([item.id,role,w,e.message].join(' / '),{cause:e})}
   }
   fs.writeFileSync(path.join(dir,'manifest.json'),JSON.stringify(meta,null,2)+'\n');
   console.log(item.folder,w+' px',roles.length+' animations + static cursors',Math.round((Date.now()-start)/1000)+'s');
  }
 }
}
if(require.main===module)main().catch(e=>{console.error(e);process.exitCode=1});
module.exports={produce,digest};
