'use strict';
const {shape,TAU,cos,tone,circle}=require('./optics.cjs');
const {Tools}=require('./tools.cjs');
const {dragonLoop}=require('./dragon.cjs');
class Center extends Tools{
 centerRole(r){
  const p=this.p,t=this.t,m=this.wave;
  switch(r){
   case 'Arrow':this.star(16,16,1,1);return;
   case 'AppStarting':
    if(!p.lily)return dragonLoop(this,16,16,1,false,true);
    this.at(16,16,TAU*t,1,()=>this.repeat(2,()=>{
     const arc=shape('M -12.49 -1.7 C -11.95 -10.13 -3.16 -15.99 6.20 -11.5 C .44 -12.48 -7.52 -9.24 -8.16 -2.85 L -10.8 .38 Z');
     this.rim(arc,this.grad(-12,0,0,-12,p.accent,p.bright,p.pearl),1.33,.56);
     this.line('M -10.5 -3.49 Q -9.52 -8.27 -5.02 -10.69',p.ivory,.89);
     this.glint(-8.82,-7.20,1.1+this.flash)
    }));
    this.star(16,16,.541,1);return;
   case 'Help':
    this.at(16,16,0,1,()=>{
     this.repeat(2,()=>{
      const hook=shape('M -11.37 -5.78 C -11.37 -13.46 -2.03 -12.56 -2.03 -6.81 C -2.03 -3.92 -6.59 -4.05 -6.59 -.82');
      this.stroke(hook,this.grad(-9,-11,-4,0,p.pearl,tone(p.ice,p.accent,m),p.frost),2.49,1.37,.6);
      this.line('M -10.86 -8.15 Q -10.27 -9.92 -8.42 -10.82',p.ivory,.93);
      this.glint(-8.44+3.01*cos(t-.46),-11.06,.53+this.flash,.9);
      this.at(-6.59,4.32,0,1,()=>this.rim(circle(0,0,1.58),tone(p.accent,p.bright,m),1.31,.52))
     });
     this.jewel(0,0,1.85)
    });return;
   case 'NWPen':
    this.at(16,16,Math.PI/4,1,()=>{
     this.repeat(2,()=>{
      const b=shape('M 0 -2.26 L -5.28 -8.74 L -4.73 -13.56 Q 0 -11.68 4.73 -13.56 L 5.28 -8.74 Z');
      this.rim(b,this.grad(-5,-8,5,-8,p.blue,p.ice,p.pearl,p.bright,p.blue),1.34,.55);
      this.line('M -4.62 -11.14 Q 0 -9.83 4.62 -11.14',p.ink,1.18);
      this.line('M -3.86 -11.99 Q 0 -10.94 3.86 -11.99',p.rim,.73);
      this.line('M 0 -2.76 L 0 -7.34',p.ink,.92);
      this.fill(circle(0,-7.69,1.23),p.deep);
      this.glint(-2.88,-8.73,.64+this.flash)
     });
     this.jewel(0,0,1.95,-Math.PI/4);
    });return;
   case 'UpArrow':
    this.at(16,16,0,1,()=>{
     this.repeat(2,()=>{
      const s=shape('M 0 -13.55 L 8.51 -5.29 L 8.01 -1.57 L 0 -7.18 L -8.01 -1.57 L -8.51 -5.29 Z');
      this.rim(s,this.grad(0,-13.5,0,-2,p.pearl,p.ice,p.accent),1.52,.57);
      this.pair(()=>{
       this.fill([[0,-12.24],[.12,-9.23],[7.58,-3.26]],this.grad(0,-13,7,-4,p.ivory,p.bright));
       this.line('M .1 -8.78 L 6.69 -3.95',p.ivory,.74);
      });
      this.glass(s,-13.55,-1.57,.7,.29)
     });
     this.jewel(0,0,3.85)
    });return;
   case 'Hand':
    this.at(16,16,Math.PI/4,1,()=>{
     this.repeat(2,()=>{
      const a=shape('M 4.39 -1.16 V -7.1 C 4.39 -13.92 -4.39 -13.92 -4.39 -7.1 V -4.45 Q -4.39 -.93 -.36 .24');
      this.stroke(a,this.grad(0,-11.81,0,.24,p.ivory,p.ice,p.accent),2.5,1.27,.53);
      this.line('M 1.73 -11.24 Q -.72 -12.4 -2.87 -10.55',p.pearl,.87);
      this.glint(-1.24+2.9*cos(t+.31),-11.84,.78+this.flash);
     });
     this.stroke('M 0 -4.47 L 0 4.47',this.rad(0,0,4.8,p.bright,p.pearl),1.75,1.17,.38);
     this.jewel(0,0,1.92,-Math.PI/4)
    });return;
   case 'Pin':
    this.at(16,16,Math.PI/4,1,()=>{
     this.repeat(2,()=>{
      this.pin(0,-8.02,.897);
      this.glint(-2.48,-11.73,.61+this.flash)
     });
     this.jewel(0,0,1.62,-Math.PI/4);
    });return;
   case 'Person':
    this.at(16,16,0,1,()=>{
     this.repeat(2,()=>{
      this.person(-6.88,-5.41,.968);
      this.stroke('M -6.22 4.25 Q -5.93 7.92 -2.31 8.14',tone(p.bright,p.ivory,m),1.28,1.05,.5);
     });
     this.jewel(0,0,2.16)
    });return;
   default:throw Error(r)
  }
 }
}
module.exports={Center};
