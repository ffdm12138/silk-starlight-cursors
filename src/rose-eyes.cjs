'use strict';
const {shape,cos,fade}=require('./optics.cjs');
// Eye geometry follows the second, reference-matched Cyrene drawing. She closes the lids downward.
function roseEyes(a,progress){
 const g=a.g,t=a.t;
 const defs=[
  {x:151,y:231,rotation:-.055,mask:'M109.1 223 Q120 222.2 125 219.6 L120.6 217.6 L132.7 216.5 L131 212 L139.7 213.4 Q157.7 210.7 168 220.9 L171.4 228.7 Q169.3 236.8 164.4 241.4 C148.7 247.8 135 244 126 239 L119.4 232.1 Z'},
  {x:232,y:225.5,rotation:-.043,mask:'M209.7 222.2 Q219 207.9 239 207 L245.5 204.1 L243.9 207.5 L255.9 205.5 L255 209 L274.4 212.5 L264.6 221.9 L260.2 226.6 Q254 239 238 239 L221 238 Q213.2 236.4 209.7 222.2 Z'}
 ];
 for(const [i,d] of defs.entries()){
  const k=progress;
  if(k===0){
   const m=cos(t-.22+i*.025);
   a.glint(d.x,d.y,3.74+3.96*m,.63+.37*m);
   continue;
  }
  g.save();
  g.clip(shape(d.mask));g.translate(d.x,d.y);g.rotate(d.rotation);
  if(i===1)g.scale(-1,1);
  const edge=-14+20*k,h=-23+35*k,b=-4+8*k;
  const skin=a.grad(-42,0,17,12,'#d95a92',[.24,'#e698ab'],[.52,'#ffe2db'],'#ffdfdb');
  const arc='M -34 '+edge+' Q -8 '+h+' 21 '+b;
  if(k>=.995)a.fill('M -60 -50 H50 V50 H-60 Z',skin);
  else{
   a.fill(arc+' L 40 -3 V -45 H-60 V 15 L -43 16Z',skin);
   a.fill('M -35 4 Q -8 '+(26-k*14)+' 20 2 L35 7 V48 H-60 V7Z',skin)
  }
  a.line(arc,'#f0ada5',3.25);
  const q=shape('M -42 '+(edge-4)+' L -33 '+(edge-2)+' Q -10 '+(h-3)+' 21 '+(b-1)+' L 22 '+(b+2)+' Q -7 '+(h+10)+' -32 '+(edge+6)+' Z');
  a.fill(q,a.grad(-35,-3,21,0,'#4d122b','#230d23','#400c25'));
  a.fill([[-25,edge],[-28,edge-5],[-15,edge+.98]],'#410e25');
  g.restore()
 }
}
module.exports={roseEyes};
