'use strict';
// Illustrated examples from the same vector paths as the add-in.
const fs=require('node:fs'),path=require('node:path');
const {createCanvas}=require('@napi-rs/canvas');
const {root}=require('../src/catalog.cjs');
const {extraPalettes}=require('../src/extra-catalog.cjs');
const {artist,draw}=require('../src/collection.cjs');
const width=1260,height=640;
const canvas=createCanvas(width,height),g=canvas.getContext('2d');
const ink=['#8df2d4','#ffc0e6','#a0dbff'];
const bg=g.createLinearGradient(0,0,width,130);
for(const [k,c] of [[0,'#092c30'],[.33,'#131f30'],[.54,'#2a2034'],[1,'#0c253f']])bg.addColorStop(k,c);
g.fillStyle=bg;g.fillRect(0,0,width,height);
function text(label,x,y,size,fill,font='"Microsoft YaHei", sans-serif'){
 g.font=size+'px '+font;g.fillStyle=fill;g.textAlign='center';g.textBaseline='middle';g.fillText(label,x,y);
}
function line(x,y,X,Y,color,w=1){
 g.beginPath();g.moveTo(x,y);g.lineTo(X,Y);g.strokeStyle=color;g.lineWidth=w;g.stroke();
}
function square(x,y,size,c){
 g.fillStyle=c;g.fillRect(x-size/2,y-size/2,size,size);
}
function icon(role,p,x,y,size){
 const theme=extraPalettes[p].theme;
 g.save();g.translate(x-size/2,y-size/2);g.scale(size/32,size/32);
 draw(artist(g,theme,.05),theme,role,6,null);
 g.restore();
}
const demos=[
 ['ArrowCrosshair','箭头点准星','ArrowCrosshair'],
 ['CropNE','裁剪图片','CropNE'],
 ['ColResize','调整列宽','ColResize']
];
for(const [i,[role,label,name]] of demos.entries()){
 const x=210+420*i,y=131,color=ink[i];
 const light=g.createRadialGradient(x,y,6,x,y,191);
 light.addColorStop(0,color+'21');light.addColorStop(1,color+'00');
 g.fillStyle=light;g.fillRect(x-205,0,410,320);
 g.save();g.translate(x,y);
 if(i===0){
  g.strokeStyle=color+'85';g.lineWidth=1.55;
  g.beginPath();g.moveTo(-137,46);g.bezierCurveTo(-94,43,-74,-4,-35.6,-35.6);g.bezierCurveTo(-1,-63,51,-81,129,-47);g.stroke();
  line(-104,19,22,-82,color+'84');
  for(const [a,b] of [[-104,19],[22,-82],[-137,46],[129,-47]])square(a,b,7,color+'a8');
 }else if(i===1){
  g.fillStyle=color+'12';g.fillRect(-115,-43,188,122);
  g.strokeStyle=color+'89';g.lineWidth=1.25;g.strokeRect(-115,-43,188,122);
  for(const k of [1,2]){
   line(-115,-43+k*122/3,73,-43+k*122/3,color+'4b');
   line(-115+k*188/3,-43,-115+k*188/3,79,color+'4b');
  }
  for(const [a,b] of [[-115,-43],[-115,79],[73,79]]){
   line(a,b,a-Math.sign(a)*18,b,color+'d1',4);
   line(a,b,a,b-Math.sign(b)*18,color+'d1',4);
  }
 }else{
  g.fillStyle=color+'1a';g.fillRect(-124,-64,248,32);
  for(let k=0;k<5;k++)line(-124,k*32-64,124,k*32-64,color+'7a');
  for(const a of [-124,0,124])line(a,-64,a,64,color+'7a');
 }
 g.restore();
 icon(role,i,x+(i===1?73:0),y-(i===1?43:0),i===0?175:158);
 text(label,x,246,24,'#f1f5fa','"STZhongsong","Microsoft YaHei",serif');
 text(name,x,278,18,color,'Georgia,serif');
}
line(42,331,470,331,'#f4dcad68');line(790,331,1218,331,'#f4dcad68');
text('15   POWERPOINT   TOOLS',630,332,17,'#edd29e','Georgia,serif');
const rows=[
 [['ArrowPainter','对象格式刷'],['TextPainter','文字格式刷'],['VerticalPainter','竖排格式刷'],['ArrowPencil','箭头与笔'],
  ['PencilDisabled','禁止绘制'],['PointCancel','取消顶点'],['PointInsert','插入顶点'],['PointSquare','方形顶点']],
 [['PencilNW','左上角'],['PencilNE','右上角'],['PencilSW','左下角'],['PencilSE','右下角'],
  ['BarAbove','分隔线上方'],['BarBelow','分隔线下方'],['BarBoth','分隔线两侧']]
];
for(const [n,row] of rows.entries())for(const [i,[role,label]] of row.entries()){
 const x=width/2+(i-(row.length-1)/2)*149,y=405+132*n;
 icon(role,Math.floor((i+n*.75)/2.7),x,y,91);
 text(label,x,y+61,18,'#deebf1');
}
fs.writeFileSync(path.join(root,'docs/powerpoint.png'),canvas.toBuffer('image/png'));
