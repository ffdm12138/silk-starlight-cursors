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
function getArt(theme,r,size){
 const id=ids[theme][r],key=id+'-'+size;
 if(!cache.has(key)){
  const im=new Image();
  im.src='data:image/webp;base64,'+imgs[id][allSizes.indexOf(size)];
  cache.set(key,im.decode().then(()=>im));
  if(cache.size>49)cache.delete(cache.keys().next().value)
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
 if(shots)shots.forEach((im,i)=>pic(im,thumb,tick,rc[i]));
 if(focus&&!paintLarge(hero,themes[mode],roles[role],tick))pic(focus,focus.naturalWidth,tick,hero);
 if(cursors)pic(cursors,dim,tick,mouse);
 if($('compare').open){
  if(focus&&!paintLarge($('closeup'),themes[mode],roles[role],tick))pic(focus,focus.naturalWidth,tick,$('closeup'));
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
 if(reload){
  setSizeButtons();document.body.classList.toggle('rose',slots[mode]>=4&&slots[mode]<=6);document.body.classList.toggle('frost',slots[mode]>=7);shots=null;
  rc.forEach(c=>c.getContext('2d').clearRect(0,0,c.width,c.height));

  pressed('themes',mode);
 }
 $('scheme-note').textContent=roles[role].startsWith('Zoom')?'用镜片中央点选。放大镜用于本页及支持自定义缩放指针的软件。':notes[variant(mode)];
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
  const [tray,big,real]=await Promise.all([shots||Promise.all(roles.map((r,i)=>getArt(theme,i,thumb))),getArt(theme,role,allSizes.at(-1)),getArt(theme,role,dim),zoomPointers(theme,dim,key)]);
  if(key!==tokens)return;
  shots=tray;focus=big;cursors=real;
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
const rc=roles.map((r,i)=>{
 const e=btn(full[i]+' · '+r,'<canvas width="48" height="48"></canvas><span>'+brief[i]+'</span>',()=>{role=i;refresh(false)});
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
 else if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();$('roles').children[(role+(e.key==='ArrowLeft'?roles.length-1:1))%roles.length].click()}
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
$('prev').addEventListener('click',()=>$('roles').children[(role+roles.length-1)%roles.length].click());
$('next').addEventListener('click',()=>$('roles').children[(role+1)%roles.length].click());
setResolution();watchScale();pressed('bg',1);playing(go);refresh(true);
if(go)requestAnimationFrame(animationStep);
