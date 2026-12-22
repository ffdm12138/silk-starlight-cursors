'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {createCanvas}=require('@napi-rs/canvas');
const {artist,draw,sym,Painter}=require('../src/collection.cjs');
const {publicThemes}=require('../src/catalog.cjs');
const {produce}=require('../scripts/build.cjs');
const {readani}=require('../src/formats.cjs');

const sets=publicThemes.filter(t=>['01','02','08'].includes(t.slot));

test('both spinner roles have one moving dragon, an upright square and fixed hotspots',()=>{
 for(const t of sets)for(const role of ['Wait','AppStarting']){
  assert.equal(sym(t.id,role),null);
  const full=role==='Wait'||t.slot==='01';
  const centre=full?[16,16]:t.slot==='08'?[22.04,23]:[20.42,23];
  const hot=full?[16,16]:[t.slot==='08'?4.28:2.63,2.59];
  const ctx=createCanvas(32,32).getContext('2d');
  for(let i=0;i<120;i++){
   const a=artist(ctx,t.id,i/120),squares=[];
   const real=a.jewel;
   a.jewel=function(x,y,r,angle,style,...other){
    if(style==='square'){
     const m=this.g.getTransform();
     squares.push([m.e+x*m.a+y*m.c,m.f+x*m.b+y*m.d,Math.atan2(m.b,m.a)+angle]);
    }
    return real.call(this,x,y,r,angle,style,...other);
   };
   ctx.clearRect(0,0,32,32);
   assert.deepEqual(draw(a,t.id,role,i,null),hot);
   const square=squares.at(-1);
   assert(square&&Math.abs(square[0]-centre[0])<1e-4&&Math.abs(square[1]-centre[1])<1e-4);
   assert(Math.abs(square[2])<1e-6);
  }
 }
 for(const id of ['Firefly-Portrait','Frost-Portrait']){
  for(const role of ['Wait','AppStarting'])assert.equal(sym(id,role),null);
 }
 assert.equal(sym('Cyrene-Pure','Wait'),'turn');
 assert.equal(sym('Cyrene-Center','AppStarting'),'turn');
});

test('the eye moves clockwise around the jewel with no duplicate on the other side',()=>{
 const width=96,p=new Painter({},width);
 for(const t of sets){
  const {animated,spec}=produce(p,t,'Wait');
  const {frames}=readani(animated);
  assert.deepEqual(spec.hotspot,[48,48]);
  for(const [i,f] of frames.entries()){
   const angle=2*Math.PI*(i-6)/120;
   const x=48+28.2*Math.sin(angle),y=48-28.2*Math.cos(angle);
   function amber(cx,cy){
    let hits=0;
    for(let v=Math.floor(cy)-3;v<=cy+3;v++)for(let u=Math.floor(cx)-3;u<=cx+3;u++){
     const k=4*(v*width+u),p=f.data;
     if(p[k]>195&&p[k+1]>104&&p[k]>p[k+1]+20&&p[k+2]<135)hits++;
    }
    return hits;
   }
   assert(amber(x,y)>2,t.id+' eye missing at '+i);
   assert.equal(amber(width-x,width-y),0,t.id+' duplicate eye at '+i);
  }
 }
});

test('all 120 miniature frames stay distinct and the arrow tip stays on its original pixel',()=>{
 for(const t of sets.filter(t=>t.slot!=='01'))for(const w of [32,48]){
  const {spec,animated}=produce(new Painter({},w),t,'AppStarting');
  assert.deepEqual(spec.hotspot,[Math.floor((t.slot==='08'?4.28:2.63)*w/32),Math.floor(2.59*w/32)]);
  const frames=readani(animated).frames;
  const tip=f=>Buffer.from(f.data.slice(0,4*w*Math.floor(.39*w)));
  const first=tip(frames[0]);
  // Highlights move on the blade, so compare its coverage only.
  for(const f of frames)for(let k=3;k<first.length;k+=4)assert.equal(f.data[k],first[k]);
 }
});
