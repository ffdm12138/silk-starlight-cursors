'use strict';
// An illustration drawn directly from the shared vector tools, without
// screenshots, operating system assets or a local artwork dependency.
const fs=require('node:fs'),path=require('node:path');
const {createCanvas}=require('@napi-rs/canvas');
const {root}=require('../src/catalog.cjs');
const {extraById,extraPalettes}=require('../src/extra-catalog.cjs');
const {artist,draw}=require('../src/collection.cjs');
const w=1200,h=482;
const canvas=createCanvas(w,h),g=canvas.getContext('2d');
const grad=g.createLinearGradient(0,0,w,240);
for(const [t,c] of [[0,'#082c31'],[.29,'#101f2b'],[.53,'#241d32'],[.86,'#0b233e'],[1,'#0d1e35']])grad.addColorStop(t,c);
g.fillStyle=grad;g.fillRect(0,0,w,h);
const tones=['#83f8d6','#ffbadf','#8ad7ff'];
const gold='#edd29e';
function label(s,x,y,font,color){
 g.font=font;g.fillStyle=color;g.textAlign='center';g.textBaseline='middle';g.fillText(s,x,y);
}
function line(x,y,X,Y,c){
 g.beginPath();g.moveTo(x,y);g.lineTo(X,Y);g.strokeStyle=c;g.lineWidth=1;g.stroke();
}
function flare(x,y,r,color){
 g.save();g.translate(x,y);g.scale(r,r);g.beginPath();g.moveTo(0,-1);
 g.quadraticCurveTo(.08,-.08,1,0);g.quadraticCurveTo(.08,.08,0,1);
 g.quadraticCurveTo(-.08,.08,-1,0);g.quadraticCurveTo(-.08,-.08,0,-1);
 g.closePath();g.fillStyle=color;g.fill();g.restore();
}
function paint(id,p,x,y,side){
 const theme=extraPalettes[p].theme;
 g.save();g.translate(x-side/2,y-side/2);g.scale(side/32,side/32);
 draw(artist(g,theme,6/120),theme,id,6,null);
 g.restore();
}
const heading=['ArrowCrosshair','ArrowPrecision','ArrowMove','HandCrosshair'];
for(const [i,r] of heading.entries()){
 const p=[0,1,2,0][i],x=150+300*i,y=113;
 const tint=g.createRadialGradient(x,y,0,x,y,130);
 tint.addColorStop(0,tones[p]+'18');tint.addColorStop(1,tones[p]+'00');
 g.fillStyle=tint;g.fillRect(x-140,y-130,280,260);
 g.beginPath();g.arc(x,y,85,0,2*Math.PI);g.strokeStyle=tones[p]+'30';g.lineWidth=1;g.stroke();
 for(const [a,radius] of [[-Math.PI/6,3.8],[Math.PI*.79,5.3]]){
  flare(x+85*Math.cos(a),y+85*Math.sin(a),radius,tones[p]);
 }
 paint(r,p,x,y,151);
 label(extraById.get(r).name,x,228,'24px "STZhongsong", "Microsoft YaHei", serif','#f0f7fc');
 label(r,x,257,'italic 18px Georgia, serif',tones[p]);
}
line(35,294.5,453,294.5,'#d7c69955');line(747,294.5,1165,294.5,'#d7c69955');
flare(474,294,6,gold);flare(726,294,6,gold);
label('92  APPLICATION  TOOLS',600,295,'16px Georgia, serif',gold);
const lower=['LaserPointer','FormatPainter','Eyedropper','Eraser','Comment','ColResize','Grab','CropNE','ZoomArea'];
for(const [i,r] of lower.entries()){
 const x=84+i*129;
 paint(r,(i+2)%3,x,372,91);
 label(extraById.get(r).short,x,443,'18px "Microsoft YaHei", sans-serif','#d4e5ed');
}
fs.writeFileSync(path.join(root,'docs/tools.png'),canvas.toBuffer('image/png'));
