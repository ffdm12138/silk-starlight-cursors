'use strict';
const {shape,TAU,fade,cos,circle,starPath}=require('./optics.cjs');

// A single coiled dragon. The pointed tail runs between the jaws at two
// o'clock. All coordinates are relative to the centre, in 32-unit space.
const dragonBody=shape(
 'M-1 -12.4 C-4.88 -13.08 -8.9 -10.95 -10.61 -7.18 L-12.49 -5.9 L-11.42 -5.65 '+
 'Q-13.33 -1.78 -12.28 1.47 L-13.61 3.28 L-11.87 3.17 '+
 'Q-10.53 8.18 -6.17 10.51 L-6.04 12.53 L-4.43 11.69 '+
 'Q.32 13.59 5.24 11.27 L7.97 11.37 L7.04 10.21 '+
 'Q11.09 7.81 12.07 3.42 L13.58 .75 L12.22 1.29 '+
 'Q12.35 -3.52 9.72 -6.11 L10.6 -7.71 L5.11 -7.91 L6.36 -6.35 L7.77 -5.72 '+
 'Q10.96 -1.05 7.47 4.54 C6.19 6.39 4.12 7.43 1.66 7.88 '+
 'Q-3.21 8.34 -6.17 4.12 Q-8.65 .67 -6.87 -3.44 '+
 'Q-5.63 -6.78 -.34 -6.99 Z'
);
const dragonHead=shape(
 'M-9.22 -8.52 Q-8.4 -10.72 -4.5 -11.6 L-5.4 -12.18 Q-2.6 -12.52 -.59 -11.84 '+
 'Q1.9 -13.28 3.56 -11.24 L4.85 -9.79 L6.74 -10.19 L8.26 -9.22 L8.1 -7.95 '+
 'L6.98 -7.25 L4.12 -7.83 Q5.32 -6.27 7.28 -5.87 Q6.64 -5.18 4.31 -5.65 '+
 'L1.81 -6.88 L.08 -6.37 L.7 -7.37 Q-1.62 -6.59 -3.95 -7.17 L-2.08 -8.23 '+
 'L-6.77 -7.14 L-5.19 -8.82 Z'
);
const dragonHorn=shape('M.27 -11.47 Q-1.72 -12.47 -2.93 -13.78 L-2.85 -12.27 Q-5.41 -12.66 -6.96 -11.57 Q-4.29 -11.16 -3.75 -10.54 L-1.41 -9.98 Z');
const frostHorn=shape('M.02 -11.5 L-2.43 -13.75 L-2.53 -12.03 L-6.54 -12.17 L-4.61 -10.87 L-5.85 -10.41 L-1.02 -9.9 Z');

