'use strict';
const {roles:systemRoles}=require('./formats.cjs');
const {extraById}=require('./extra-catalog.cjs');
const {drawExtra}=require('./extra-tools.cjs');
const {drawPpt,pptLabels}=require('./powerpoint-tools.cjs');
const {magnifier,zoomRoles}=require('./magnifier.cjs');
const {prepare,over}=require('./layers.cjs');
const {Center}=require('./center.cjs');
const {Ice,Frost}=require('./frost.cjs');
const {Firefly,Cyrene}=require('./optics.cjs');
const {library,portrait,framed}=require('./portraits.cjs');
const {scene,pixels,clear,frame,detail}=require('./raster.cjs');
const labels=['正常选择','帮助选择','后台运行','忙碌','精确选择','文本选择','手写','不可用','垂直调整','水平调整','沿主对角线调整','沿副对角线调整','移动','候选选择','链接选择','位置选择','人员选择','放大','缩小'];
const themes=['Firefly-Center','Firefly-Pure','Firefly-Portrait','Cyrene-Center','Cyrene-Pure','Cyrene-Portrait','Frost-Portrait','Frost-Pure'];
const names=['流萤 · 翠星','流萤 · 青珀翼','流萤 · 萤火手账','昔涟 · 绮星','昔涟 · 琉璃花信','昔涟 · 记忆小剧场','流萤 · 冰蝶来信','流萤 · 霜羽'];
const common=['Wait','Crosshair','IBeam','No','SizeWE','SizeNS','SizeNWSE','SizeNESW','SizeAll'];
const center=[16,16];
function regular(a,r){
 const ice=a.p.iceMode,tip=[ice?4.28:2.63,2.59],finger=[10.44,2.39];
 // Align the leading point to a pixel centre at this one output size.
 // The vector master keeps its fractional coordinates.
 if(a.target){
  for(const point of [tip,finger])for(let j=0;j<2;j++)
   point[j]=(Math.floor(point[j]*a.target/32)+.5)*32/a.target;
 }
 switch(r){
 case 'Arrow':a.arrow(...tip,1);return tip;
 case 'Help':a.arrow(...tip,ice?.808:.87);a.question(ice?22.91:20.83,23.14,1.013);return tip;
 case 'AppStarting':a.arrow(...tip,ice?.809:.862);a.busy(ice?22.04:20.42,23,.507,true);return tip;
 case 'Wait':a.busy(16,16);return center;
 case 'Crosshair':a.precision(16,16,.979);return center;
 case 'IBeam':a.text(16,16);return center;
 case 'NWPen':a.nib(2.95,29.05,1.065);return [2.95,29.05];
 case 'No':a.forbidden(16,16);return center;
 case 'SizeNS':a.resize(16,16);return center;
 case 'SizeWE':a.resize(16,16,Math.PI/2);return center;
 case 'SizeNWSE':a.resize(16,16,-Math.PI/4,false,1.066);return center;
 case 'SizeNESW':a.resize(16,16,Math.PI/4,false,1.066);return center;
 case 'SizeAll':a.resize(16,16,0,true);return center;
 case 'UpArrow':a.up(16,2.55);return [16,2.55];
 case 'Hand':case 'Pin':case 'Person':
  a.hand(...finger,.947);
  if(r==='Pin')a.pin(25.51,7.17,.743);
  if(r==='Person')a.person(25.68,6.62,.74);
  return finger;
 default:throw Error('Unknown role '+r)
 }
}
function sym(theme,r){
 // A single dragon has a head and a tail. Averaging opposite pixels would
 // give it two heads and erase the outline of the horns during rotation.
 if(!theme.startsWith('Cyrene')&&(r==='Wait'||r==='AppStarting'))return null;
 if(zoomRoles.includes(r)||extraById.has(r)||pptLabels.has(r))return null;
 if(theme.endsWith('Center'))return 'turn';
 if(theme.endsWith('Portrait')&&framed.includes(r))return null;
 if(common.includes(r))return 'turn';
 // The blade is symmetric in its own coordinates, not across the raster diagonal.
 if(r==='Arrow')return 'blade';
 if(r==='UpArrow')return 'mirror';
 return null
}
function sameAsPure(theme,r){
 return (theme.endsWith('Center')&&common.includes(r))||(theme.endsWith('Portrait')&&!framed.includes(r))
}
function draw(a,theme,r,index,lib){
 if(extraById.has(r))return drawExtra(a,r);
 if(pptLabels.has(r))return drawPpt(a,r);
 if(theme.endsWith('Portrait')&&framed.includes(r))return portrait(a,lib[theme][r],r,index);
 if(zoomRoles.includes(r))return magnifier(a,r,theme.endsWith('Center')?'centre':'pure');
 if(theme.endsWith('Center')&&!common.includes(r)){a.centerRole(r);return center}
 return regular(a,r)
}
function artist(g,theme,t){
 if(theme.startsWith('Frost'))return new Frost(g,Ice,t);
 return new Center(g,theme.startsWith('Firefly')?Firefly:Cyrene,t)
}
class Painter{
 constructor(lib,width){
  this.lib=lib;this.width=width;
  // Exact whole samples per output pixel. Every resolution starts with a
  // fresh drawing of the geometry, never a resized frame of another set.
  const factor=width<=40?8:width<=64?6:4;
  this.screen=scene(width*factor)
 }
 paint(theme,r,i){
  let screen=this.screen;clear(screen);
  const w=this.width;
  const obj=artist(screen.g,theme,i/120);
  obj.target=w;
  const s=this.lib?.[theme]?.[r];
  if(s?.planes)obj.lightsOnly=true;
  screen.g.save();
  const hot=draw(obj,theme,r,i,this.lib);
  screen.g.restore();
  const data=pixels(screen),mode=sym(theme,r);
  const f=frame(data,w,hot,mode,screen.size);
  detail(f,w<=40?.57:w<=48?.49:w<=64?.4:.29);
  return obj.lightsOnly?over(f,s,r,i):f
 }
}
async function prep(directory,sizes){return directory?prepare(directory,sizes):{}}
const roles=[...systemRoles,...zoomRoles];
module.exports={artist,Painter,prep,roles,systemRoles,labels,themes,names,sym,draw,sameAsPure};
