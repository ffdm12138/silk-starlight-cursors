'use strict';
const {ExtraTool}=require('./extra-tools.cjs');
const {cos,tone}=require('./optics.cjs');

// These combinations are specific to Office. They live in the optional
// PowerPoint package and do not change the 92 general-purpose tool names.
const pptLabels=new Map([
 ['ArrowPainter','箭头与格式刷'],['TextPainter','文字格式刷'],['VerticalPainter','竖排文字格式刷'],
 ['ArrowPencil','箭头与编辑笔'],['PencilDisabled','禁止绘制'],
 ['PointCancel','取消控制点'],['PointInsert','在线段上插入顶点'],['PointSquare','方形控制点'],
 ['PencilNW','绘制左上角'],['PencilNE','绘制右上角'],['PencilSW','绘制左下角'],['PencilSE','绘制右下角'],
 ['BarAbove','分隔线上方'],['BarBelow','分隔线下方'],['BarBoth','分隔线两侧']
]);

class PresentationTool extends ExtraTool{
 roller(x,y,k){
  const {a}=this;
  a.at(x,y,0,k,()=>this.slides('FormatPainter'));
 }
 painter(r){
  const {a,p}=this;
  if(r==='ArrowPainter'){
   const tip=this.blade(p.iceMode?4.32:2.81,2.71,.755);
   this.roller(11.98,11.75,.586);
   return tip;
  }
  const vertical=r==='VerticalPainter';
  // The I-beam marks the insertion point.
  this.roller(1.16,1.24,.713);
  const hot=vertical?[16.75,24.19]:[24.19,16.25];
  a.at(...hot,vertical?Math.PI/2:0,1,()=>{
   this.thread('M0 -10.55 V10.55 M-3.79 -10.7 Q0 -11.78 0 -8.5 Q0 -11.78 3.79 -10.7 M-3.79 10.7 Q0 11.78 0 8.5 Q0 11.78 3.79 10.7',1.96,1.11);
   a.line('M-.3 -8.73 V8.73',p.ivory,.86);
   this.gem(0,0,2.14);
  });
  return hot;
 }
 vertex(r){
  const {a,p,t}=this;
  a.at(16,16,r==='PointCancel'?Math.PI/4:0,1,()=>{
   const cancel=r==='PointCancel',h=cancel?12.22:11.66;
   a.repeat(4,i=>{
    this.thread('M0 -'+h+' V-2.8',cancel?3.25:2.34,1.26);
    a.line('M-.44 -10.85 V-4.16',tone(p.gold,p.ivory,cos(t+i/4)),1.12);
   });
   if(cancel)this.gem(0,0,3.52);
   else{
    this.enamel('M-5.36 -5.36 H5.36 V5.36 H-5.36 Z',-6,6,1.86);
    a.fill('M-3.74 -3.74 H3.74 V3.74 H-3.74 Z',a.grad(-4,-4,4,4,p.edge,p.deep,p.ink));
    if(r==='PointInsert')this.plus(1,0,0,.577);
    else this.gem(0,0,3.08);
   }
   a.glint(-.15,-8.09+1.8*cos(t),1.31+a.flash,.82);
  });
  return [16,16];
 }
 pen(r){
  const {a,p}=this;
  if(r==='ArrowPencil'){
   const hot=this.blade(p.iceMode?4.32:2.81,2.71,.755);
   this.stylus('Pencil',16.3,27.39,.556);
   return hot;
  }
  if(r==='PencilDisabled'){
   this.stylus('Pencil',4.91,27.18,1.043);
   a.forbidden(11.06,11.16,.618);
   return [4.91,27.18];
  }
  // Reflect the corner and the pencil as a pair. The nib sits exactly
  // where both ruled lines meet in every orientation.
  const left=r.endsWith('W'),upper=r.charAt(6)==='N';
  const hot=[left?5.71:26.29,upper?5.71:26.29];
  a.at(...hot,0,left?1:-1,()=>{
   this.thread('M0 -19.55 V0 H19.55',2.11,1.19);
   a.line('M.28 -13.6 V-7.75 M7.75 -.28 H13.6',p.ivory,1.02);
   this.stylus('Pencil',0,0,.839);
  },upper?-1:1);
  return hot;
 }
 bar(r){
  const {a,p}=this;
  a.at(16,16,0,1,()=>{
   this.thread('M-11.6 0 H11.6',2.45,1.16);
   for(const side of [-1,1]){
    if((side<0&&r==='BarBelow')||(side>0&&r==='BarAbove'))continue;
    a.at(0,0,side>0?Math.PI:0,1,()=>{
     this.thread('M0 -2 V-7.55',2.46,1.18);
     this.head(0,-7.28,0,.811);
    });
   }
   a.line('M-10.43 -.42 H-3.89',p.ivory,.94);
   this.gem(0,0,2.83);
  });
  return [16,16];
 }
 draw(id){
  if(id.endsWith('Painter'))return this.painter(id);
  if(id.startsWith('Point'))return this.vertex(id);
  if(id.startsWith('Bar'))return this.bar(id);
  return this.pen(id);
 }
}
const drawPpt=(a,id)=>new PresentationTool(a).draw(id);
module.exports={drawPpt,pptLabels};
