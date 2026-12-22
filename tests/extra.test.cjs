'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {extraPalettes,extraRoles,extras,extraById,extraGroups,paletteFor,cssRoles}=require('../src/extra-catalog.cjs');
const {roles,systemRoles,sizes,publicThemes,catalog}=require('../src/catalog.cjs');
const {Painter}=require('../src/collection.cjs');
const {produce}=require('../scripts/build.cjs');
const {readani}=require('../src/formats.cjs');
const {fromStrip}=require('../src/download.cjs');

test('keep application artwork separate from Windows and optional zoom roles',()=>{
 assert.equal(roles.length,19);
 assert.equal(systemRoles.length,17);
 assert.deepEqual(extraGroups.map(g=>g.items.length),[19,19,19,19,16]);
 assert.equal(extraById.size,92);
 assert.equal(new Set([...roles,...extraRoles].map(r=>r.toLowerCase())).size,111);
 for(const t of catalog){
  const p=paletteFor(t.id);
  assert(p.slots.includes(t.slot));
  assert(publicThemes.some(item=>item.id===p.theme&&!item.portrait));
 }
 assert.equal(Object.keys(cssRoles).length,34);
 for(const key of Object.keys(cssRoles))assert([...roles,...extraRoles].includes(cssRoles[key]),key);
 assert(!cssRoles.auto&&!cssRoles.none);
 for(const {id,name,short,group} of extras){
  assert.match(id,/^[A-Z][A-Za-z]+$/);
  assert(name&&short&&extraGroups.some(g=>g.id===group));
 }
});

test('visible native tips, separate artwork, clean edges at all seven sizes',async()=>{
 for(const w of sizes){
  const painter=new Painter({},w);
  for(const pal of extraPalettes){
   const seen=new Set();
   for(const id of extraRoles){
    const {x,y,data}=painter.paint(pal.theme,id,6);
    const label=pal.id+' / '+id+' / '+w;
    const pixel=(i,j)=>data[(j*w+i)*4+3];
    assert(pixel(x,y)>=128,label+' point');
    const signature=Buffer.from(data).toString('base64');
    assert(!seen.has(signature),label+' repeats another tool');
    seen.add(signature);
    for(let n=0;n<w;n++)assert(Math.max(pixel(n,0),pixel(n,w-1),pixel(0,n),pixel(w-1,n))<96,label+' edge');
   }
   await new Promise(resolve=>setImmediate(resolve));
  }
 }
});

test('preview export recovers an exact CUR and ANI from native pixels',async()=>{
 for(const [i,w] of sizes.entries()){
  const pal=extraPalettes[i%3],id=['ArrowCrosshair','ArrowPrecision','ArrowMove','HandCrosshair','LaserPointer','Cell','ZoomActual'][i];
  const {spec,animated,still}=produce(new Painter({},w),{id:pal.theme},id);
  assert.equal(spec.label,extraById.get(id).name);
  assert.equal(spec.system,false);
  const raw=Buffer.concat(readani(animated).frames.map(f=>Buffer.from(f.data)));
  assert(still.equals(fromStrip(raw,w,spec.hotspot,false)));
  assert(animated.equals(fromStrip(raw,w,spec.hotspot,true)));
  assert.throws(()=>fromStrip(raw,w,[w,0],false));
  raw[3]=122;
  assert.throws(()=>fromStrip(raw,w,[1,1],true));
  await new Promise(resolve=>setImmediate(resolve));
 }
});
