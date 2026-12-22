'use strict';
const {shape,lozenge,TAU,cos,clamp,tone,fade,circle,starPath}=require('./optics.cjs');
const {Glyphs}=require('./glyphs.cjs');
class Tools extends Glyphs{
 nib(x,y,sc=1){
  const p=this.p,m=this.wave,t=this.t;
  this.at(x,y,Math.PI/4,sc,()=>{
   // Satin grip, enamel body and split gold nib, all referenced to the nib's tip.
   const body=shape('M 0 0 L -3.78 -7.76 L -3.78 -22.88 C -3.8 -26.5 -2.76 -30.04 0 -32.26 C 2.76 -30.04 3.8 -26.5 3.78 -22.88 L 3.78 -7.76 Z');
   this.rim(body,this.grad(-3.63,0,3.63,0,p.edge,p.bright,p.pearl,p.ice,p.blue),1.62,.64);
   this.clip(body,()=>{
    this.fill('M 0 -.5 L -3.83 -7.45 L -3.8 -8.87 Q 0 -7.29 3.86 -8.87 L 3.9 -7.45 Z',this.grad(-3.8,-3,3.81,-3,p.gold,p.rim,p.ivory,p.rim,p.gold));
    this.line('M 0 -.46 V -4.77',p.ink,.74);this.fill(circle(0,-4.65,.95),p.ink);
    this.fill('M -4 -8.82 Q 0 -6.84 4 -8.82 L 4 -12.36 Q 0 -10.44 -4 -12.36 Z',p.deep);
    this.line('M -4 -8.61 Q 0 -6.84 4 -8.61',p.ink,.91);
    this.line('M -4 -10.18 Q 0 -8.22 4 -10.18',p.metal,1.04);
    this.fill('M -4 -23.1 Q 0 -20 4 -23.1 L 4 -33 L -4 -33 Z',this.grad(-3,-26,3,-26,p.accent,p.pearl,p.bright,p.edge));
    this.line('M -3.78 -23.4 Q 0 -19.8 3.78 -23.4',p.ink,.88);
    this.line('M -3.78 -24.2 Q 0 -20.6 3.78 -24.2',p.rim,.62);
    this.line('M -1.58 -19.3 V -12.8',fade(p.ivory,.97),1.15);
    this.glass(body,-31,-9,.74,.05)
   });
   this.line(body,p.ink,1.39);
   this.jewel(0,-21.29,2.87,0,'long');
   this.glint(-1.62,-13.6-4*cos(t-.17),.72+.79*m)
  })
 }
 hand(x,y,sc=1){
  const p=this.p,t=this.t,m=this.wave;
  this.at(x,y,0,sc,()=>{
   const fingers=shape('M -2.31 12.94 L -2.31 2.39 C -2.31 1.00 -1.42 0 0 0 C 1.39 0 2.37 .92 2.37 2.44 L 2.37 9.98 C 3.42 8.81 6.25 8.88 7.08 10.88 C 8.58 9.83 10.98 10.46 11.56 12.1 C 13.21 11.44 15.75 12.34 15.75 15.01 L 15.75 16.96 C 15.75 20.4 14.42 21.71 13.31 23.61 L 12.8 25.51 L -.15 25.51 Q -.3 24.15 -1.77 22.68 L -7.09 16.32 C -8.13 14.95 -7.96 13.56 -6.84 12.72 Q -5.09 11.55 -2.31 14.07 Z');
   this.rim(fingers,this.grad(-1,9,11.36,23,p.ivory,[.46,p.pearl],[.78,p.frost],p.ice),sc<.7?1.95:1.64,sc<.7?.78:.57);
   this.clip(fingers,()=>{
    this.fill('M -7.68 13.2 Q .63 23.68 9.7 20.87 Q 14.64 19.32 15.81 14.6 L 16.4 25.04 L .27 26 L -8.54 16 Z',this.grad(3,17,4,25,fade(p.ice,.1),p.ice,p.accent));
    this.fill('M -.11 .88 Q 1.83 .77 1.84 2.44 L 1.84 12.97 Q 1.19 11.39 .44 10.76 Z',this.grad(2,1,1,12,fade(p.ice,.08),fade(p.ice,.71)));
    this.line('M -1.05 2.73 L -1.05 10.86',p.pearl,.83);
    this.fill('M -2.34 13.88 Q -1.31 14.89 -.92 17.1 Q -.88 13.91 -2.34 12.14 Z',p.ice);
    for(let [u,v] of [[2.39,9.98],[7.15,10.89],[11.62,12.04]]){
     this.line('M '+u+' '+v+' V '+(v+3.04),this.grad(u,v,u,v+3.28,p.ink,p.deep,fade(p.ink,.05)),1.19);
    }
    this.glass(fingers,4,24,.35,.2)
   });
   this.line(fingers,p.ink,sc<.7?1.85:1.38);
   const band=shape('M .4 22.44 Q 6.37 23.82 12.4 22.44 Q 13.89 22.06 13.86 23.8 L 13.55 26.11 Q 13.34 27.53 11.6 27.59 L 1.15 27.59 Q -.54 27.43 -.74 26.11 L -1.05 23.8 Q -1.18 22.11 .4 22.44 Z');
   this.fill(band,this.grad(0,22,0,28,p.bright,p.accent,p.edge));
   this.line(band,p.ink,sc<.7?1.84:1.44);
   this.at(6.41,25.07,0,1,()=>{
    this.pair(()=>{
     this.fill('M 2.14 -.11 L 6.3 -1.61 L 4.53 .44 Z',p.ivory);
     this.line('M 2.63 .98 L 5.55 .77',p.rim,.54)
    });
    this.jewel(0,0,sc<.7?2.57:2.46,0,'diamond');
    this.glint(-4.04+.82*cos(t),-.33,.54+.68*m,.88)
   })
  })
 }
 question(x,y,sc=1){
  const p=this.p,t=this.t;
  this.at(x,y,0,sc,()=>{
   this.rim(circle(0,0,6.02),this.grad(0,-6,0,6,p.pearl,p.ivory,p.ice),1.33,.57);
   this.line('M -2.17 -1.99 C -2.17 -4.23 2.29 -4.52 2.29 -1.77 C 2.29 .14 0 -.14 0 1.17',p.ink,1.71);
   this.fill(circle(0,3.44,1.03),p.deep);this.glint(3.51,-3.57,.74+this.flash,.93)
  })
 }
 pin(x,y,sc=1){
  const p=this.p;
  this.at(x,y,0,sc,()=>{
   const a=shape('M 0 6.73 Q -5.35 1.58 -5.35 -1.6 C -5.35 -8.81 5.35 -8.81 5.35 -1.6 Q 5.35 1.58 0 6.73 Z');
   this.rim(a,this.grad(0,-6,0,6,p.ivory,p.frost,p.bright),1.36,.51);
   this.jewel(0,-1.53,2.01,0,'diamond');
  })
 }
 person(x,y,sc=1){
  const p=this.p,t=this.t;
  this.at(x,y,0,sc,()=>{
   this.rim(shape('M -5.38 5.82 C -5.69 -.92 5.69 -.92 5.38 5.82 Q 5.34 6.26 4.65 6.26 L -4.65 6.26 Q -5.34 6.26 -5.38 5.82 Z'),this.grad(0,1,0,6,p.ivory,p.bright,p.accent),1.4,.55);
   this.rim(circle(0,-3.08,3.13),this.grad(0,-6,0,.3,p.ivory,p.pearl,p.ice),1.39,.53);
   this.glint(.82,-4.06,1.15+.56*cos(t),.87)
  })
 }
}
module.exports={Tools};
