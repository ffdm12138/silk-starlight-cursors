'use strict';
const {Atelier,shape,lozenge,TAU,cos,clamp,tone,fade,circle,starPath}=require('./optics.cjs');
class Glyphs extends Atelier{
 // All radial tools are drawn in opposed pairs so the optical centre remains still.
 resize(x,y,angle=0,four=false,scale=1){
  const p=this.p,m=this.wave,t=this.t;
  this.at(x,y,angle,scale,()=>{
   const n=four?4:2,span=four?13.65:13.32,arm=four?4.21:5.08;
   const bar=four?'M 0 -8 L 0 8 M -8 0 L 8 0':'M 0 -9 L 0 9';
   this.stroke(bar,this.rad(0,0,9,p.edge,p.bright,p.pearl),1.75,1.15,.57);
   this.repeat(n,()=>{
    const end=shape('M 0 '+(-span)+' L '+arm+' -6.94 Q '+(arm+.5)+' -6.03 '+(arm-.38)+' -6.02 L 0 -7.17 L '+(-arm+.38)+' -6.02 Q '+(-arm-.5)+' -6.03 '+(-arm)+' -6.94 Z');
    this.rim(end,this.grad(0,-span,0,-5.7,p.ivory,p.frost,p.accent),1.46,.53);
    this.clip(end,()=>{
     this.fill([[0,-span+.55],[.02,-7.2],[arm,-6.18]],this.grad(0,-12.4,3,-6.4,p.pearl,p.ice,p.blue));
     this.fill([[0,-span+1.32],[-.01,-7.2],[-arm,-6.25]],this.grad(0,-10,0,-6,p.ivory,p.bright));
     this.fill([[0,-span+1.4],[1.35,-8.91],[0,-8.23],[-1.35,-8.91]],tone(p.pearl,p.ivory,m));
     this.glass(end,-13,-6,.98,.32)
    });
    this.line(end,p.ink,1.22);
    this.line('M -1.18 -6.17 L 1.18 -6.17',p.deep,1.61);
    this.line('M -.77 -6.42 L .77 -6.42',p.bright,.79);
    this.line('M -.86 -5.4 L .86 -5.4',p.metal,.74);
    this.line('M 0 -5.08 L 0 -4.04',fade(p.pearl,.45+.53*cos(t+.29)),.66);
   });
   this.jewel(0,0,2.98,-angle)
  })
 }
 precision(x,y,sc=1,mini=false){
  const p=this.p,t=this.t,H=this.flash;
  this.at(x,y,0,sc,()=>{
   const k=mini?1.08:1;
   this.repeat(4,()=>{
    let d=shape('M 3.92 -9.17 A 10.2 10.2 0 0 1 9.17 -3.92 L 6.89 -4.50 Q 5.95 -6.08 4.5 -6.89 Z');
    this.rim(d,this.grad(3,-9,9,-3,p.bright,p.pearl,p.accent),1.1*k,.46*k);
    this.line('M 5.38 -8.02 Q 7.16 -6.87 8.11 -5.2',fade(p.pearl,.36+.60*cos(t-.21)),.54);
    this.stroke(mini?'M 0 -13.1 L 0 -4.26':'M 0 -13.1 L 0 -3.42',this.grad(0,-13.2,0,-3.4,p.bright,p.pearl,p.ivory),1.22*k,1.02*k,.46);
    this.line('M 0 -12.67 L 0 -9.82',tone(p.accent,p.bright,this.wave),1.21*k);
    let y=-11.3+5.6*cos(t+.03);
    this.glint(0,y,.58+.74*H,.85)
   });
   // The central four pixels stay clear for pixel-accurate work.
  })
 }
 text(x,y,sc=1){
  const p=this.p,t=this.t;
  this.at(x,y,0,sc,()=>{
   const body=shape(('M -5 -12.92 Q -2 -12.9 0 -11.98 Q 2 -12.9 5 -12.92 L 5 -10.31 Q 1.07 -10.37 1.07 -8.96 L 1.07 8.96 Q 1.07 10.37 5 10.31 L 5 12.92 Q 2 12.9 0 11.98 Q -2 12.9 -5 12.92 L -5 10.31 Q -1.07 10.37 -1.07 8.96 L -1.07 -8.96 Q -1.07 -10.37 -5 -10.31 Z').replaceAll('1.07','.80'));
   this.rim(body,this.rad(0,0,13,p.pearl,p.ivory,p.ice),1.46,.52);
   this.clip(body,()=>this.repeat(2,()=>{
    this.fill([[-.63,-10.15],[.68,-10.15],[.51,.03],[-.52,.03]],this.grad(0,-10,0,0,p.accent,p.frost,p.ivory));
    this.glass('M -.60 -10.92 L .60 -10.92 L .60 -.7 L -.60 -.7 Z',-11,0,.97,.15);
    this.glint(0,-2-6.45*cos(t-.38),.7+.27*this.flash,.92)
   }));
   this.repeat(2,()=>{
    this.line('M -4.38 -11.51 L -2.23 -11.32',p.bright,.87);
    this.line('M 4.38 -11.51 L 2.23 -11.32',p.bright,.87);
    this.jewel(0,-11.54,1.57,0,'diamond',false)
   })
  })
 }
 forbidden(x,y,sc=1){
  const p=this.p,t=this.t,m=this.wave;
  this.at(x,y,Math.PI/4,sc,()=>{
   let ring=circle(0,0,10.65),bar=shape('M 0 -10.62 L 0 10.62');
   const w=sc<.62?3.05:2.61,k=sc<.62?1.61:1.2;
   for(const [a,b] of [[p.halo,w+2*k+1.16],[p.ink,w+2*k],[this.rad(0,0,12.4,p.ivory,[.70,p.ivory],[.82,p.ice],[.94,p.accent],p.blue),w]]){
    this.line(ring,a,b);this.line(bar,a,b)
   }
   this.line(ring,fade(p.pearl,.64),.61);
   this.repeat(2,()=>{
    this.fill([[0,-10.3],[-1.13,-7.1],[0,-3.91],[1.13,-7.1]],this.grad(0,-9,0,-3,p.blue,p.bright,p.frost));
    this.glass('M -1 -10 H 1 V 0 H -1 Z',-10,0,.95,.48);
    let a=(.4+t*2)*Math.PI;
    this.at(0,0,a,1,()=>{this.glint(0,-10.63,1.17+.7*m,.84);this.line('M -2.42 -10.37 Q 0 -10.95 2.42 -10.37',fade(p.ivory,.55+.4*m),.79)});
   })
  })
 }
 up(x,y,sc=1){
  const p=this.p,m=this.wave;
  this.at(x,y,0,sc,()=>{
   const a=shape('M 0 0 L 8.5 10.94 Q 8.8 11.66 8.1 11.56 L 2.44 9.75 L 2.44 22.8 L 0 26 L -2.44 22.8 L -2.44 9.75 L -8.1 11.56 Q -8.8 11.66 -8.5 10.94 Z');
   this.rim(a,this.grad(0,0,0,26,p.ivory,[.34,p.ice],[.42,p.blue],[.49,p.ivory],[.79,p.frost],p.edge),1.65,.61);
   this.clip(a,()=>{
    this.pair(()=>{
     this.fill([[0,1.28],[7.93,10.95],[0,8.53]],this.grad(0,1,4,10.5,p.ivory,p.pearl,p.accent));
     this.fill([[0,2],[2.72,8],[0,9]],p.ivory);
     this.line('M 0 8.16 L 7.1 10.5',p.blue,.72);
     this.line('M 0 8.94 L 6.4 10.63',p.metal,.52);
    });
    this.fill([[0,9.9],[1.05,12.6],[0,20.46],[-1.05,12.6]],tone(p.ice,p.bright,m));
    this.glass(a,1,23,.76,.22)
   });
   this.line(a,p.ink,1.36);
   this.jewel(0,20.8,2.78,0,'long')
  })
 }
 busy(x,y,sc=1,mini=false){
  const p=this.p,t=this.t,m=this.wave;
  this.at(x,y,0,sc,()=>{
   const omega=TAU*t;
   if(!p.lily){
    this.at(0,0,omega,1,()=>this.repeat(2,()=>{
     const q=shape('M -11.96 1.81 C -13.61 -4.62 -9.71 -12.65 -.81 -12.69 C 3.02 -12.73 6.57 -10.5 8.6 -7.19 C 4.11 -9.37 -2.89 -9.28 -6.42 -4.41 Q -8.84 -1.04 -8.36 2.93 L -11.96 1.81 Z');
     this.rim(q,this.grad(-10,0,4,-12,p.edge,p.accent,p.ice,p.ivory),mini?2.16:1.47,mini?.88:.56);
     this.clip(q,()=>{
      this.fill('M -11.72 1.6 Q -12.89 -6.21 -6.08 -10.22 C -9.8 -6.29 -9.17 1.7 -8.5 2.64 Z',this.grad(-10,-9,-9,2,p.ice,p.bright,p.blue));
      this.line('M -10.2 -.91 Q -8.71 -14.35 4.54 -9.93',fade(p.pearl,.91),1.12);
      this.glass(q,-12.8,2.5,.78,.2)
     });
     this.line(q,p.ink,mini?1.85:1.23);
     this.at(-9.97,1.79,.26,1,()=>this.fill(lozenge(1.15,1.38,.04),p.metal));
     if(!mini)this.glint(-6.55,-8.99,1.2+.87*m,.85)
    }));
   }else{
    this.at(0,0,omega,1,()=>this.repeat(6,i=>{
     const q=shape('M 0 -13.03 C 4.22 -10.61 4.41 -6.72 0 -4.14 C -4.41 -6.72 -4.22 -10.61 0 -13.03 Z');
     const lit=cos(t+i/3);
     this.rim(q,this.grad(0,-13,0,-4,p.ivory,tone(p.ice,p.bright,lit),p.blue),mini?1.95:1.27,mini?.62:.46);
     this.fill('M 0 -11.68 Q 4.41 -8.25 0 -5.03 Z',this.grad(0,-11.89,0,-4.96,p.pearl,p.accent,p.blue));
     this.fill([[0,-11.49],[.63,-8.37],[0,-6],[-.63,-8.37]],fade(p.ivory,.68+.31*lit));
     if(!mini)this.glint(0,-9.35,1.38*lit,.86)
    }));
   }
   this.jewel(0,0,mini?4.5:3.87,0,'diamond')
  })
 }
}
module.exports={Glyphs};
