'use strict';
const {circle,shape,cos,tone,fade,starPath}=require('./optics.cjs');
const zoomRoles=['ZoomIn','ZoomOut'];

// The lens and sign share the same fixed centre. Only the glass and the
// facets catch the light. The portrait grip falls to the left of the eyes.
function magnifier(a,role,layout){
 const p=a.p,t=a.t,small=layout==='portrait',centred=layout==='centre';
 const x=small?8.33:centred?16:12.4,y=x;
 const scale=small?.626:centred?.856:1;
 const grip=small?21.96:centred?21.94:23.6;
 const light=cos(t-.09),sheen=cos(t-.34),lily=p.lily,ice=p.iceMode;
 if(centred){
  a.at(6.22,6.22,0,1,()=>{
   a.rim(starPath(3.89,3.89,1.03),a.grad(0,-3.8,0,3.8,p.pearl,p.bright,p.accent),1.22,.52);
   a.jewel(0,0,1.21);
  })
 }
 a.at(x,y,0,scale,()=>{
  a.at(0,0,small?.34:-Math.PI/4,1,()=>{
   const h=grip;
   const stem=shape([[-1.78,8],[1.78,8],[1.74,11.54],[2.68,12.95],[2.26,h-2.4],[0,h],[-2.26,h-2.4],[-2.68,12.95],[-1.74,11.54]]);
   a.rim(stem,a.grad(-2.5,0,2.5,0,p.blue,p.frost,p.ice,p.accent,p.edge),1.73,.66);
   a.fill([[-1.9,13],[1.89,13],[0,h-1.4]],a.grad(0,13,0,h,p.edge,p.bright,p.pearl));
   a.glass(stem,11,h,.74,.62);
   a.line('M-2.21 12.55 L0 13.52 L2.21 12.55',p.ink,1.84);
   a.line('M-2.21 12.55 L0 13.52 L2.21 12.55',p.metal,.94);
   if(small)a.glint(-.41,h-4.1,.84+light,.7+.25*light);
   else {
    if(ice)a.clasp(0,h-3.5,1.58);
    else a.jewel(0,h-3.55,1.64,0,lily?'diamond':'long');
   }
  });
  const body=circle(0,0,9.83),lens=circle(0,0,7.95);
  a.rim(body,a.grad(-7,-8,8,9,p.pearl,p.accent,p.edge,p.bright,p.ivory,p.blue),1.69,.57);
  a.line(circle(0,0,9.02),a.grad(-8,3,8,-3,p.pearl,p.metal,p.gold,p.pearl),.58);
  a.fill(lens,a.rad(-2.7+sheen*1.3,-2.9,11.4,p.pearl,[.45,p.frost],[.71,tone(p.ice,p.pearl,.12+.36*light)],p.accent));
  a.line(lens,p.deep,small?1.08:.82);
  a.line('M-6.33 -1.63 Q-5.41 -5.25 -1.77 -6.25',fade('#ffffff',.90),1.19);
  a.line('M2.13 6.16 Q4.29 5.46 5.22 3.95',fade(p.pearl,.67+.32*light),.82);
  const arc=3.31+.9*sheen;
  a.glint(8.8*Math.cos(arc),8.8*Math.sin(arc),1.16+1.42*light,.83+.16*light,.14);
  // Leave clear space around the mark even on the smallest portrait lens.
  const sign=shape(role==='ZoomIn'?'M-4.24 0 L4.24 0 M0 -4.24 L0 4.24':'M-4.24 0 L4.24 0');
  a.line(sign,p.pearl,small?4.15:3.73);
  a.line(sign,p.ink,small?3.29:2.83);
  a.line(sign,a.grad(-3,-3,4,3,p.deep,p.edge,p.ink),small?1.73:1.48);
 });
 return [x,y]
}
module.exports={magnifier,zoomRoles};
