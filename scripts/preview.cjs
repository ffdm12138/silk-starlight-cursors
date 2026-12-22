'use strict';
const fs=require('node:fs'),path=require('node:path'),sharp=require('sharp');
const {parseArgs}=require('node:util');
const {root,roles,sizes,publicThemes,catalog,dataDir,directory}=require('../src/catalog.cjs');
const {readani}=require('../src/formats.cjs');
const {digest}=require('./build.cjs');
const source=file=>fs.readFileSync(path.join(root,'src',file),'utf8').replace(/\r\n/g,'\n');
function canvasCode(file){
 return source(file+'.cjs').replace(/^const .*?=require\(.+?;[\r\n]+/gm,'').replace(/^module\.exports.*?$/gm,'');
}
async function webp(input,w,h){
 return (await sharp(input,{raw:{width:w,height:h,channels:4}}).webp({lossless:true,effort:2}).toBuffer()).toString('base64');
}
async function sprites(items){
 // Use pixels decoded from the actual shipped animations at each size.
 const pool=new Map(),icons={},hs={},byTheme={};
 for(const t of items){
  const tables=sizes.map(w=>JSON.parse(fs.readFileSync(path.join(directory(t,w),'manifest.json'))));
  const id=t.id;
  hs[id]=[];byTheme[id]=[];
  for(const r of roles){
   const specs=tables.map(m=>m.roles[r]);
   const key=specs.map(s=>s.sha256).join('.');
   hs[id].push(Object.fromEntries(specs.map((s,i)=>[sizes[i],s.hotspot])));
   if(!pool.has(key)){
    const series=await Promise.all(sizes.map(async(w,i)=>{
     const data=fs.readFileSync(path.join(directory(t,w),r+'.ani'));
     if(digest(data)!==specs[i].sha256)throw Error('Mismatched animation: '+id+' / '+r);
     const {frames}=readani(data);
     if(frames.length!==120||frames.some(f=>f.w!==w||f.h!==w))throw Error('Unexpected frame geometry');
     if(w===96&&r==='Arrow')icons[key]=await webp(frames[6].data,w,w);
     return webp(Buffer.concat(frames.map(f=>Buffer.from(f.data))),w,w*120);
    }));
    pool.set(key,series);
   }
   byTheme[id].push(key);
  }
  console.log(t.folder,pool.size,'unique strips');
 }
 return function subset(selected,local){
  const remap=new Map(),data={slots:[],themes:[],names:[],roles,sizes,ids:{},imgs:[],hs:{},icons:[],local};
  for(const t of selected){
   data.slots.push(Number(t.slot));data.themes.push(t.id);data.names.push(t.name);
   data.hs[t.id]=hs[t.id];data.icons.push(icons[byTheme[t.id][0]]);
   data.ids[t.id]=byTheme[t.id].map(key=>{
    if(!remap.has(key)){remap.set(key,data.imgs.length);data.imgs.push(pool.get(key))}
    return remap.get(key);
   });
  }
  return data;
 };
}
function renderer(sheets){
 const local=Object.keys(sheets).length>0;
 const modules=['optics','dragon','glyphs','tools','center','frost','magnifier'];
 if(local)modules.push('eyelids','rose-eyes','portraits');
 let code=[...modules,'collection'].map(canvasCode).join('\n').split('class Painter')[0];
 code=code.replace(/^const (themes|names|labels)=.*$/gm,'');
 if(local){
  code=code.replace("for(let name of ['Firefly','Cyrene','Frost'])","for(let name of Object.keys(sheets))")
   .replace("directory?path.join(directory,name+'-HD.png'):name+'-HD.png'",'name');
  code='const bounds='+source('bounds.json')+';\nconst sheets='+JSON.stringify(sheets)+';\n'+code+
   '\nasync function loadImage(key){let im=new Image();im.src="data:image/webp;base64,"+sheets[key];await im.decode();return im}\n'+
   'let artData=null;library().then(db=>{artData=db;showTick()}).catch(showError);\n';
 }else{
  code=code.replace(/^.*?&&framed\.includes\(r\).*$/gm,'')+'\nconst artData={};\n';
 }
 if(/\brequire\(|\bpath\.join\(/.test(code))throw Error('Server-only code in preview');
 return 'const paintLarge=(()=>{\n'+code+
  'return function(canvas,theme,r,n){if(!artData&&theme.endsWith("Portrait"))return false;const g=canvas.getContext("2d");g.save();g.clearRect(0,0,canvas.width,canvas.height);g.scale(canvas.width/32,canvas.height/32);const a=artist(g,theme,n/120);draw(a,theme,r,n,artData);g.restore();return true}\n})();\n';
}
async function preview(art){
 const items=art?catalog:publicThemes,sheets={};
 const folder=art?path.join(dataDir(true),'studio'):dataDir();
 fs.mkdirSync(folder,{recursive:true});
 if(art){
  for(const name of ['Firefly','Cyrene','Frost']){
   const input=path.join(art,name+'-HD.png');
   sheets[name]=(await sharp(input).webp({lossless:true,effort:4}).toBuffer()).toString('base64');
  }
 }
 const subset=await sprites(items);
 function emit(selected,file){
  const names=selected.filter(t=>t.portrait).map(t=>t.id.split('-')[0]);
  const scoped=Object.fromEntries(names.map(k=>[k,sheets[k]]));
  const data=subset(selected,!!art);
  const tip=art?
   '在对应主题中双击 <b>应用或恢复.cmd</b>，输入 <b id="pick">A</b> 应用动画，<b>R</b> 恢复。':
   '解压 <b id="packageSize">48 px</b> 包，双击 <b>Apply-or-Restore.cmd</b>，输入 <b id="pick">8</b> 应用，<b>R</b> 恢复。';
  const html=source('studio.template.html').replace('%%INSTALL%%',tip)
   .replace('%%SCRIPT%%',()=>renderer(scoped)+source('studio.js'))
   .replace('%%ASSETS%%',()=>JSON.stringify(data));
  if(!art&&(/const sheets=|-Portrait"|%%\w+%%/.test(html)||data.slots.join(',')!=='1,2,4,5,8'))throw Error('Unexpected public preview contents');
  fs.writeFileSync(path.join(folder,file),html);
  console.log(file,Math.round(Buffer.byteLength(html)/1024)+' KiB');
 }
 emit(items,'Preview.html');
 if(art)for(const item of items)emit([item],item.folder+'.html');
 return path.join(folder,'Preview.html');
}
if(require.main===module){
 const {values}=parseArgs({options:{'local-art':{type:'string'}}});
 preview(values['local-art']).catch(e=>{console.error(e);process.exitCode=1});
}
module.exports={preview};
