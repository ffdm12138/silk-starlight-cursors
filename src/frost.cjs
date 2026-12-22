'use strict';
const {Center}=require('./center.cjs');
const {Firefly,shape,circle,lozenge,tone,cos,fade,starPath,TAU,bladeAngle}=require('./optics.cjs');
const Ice={
 ...Firefly,iceMode:true,ink:'#122447',deep:'#173b73',edge:'#2154a5',blue:'#2679d5',
 accent:'#29c7ff',bright:'#73f3ff',ice:'#b9eaff',pearl:'#fcfdff',frost:'#edf8ff',ivory:'#fffcf7',
 gem:['#082e72','#0b4ab8','#0579e7','#22cfff','#7dfaff','#befbff','#fcffff'],
 rim:'#f1f7ff',metal:'#fff3c1',gold:'#d29158',base:'#0055a8',halo:'rgba(245,252,255,.96)'
};
// The butterfly's centre is the tiny warm teardrop in the collar, not a second blade.
class Frost extends Center{
 clasp(x,y,s,ang=0){
  const p=this.p,t=this.t;
  this.at(x,y,ang,s,()=>{
   const b=shape('M0 -1.23 L.86 -.08 Q.88 .81 0 1.14 Q-.88 .81 -.86 -.08 Z');
   this.line(b,p.ink,.93);this.line(b,p.rim,.48);this.line(b,'#8c482c',.18);
   this.fill(b,this.grad(0,-1.2,0,1.18,tone('#c25418','#ae451c',cos(t-.22)),tone('#e88032','#ffc560',cos(t-.04)),tone('#ffcd58','#fff6b3',cos(t+.21)),'#d36c32'));
   this.fill([[0,-.94],[.48,.01],[0,.84],[-.48,.01]],tone('#ffce6e','#fffcea',cos(t+.25)));
   this.glint(0,-.38,.35+.21*this.flash,.99)
  })
 }
 arrow(x,y,sc=1){
  let p=this.p,t=this.t,m=this.wave,mini=sc<.7;
  const span=.86;
  this.at(x,y,bladeAngle,sc*span,()=>{
   // Raise the small wing to meet the ice hairpin. Reflect the same
   // contour across the blade so both shoulders keep their original cut.
   const wx=mini?11.72:11.3,wy=mini?12.74:16;
   const wing=[[7.56,13.91],[wx,wy],[10.83,20.38],[7.1,20.1],[7.87,26.21],[3.54,24.32]];
   const a=shape([[0,0],...wing,[0,21.74],...wing.slice().reverse().map(([x,y])=>[-x,y])]);
   this.rim(a,this.grad(0,1,0,24,p.pearl,p.ice,p.blue,p.edge),mini?2.42:1.76,mini?.96:.64);
   this.clip(a,()=>{
    this.pair(()=>{
     this.fill([[0,.64],[8.82,16.48],[.01,19.85]],this.grad(0,1,0,18,p.pearl,p.frost,p.accent));
     this.fill([[0,1.2],[5.92,14.71],[2.57,15.55],[0,18.65]],this.grad(0,5,0,19,p.ivory,p.pearl,p.ice));
     this.fill([[.01,18.51],[7.45,13.55],[wx+1,wy-1.25],[11.3,20.71],[5.31,20.19]],this.grad(8,14,9,21,p.frost,p.accent,p.edge));
     this.fill([[.96,18.32],[wx-.34,wy+.05],[8.4,18.16]],this.grad(2,18,11,15,p.bright,p.ice,p.pearl));
     this.fill([[.18,19.22],[7.04,19.8],[8.63,26.76],[4.01,24.56]],this.grad(1,20,8,26,p.edge,p.accent,p.ice));
     this.fill([[1.14,18.97],[6.78,20.7],[7.29,25.27]],this.grad(3,19,8,25,p.blue,p.bright,p.pearl));
     this.line('M 2 17.41 L 7.52 13.89',p.edge,.84);
     this.line('M 2.81 18.66 L 7.33 19.87',p.ink,.94);
     this.line('M 2.48 18.38 L '+(wx-.34)+' '+(wy+.05)+' M 2.24 19.59 L 7.22 25.08',p.rim,mini?.96:.67);
     this.fill([[0,13.92],[3.54,17.63],[0,21.94]],p.deep)
    });
    this.fill([[0,1.4],[1.92,13.82],[0,16.49],[-1.92,13.82]],this.grad(0,3,0,17,p.pearl,p.frost,tone(p.ice,p.accent,m)));
    this.glass(a,1,24,.68,.24);
   });
   this.line(a,p.ink,mini?2.26:1.54);
   this.at(0,18.69,0,1/span,()=>this.clasp(0,0,mini?2.83:2.29),1);
   if(!mini)this.pair(()=>{let k=cos(t-.34);this.glint(4.27+5.54*k,17.73-1.74*k,.82+.78*cos(t-.1),.97)})
  },sc)
 }
 // Four glass wings turn round a stationary centre. Opposite pairs share a phase.
 busy(x,y,sc=1,mini=false){
  const p=this.p,t=this.t;
  this.at(x,y,0,sc,()=>{
   this.at(0,0,TAU*t-Math.PI/4,1,()=>{
    this.repeat(4,i=>{
     let m=cos(t+(i%2)*.5),q=shape('M -2.24 -3.4 L -4.56 -8.24 L -.66 -12.63 L 3.87 -8.06 L 2.04 -4.38 L .01 -2.09 Z');
     this.rim(q,this.grad(0,-12.66,0,-3,p.pearl,tone(p.ice,p.accent,m),p.edge),mini?1.97:1.4,mini?.79:.57);
     this.fill([[-.6,-11.64],[3.15,-7.91],[.27,-3.34]],this.grad(0,-11,2,-4,p.frost,p.accent,p.edge));
     this.fill([[-.6,-11.57],[-3.81,-8.08],[-.05,-6.6]],tone(p.pearl,p.bright,m));
     this.line('M-.6 -11.35 L.21 -3.65',p.rim,mini?.98:.73);
     this.line('M-3.49 -7.95 L-.08 -6.55 L2.82 -7.89',fade(p.pearl,.80),.5);
     if(!mini){this.glint(-.32,-7.14-2.8*m,.63+1.2*m,.94)}
    });
   });
   this.jewel(0,0,mini?3.62:3.18,Math.PI/4,'square');
   this.fill(lozenge(1.06,1.58,.02),tone('#ffe6a5',p.pearl,this.wave))
  })
 }
 resize(x,y,angle=0,four=false,scale=1){
  const p=this.p,t=this.t,m=this.wave;
  this.at(x,y,angle,scale,()=>{
   let axis=four?'M 0 -9 V 9 M -9 0 H 9':'M 0 -9 V 9';
   this.stroke(axis,this.rad(0,0,9,p.bright,p.pearl,p.ice),1.74,1.12,.56);
   this.repeat(four?4:2,()=>{
    this.at(0,0,0,four?.82:1,()=>{
     let cap=shape('M0 -13.39 L5.26 -8.35 L5.55 -4.83 L0 -8.24 L-5.55 -4.83 L-5.26 -8.35 Z');
     this.rim(cap,this.grad(0,-13.4,0,-4.74,p.pearl,p.ice,p.blue),1.6,.6);
     this.pair(()=>{
      this.fill([[0,-12.34],[4.57,-8.02],[4.78,-6.12],[0,-9.02]],this.grad(0,-12,4.4,-5.7,p.ivory,p.bright,p.edge));
      this.line('M0 -10.94 L4.11 -7.56',p.pearl,.61)
     });
     this.glass(cap,-12.7,-5.01,.84,.41);
     this.line(cap,p.ink,1.33)
    },1);
    this.glint(0,-9.99-.76*cos(t+.14),.85+.84*m);
    this.line('M-.71 -5.19 H.71',p.blue,1.13)
   });
   this.jewel(0,0,four?2.97:2.74,-angle,'square');
   this.fill(lozenge(.85,1.23,.05),p.rim)
  })
 }
 precision(x,y,sc=1,mini=false){
  let p=this.p,t=this.t;
  this.at(x,y,0,sc,()=>{
   this.repeat(4,()=>{
    const end=shape(('M 0 -13.46 L 2.06 -10.87 L .75 -7.47 L .38 -3.32 L -.38 -3.32 L -.75 -7.47 L -2.06 -10.87 Z').replaceAll('3.32',mini?'4.43':'3.32'));
    if(!mini){
     let b=shape('M4.29 -8.84 L8.84 -4.29 L8.91 -8.91 Z');
     this.rim(b,this.grad(4,-9,9,-4,p.bright,p.ivory,p.accent),1.19,.46);
     this.line('M6.34 -8.06 L8.03 -8.06 L8.03 -6.37',p.blue,.54)
    }
    this.rim(end,this.grad(0,-13,0,-2,p.accent,p.frost,p.ivory),mini?1.87:1.47,.55);
    this.fill(lozenge(.75,1.42,.05).map(([a,b])=>[a,b-10.37]),tone(p.edge,p.accent,this.wave));
    this.glint(0,-10.98+5.45*cos(t+.11),.77+.71*this.flash,.91)
   })
  })
 }
 text(x,y,sc=1){
  const p=this.p,t=this.t;
  this.at(x,y,0,sc,()=>{
   this.stroke('M 0 -10.7 V 10.7',this.rad(0,0,11,p.ivory,p.pearl,p.accent),1.53,1.05,.49);
   this.repeat(2,()=>{
    const cap=shape('M -4.94 -12.88 L -1.8 -12.76 L 0 -11.34 L 1.8 -12.76 L 4.94 -12.88 L 3.44 -9.87 L .02 -9.12 L -3.44 -9.87 Z');
    this.rim(cap,this.grad(0,-13,0,-9,p.pearl,p.bright,p.edge),1.37,.53);
    this.pair(()=>this.line('M3.61 -12.04 L1.2 -10.78',p.rim,.72));
    this.fill(lozenge(.85,1.1,.025).map(([a,b])=>[a,b-10.55]),tone(p.blue,p.ice,this.wave));
    this.line('M0 -8.4 V-.02',this.grad(0,-8.4,0,0,tone(p.blue,p.bright,cos(t+.17)),p.frost,p.ivory),1.18);
    this.glint(0,-2-6.12*cos(t-.27),.71+.42*this.flash,.93)
   })
  })
 }
 forbidden(x,y,sc=1){
  const p=this.p,t=this.t;
  this.at(x,y,0,sc,()=>{
   const r=10.51,b=4.35,path=shape([[-b,-r],[b,-r],[r,-b],[r,b],[b,r],[-b,r],[-r,b],[-r,-b]]),bar=shape('M-7.35 -7.35 L7.35 7.35');
   const w=sc<.7?3.23:2.59,a=sc<.7?1.57:1.22;
   for(let [col,k] of [[p.halo,w+2*a+1.16],[p.ink,w+2*a],[this.rad(0,0,12,p.pearl,p.frost,tone(p.ice,p.bright,.53*cos(t-.21)),tone(p.accent,p.blue,.6*cos(t-.415))),w]]){
    this.line(path,col,k);this.line(bar,col,k)
   }
   this.line(path,fade(p.pearl,.76),.81);
   this.repeat(2,()=>{
    this.fill([[-8.29,-6.5],[-6.51,-8.29],[-1.76,-1.76]],this.grad(-7,-7,-2,-2,p.edge,p.accent,p.ice));
    let d=-4.09+8.18*cos(t+.17);
    this.glint(d,-10.51,.91+1.17*this.flash,.97);
    this.line('M.12 .12 L-6.8 -6.8',this.grad(-6.8,-6.8,0,0,p.ice,tone(p.bright,p.pearl,cos(t-.09)),p.pearl),.88)
   })
  })
 }
 up(x,y,sc=1){
  let p=this.p,t=this.t;
  this.at(x,y,0,sc,()=>{
   let cap=shape('M0 0 L8.3 9.24 L8.86 14.02 L2.41 9.93 L2.35 20.46 L0 25.94 L-2.35 20.46 L-2.41 9.93 L-8.86 14.02 L-8.3 9.24 Z');
   this.rim(cap,this.grad(0,0,0,26,p.ivory,p.ice,p.accent,p.frost,p.blue),1.63,.61);
   this.clip(cap,()=>{
    this.pair(()=>{
     this.fill([[0,1.36],[7.83,9.74],[8.14,12.61],[0,6.36]],this.grad(0,2,8,12,p.ivory,p.ice,p.accent,p.edge));
     this.line('M.1 6.26 L7.32 11.49',p.rim,.84);
     this.line('M0 8.08 L3.01 10.18',p.blue,.94)
    });
    this.fill([[0,10],[1.59,15.63],[0,22.56],[-1.59,15.63]],this.grad(0,10,0,23,tone(p.edge,p.blue,cos(t-.34)),tone(p.bright,p.accent,cos(t-.125)),p.pearl));
    this.glass(cap,2,24,.83,.29)
   });
   this.line(cap,p.ink,1.46);
   this.clasp(0,20.12,1.94);
   this.glint(0,4.07+3.17*cos(t-.23),1.19+this.flash,.93)
  })
 }
 nib(x,y,sc=1){
  let p=this.p,t=this.t,m=this.wave;
  this.at(x,y,Math.PI/4,sc,()=>{
   const b=shape('M 0 0 L-3.48 -6.46 L-2.18 -10.23 L-2.63 -16.3 L-4.95 -21.26 L0 -32.65 L4.95 -21.26 L2.63 -16.3 L2.18 -10.23 L3.48 -6.46 Z');
   this.rim(b,this.grad(0,-32,0,-1,p.ivory,p.accent,p.edge,p.pearl,p.ice),1.67,.64);
   this.clip(b,()=>{
    this.fill([[0,-31.55],[4.4,-21.36],[0,-16.6]],this.grad(1,-31,1,-16,p.pearl,p.accent,p.edge));
    this.fill([[0,-31.55],[-4.4,-21.36],[0,-16.6]],this.grad(-2,-31,0,-17,p.pearl,p.ice,p.bright,p.blue));
    this.fill([[0,-31.55],[-1.49,-22.23],[0,-15.55],[.87,-22.94]],this.grad(0,-31,0,-17,p.pearl,p.rim,p.accent));
    this.line('M-4.21 -21.65 L0 -18.58 L4.21 -21.65',p.rim,.79);
    this.fill('M-2.09 -16 H2.09 V-9.36 H-2.09 Z',this.grad(-2,-13,2,-13,p.edge,p.bright,p.pearl,p.blue));
    this.fill('M0 0 L-3.6 -6.57 L-2.67 -9.29 H2.67 L3.6 -6.57Z',this.grad(-3,-5,3,-5,p.edge,p.ice,p.ivory,p.rim,p.blue));
    this.line('M-3 -10.39 H3',p.ink,2.4);this.line('M-3 -10.45 H3',p.metal,.81);
    this.line('M0 -.8 V-5.42',p.ink,.72);this.fill(circle(0,-5.32,.98),p.ink);
    this.glass(b,-31,-10,.72,.08)
   });
   this.line(b,p.ink,1.45);
   this.clasp(0,-16.15,2.15,Math.PI);
   this.glint(.0,-21.52-5.33*cos(t-.26),.79+1.14*m,.96)
  })
 }
 hand(x,y,sc=1){
  const p=this.p,t=this.t,m=this.wave,mini=sc<.7;
  this.at(x,y,0,sc,()=>{
   const glove=shape('M -2.14 13.02 L-2.14 2.54 Q-1.99 .03 0 0 Q2.16 .07 2.23 2.49 L2.53 9.92 Q4.59 7.99 6.93 10.65 Q9.55 9.32 11.12 12.07 Q14.54 11.29 14.94 15.14 C15.44 18.84 13.56 21.11 12.24 23.41 L12.6 25.53 L.06 25.53 L.09 23.64 L-6.8 16.43 Q-8.82 14.11 -6.81 12.63 Q-5.51 11.56 -2.14 14.39Z');
   this.rim(glove,this.grad(0,2,5,24,p.pearl,p.ivory,p.frost,p.ice),mini?2.15:1.65,mini?.91:.62);
   this.clip(glove,()=>{
    this.fill('M.43 1.16 C2.31 5.45 -.17 12.13 2.61 14.93 L2.48 1.24Z',p.ice);
    this.fill('M-8.19 12.83 Q-2.01 18.85 4.81 20.56 Q12.93 21.46 15.11 14.52 L15.26 26 L-1.98 26Z',this.grad(0,15,0,25,p.frost,p.ice,p.blue));
    this.fill('M-2.16 13.89 Q-.9 15.05 -.07 17.37 L-1.87 16.08 Z',p.ice);
    for(let [u,v] of [[2.58,9.98],[6.97,10.72],[11.19,12.04]])this.line('M'+u+' '+v+' l.36 3.11',this.grad(u,v,u,v+3.1,p.ink,p.deep,fade(p.blue,.07)),1.21);
    this.glass(glove,2,21,.36,.31)
   });
   this.line(glove,p.ink,mini?1.94:1.46);
   this.at(6.18,24.65,0,1,()=>{
    const cuff=shape('M-7.43 -3.3 L-2.61 -2.31 L0 -.64 L2.61 -2.31 L7.43 -3.3 L6.28 1.33 L3.86 2.58 L0 1.8 L-3.86 2.58 L-6.28 1.33 Z');
    this.rim(cuff,this.grad(0,-3.2,0,2.8,p.ice,tone(p.accent,p.bright,cos(t-.29)),tone(p.blue,p.edge,cos(t-.07))),mini?1.83:1.36,.48);
    this.pair(()=>{
     this.fill([[1.36,.22],[6.63,-2.44],[5.36,.27]],this.grad(2,0,6,-2,p.bright,p.pearl));
     this.line('M2.46 .34 L5.65 1.04',p.rim,.56)
    });
    this.clasp(0,0,mini?2.32:2.08);this.glint(-3.01-2.06*cos(t-.24),-.81,.62+.72*m,.96)
   })
  })
 }
 question(x,y,sc=1){
  const p=this.p;
  this.at(x,y,0,sc,()=>{
   const bubble=shape('M-2.9 -5.84 H2.91 L5.71 -3.14 V1.91 L2.94 4.62 H.58 L-2.51 5.96 L-2.41 4.48 L-5.72 2.03 V-3.11 Z');
   this.rim(bubble,this.grad(0,-5.8,0,6,p.ivory,p.frost,tone(p.ice,p.accent,.9*cos(this.t+.395))),1.46,.56);
   this.line('M-2 -2.22 C-1.89 -4.53 2.03 -4.22 2.03 -2.11 Q2.07 -.98 .94 -.49 Q0 -.17 0 .49',p.ink,1.66);
   this.fill(circle(0,2.52,.97),p.edge);
   this.glint(3.88,-2.68,.74+this.flash,.93)
  })
 }
 pin(x,y,sc=1){
  const p=this.p;
  this.at(x,y,0,sc,()=>{
   this.rim('M0 6.48 L-5.12 -1.06 L-4.67 -4.55 L-1.96 -6.19 H1.96 L4.67 -4.55 L5.12 -1.06 Z',this.grad(0,-6,0,7,p.ivory,p.ice,p.accent,p.edge),1.46,.64);
   this.at(0,-1.69,0,1,()=>{
    this.fill(lozenge(2.67,2.87,.08),p.ink);
    this.fill(starPath(2.26,2.1,.32),p.ivory)
   })
  })
 }
 person(x,y,sc=1){
  const p=this.p;
  this.at(x,y,0,sc,()=>{
   this.rim('M -5.22 5.76 Q-5.55 1.17 -2.43 .18 L0 2.08 L2.43 .18 Q5.55 1.17 5.22 5.76 L0 6.48 Z',this.grad(0,0,0,6,p.pearl,p.bright,p.blue),1.4,.53);
   this.rim('M-3.17 -3.71 Q-3.03 -6.18 0 -6.19 Q3.03 -6.18 3.17 -3.71 Q3.22 -1.34 0 -.01 Q-3.22 -1.34 -3.17 -3.71 Z',this.grad(0,-6,0,0,p.pearl,p.ivory,p.ice),1.39,.54);
   this.glint(-1.28,-4.11,.94+.64*this.wave,.91)
  })
 }
}
module.exports={Ice,Frost};
