'use strict';
const {shape,fade}=require('./optics.cjs');
// Keyed inked eyelids in source atlas coordinates. A blink replaces only the eyelids.
const blink=[.19,.51,.83,1,1,1,.85,.59,.34,.16];
function moment(index){return blink[index-81]||0}
function eyes(a,lily,progress){
 const p=progress;if(p<=0)return;
 const g=a.g;
 const regions=lily?[
  {x:158,y:197,r:-.285,w:1,mask:'M123.6 203 L130.4 199 Q130 196 131 195 L139.5 184 L134 177.2 L141.3 178.4 Q165 160 185 175 L186.5 196 Q187 209.6 171 215 Q149 224 136 210 Z'},
  {x:256,y:178,r:-.16,w:.986,mask:'M227 175 Q230 152 257 151 L266 150 L270 150 L267 153 L279 163 L288 166 L280 174 L274 188 Q258 206 237 198 L231 191 Z'}
 ]:[
  {x:152.6,y:187.9,r:-.253,w:1,mask:'M112.9 188.2 L125 179.7 L121.3 175 L130.6 172 L135 165 L140 165 C150 159 164 162 174.8 178 L175.1 192 Q176 205.5 154 208.5 C148.6 210.2 139.8 212.6 135 208 L124 200 Z'},
  {x:240.2,y:174.6,r:.042,w:.99,mask:'M214 172 Q214.5 158.2 229.9 151.8 L246.9 149.5 L249 147.6 L249.4 150 Q258 149.4 262 151.6 L268 153.5 L265.8 156.8 L273 160 L280.2 164.9 L272 175.6 L267 188 Q253.7 198.1 237.4 195 Q222 192.6 214 172 Z'}
 ];
 for(const [side,o] of regions.entries()){
  g.save();
  const zone=shape(o.mask);g.clip(zone);
  g.translate(o.x,o.y);g.rotate(o.r);if(side===1)g.scale(-1,1);
  const top='M -32 3 Q -7 '+(-40+26*p)+' 22 -1';
  const skin=a.grad(0,-24,0,25,'#ffdfd7','#fce8e1','#ffd1ca');
  const shadow=a.grad(-33,0,22,0,lily?'#dd878c':'#cf8375','#ffcfc7','#ffe3da');
  const dark=lily?'#330d21':'#211222';
  if(p>=.997)a.fill('M -50 -50 H50 V50 H-50Z',skin);
  else{
   a.fill(top+' L 42 -2 V -50 H -60 V 24 L -38 13 Z',skin);
   const y=25-35*p;
   a.fill('M -35 3 Q -5 '+(1.72*y-1.65)+' 21 0 L 38 12 V 50 H -50 V 6Z',skin);
  }
  a.line('M -31 2 Q -8 '+(-41+26.5*p)+' 20 -3',shadow,3.1);
  const ver=1-p;
  const lash='M -39 -3 L -33 -3 C -25 '+(-9-13*ver)+' 5 '+(-24-14*ver)+' 20 -2 Q 2 '+(-15-20*ver)+' -24 7 L -27 11 Z';
  a.fill(lash,a.grad(-38,0,18,-5,lily?'#53122f':'#451419',dark,'#1a1123',lily?'#491126':'#401620'));
  a.fill('M -30 '+(-5-4*ver)+' L -31 '+(-10-5*ver)+' L -20 '+(-8-5*ver)+' Z',dark);
  g.restore()
 }
}
// The circlet costume has a wider jaw and a lighter fringe. Ink its own eye creases and lashes.
function iceEyes(a,v){
 if(v<=0)return;
 const g=a.g;
 const eyeset=[
  [0, 'M113.7 197.7 Q122.9 194 126.2 185 L129.4 182 L125 176.3 L133.9 177.9 L137.8 173.2 L137.6 170.6 L143.8 171 C158 165.6 168.1 166.2 185.6 183.26 L184.9 187.7 Q184.5 200.6 180.8 206.1 Q170.9 217.9 151 216.1 L141.2 212.4 L135.2 210.7 L130.3 205.5 L125.4 203.3 Z'],
  [1, 'M226.9 180.2 Q231 158 252.2 154.6 L262.9 152.66 L262 155.6 L277.3 155.5 L276.5 160.4 L286.4 166.2 L296.1 167.1 L287.7 177.6 L282.5 190.1 L275.3 195.9 C264.6 204.5 240.8 201.3 235.8 195.8 Z']
 ];
 for(const [side,d] of eyeset){
  g.save();g.clip(shape(d));
  if(side)g.transform(-1,.0,0,1,295,167);else g.translate(115,197);
  if(side)g.transform(1,.424,0,1,0,0);else g.transform(1,-.194,0,1,0,0);
  let eyeShade=a.grad(0,0,67,0,'#eea096',[.25,'#ffd3c9'],[.7,'#ffe7df'],'#ffebe3');
  let patch=a.grad(0,-30,0,28,'#f7b6a9',[.38,'#ffdfd5'],[.63,'#ffe8e1'],'#ffd3c9');
  const lift=side?1.1:0;
  const inside=(side?-11:-1)+5*v+lift,mid=-30+(side?16:20)*v,lower=6+8*v;
  const lash='M .8 '+(1+5*v)+' Q 8 '+(2+5*v)+' 15 '+(-8+10*v)+' C 31 '+mid+' 53 '+(mid+2)+' 67 '+inside;
  let end=side?-11:-1;
  let edge=lash+' L78 '+(end+10)+' V-61 H-9 V10Z';
  if(v>.98)a.fill('M-15 -60H90V55H-15Z',patch);
  else{
   a.fill(edge,patch);
   a.fill('M1 6 C 24 '+(38-42*v)+' 51 '+(44-49*v)+' 67 '+(inside+3)+' L76 '+(inside+6)+' V65 H-9 Z',patch)
  }
  a.fill('M0 -22 H19 L23 48 H0 Z',a.grad(0,0,22,0,'#d87961ee','#fba69777','#fecfbf00'));
  a.line('M23 '+(mid*.47-4)+' Q 42 '+(mid*1.27-6)+' 60 '+(mid*.57-5),eyeShade,2.05);
  const wing=lash+' C51 '+(mid+8)+' 34 '+(mid+10)+' 23 '+lower+' Q 14 '+(lower-4)+' .8 '+(1+5*v)+'Z';
  const colour=a.grad(0,0,67,0,'#220d12','#240e19','#140918','#521d23');
  a.fill(wing,colour);
  a.fill('M21 '+(-10+12*v)+' L12 '+(-17+12*v)+' Q19 '+(-14+12*v)+' 33 '+(-17+12*v)+'Z',colour);
  g.restore()
 }
}
module.exports={eyes,moment,iceEyes};
