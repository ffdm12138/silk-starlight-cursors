'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),sharp=require('sharp');
const {createCanvas}=require('@napi-rs/canvas');
const {artist,draw,Painter}=require('../src/collection.cjs');
const {publicThemes,personal,roles,systemRoles,sizes,root,dimensions,select}=require('../src/catalog.cjs');
const {vector}=require('../scripts/svg.cjs');
const {produce}=require('../scripts/build.cjs');
const {readani,readcur}=require('../src/formats.cjs');
const {svgFiles}=require('../scripts/package.cjs');
const {extraRoles,extraPalettes}=require('../src/extra-catalog.cjs');

test('the public catalog and SVG archive contain only the five vector sets',()=>{
 assert.deepEqual(publicThemes.map(t=>t.slot),['01','02','04','05','08']);
 assert.deepEqual(roles.slice(systemRoles.length),['ZoomIn','ZoomOut']);
 assert.equal(systemRoles.length,17);
 assert.deepEqual(sizes,[32,40,48,60,64,72,96]);
 assert.deepEqual(dimensions('48,64,48'),[48,64]);
 assert.throws(()=>dimensions('48,0'));
 for(const t of personal){
  assert.throws(()=>select(publicThemes,t.slot));
  assert.throws(()=>vector(t.id,'Arrow'));
 }
 const entries=svgFiles();
 assert.equal(entries.size,372);
 assert.deepEqual(fs.readdirSync(path.join(root,'svg')).sort(),[...publicThemes.map(t=>t.folder),'Extras']);
 assert.deepEqual(fs.readdirSync(path.join(root,'svg','Extras')).sort(),['Frost','Jade','Rose']);
 for(const {id} of extraPalettes){
  assert.deepEqual(fs.readdirSync(path.join(root,'svg','Extras',id)).sort(),extraRoles.map(r=>r+'.svg').sort());
 }
 for(const t of publicThemes){
  assert.deepEqual(fs.readdirSync(path.join(root,'svg',t.folder)).sort(),roles.map(r=>r+'.svg').sort());
 }
});

test('SVG paint and clipping match a direct drawing, with stable per-icon IDs',async()=>{
 const w=192;
 const sets=[...publicThemes.map(t=>[t.id,roles]),...extraPalettes.map(p=>[p.theme,extraRoles])];
 for(const [id,list] of sets.reverse())for(const r of list){
  const svg=vector(id,r);
  assert.doesNotMatch(svg,/<(?:image|script|foreignObject|text)\b|data:|href=|@import|\bon[a-z]+=/i);
  assert.match(svg,/viewBox="0 0 32 32"/);
  const c=createCanvas(w,w),g=c.getContext('2d');
  g.scale(w/32,w/32);
  const hot=draw(artist(g,id,6/120),id,r,6,null);
  assert(svg.includes('data-hotspot="'+hot.join(' ')+'"'));
  const a=g.getImageData(0,0,w,w).data;
  const b=await sharp(Buffer.from(svg),{density:288}).ensureAlpha().raw().toBuffer();
  assert.equal(a.length,b.length);
  let error=0,total=0;
  for(let i=0;i<a.length;i+=4){
   const x=a[i+3],y=b[i+3];
   total+=x;error+=Math.abs(x-y);
   for(let j=0;j<3;j++)error+=Math.abs(x*a[i+j]-y*b[i+j])/255;
  }
  // Different renderers use different edge coverage. Compare premultiplied
  // colours, normalized by painted area so transparent padding cannot hide loss.
  assert(total>0&&error/(4*total)<.035,id+' / '+r);
  assert.equal(vector(id,r),svg);
 }
});

test('each preset has its own native frame grid, a stable tip and a stable mask',()=>{
 for(const w of sizes){
  const p=new Painter({},w);
  const {animated,still,spec}=produce(p,publicThemes.at(-1),'Arrow');
  const loop=readani(animated);
  assert.deepEqual([loop.n,loop.steps,loop.speed],[120,120,1]);
  assert.deepEqual(spec.hotspot,[Math.floor(4.28*w/32),Math.floor(2.59*w/32)]);
  assert.deepEqual(readcur(still),loop.frames[6]);
  assert.equal(still.readUInt16LE(4),1);
  assert.equal(still.readUInt16LE(36),24);
  const mask=loop.frames[0].data.filter((_,i)=>i%4===3);
  for(const f of loop.frames){
   assert.deepEqual([f.w,f.h,f.x,f.y],[w,w,...spec.hotspot]);
   assert.deepEqual(f.data.filter((_,i)=>i%4===3),mask);
  }
 }
});
test('the two zoom controls differ and keep the hotspot in the lens',()=>{
 for(const t of publicThemes){
  const p=new Painter({},48);
  const zoom=p.paint(t.id,'ZoomIn',6),out=p.paint(t.id,'ZoomOut',6);
  assert.deepEqual([zoom.x,zoom.y],[out.x,out.y]);
  assert.notDeepEqual(zoom.data,out.data);
  assert(zoom.x<28&&zoom.y<28);
 }
});