function dragonScales(a,small){
 const p=a.p,blue=p.iceMode;
 const enamel=blue?'#1687ed':'#04bc9f';
 a.rim(dragonBody,a.grad(-12,-9,10,10,p.blue,enamel,p.bright,p.accent,p.edge),small?1.56:1.14,small?.76:.56);
 a.clip(dragonBody,()=>{
  // Long belly facets keep a bright edge on the inside of the coil.
  a.fill('M-3.04 -9.44 C-10.8 -6.34 -10 1.44 -8.45 4.12 Q-6.41 9.36 -.36 9.69 C6.32 10.07 12.12 3.83 8.78 -5.9 L5.5 -7.42 L5.94 4.27 L-5.34 4.65 Z',
   a.grad(-10,-5,9,7,p.pearl,p.ice,p.frost,p.pearl,p.bright));
  a.fill('M-11.52 -9.12 L-12.07 -1.02 L-8.48 -5.58 L-4.58 -9.34 Z',
   a.grad(-12,-2,-7,-8,p.edge,enamel,p.bright));
  a.fill('M-13.45 -.86 L-9.58 3.23 L-10.92 2.57 L-7.49 9.36 L-11.83 8.33 Z',
   a.grad(-12.45,0,-10,9,p.ice,p.accent,p.edge));
  a.fill('M-9.4 8.25 L-5.43 8.53 L-1.68 11.73 L4.94 11.32 L1.49 14.13 L-7.82 12.44 Z',
   a.grad(-8,7,1,13,p.blue,p.accent,p.bright));
  a.fill('M1.04 12.88 L6.17 8.49 L10.39 5.39 L8.09 9.81 Z',p.blue);
  a.fill('M7.23 8.79 Q11.69 5.58 10.42 -1.91 L13.13 2.58 Z',p.bright);
  a.fill('M10.73 -.94 L9.27 -6.22 L10.91 -5.91 L12.69 .65 Z',p.blue);
  a.fill('M8.81 -5.28 L6.11 -6.84 L9.39 -7.05 Z',p.ice);
  a.line('M-11.31 -.37 Q-10.73 -6.2 -6.98 -8.07 M-7.29 8.66 Q-4.67 10.54 -1.42 10.96 M5.81 9.14 Q9.49 6.92 10.65 3.57',
   fade(p.ivory,.92),small?.96:.67);
  if(!small){
   a.fill('M-12.08 -.15 L-9.33 -2.13 L-9.27 -5.38 Z M-11.2 4.22 L-8.03 5.58 L-9.78 4.09 L-10.78 1.53 Z M-1.85 11.29 L1.94 9.78 L-.22 9.42 Z',fade(p.blue,.61));
   a.fill('M-12.39 3.04 L-10.13 1.04 L-11.83 1.58 L-12.61 2.66 Z M-5.55 11.56 L-6.51 9.12 L-4.61 11.05 Z M6.39 10.21 L5.19 10.76 L7.23 10.9 Z',p.ice);
   a.line('M-10.53 -4.2 L-9.03 -5.63 L-8.72 -4.08 M-8.04 6.45 Q-6.48 7.24 -4.9 7.17 M-1.03 11.9 L.73 11.26 L.83 10.46 M3.6 11.22 L3.34 10.04 L5.52 8.62',fade(p.edge,.54),.48);
   a.glass(dragonBody,-13,13,.46,.27);
  }
 });
 a.line(dragonBody,p.ink,small?1.37:.97);
 if(!small){
  const light=cos(a.t-.5);
  a.glint(-10.61,2.18,1.47-.58*light,.88);
  a.glint(5.24,9.46,.89+light*.7,.92);
 }
}
function dragonFace(a,small){
 const p=a.p,blue=p.iceMode,horn=blue?frostHorn:dragonHorn;
 if(small){
  // At 12–32 px, leave room for a single bright eye and a split horn.
  const profile='M-9.14 -8.38 Q-5.77 -12.78 .59 -12.57 L3.88 -10.45 L6.94 -10.25 L8.37 -8.23 L6.07 -7.33 L4.36 -7.74 L6.32 -5.8 L.48 -6.49 L-3.93 -6.75 L-2.71 -8.47 L-6.98 -7.12 L-5.73 -9 Z';
  a.rim(profile,a.grad(0,-12,0,-7,p.bright,p.accent,p.pearl),1.5,.48);
  a.fill('M-7.59 -11.49 L-2.83 -11.9 L-2.84 -13.67 L.15 -11.73 L-2.21 -9.74 Z',blue?p.pearl:'#ffc451');
  a.fill('M-1.41 -11.23 L3.64 -9.37 L2.04 -7.43 L-.78 -8.44 Z',p.ink);
  a.fill(circle(.92,-9.41,1.15),'#ffb119');
  a.fill('M2.67 -8.38 L6.82 -9.91 L7.44 -8.53 L5.14 -8.34 L5.27 -7.92 Z',p.ivory);
  return;
 }
 a.rim(dragonHead,a.grad(-3,-13,2,-5,p.bright,p.accent,p.ice,p.ivory),1.05,.32);
 a.fill('M-8.52 -8.45 L-4.85 -10.52 L-.73 -10.46 L-2.36 -8.86 L-5.65 -7.96 L-4.09 -9.35 Z',p.blue);
 a.fill('M-2.13 -7.63 L-.63 -9.32 L3.03 -9.21 L4.23 -9.08 L6.35 -9.77 L7.67 -8.93 L6.92 -7.78 L3.34 -8.31 L1.88 -7.34 L.24 -7.95 Z',p.pearl);
 a.line(horn,p.ink,.94);
 a.fill(horn,a.grad(-6.86,-12.4,0,-10.45,p.ivory,blue?p.bright:p.rim,blue?p.blue:p.gold));
 a.line('M-4.59 -11.53 L-2.16 -11.07 L-.62 -11.34',p.ivory,.52);
 a.fill('M-1.45 -10.92 Q.71 -10.83 3.91 -8.73 Q.43 -6.28 -1.45 -10.92 Z',p.ink);
 a.fill(circle(1.07,-9.34,1.02),'#ffbd3c');
 a.fill(circle(1.5,-9.37,.5),p.ink);
 a.fill(circle(.81,-9.68,.29),p.ivory);
 a.line('M.11 -11.16 Q1.69 -11.75 3.43 -9.85',p.frost,.68);
 a.fill('M5.61 -9.07 L6.74 -9.39 L7.18 -8.72 Z',p.ink);
 // Tail held between the upper and lower jaws.
 a.fill('M4.7 -7.53 Q6.61 -7.23 9.5 -7 L8.72 -5.92 Q5.67 -6.28 4.7 -7.53 Z',p.accent);
 a.line('M4.42 -7.65 Q6.1 -6.17 8.41 -5.91',p.ink,.36);
 a.fill([[5.34,-7.83],[6.39,-7.59],[5.87,-6.88]],p.pearl);
 a.line('M6.98 -7.55 Q8.06 -7.68 8.38 -8.82',p.ink,.51);
 // The barb under the cheek is carried back by the motion of the coil.
 a.line('M3.79 -7.4 Q1.54 -6.15 -.32 -7.07 Q-1.51 -7.85 -3.26 -6.3',p.ink,.79);
 a.line('M3.79 -7.4 Q1.54 -6.15 -.32 -7.07 Q-1.51 -7.85 -3.26 -6.3',blue?p.bright:p.rim,.36);
 a.glint(-2.47,-11.37,.51+.47*a.flash,.95);
}

function dragonLoop(a,x,y,scale=1,mini=false,star=false){
 const p=a.p;
 const small=scale*(a.target||96)<37;
 a.at(x,y,0,scale,()=>{
  // Hold the square and its hotspot still. One revolution in 120 frames.
  a.at(0,0,TAU*(a.t-.05)-.12,small?.967:1,()=>{
   dragonScales(a,small);
   dragonFace(a,small);
  });
  if(star)a.rim(starPath(6.55,6.55,3.03),a.rad(0,0,6,p.blue,p.ice,p.ivory),.88,.36);
  a.jewel(0,0,star?3.27:mini?4.09:3.82,0,'square');
 });
}
module.exports={dragonLoop};
