'use strict';
const {circle,shape,starPath,cos,tone,fade,TAU}=require('./optics.cjs');
const {compass,extraById}=require('./extra-catalog.cjs');

// All paths are authored on the same 32-unit canvas as the operating
// system cursors. A tool's moving light never changes its click point.
class ExtraTool {
 constructor(a){
  this.a=a;this.p=a.p;this.t=a.t;
 }
 enamel(d,lo=-10,hi=10,thick=1.52,halo=.64){
  const {a,p}=this;
  const s=shape(d);
  a.rim(s,a.grad(-4,lo,4,hi,p.ivory,p.frost,p.ice,tone(p.accent,p.bright,a.wave),p.blue),thick,halo);
  a.clip(s,()=>a.glass(s,lo,hi,.68,.22));
  a.line(s,p.ink,thick*.82);
 }
 thread(d,w=1.62,edge=1.03){
  const {a,p,t}=this;
  a.stroke(d,a.grad(-7,-7,7,7,p.pearl,tone(p.ice,p.bright,a.wave),p.pearl,tone(p.accent,p.ice,cos(t+.39))),w,edge,.58);
 }
 gem(x=0,y=0,r=2.72,angle=0){
  const {a,p}=this;
  a.jewel(x,y,r,angle,p.lily?'diamond':p.iceMode?'long':'square');
 }
 // Hollow ticks and four shoulders make the target readable behind a tip.
 target(x,y,k=1,centre=false){
  const {a,p,t}=this;
  a.at(x,y,0,k,()=>{
   a.repeat(4,i=>{
    this.thread('M-2.56 -6.2 Q-5.62 -5.22 -6.2 -2.56',1.16,.82);
    this.thread('M0 -8.35 V-2.21',1.42,.88);
    a.line('M0 -7.96 V-4.51',tone(p.accent,p.ivory,cos(t+.25*i)),1.04);
   });
   if(centre)this.gem(0,0,1.43);
  });
 }
 plus(sign=1,x=0,y=0,k=1){
  const {a,p}=this;
  a.at(x,y,0,k,()=>{
   const d=sign===1?'M-5 0 H5 M0 -5 V5':'M-5 0 H5';
   this.thread(d,2.35,1.14);
   a.line(d,p.ice,1.25);
   a.line('M-4.61 -.28 H2',p.ivory,.57);
  });
 }
 head(x=0,y=0,angle=0,k=1){
  const {a,p}=this;
  a.at(x,y,angle,k,()=>{
   const d='M0 -5.9 L5.74 2.3 Q6.22 3.44 5.04 3.1 L0 1.61 L-5.04 3.1 Q-6.22 3.44 -5.74 2.3 Z';
   this.enamel(d,-5.2,3.3,1.58,.78);
   a.fill([[0,-4.44],[4.24,1.87],[0,.47]],a.grad(0,-4,4,3,p.pearl,p.bright,p.blue));
   a.fill([[0,-4.44],[-4.24,1.87],[0,.47]],a.grad(0,-4,-2,2,p.ivory,p.ice,p.accent));
   a.line('M0 -3.65 V.15',p.ivory,.66);
  });
 }
 // Marked corners of a marquee stay open on the long edges.
 marquee(x,y,k=1){
  const {a,p}=this;
  a.at(x,y,0,k,()=>{
   a.repeat(4,()=>{
    this.thread('M-6.94 -2.69 V-6.94 H-2.69',1.45,.9);
    a.rim(circle(0,-6.91,.73),p.bright,1.25,.56);
   });
  });
 }
 link(x,y,k=1){
  const {a,p}=this;
  a.at(x,y,Math.PI/4,k,()=>{
   a.repeat(2,()=>this.thread('M3.53 -1 V-5.74 C3.53 -10.43 -3.53 -10.43 -3.53 -5.74 V-1',2.12,1.02));
   this.thread('M0 -4 V4',1.87,.96);
   a.line('M-.37 -3.16 V1',p.ivory,.6);
  });
 }
 turn(x,y,k=1,reverse=false){
  const {a,p,t}=this;
  a.at(x,y,0,k,()=>{
   if(reverse)a.g.scale(-1,1);
   const arc='M9.72 3.75 A10.57 10.57 0 1 1 8.2 -6.6';
   this.thread(arc,3.09,1.47);
   a.line('M-9.54 4.23 Q-12.03 -4.73 -4.27 -9.32',p.ivory,1.11);
   this.head(8,-6.43,2.53,1.02);
   this.gem(0,.82,3.46);
   const theta=.55+3.4*cos(t-.38);
   a.glint(10.6*Math.cos(theta),10.6*Math.sin(theta),1.13+a.flash,.92);
  });
 }
 rays(x,y){
  const {a,p,t}=this;
  a.at(x,y,0,1,()=>{
   [-1.5,-.72,.04,.87,1.67].forEach((b,i)=>{
    a.at(0,0,b,1,()=>{
     this.thread('M0 -4.21 V-7.55',1.27,.86);
     a.line('M0 -4.92 V-7.03',tone(p.gold,p.ivory,cos(t+i*.11)),1);
    });
   });
  });
 }
 blade(x,y,k,mirror=false){
  const a=this.a;
  const tip=[x,y];
  if(a.target)for(let i=0;i<2;i++)tip[i]=(Math.floor(tip[i]*a.target/32)+.5)*32/a.target;
  if(mirror)a.at(...tip,0,-1,()=>a.arrow(0,0,k),1);
  else a.arrow(...tip,k);
  return [x,y];
 }
 badge(kind,x,y,k=1){
  const {a,p}=this;
  a.at(x,y,0,k,()=>{
   switch(kind){
    case 'ArrowPrecision':this.target(0,0,.86,false);break;
    case 'ArrowMove':a.resize(0,0,0,true,.593);break;
    case 'ArrowCopy':case 'TextCopy':
     this.enamel('M-7 -6 H2 L5 -3 V4 H-7 Z',-6,4,1.45);
     this.enamel('M-3 -3 H6.7 V7 H-3 Z',-3,7,1.4);
     a.line('M-.59 2 H4.23 M1.82 -.43 V4.39',p.ink,1.67);break;
    case 'ArrowAlias':
     this.enamel('M-7.2 6.55 Q-7.1 -3.54 .16 -3.7 V-7.1 L7.61 -.62 L.16 5.42 V1.61 Q-4.75 1.81 -7.2 6.55 Z',-7,7);
     a.line('M-4.72 1.39 Q-3.12 -1.58 1.55 -1.21',p.ivory,.96);break;
    case 'ArrowNoDrop':a.forbidden(0,0,.565);break;
    case 'ContextMenu':
     this.enamel('M-7 -6.65 H7 V6.65 H-7 Z',-7,7);
     for(const yy of [-3.45,0,3.45]){
      a.fill(circle(-4.16,yy,.85),p.ink);
      a.line('M-1.66 '+yy+' H4.5',p.deep,1.41);
     }break;
    case 'ArrowSelect':this.marquee(0,0,.893);break;
    case 'ArrowText':a.text(0,0,.57);break;
    case 'ArrowLink':case 'TextLink':this.link(0,0,.827);break;
    case 'ArrowRotate':this.turn(0,0,.574);break;
    case 'TextMove':a.resize(0,0,0,true,.559);break;
    case 'HandPlus':case 'TextAdd':this.plus(1);break;
    case 'HandMinus':this.plus(-1);break;
    case 'TextComment':this.bubble(0,0,.73);break;
    default:throw Error('Unknown badge '+kind);
   }
  });
 }
 point(r){
  const {a,p}=this;
  if(r==='ArrowCrosshair'||r==='HandCrosshair'){
   this.target(9.49,9.49,.84);
   if(r==='HandCrosshair'){a.hand(9.49,9.49,.722);return [9.49,9.49]}
   return this.blade(9.49,9.49,.71);
  }
  if(r==='ArrowMirror')return this.blade(p.iceMode?27.72:29.37,2.59,.978,true);
  if(r==='ArrowClick'||r==='HandClick'){
   this.rays(10.65,10.57);
   if(r==='HandClick'){a.hand(10.65,10.57,.71);return [10.65,10.57]}
   return this.blade(10.65,10.57,.695);
  }
  if(r==='Grab'||r==='Grabbing'){
   a.at(.97,1.17,0,.938,()=>this.grab(r==='Grabbing'));
   return [16,16];
  }
  if(r==='HandPlus'||r==='HandMinus'){
   a.hand(9.04,2.47,.853);
   this.badge(r,23.71,23.24,.877);
   return [9.04,2.47];
  }
  const hot=this.blade(p.iceMode?4.35:2.72,2.64,.744);
  this.badge(r,22.6,22.78,.917);
  return hot;
 }
 grab(closed){
  const {a,p,t}=this;
  const palm=closed?
   'M7.26 21.8 C5.55 19.43 3.28 17.74 3.93 14.88 L5.18 11.15 Q6.17 9.53 8.17 10.84 L8.17 8.24 Q8.1 4.13 12.8 5.91 Q15.86 2.95 18.08 5.84 Q21.08 4.82 23.15 7.24 Q27.75 6.7 27.76 11.93 L27.55 16.77 Q27.32 20.99 23.81 23.68 L23.58 26.04 H9.44 Z':
   'M9.5 25.46 L8.43 22.12 L2.84 15.47 Q1.01 11.32 4.64 11.17 Q6.1 11.08 8.28 14.35 L6.21 6.27 C5.4 2.08 9.86 2.41 10.86 5.13 L12.79 11.1 L12.11 4.07 C11.61 .88 16.28 .78 16.71 4.22 L17.27 10.81 L18.22 4.67 C18.81 1.41 23.25 2.52 22.81 5.63 L21.83 12.12 L24.47 7.77 Q25.71 5.64 27.63 6.75 Q29 7.58 28.31 10.19 L26.42 17.99 Q25.61 21.16 23.94 23.05 L23.54 26.19 Z';
  this.enamel(palm,6,27,1.71,.69);
  if(closed){
   a.line('M13.14 6 V10.56 M18.23 6 V11.91 M23.2 7.31 V13.54',p.ink,1.45);
   this.enamel('M5.23 13.57 Q6.16 9.01 9.36 10.43 L15.21 13.16 C18.26 15.74 14.79 18.98 11.24 17.12 L9.11 16.34 Q12.23 18.75 11.59 20.96',10,21,1.39,.16);
   a.line('M17.03 13.31 Q22.17 15.67 25.93 14.25',p.blue,1.35);
  }else{
   a.line('M8.32 14.36 Q10.69 15.89 12.02 19.15 M19.27 14.41 Q15.9 15.37 15.12 17.29',p.edge,1.07);
   a.line('M13.93 4.16 L14.36 10.01 M20.04 5.03 L19.44 10.31',p.ivory,.84);
  }
  this.enamel('M9.19 23.37 Q16.5 24.9 23.41 23.37 L24.41 26.42 L22.58 28.69 H10.52 L8.48 26.42 Z',23,29);
  this.gem(16.5,26.3,2.86);
  a.glint(10.91+cos(t+.19)*4.65,22.3,1.66,.88);
 }
 bubble(x,y,k=1){
  const {a,p}=this;
  a.at(x,y,0,k,()=>{
   this.enamel('M-8.59 -8.45 H8.78 Q11.57 -8.45 11.57 -5.25 V3.25 Q11.57 6.24 8.69 6.24 H-1.04 L-8.53 10.96 L-7.8 6.24 H-8.59 Q-11.57 6.24 -11.57 3.25 V-5.25 Q-11.57 -8.45 -8.59 -8.45 Z',-9,8,1.87,.73);
   this.gem(0,-1.05,2.94);
   for(const x of [-6.71,6.71])a.fill(circle(x,-1.03,1.47),p.deep);
  });
 }
 // Pen, brush and eraser are specified in tip coordinates.
 stylus(r,x,y,k=1){
  const {a,p,t}=this;
  a.at(x,y,Math.PI/4,k,()=>{
   if(r==='Eraser'){
    this.enamel('M-5.4 -5.1 L-5.4 -23.61 Q-5.4 -26.44 -2.77 -26.44 H3 Q5.4 -26.44 5.4 -23.61 V-1.61 Q5.4 .03 3.9 0 H0 Z',-27,0,1.78);
    a.fill('M-4.52 -5.47 V-12.1 H4.52 V-1.1 H.36 Z',a.grad(-4,-11,4,-2,p.ivory,p.frost,p.ice));
    a.line('M-5.29 -11.33 H5.29',p.ink,1.62);
    a.line('M-3.38 -22.82 V-15.11',p.ivory,1.37);
    this.gem(0,-17.67,3.14);
    return;
   }
   if(r==='Eyedropper'){
    this.enamel('M0 0 L-1.61 -1.04 V-3.9 L-3.26 -5.84 V-17.75 H3.26 V-5.84 L1.61 -3.9 V-1.04 Z',-17,0);
    a.fill('M-2.31 -10.72 L2.31 -8.52 V-6.15 L.63 -4.39 V-1.45 H-.63 V-4.39 L-2.31 -6.15 Z',tone(p.blue,p.accent,cos(t+.23)));
    this.enamel('M-4.14 -17.18 V-23.1 C-4.14 -29.42 4.14 -29.42 4.14 -23.1 V-17.18 Z',-28,-17,1.7);
    this.thread('M-6.16 -16.85 H6.16',2.6);
    this.gem(0,-22.03,2.55);
    return;
   }
   const broad=r==='Highlighter',brush=r==='Brush',half=broad?5.48:brush?2.89:4.11;
   if(brush){
    this.enamel('M0 -14 C-4.85 -12.62 -6.34 -9.45 -4.75 -6.28 Q-3.13 -2.63 0 0 C-.76 -3.04 3.96 -2.24 4.92 -7.32 Q5.87 -11.94 0 -14 Z',-13,-1,1.64);
    a.fill('M-3.92 -8.85 Q-2.48 -7.68 -.52 -9.06 T4.14 -8.44 Q4.12 -5.16 -.49 -2.57 Q-3.27 -5.62 -3.92 -8.85 Z',a.grad(-3,-9,2,-1,p.accent,p.edge,p.ink));
    a.line('M-2.28 -9.87 Q-3.01 -7.77 -1.46 -6.32',p.ivory,1);
   }else if(broad){
    this.enamel('M0 0 L-3.9 -3.54 V-9.55 H3.9 V-3.94 Z',-11,0);
    a.fill('M0 -1.08 L-3.06 -3.9 V-5.35 H3 V-4.34 Z',p.blue);
   }else{
    this.enamel('M0 0 L-4.11 -9.46 H4.11 Z',-9,0);
    a.fill([[0,0],[-1.97,-4.58],[1.97,-4.58]],p.ink);
   }
   const end=brush?-13.16:-8.33;
   this.enamel('M-'+half+' '+end+' V-24.53 Q-'+half+' -27.9 0 -27.9 Q'+half+' -27.9 '+half+' -24.53 V'+end+' Z',-28,end,1.68);
   a.line('M-'+(half*.59)+' -23.91 V'+(end-1),p.ivory,1.1);
   if(!brush)a.line('M'+(half*.43)+' -21.96 V-10.49',p.blue,1.03);
   this.thread('M-'+(half+.17)+' '+end+' H'+(half+.17),1.87,.94);
   this.gem(0,brush?-17.18:-21.78,broad?3.37:2.69);
  });
  return [x,y];
 }
 slides(r){
  const {a,p,t}=this;
  switch(r){
   case 'LaserPointer':
    a.at(16,16,0,1,()=>{
     a.repeat(4,()=>{
      this.thread('M-8.31 -4.79 Q-5.33 -9.82 -.93 -9.57',1.28,.88);
      a.line('M-7.42 -5.72 Q-5.71 -8.3 -2.7 -9',p.bright,.94);
     });
     a.rim(circle(0,0,5.39),a.rad(-1,-1,6.5,'#fffcf1','#ff6660',tone('#ae0834','#ff1532',a.wave),'#670d33'),1.6,.72);
     a.line(circle(0,0,4.33),'#ffe5c3',1.08);
     a.glint(-.28,-.58,1.86+1.66*cos(t+.12),1);
    });return [16,16];
   case 'Spotlight':
    a.at(16,16,0,1,()=>{
     a.repeat(8,i=>{
      const b=i%2?12.25:13.14;
      this.thread('M0 -9.78 V-'+b,1.13,.82);
     });
     a.rim(circle(0,0,7.21),a.rad(0,0,7.61,p.ivory,p.frost,tone(p.bright,p.ice,a.wave),p.accent),1.62);
     a.at(0,0,Math.PI/4,1,()=>a.fill(starPath(5.93,5.93,1.51),p.ivory));
     this.gem(0,0,3.23);
    });return [16,16];
   case 'Pencil':case 'Highlighter':case 'Brush':case 'Eyedropper':
    return this.stylus(r,4.81,27.09,1.089);
   case 'Eraser':return this.stylus(r,5.22,25.14,1.012);
   case 'FormatPainter':
    this.thread('M24.84 8.34 H27.96 V14.23 L15.2 17.92 V22.57',1.98,1.18);
    this.enamel('M3.42 5.16 Q3.42 3.57 5.01 3.57 H22.91 Q24.39 3.57 24.39 5.16 V11.38 Q24.39 12.96 22.84 12.96 H5.01 Q3.42 12.96 3.42 11.38 Z',3,13,1.8);
    a.line('M6.86 6.54 H21.16',p.ivory,1.56);
    a.line('M6.35 10.6 H20.74',p.edge,1.15);
    this.enamel('M11.95 19.73 H18.44 V25.52 C18.44 30.08 11.95 30.08 11.95 25.52 Z',20,28);
    this.gem(15.22,23.39,2.58);
    this.thread('M6.95 13.26 V16.08',1.77,.79);
    return [3.83,12.29];
   case 'PaintBucket':
    this.enamel('M3.14 15.91 L14.67 4.45 L26.19 15.97 H21.94 L12.82 25.19 Q11.5 26.38 10.23 24.99 L3.29 18.04 Q2.39 17.19 3.14 15.91 Z',5,26,1.72);
    a.fill('M4.09 16.27 H20.35 L11.57 24.67 Z',a.grad(3,17,15,25,p.bright,p.accent,p.edge));
    a.line('M4.91 15.93 H23.54',p.ink,1.57);
    this.gem(11.82,19.17,2.48);
    this.thread('M12.18 12.51 L6.74 6.91 Q5.26 4.78 7.53 3.59 Q9.45 2.71 10.98 4.83 L12.83 6.11',1.57,.94);
    this.enamel('M25.66 19.66 Q32.06 28.23 25.66 28.45 Q19.1 28.23 25.66 19.66 Z',20,29);
    return [26.19,15.97];
   case 'PenCrosshair':
    this.target(9.24,22.46,.79,false);
    a.nib(9.24,22.46,.82);return [9.24,22.46];
   case 'Lasso':
    this.thread('M9.72 20.34 C-4.32 11.58 10.5 .22 22.38 4.73 C34.68 9.78 27.29 23.64 12.34 21.16 C7.11 20.37 10.94 30.86 17.64 26.87 Q20.93 24.9 23.44 27.92',2.03,1.12);
    this.enamel('M8.22 16.41 Q12.78 14.27 14.49 19.35 Q15.78 23.19 11.51 24.28 Q6.39 25.35 5.78 20.57 Q5.38 17.86 8.22 16.41 Z',15,24);
    this.gem(10.18,20.43,2.49);return [10.18,20.43];
   case 'DrawShape':
    this.enamel('M9.13 9.21 H24.27 V23.74 H9.13 Z',9,24,1.93);
    this.enamel(circle(21.62,21.74,7.13),15,29,1.84);
    this.gem(21.62,21.74,3.08);
    this.plus(1,7.68,7.68,.78);return [7.68,7.68];
   case 'DrawTextBox':
    this.marquee(16,16,1.55);
    this.thread('M10.72 13.13 V10.82 H21.28 V13.13 M16 10.85 V21.09 M13.41 21.09 H18.59',1.67,1);
    this.gem(5.27,5.27,2.5);return [5.27,5.27];
   case 'Connector':
    this.thread('M5.93 6.33 H16 V25.67 H26.12',2.26,1.17);
    for(const [x,y] of [[5.93,6.33],[26.12,25.67]])this.gem(x,y,3.04);
    return [5.93,6.33];
   case 'EditPoints':case 'AddPoint':case 'DeletePoint':{
    const edit=r==='EditPoints';
    this.thread('M4.09 27.02 Q5.2 7.28 27.55 4.7',1.89,1.12);
    if(edit){
     this.thread('M4.57 17.18 L18.36 4.14',1.09,.73);
     for(const [x,y] of [[4.57,17.18],[18.36,4.14]])a.rim(circle(x,y,1.91),p.ice,1.48);
    }else this.plus(r==='AddPoint'?1:-1,21.78,21.46,.99);
    this.gem(11.13,11.32,3.47);
    for(const [x,y] of [[4.09,27.02],[27.55,4.7]])this.gem(x,y,2.15);
    return [11.13,11.32];
   }
   case 'Measure':
    a.at(3.07,21.54,Math.PI/4,1,()=>{
     this.enamel('M0 0 V-25.88 H10.11 V0 Z',-26,0,1.73);
     for(let i=1;i<9;i++)a.line('M.5 '+(-i*2.82)+' h'+(i%3===0?5.45:2.86),p.deep,1.32);
     this.gem(6.93,-4.08,2.16);
    });return [3.07,21.54];
   case 'Comment':
    this.bubble(16,14.94,1.11);return [6.53,27.09];
  }
  throw Error('Unknown slide tool '+r);
 }
 table(x,y,k,marked=''){
  const {a,p,t}=this;
  a.at(x,y,0,k,()=>{
   this.enamel('M-10.55 -9.52 H10.55 V9.52 H-10.55 Z',-10,10,1.91);
   const ink=tone(p.blue,p.accent,cos(t+.29));
   if(marked==='row')a.fill('M-9.66 -3.13 H9.66 V3.13 H-9.66 Z',ink);
   if(marked==='column')a.fill('M-3.51 -8.65 H3.51 V8.65 H-3.51 Z',ink);
   a.line('M-10.55 -3.13 H10.55 M-10.55 3.13 H10.55 M-3.51 -9.52 V9.52 M3.51 -9.52 V9.52',p.ink,1.37);
   a.line('M-9.16 -7.83 H-5.31',p.ivory,.88);
  });
 }
 office(r){
  const {a,p}=this;
  switch(r){
   case 'Cell':
    a.at(16,16,0,1,()=>{
     this.enamel('M-3.46 -12.87 H3.46 V-3.46 H12.87 V3.46 H3.46 V12.87 H-3.46 V3.46 H-12.87 V-3.46 H-3.46 Z',-13,17,2.04,.75);
     a.repeat(4,()=>a.line('M-1.71 -10.69 V-5.08',p.ivory,1.07));
     this.gem(0,0,3.21);
    });return [16,16];
   case 'FillHandle':
    a.at(16,16,0,1,()=>{
     const d='M0 -12 V12 M-12 0 H12';
     a.stroke(d,p.deep,1.77,.73,.83);
     a.line(d,a.grad(0,-12,0,12,p.edge,p.ink,p.blue),1.33);
     this.gem(0,0,2.78);
     this.enamel('M5.87 5.87 H12.35 V12.35 H5.87 Z',6,13);
    });return [16,16];
   case 'RowResize':case 'ColResize':
    a.at(16,16,r==='ColResize'?Math.PI/2:0,1,()=>{
     a.repeat(2,()=>{
      this.thread('M-10.54 -2.42 H10.54',1.42,.9);
      this.thread('M0 -2.39 V-8.25',1.83,.96);
      this.head(0,-8.56,0,.791);
     });
     this.gem(0,0,2.43);
    });return [16,16];
   case 'TableSelect':
    this.table(18.35,18.71,.945);
    a.resize(10.26,10.26,0,true,.595);return [10.26,10.26];
   case 'RowSelect':case 'ColumnSelect':case 'InsertRow':case 'InsertColumn':{
    const row=r.endsWith('Row')||r==='RowSelect',insert=r.startsWith('Insert');
    this.table(row?20.86:16,row?16:21.17,row?.798:.856,row?'row':'column');
    if(insert){
     const hot=row?[8.24,16]:[16,8.24];
     this.plus(1,...hot,.842);
     this.gem(...hot,2.12);
     return hot;
    }
    const hot=row?[14.59,16]:[16,14.59];
    a.at(...hot,row?Math.PI/2:Math.PI,1,()=>{
     this.thread('M0 3.2 V9.73',3.66,1.09);
     this.head(0,5.82);
     this.gem(0,5.45,1.78);
    });
    return hot;
   }
   case 'DrawTable':case 'TableEraser':
    this.table(14.01,13.48,1.015);
    return r==='DrawTable'?this.stylus('Pencil',14.27,28.52,.667):this.stylus('Eraser',14.29,26.63,.649);
   case 'VerticalText':
    a.at(16,16,Math.PI/2,1,()=>a.text(0,0,.99));return [16,16];
   case 'TextLTR':case 'TextRTL':{
    const rtl=r==='TextRTL',x=rtl?23.62:8.38;
    a.at(x,16,0,rtl?-1:1,()=>{
     this.thread('M4.81 -5.26 H13.68',1.94,.96);
     this.head(15.62,-5.26,Math.PI/2,.746);
     this.thread('M4.74 1.56 H18.21 M4.74 7.63 H13.76',1.35,.92);
     this.gem(8.57,1.63,1.97);
    },1);
    a.text(x,16,.943);return [x,16];
   }
   default:
    a.text(9.45,16,.966);
    this.badge(r,21.38,18.06,.953);
    return [9.45,16];
  }
 }
 transform(r){
  const {a,p}=this;
  if(r.startsWith('Resize')){
   const i=compass.indexOf(r.slice(6)),theta=i*Math.PI/4;
   a.at(16,16,theta,i%2?1.17:1,()=>{
    this.enamel('M-2.58 -5.56 H2.58 V6.29 L0 10.44 L-2.58 6.29 Z',-6,10);
    a.line('M-.86 -4.01 V4.7',p.ivory,1.09);
    this.head(0,-6.25,0,1.135);
    this.gem(0,7.67,3.44);
   });return [16,16];
  }
  if(r.startsWith('Rotate')){
   this.turn(16,16,.997,r==='RotateCCW');return [16,16];
  }
  if(r==='Crop'){
   this.thread('M7.41 24.59 L24.59 7.41',1.22,.79);
   a.at(16,16,0,1,()=>{
    a.repeat(2,()=>{
     this.thread('M-7.42 -12 V7.42 H12',2.91,1.14);
     a.line('M-8.05 -11.51 V5.48',p.ivory,.88);
    });
   });
   this.gem(16,16,3.07);return [16,16];
  }
  const i=compass.indexOf(r.slice(4)),corner=i%2;
  a.at(16,16,(corner?i-1:i)*Math.PI/4,1,()=>{
   if(corner){
    this.thread('M-9.56 0 H0 V9.56',3.16,1.26);
    this.thread('M6.72 -6.72 L-.24 .24',1.88,.98);
    this.head(7.21,-7.21,Math.PI*.25,.851);
    this.gem(0,0,2.75);
   }else{
    this.thread('M-10.78 0 H10.78',3.19,1.19);
    this.thread('M0 -6.14 V7.37',2,.97);
    this.head(0,-7.13,0,.874);
    this.thread('M-4.82 7.74 H4.82',1.68,1.01);
    this.gem(0,0,2.83);
   }
  });
  return [16,16];
 }
 lens(r){
  const {a,p,t}=this;
  this.thread('M19.61 19.61 L26.97 26.97',4.31,1.29);
  a.line('M21.98 20.53 L26.73 25.28',p.ivory,1.19);
  this.enamel(circle(13.01,13.01,10.09),3,23,1.78);
  a.fill(circle(13.01,13.01,8.28),a.rad(10.17,9.43,13.69,p.ivory,p.frost,p.ice,tone(p.accent,p.bright,a.wave)));
  a.line(circle(13.01,13.01,8.28),p.deep,1.09);
  a.at(13.01,13.01,0,1,()=>{
   if(r==='ZoomArea'){
    a.repeat(4,()=>a.line('M-4.61 -2.03 V-4.61 H-2.03',p.ink,1.41));
    a.line('M-2.12 0 H2.12 M0 -2.12 V2.12',p.ink,1.41);
   }else if(r==='ZoomFit'){
    a.repeat(2,()=>a.line('M-6.13 0 H6.13 M-3.65 -2.37 L-6.13 0 L-3.65 2.37',p.ink,1.89));
    a.line('M-3.21 -4.84 H3.21 M-3.21 4.84 H3.21',p.deep,1.36);
   }else{
    for(const x of [-4.05,4.05])a.at(x,0,0,1,()=>{
     a.line('M-1.47 -2.61 L.48 -3.95 V3.94 M-1.18 3.94 H1.74',p.ink,1.54);
    });
    for(const y of [-1.77,1.77])a.fill(circle(0,y,.93),p.ink);
   }
  });
  this.gem(24.7,24.7,2.39,Math.PI/4);
  a.glint(6.84+cos(t-.17)*2.67,8.23,1.35+a.flash,.98);
  return [13.01,13.01];
 }
 pan(r){
  const {a,p}=this;
  if(r.startsWith('Zoom'))return this.lens(r);
  if(r.startsWith('Skew')){
   a.at(16,16,r==='SkewX'?0:Math.PI/2,1,()=>{
    this.enamel('M-4.12 -5.87 H9.35 L4.12 5.87 H-9.35 Z',-6,6);
    this.gem(0,0,2.77);
    a.repeat(2,()=>{
     this.thread('M-8.98 -9.79 H6.32',1.31,.98);
     this.head(7.36,-9.79,Math.PI/2,.536);
    });
   });return [16,16];
  }
  const single=r.startsWith('Pan');
  a.at(16,16,0,1,()=>{
   if(single){
    a.rim(circle(0,0,7.64),a.rad(-2,-2,10,p.ivory,p.frost,p.ice,p.accent),1.72);
    a.line(circle(0,0,5.49),p.edge,.83);
    const theta=compass.indexOf(r.slice(3))*Math.PI/4;
    a.at(0,0,theta,1,()=>{
     this.head(0,-8.64,0,.801);
     this.thread('M-3.83 10.26 Q0 11.67 3.83 10.26',1.19,.99);
    });
   }else{
    a.rim(circle(0,0,5.31),a.rad(0,0,6,p.ivory,p.ice,p.accent),1.52);
    a.at(0,0,r==='ScrollWE'?Math.PI/2:0,1,()=>{
     a.repeat(r==='AllScroll'?4:2,()=>this.head(0,-9.17,0,.726));
    });
   }
   this.gem(0,0,2.83);
  });return [16,16];
 }
 draw(id){
  const record=extraById.get(id);
  if(!record)throw Error('Unknown application cursor '+id);
  return this[record.group](id);
 }
}
const drawExtra=(a,r)=>new ExtraTool(a).draw(r);
module.exports={drawExtra,ExtraTool};
