'use strict';
const $=id=>document.getElementById(id);
const bundle=JSON.parse($('frames').textContent);
$('frames').remove();
const {themes,roles,ids,imgs,hs,icons}=bundle;
const slots=bundle.slots||themes.map((_,i)=>i+1);
document.body.classList.add('count-'+slots.length);
const allSizes=bundle.sizes;
const full=['正常选择','帮助选择','后台运行','忙碌','精确选择','文本选择','手写','不可用','垂直调整','水平调整','主对角线调整','副对角线调整','移动','候选选择','链接选择','位置选择','人员选择','放大','缩小'];
const brief=['常规','帮助','后台','忙碌','精确','文本','手写','禁用','垂直','水平','左斜','右斜','移动','候选','链接','定位','人员','放大','缩小'];
const base=bundle.core;
const groups=[{name:'系统与缩放',items:roles.slice(0,base).map((r,i)=>[r,full[i],brief[i]])},...bundle.extraGroups];
const groupOf=[];
for(const [index,g] of groups.entries())for(const [r,name,short] of g.items){
 const i=roles.indexOf(r);
 groupOf[i]=index;full[i]=name;brief[i]=short;
}
const aliases={
 ArrowCrosshair:'ppt powerpoint 精准选择 精确选择 鼠标点着准星 十字',ArrowPrecision:'ppt powerpoint 精准选择 精确选择 箭头准星 十字',
 ArrowMove:'ppt powerpoint 拖动 四向',HandCrosshair:'ppt powerpoint 精准选择 精确选择 手指准星 十字',
 Crosshair:'精准选择 准星 十字',IBeam:'文字',Hand:'手形',ZoomIn:'放大镜 缩放',ZoomOut:'放大镜 缩放'
};
const searchKeys=roles.map((r,i)=>[
 r,full[i],brief[i],groups[groupOf[i]].name,aliases[r]||'',
 groupOf[i]===2?'ppt powerpoint':groupOf[i]===3?'word excel':''
].join(' ').toLowerCase());
function results(){
 const terms=$('search').value.trim().toLowerCase().replace(/\.(ani|cur|svg)$/,'').split(/\s+/);
 const search=terms[0]!=='';const group=groupOf[role];
 const indices=[];
 for(let i=0;i<roles.length;i++){
  if(search?terms.every(t=>searchKeys[i].includes(t)):groupOf[i]===group)indices.push(i);
 }
 return {search,indices,group};
}
let visible=[],viewKey='';
function selectView(){
 const {search,indices,group}=results();
 visible=indices;
 if(visible.length&&!visible.includes(role))role=visible[0];
 const next=visible.join();
 if(next!==viewKey){
  viewKey=next;shots=null;
  rc.forEach((c,i)=>{c.parentElement.hidden=!visible.includes(i)});
 }
 $('empty').hidden=!!visible.length;
 pressed('groups',search?-1:group);
}
function navigate(step){
 const order=$('search').value.trim()?visible:roles.map((_,i)=>i);
 if(!order.length)return;
 const pos=order.indexOf(role);
 $('roles').children[order[(pos+step+order.length)%order.length]].click();
}
const family=m=>bundle.names[m].split(' · ').at(-1);
const variant=m=>slots[m]===7?2:slots[m]===8?1:(slots[m]-1)%3;
const modeLabel=['中心点选','对称箭头','高清角色'];
const notes=['17 种系统指针都以图形中心为点击点，链环表示链接。','箭头从竖直向左偏约 26.6°，用尖端点选。链接处显示手形。','日常用左上方箭尖点选。默认 48 px，可切到 96 px 查看角色细节。'];
const pad=$('pad'),mouse=$('pointer'),hero=$('hero'),spot=$('spot'),seek=$('seek'),toggle=$('toggle');
const fmt=n=>String(n).padStart(2,'0');
const btn=(label,html,cb)=>{
 const x=document.createElement('button');x.type='button';x.title=label;x.setAttribute('aria-label',label);
 x.innerHTML=html;x.addEventListener('click',cb);return x
};
function pressed(group,index){
 [...$(group).children].forEach((n,i)=>n.setAttribute('aria-pressed',String(i===index)))
}
const svg=path=>'<svg viewBox="0 0 20 20" fill="currentColor" aria-hidden="true"><path d="'+path+'"/></svg>';
const entry=location.hash.slice(1).split('-');
const preferredSize=48;
let density=window.devicePixelRatio||1,thumb=preferredSize;
function screenCanvas(canvas,left,top,bounds){
 const w=canvas.width;
 canvas.style.transform='translate('+left+'px,'+top+'px) scale('+(1/density)+')';
 const crop=[(bounds.top-top)*density,w+(left-bounds.right)*density,
  w+(top-bounds.bottom)*density,(bounds.left-left)*density];
 const clipped=crop.map(n=>Math.max(0,Math.round(n)));
 canvas.style.clipPath=clipped.some(Boolean)?'inset('+clipped.map(n=>n+'px').join(' ')+')':'none';
}
function alignComparison(){
 if(!$('compare').open||!largeItems.length)return;
 const bounds=$('compare').getBoundingClientRect();
 const positions=largeItems.flatMap(row=>row.canvases.map(c=>[c,c.parentElement.getBoundingClientRect()]));
 for(const [c,rect] of positions){
  const mid=(a,b)=>Math.round((a+b)*.5*density-c.width*.5)/density;
  screenCanvas(c,mid(rect.left,rect.right),mid(rect.top,rect.bottom),bounds);
 }
}
function setResolution(){
 density=window.devicePixelRatio||1;
 thumb=allSizes.find(w=>w>=Math.round(preferredSize*density))||allSizes.at(-1);
 rc.forEach(c=>{c.width=c.height=thumb});
 hero.width=hero.height=Math.max(320,Math.min(640,Math.ceil(140*density)));
 const zoom=$('closeup');
 zoom.width=zoom.height=Math.max(448,Math.min(1024,Math.ceil(308*density)));
 $('scale').textContent='原生尺寸 · 屏幕像素';
}
let mode=Math.max(0,slots.indexOf(/^0?[1-8]$/.test(entry[0])?Number(entry[0]):8)),role=Math.max(0,roles.indexOf(entry.at(-1))),dim=preferredSize,tick=0,go=!matchMedia('(prefers-reduced-motion:reduce)').matches,start=performance.now();
let tokens=0,shots=null,focus=null,cursors=null,point=false,inside=false,xx,yy;
if(entry.length>2&&allSizes.includes(Number(entry[1])))dim=Number(entry[1]);
const pic=(im,frame,n,canvas)=>{
 const g=canvas.getContext('2d');
 g.clearRect(0,0,canvas.width,canvas.height);g.imageSmoothingQuality='high';g.drawImage(im,0,n*frame,frame,frame,0,0,canvas.width,canvas.height)
};
let cache=new Map(),largeItems=[],compareKey=0;
// Invert the time-major WebP representation once per active native size.
// Every preview frame and single-file export uses the same decoded pixels.
function unpack(im,w){
 const n=w*w;
 if(im.naturalWidth!==120||im.naturalHeight!==n)throw Error('Invalid image strip');
 const canvas=document.createElement('canvas');
 canvas.width=120;canvas.height=n;
 const g=canvas.getContext('2d',{willReadFrequently:true});
 g.drawImage(im,0,0);
 const src=new Uint32Array(g.getImageData(0,0,120,n).data.buffer);
 canvas.width=w;canvas.height=w*120;
 const frame=g.createImageData(w,w*120),dst=new Uint32Array(frame.data.buffer);
 for(let f=0;f<120;f++)for(let i=0;i<n;i++)dst[f*n+i]=src[i*120+f];
 g.putImageData(frame,0,0);
 return canvas;
}
function saveOne(animated){
 if(!cursors)return;
 try{
  const rgba=cursors.getContext('2d').getImageData(0,0,dim,dim*120).data;
  const bytes=fromStrip(rgba,dim,hs[themes[mode]][role][dim],animated);
  const link=document.createElement('a');
  link.download=fmt(slots[mode])+'-'+dim+'px-'+roles[role]+(animated?'.ani':'.cur');
  const url=URL.createObjectURL(new Blob([bytes],{type:'application/octet-stream'}));
  link.href=url;document.body.append(link);link.click();link.remove();
  setTimeout(()=>URL.revokeObjectURL(url),60000);
  $('saveStatus').textContent=link.download;
 }catch(e){$('saveStatus').textContent='未能导出，请用包内原文件。';console.error(e)}
}
$('ani').addEventListener('click',()=>saveOne(true));
$('cur').addEventListener('click',()=>saveOne(false));
function getArt(theme,r,size){
 const id=ids[theme][r],key=id+'-'+size;
 if(!cache.has(key)){
  const im=new Image();
  im.src='data:image/webp;base64,'+imgs[id][allSizes.indexOf(size)];
  cache.set(key,im.decode().then(()=>unpack(im,size)));
  if(cache.size>38)cache.delete(cache.keys().next().value)
 }
 return cache.get(key)
}
let lensKey='';
async function zoomPointers(theme,size,key){
 const signature=theme+'-'+size+'-'+density;
 if(lensKey===signature)return;
 const inOut=[['ZoomIn','zoom','zoom-in'],['ZoomOut','zoomBack','zoom-out']];
 const frames=await Promise.all(inOut.map(([r])=>getArt(theme,roles.indexOf(r),size)));
 if(key!==tokens)return;
 for(const [j,[r,control,fallback]] of inOut.entries()){
  const cv=document.createElement('canvas');cv.width=cv.height=size;
  pic(frames[j],size,6,cv);
  const url='url("'+cv.toDataURL('image/png')+'")';
  const [x,y]=hs[theme][roles.indexOf(r)][size];
  const scaled='image-set('+url+' '+density+'x) '+Math.round(x/density)+' '+Math.round(y/density)+', '+fallback;
  $(control).style.cursor=CSS.supports('cursor',scaled)?scaled:url+' '+x+' '+y+', '+fallback;
 }
 lensKey=signature;
}
function showError(err){
 const el=$('fail');el.textContent='此浏览器未能载入全部动画。请用新版 Edge 或 Chrome 打开此文件。';el.hidden=false;
 pad.classList.remove('live');console.error(err)
}
function place(x,y){
 xx=x;yy=y;
 const [hx,hy]=hs[themes[mode]][role][dim];
 const rect=pad.getBoundingClientRect();
 // Use a viewport origin. Compositing relative to a fractional parent
 // can round a 48 px texture to 47 or 49 device pixels.
 const physical=(v,h,origin)=>(Math.round((v+origin)*density)-h)/density;
 const left=physical(x,hx,rect.left+pad.clientLeft),top=physical(y,hy,rect.top+pad.clientTop);
 screenCanvas(mouse,left,top,rect);
 spot.style.transform='translate('+Math.round(x)+'px,'+Math.round(y)+'px)';
}
function idle(){if(!inside)place(pad.clientWidth*.395,pad.clientHeight*.434)}
function showTick(){
 $('current').textContent=String(tick+1).padStart(3,'0');seek.value=tick+1;
 if(shots)shots.forEach((im,i)=>pic(im,thumb,tick,rc[visible[i]]));
 if(focus&&!paintLarge(hero,themes[mode],roles[role],tick))pic(focus,focus.width,tick,hero);
 if(cursors)pic(cursors,dim,tick,mouse);
 if($('compare').open){
  if(focus&&!paintLarge($('closeup'),themes[mode],roles[role],tick))pic(focus,focus.width,tick,$('closeup'));
  for(const row of largeItems)for(const canvas of row.canvases)pic(row.im,row.w,tick,canvas)
 }
}
function animationStep(ms){
 if(go){
  const n=Math.max(0,Math.floor((ms-start)*.06))%120;
  if(n!==tick){tick=n;showTick()}
  requestAnimationFrame(animationStep)
 }
}
function playing(active){
 const resume=!go&&active;
 go=active;
 const s=go?'暂停动画':'播放动画';
 toggle.innerHTML=go?svg('M5 4H8.5V16H5Z M11.5 4H15V16H11.5Z'):svg('M6 3L17 10L6 17Z');
 toggle.setAttribute('aria-label',s);toggle.title=s;
 $('modalToggle').textContent=go?'暂停':'播放';
 if(resume){start=performance.now()-tick/.06;requestAnimationFrame(animationStep)}
}
function setSizeButtons(){
 const list=allSizes;
 $('sizes').replaceChildren(...list.map(w=>btn('试用 '+w+' 像素',w+' px',()=>{
  if(w!==dim){dim=w;refresh(false)}
 })));
}
let pending;
function refresh(reload){return pending=loadSelection(reload)}
async function loadSelection(reload){
 const key=++tokens,theme=themes[mode];$('fail').hidden=true;
 selectView();
 $('cur').disabled=$('ani').disabled=true;$('saveStatus').textContent='';
 if(reload){
  setSizeButtons();document.body.classList.toggle('rose',slots[mode]>=4&&slots[mode]<=6);document.body.classList.toggle('frost',slots[mode]>=7);shots=null;
  rc.forEach(c=>c.getContext('2d').clearRect(0,0,c.width,c.height));

  pressed('themes',mode);
 }
 const extra=role>=base,optional=extra||roles[role].startsWith('Zoom');
 $('scheme-note').textContent=extra?
  '扩展指针只供支持自定义光标的应用使用。PowerPoint 自带的指针可能不随系统方案切换。':
  optional?'用镜片中央点选。放大镜用于本页及支持自定义缩放指针的软件。':notes[variant(mode)];
 const folder=extra?(bundle.local?'扩展指针':'Extras')+'/'+bundle.palettes[theme]:
  bundle.local?'Cursors':'Cursors/'+fmt(slots[mode])+'-'+theme;
 $('location').textContent=folder+'/'+dim+'px/'+roles[role]+'.ani  ·  静态版在同目录的 Static 文件夹';
 $('install').hidden=optional;
 $('pick').textContent=bundle.local?(dim===48?'A':String(dim)):String(slots[mode]);
 if(!bundle.local)$('packageSize').textContent=dim+' px';
 pressed('roles',role);pressed('sizes',allSizes.indexOf(dim));
 $('title').textContent=full[role];$('file').textContent=roles[role]+'.ani';
 const hot=hs[theme][role][dim];
 $('hot').textContent='点击点  ('+hot[0]+', '+hot[1]+')  ·  '+dim+' px';
 $('result').textContent='仅在试用区生效';
 mouse.width=mouse.height=dim;
 mouse.style.width=mouse.style.height=dim+'px';
 focus=cursors=null;pad.classList.remove('live');spot.hidden=true;
 try{
  const [tray,big,real]=await Promise.all([shots||Promise.all(visible.map(i=>getArt(theme,i,thumb))),getArt(theme,role,allSizes.at(-1)),getArt(theme,role,dim),zoomPointers(theme,dim,key)]);
  if(key!==tokens)return;
  shots=tray;focus=big;cursors=real;
  $('cur').disabled=$('ani').disabled=false;
  if(inside)place(xx,yy);else idle();
  showTick();spot.hidden=!point;pad.classList.add('live');if($('compare').open)showComparison()
 }catch(e){if(key===tokens)showError(e)}
}
themes.forEach((id,j)=>{
 const label=family(j)+' · '+modeLabel[variant(j)];
 $('themes').append(btn(fmt(slots[j])+' '+label,'<img alt="" src="data:image/webp;base64,'+icons[j]+'"><span><small><em>'+fmt(slots[j])+'</em>'+family(j)+'</small><strong>'+modeLabel[variant(j)]+'</strong></span>',()=>{
  if(j!==mode){mode=j;refresh(true)}
 }))
});
groups.forEach((g,index)=>{
 $('groups').append(btn(g.name+' · '+g.items.length+' 种',g.name+'<small>'+g.items.length+'</small>',()=>{
  $('search').value='';
  if(groupOf[role]!==index)role=roles.indexOf(g.items[0][0]);
  refresh(false);
 }));
});
$('search').addEventListener('input',()=>refresh(false));
$('search').addEventListener('keydown',e=>{
 if(e.key==='Escape'){$('search').value='';refresh(false)}
});
const rc=roles.map((r,i)=>{
 const e=btn(full[i]+' · '+r,'<canvas width="48" height="48"></canvas><span>'+brief[i]+'</span>',()=>{role=i;refresh(false)});
 if(i<base&&r.startsWith('Zoom'))e.className='lensTool';
 $('roles').append(e);return e.querySelector('canvas')
});
[...$('bg').children].forEach((b,i)=>b.addEventListener('click',()=>{pad.dataset.bg=b.dataset.bg;pressed('bg',i)}));
$('point').addEventListener('click',()=>{point=!point;spot.hidden=!point;$('point').setAttribute('aria-pressed',String(point))});
toggle.addEventListener('click',()=>playing(!go));
seek.addEventListener('input',()=>{playing(false);tick=Number(seek.value)-1;showTick()});
function track(e){
 let b=pad.getBoundingClientRect();
 inside=true;place(e.clientX-b.left-pad.clientLeft,e.clientY-b.top-pad.clientTop)
}
pad.addEventListener('dragstart',e=>e.preventDefault());
pad.addEventListener('pointercancel',()=>{inside=false;idle()});
pad.addEventListener('pointerenter',track);pad.addEventListener('pointermove',track);
pad.addEventListener('pointerleave',e=>{if(e.pointerType!=='touch'){inside=false;idle()}});
pad.addEventListener('pointerdown',e=>{
 if(e.button!==0)return;
 if(pad.hasPointerCapture(e.pointerId)===false&&e.isPrimary&&e.buttons===1)pad.setPointerCapture(e.pointerId);
 track(e);
 const d=Math.min(...[...pad.querySelectorAll('.aim')].map(t=>{const r=t.getBoundingClientRect();return Math.hypot(e.clientX-(r.left+r.right)*.5,e.clientY-(r.top+r.bottom)*.5)}));
 $('result').textContent=d<=3.5?'正中靶心':'距最近靶心 '+d.toFixed(1)+' px';
 const ripple=$('ripple');ripple.style.left=xx+'px';ripple.style.top=yy+'px';ripple.classList.remove('ring');void ripple.offsetWidth;ripple.classList.add('ring');
});
function reflow(){
 inside=false;
 if(density!==(window.devicePixelRatio||1)){setResolution();refresh(true)}
 else {idle();alignComparison()}
}
window.addEventListener('resize',reflow);
window.addEventListener('scroll',()=>{if(inside)place(xx,yy);else idle()},{passive:true});
function watchScale(){
 const mq=matchMedia('(resolution: '+density+'dppx)');
 mq.addEventListener('change',()=>{reflow();watchScale()},{once:true});
}
window.addEventListener('keydown',e=>{
 if(e.ctrlKey||e.altKey||e.metaKey||e.repeat||e.target.tagName==='INPUT')return;
 if(slots.includes(Number(e.key)))$('themes').children[slots.indexOf(Number(e.key))].click();
 else if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();navigate(e.key==='ArrowLeft'?-1:1)}
});
async function showComparison(){
 const m=mode,r=role,epoch=++compareKey;
 const id=themes[m],dims=allSizes;
 $('compareTitle').textContent=fmt(slots[m])+'　'+bundle.names[m]+'　/　'+full[r];
 $('pixelGrid').replaceChildren();largeItems=[];
 $('closeup').getContext('2d').clearRect(0,0,$('closeup').width,$('closeup').height);
 if(!$('compare').open)$('compare').showModal();
 showTick();
 try{
  let rows=await Promise.all(dims.map(async w=>{
   const im=await getArt(id,r,w);
   const group=document.createElement('div');group.className='native';
   const txt=document.createElement('span');txt.textContent=w+' px';group.append(txt);
   const canvases=['night','day'].map(cls=>{
    const slot=document.createElement('div'),cv=document.createElement('canvas');
    slot.className=cls;cv.width=cv.height=w;
    slot.style.height=(w/density+10)+'px';
    slot.append(cv);group.append(slot);return cv
   });
   return {w,im,group,canvases}
  }));
  if(epoch!==compareKey||m!==mode||r!==role||!$('compare').open)return;
  largeItems=rows;
  $('pixelGrid').replaceChildren(...rows.map(x=>x.group));
  alignComparison();showTick()
 }catch(e){$('compare').close();showError(e)}
}
$('compare').addEventListener('scroll',alignComparison,{passive:true});
new ResizeObserver(alignComparison).observe($('pixelGrid'));
$('zoom').addEventListener('click',showComparison);
$('zoomBack').addEventListener('click',()=>$('compare').close());
$('closeView').addEventListener('click',()=>$('compare').close());
$('compare').addEventListener('click',e=>{if(e.target===$('compare')){
 const t=e.target.getBoundingClientRect();if(e.clientX<t.left||e.clientX>t.right||e.clientY<t.top||e.clientY>t.bottom)e.target.close()
}});
$('compare').addEventListener('close',()=>{compareKey++;largeItems=[];$('pixelGrid').replaceChildren()});
$('modalToggle').addEventListener('click',()=>playing(!go));
$('prev').addEventListener('click',()=>navigate(-1));
$('next').addEventListener('click',()=>navigate(1));
setResolution();watchScale();pressed('bg',1);playing(go);refresh(true);
if(go)requestAnimationFrame(animationStep);
