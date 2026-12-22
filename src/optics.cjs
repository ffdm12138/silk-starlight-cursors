'use strict';
const {createCanvas,Path2D}=require('./formats.cjs');
const TAU=Math.PI*2;
// The tip stays at the hotspot. One unit to the right for every two down
// keeps the leading edge almost vertical, even on the 32 px grid.
const bladeAngle=-Math.atan(1/2);
const Firefly={
  ink:'#102e37',deep:'#0a4248',edge:'#126660',blue:'#107f79',
  accent:'#16c799',bright:'#65ffe0',ice:'#b6f9ec',ivory:'#fffdf3',pearl:'#f1fffd',frost:'#dcfff9',
  gem:['#003b36','#005c43','#009964','#00cf70','#43ff91','#b1ffce','#fcfff0'],
  rim:'#ffe4a6',gold:'#b67838',metal:'#ffefb8',base:'#085d57',halo:'rgba(246,255,255,.94)',lily:false
};
const Cyrene={
  ink:'#40283e',deep:'#5b365a',edge:'#825287',blue:'#9460a8',
  accent:'#e87fb4',bright:'#ffb7d8',ice:'#ffcee4',ivory:'#fffdf3',pearl:'#fff9ff',frost:'#fff0f8',
  gem:['#4c246e','#6d3394','#a451d4','#ce8dfb','#ffbafa','#ffe2f8','#fffef8'],
  rim:'#ffe3b0',gold:'#b66d51',metal:'#ffedc7',base:'#693d82',halo:'rgba(255,249,255,.95)',lily:true
};
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
const rgb=h=>[1,3,5].map(o=>parseInt(h.slice(o,o+2),16));
function tone(a,b,m){m=clamp(m);const p=rgb(a),q=rgb(b);return '#'+p.map((n,i)=>Math.round(n+(q[i]-n)*m).toString(16).padStart(2,'0')).join('')}
function fade(a,m){return 'rgba('+rgb(a).join(',')+','+clamp(m)+')'}
function cos(x){return .5+.5*Math.cos(x*TAU)}
function starPath(h,w,b){
 const k=b*.86;return 'M 0 '+(-h)+' Q '+k+' '+(-k)+' '+w+' 0 Q '+k+' '+k+' 0 '+h+' Q '+(-k)+' '+k+' '+(-w)+' 0 Q '+(-k)+' '+(-k)+' 0 '+(-h)+' Z'
}
function shape(x){if(typeof x==='string')return new Path2D(x);if(Array.isArray(x)){let p=new Path2D();p.moveTo(...x[0]);for(let i=1;i<x.length;i++)p.lineTo(...x[i]);p.closePath();return p}return x}
function circle(x,y,r){let p=new Path2D();p.arc(x,y,r,0,TAU);p.closePath();return p}
function lozenge(w,h=w,b=.16){
 const a=w*b,c=h*b;
 return [[-a,-h],[a,-h],[w,-c],[w,c],[a,h],[-a,h],[-w,c],[-w,-c]]
}
class Atelier{
 constructor(g,p,t){
  this.g=g;this.p=p;this.t=t;
  g.lineJoin='round';g.lineCap='round';
  this.wave=cos(t-.18);this.flash=Math.pow(cos(t-.08),4);
 }
 at(x,y,a,s,f,sy=s){const g=this.g;g.save();g.translate(x,y);if(a)g.rotate(a);if(s!==1||sy!==1)g.scale(s,sy);f();g.restore()}
 pair(f){this.g.save();f();this.g.scale(-1,1);f();this.g.restore()}
 repeat(n,f,delta=TAU/n){this.g.save();for(let i=0;i<n;i++){f(i);this.g.rotate(delta)}this.g.restore()}
 fill(path,color){let g=this.g;g.fillStyle=color;g.fill(shape(path))}
 line(path,col,width){const g=this.g;g.lineWidth=width;g.strokeStyle=col;g.stroke(shape(path))}
 clip(path,f){this.g.save();this.g.clip(shape(path));f();this.g.restore()}
 stops(z,cols){cols.forEach((c,i)=>Array.isArray(c)?z.addColorStop(c[0],c[1]):z.addColorStop(i/(cols.length-1),c));return z}
 grad(x,y,X,Y,...c){return this.stops(this.g.createLinearGradient(x,y,X,Y),c)}
 rad(x,y,r,...c){return this.stops(this.g.createRadialGradient(x,y,0,x,y,r),c)}
 rim(path,inside,edge=1.45,hair=.57){
  const b=shape(path);
  this.line(b,this.p.halo,edge+hair*2);
  this.line(b,this.p.ink,edge);
  this.fill(b,inside);
  this.line(b,this.p.ink,edge*.84);
 }
 stroke(path,col,n=1.6,b=1.12,h=.52){
  const z=shape(path);this.line(z,this.p.halo,n+2*(b+h));this.line(z,this.p.ink,n+2*b);this.line(z,col,n)
 }
 // Two highlights travel on the enamel. Neither modifies the silhouette.
 glass(path,y0,y1,amount=.70,bias=0){
  let t=(this.t+bias+1)%1,len=y1-y0,y=y0+len*(1.46*t-.23);
  let m=amount*Math.pow(Math.sin(Math.PI*t),.58);
  const w=Math.abs(len)*.125;
  this.fill(path,this.grad(0,y-w,0,y+w,fade('#ffffff',0),[.39,fade('#ffffff',m*.66)],[.57,fade('#ffffff',m)],fade('#ffffff',0)))
 }
 glint(x,y,r,m=1,a=0){
  this.at(x,y,a,r,()=>{this.fill(circle(0,0,1.25),this.rad(0,0,1.25,fade('#ffffff',m*.9),fade('#ffffff',0)));this.fill(starPath(1,.80,.13),fade('#ffffff',m))})
 }
 // Mirror-cut jewellery in a thin champagne setting, with opposed facets lit in pairs.
 jewel(x,y,r,ang=0,style='diamond',mount=true){
  const p=this.p,t=this.t,m=this.wave,H=this.flash,cs=p.gem;
  this.at(x,y,ang,r,()=>{
   const outline=style==='square'?[[-.59,-.83],[.59,-.83],[.83,-.59],[.83,.59],[.59,.83],[-.59,.83],[-.83,.59],[-.83,-.59]]:style==='long'?lozenge(.85,1.14,.14):lozenge(1,1,.12);
   const ring=shape(outline);
   if(mount){this.line(ring,p.ink,.86);this.line(ring,p.rim,.45);this.line(ring,p.deep,.16)}
   else this.line(ring,p.deep,.2);
   this.fill(ring,cs[2]);
   const inner=outline.map(([x,y])=>[x*.53,y*.53]);
   const low=tone(cs[0],cs[1],cos(t+.54)),high=tone(cs[3],cs[5],cos(t+.19)),frost=tone(cs[4],cs[6],cos(t+.34)),main=tone(cs[1],cs[3],cos(t+.13));
   const shades=style==='square'?[frost,high,main,low,cs[3],low,main,high]:[main,high,low,cs[2],main,high,low,cs[2]];
   for(let j=0;j<8;j++){let k=(j+1)%8;this.fill([outline[j],outline[k],inner[k],inner[j]],shades[j])}
   this.fill(inner,this.rad(0,0,.7,tone(cs[2],cs[3],m),tone(cs[2],cs[4],m*.65),cs[1]));
   this.line(ring,fade(cs[5],.36+.23*m),.066);
   if(style==='square'){this.glint(0,-.43+.16*cos(t+.13),.20+.24*H,.73+.27*H,0)}
   else this.repeat(2,()=>{this.glint(-.28,-.39,.13+.22*H,.69+.31*H,Math.PI/4)});
  })
 }
 // Blade local coordinates: y runs from the tip along the axis, x spans the wings.
 arrow(x,y,sc=1,opt=0){
  const p=this.p,g=this.g,t=this.t,m=this.wave;
  const span=p.lily?.89:.877;
  this.at(x,y,bladeAngle,sc*span,()=>{
   const slim=opt===1,shaft=opt===2;
   let wing=p.lily?'C 1.55 3.9 10.95 17.6 10.98 22.62 Q 10.94 23.58 10.12 23.24 Q 6.7 22 3.6 20.44':'L 9.95 17.45 Q 10.73 18.86 11.03 22.54 Q 11.1 23.7 10.08 23.19 L 3.6 20.44';
   let left=p.lily?'Q -6.7 22 -10.12 23.24 Q -10.94 23.58 -10.98 22.62 C -10.95 17.6 -1.55 3.9 0 0':'L -10.08 23.19 Q -11.1 23.7 -11.03 22.54 Q -10.73 18.86 -9.95 17.45 L 0 0';
   let base=shaft?'L 2.65 20.9 L 2.1 25.76 L 0 28.34 L -2.1 25.76 L -2.65 20.9 L -3.6 20.44':'Q 0 19.3 -3.6 20.44';
   let body=shape('M 0 0 '+wing+' '+base+' '+left+' Z');
   if(slim)body=shape('M 0 0 C 2.27 5.98 9.93 17.41 10.5 23.95 Q 10.55 25.2 9.4 24.42 L 3 20.62 L 0 24.3 L -3 20.62 L -9.4 24.42 Q -10.55 25.2 -10.5 23.95 C -9.93 17.41 -2.27 5.98 0 0Z');
   this.rim(body,this.grad(0,0,0,25,p.ivory,[.48,p.pearl],[.73,p.ice],[.85,p.accent],p.edge),sc<.7?2.12:1.75,sc<.7?.9:.68);
   this.clip(body,()=>{
    const facet=this.grad(0,1,0,24,p.ivory,[.32,p.frost],[.76,p.bright],p.blue);
    this.pair(()=>{
     this.fill('M 0 1.8 L 12.9 23.1 L 12 25 L 2 18.86 L 4.7 16.43 Z',facet);
     this.fill('M 0 13 L 10.4 22.56 L 3.42 20.2 L 0 24 Z',this.grad(0,15,0,23,p.edge,p.deep,p.ink));
     this.fill('M 3 17.2 L 10.45 22.42 L 8.52 18.5 L 4.34 15.76 Z',this.grad(4,16,9,22,tone(p.accent,p.bright,m),p.edge));
     this.line('M 3.7 18.9 L 10.1 22.35',p.rim,.58);
     this.fill('M 0 1.8 L 6.27 16.03 L 1.64 14.08 L 0 15.72 Z',this.grad(0,5,0,16,p.pearl,p.ivory,p.ice));
     this.line('M 1.55 5.45 Q 4.85 13.39 7.95 17.23',fade(p.pearl,.86),.76);
     if(p.lily)this.fill('M .4 14.4 Q 2.2 10.4 4.18 10.65 Q 5 13 2 15.76 Z',this.grad(1,12,3,16,p.ice,p.accent));
    });
    this.fill([[0,2.4],[1.05,13.5],[0,15.75],[-1.05,13.5]],this.grad(0,3,0,16,p.ivory,p.pearl,tone(p.accent,p.ice,m)));
    if(shaft){
     this.fill([[0,18],[2.1,22],[1.58,25.65],[0,27.65],[-1.58,25.65],[-2.1,22]],this.grad(0,20,0,28,p.ice,p.blue,p.deep));
     this.fill([[0,21],[.65,24],[0,26],[-.65,24]],p.metal)
    }
    this.glass(body,1,23,.52,.22)
   });
   this.line(body,p.ink,sc<.7?2.20:1.47);
   // Leave the setting square after narrowing the wings.
   this.at(0,18.38,0,1/span,()=>this.jewel(0,0,sc<.7?4.08:3.60,0,'square'),1);
   if(sc>.7){let u=cos(t-.32);this.pair(()=>this.glint(4.1+2.93*u,13.9+4.08*u,.49+.81*cos(t-.03),.94))}
  },sc)
 }
 star(x,y,sc=1,opt=0){
  const p=this.p,t=this.t,m=this.wave,H=this.flash;
  this.at(x,y,0,sc,()=>{
   let h=opt===1?12.5:13.6,w=opt===1?12.5:10.65;
   const a=shape('M 0 '+(-h)+' C 1.6 -7.8 2.45 -3.7 4.68 -2.69 Q 7 -1.61 '+w+' 0 Q 7 1.61 4.68 2.69 C 2.45 3.7 1.6 7.8 0 '+h+' C -1.6 7.8 -2.45 3.7 -4.68 2.69 Q -7 1.61 '+(-w)+' 0 Q -7 -1.61 -4.68 -2.69 C -2.45 -3.7 -1.6 -7.8 0 '+(-h)+' Z');
   if(opt===2){this.repeat(4,()=>{this.at(6.75,6.75,Math.PI/4,1,()=>{this.rim(lozenge(2.6,1.17,0),p.bright,.96,.51)})})}
   this.rim(a,this.rad(0,0,h,p.deep,p.accent,p.pearl),1.54,.60);
   this.clip(a,()=>this.repeat(2,()=>{
    this.fill([[0,-h],[0,-4],[-3.52,-2.5]],this.grad(0,-h,-2,-2,p.pearl,p.ivory,p.ice));
    this.fill([[0,-h],[0,-4],[3.52,-2.5]],this.grad(0,-h,2,-2,p.pearl,p.bright,p.blue));
    this.fill([[w,0],[3,0],[2.5,-3.5]],this.grad(w,0,2,-1,p.ivory,p.pearl,p.ice));
    this.fill([[w,0],[3,0],[2.5,3.5]],this.grad(w,0,2,1,p.pearl,p.bright,p.blue));
    this.fill([[0,-h+.4],[1.4,-5.3],[0,-4],[-1.4,-5.3]],this.grad(0,-h,0,-3,p.pearl,fade(p.pearl,.03)));
    this.glass('M -3.5 -4 L 0 -15 L 3.5 -4 L 0 -1 Z',-13,-3,.92,.21);
    this.glint(0,-5.35-4.7*cos(t-.33),.53+H,.96)
   }));
   this.line(a,p.ink,1.29);
   this.jewel(0,0,3.92,0,'diamond');
  })
 }
}
module.exports={Atelier,Firefly,Cyrene,shape,lozenge,TAU,bladeAngle,cos,clamp,rgb,tone,fade,circle,starPath};
