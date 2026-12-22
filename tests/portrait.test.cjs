'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {personal,sizes}=require('../src/catalog.cjs');
const {artist}=require('../src/collection.cjs');
const {portrait,framed}=require('../src/portraits.cjs');
const {scene,pixels,frame}=require('../src/raster.cjs');
const {readcur}=require('../src/formats.cjs');
const {desktopFrames}=require('../src/encoder.cjs');

// Exercise the real foreground without loading or distributing any portraits.
function foreground(id,role,w,i=6,skipArrow=false){
 const screen=scene(w*(w<=40?8:w<=64?6:4));
 const a=artist(screen.g,id,i/120);
 a.target=w;
 a.lightsOnly=true;
 a.noEffects=true;
 if(skipArrow)a.arrow=()=>{};
 const hot=portrait(a,{b:[0,0,1,1]},role,i);
 const sample=frame(pixels(screen),w,hot,null,screen.size);
 return readcur(desktopFrames([sample],true)[0]);
}

function footprint(f){
 const {w,h,data}=f;
 let left=w,right=-1,top=h,bottom=-1;
 for(let j=0;j<h;j++)for(let i=0;i<w;i++){
  if(!data[4*(j*w+i)+3])continue;
  left=Math.min(left,i);right=Math.max(right,i);
  top=Math.min(top,j);bottom=Math.max(bottom,j);
 }
 assert(left>0&&top>0&&right<w-1&&bottom<h-1,'tool touches an edge');
 return [right-left+1,bottom-top+1];
}

test('portrait tools fit the native canvas and keep their original contact points',()=>{
 for(const t of personal)for(const w of sizes){
  const tip=t.slot==='07'?[3.23,2.08]:[2.16,2.12];
  const finger=[5.07,2.14];
  for(const role of framed){
   const f=foreground(t.id,role,w);
   const [width,height]=footprint(f);
   const pt=['Arrow','Help','AppStarting'].includes(role)?tip:
    ['Hand','Pin','Person'].includes(role)?finger:null;
   if(pt)assert.deepEqual([f.x,f.y],pt.map(v=>Math.floor(v*w/32)));
   assert.equal(f.data[(f.y*w+f.x)*4+3]===0,role==='Crosshair');
   if(role==='Arrow'||role==='Hand'){
    const targetHeight=role==='Arrow'?15:14;
    assert(Math.abs(width-12*w/32)<=1);
    assert(Math.abs(height-targetHeight*w/32)<=1.6);
    if(w===32)assert.deepEqual([width,height],[12,targetHeight]);
   }
  }
 }
});

test('the spinning badge clears each portrait arrow for a full turn',()=>{
 for(const {id} of personal){
  const arrow=foreground(id,'Arrow',48);
  for(let i=0;i<120;i++){
   const badge=foreground(id,'AppStarting',48,i,true);
   const [width,height]=footprint(badge);
   assert(width>10&&height>10);
   for(let k=3;k<badge.data.length;k+=4){
    if(badge.data[k])assert.equal(arrow.data[k],0,id+' badge covers the arrow at frame '+i);
   }
  }
 }
});
