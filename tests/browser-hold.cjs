'use strict';
// Exercise the real offline page's pointer capture, animation and state
// changes on a headless browser surface. No input is sent to the desktop.
const {chromium}=require('playwright');
const {pathToFileURL}=require('url');
const assert=require('node:assert/strict');
const {fs,path,readani}=require('../src/formats.cjs');
const {dataDir,directory,catalog,personal}=require('../src/catalog.cjs');
const {extraPath}=require('../scripts/extras.cjs');
const {extraById,paletteFor}=require('../src/extra-catalog.cjs');
const local=process.argv.includes('--local');
const url=pathToFileURL(path.join(dataDir(local),local?'studio':'','Preview.html')).href;
const exe=process.env.CHROMIUM_PATH;
function digest(data){
 let sum=2166136261;
 for(let i=0;i<data.length;i++)sum=Math.imul(sum^data[i],16777619);
 return sum>>>0
}
async function main(){
 const browser=await chromium.launch({executablePath:exe,headless:true});
 try{
  const page=await browser.newPage({viewport:{width:1440,height:920},deviceScaleFactor:1.5,reducedMotion:'no-preference'});
  const issues=[];
  page.on('pageerror',e=>issues.push(e.message));
  page.on('request',r=>{if(/^https?:/.test(r.url()))issues.push(r.url())});
  page.on('pageerror',e=>console.error(e.message));
  await page.goto(url+'#8-SizeNWSE');
  await page.waitForSelector('#pad.live');
  assert.equal(await page.locator('#file').innerText(),'SizeNWSE.ani');
  await page.evaluate(()=>{
   const stats=window.drag={id:null,downs:0,ups:0,lost:0};
   pad.addEventListener('pointerdown',e=>{stats.id=e.pointerId;stats.downs++});
   pad.addEventListener('pointerup',()=>stats.ups++);
   pad.addEventListener('lostpointercapture',()=>stats.lost++);
  });
  const box=await page.locator('#pad').boundingBox();
  const dragonThemes=['Firefly-Center','Firefly-Pure','Frost-Pure'];
  if(local)dragonThemes.push('Firefly-Portrait','Frost-Portrait');
  const cycles=[
   ...(local?personal.flatMap(t=>['Arrow','Hand'].map(role=>[t.id,role,2200])):[]),
   ...dragonThemes.flatMap(theme=>['Wait','AppStarting'].map(role=>[theme,role,2200])),
   ['Firefly-Pure','ArrowCrosshair',4300],['Cyrene-Pure','ArrowMove',2200],['Frost-Pure','Grabbing',2200],
   ['Frost-Pure','SizeNWSE',6200],['Frost-Pure','SizeWE',2200],['Frost-Pure','Arrow',2200],
   ['Frost-Pure','Hand',2200],[local?'Frost-Portrait':'Firefly-Center','ZoomIn',2200],[local?'Cyrene-Portrait':'Cyrene-Pure','ZoomOut',2200],
  ];
  for(const [theme,r,ms] of cycles){
   await page.evaluate(async ([theme,r])=>{
    $('themes').children[themes.indexOf(theme)].click();
    $('roles').children[roles.indexOf(r)].click();await pending;
   },[theme,r]);
   const root=extraById.has(r)?extraPath(paletteFor(theme),48):directory(catalog.find(t=>t.id===theme),48);
   const ani=readani(fs.readFileSync(path.join(root,r+'.ani')));
   const refs=ani.frames.map(f=>digest(f.data));
   const y=box.y+box.height*.5,x=box.x+box.width*.23;
   await page.mouse.move(x,y);
   await page.mouse.down();
   const checked=await page.evaluate(async ([expected,width,ms])=>{
    const start=performance.now(),seen=new Set();
    let n=0,wrap=0,prev=-1;
    while(performance.now()-start<ms){
     await new Promise(resolve=>requestAnimationFrame(resolve));
     if(!pad.hasPointerCapture(window.drag.id)||mouse.width!==width||mouse.height!==width)throw Error('lost capture or changed size');
     if(tick<prev)wrap++;prev=tick;
     let sum=2166136261;
     const data=mouse.getContext('2d').getImageData(0,0,width,width).data;
     for(let i=0;i<data.length;i++)sum=Math.imul(sum^data[i],16777619);
     if((sum>>>0)!==expected[tick])throw Error('unexpected frame '+tick+' for '+roles[role]);
     seen.add(tick);n++;
    }
    return {samples:n,unique:seen.size,wrap};
   },[refs,48,ms]);
   assert(checked.unique>10&&checked.wrap>=1,'Missing animation cycle');
   for(const [u,v] of [[.77,.3],[.49,.68],[.51,.66],[.25,.5]]){
    await page.mouse.move(box.x+box.width*u,box.y+box.height*v,{steps:12});
    assert(await page.evaluate(()=>{
     const origin=pad.getBoundingClientRect();
     const [hx,hy]=hs[themes[mode]][role][dim];
     const rect=mouse.getBoundingClientRect();
     return Math.abs((rect.left-origin.left-pad.clientLeft-xx)*density+hx)<=.51&&
      Math.abs((rect.top-origin.top-pad.clientTop-yy)*density+hy)<=.51&&
      Math.abs(rect.width*density-dim)<.05&&pad.hasPointerCapture(window.drag.id)
    }),'hotspot moved');
   }
   await page.mouse.up();
   console.log('held and dragged',theme,r,ms,checked);
  }
  const {downs,ups,lost}=await page.evaluate(()=>window.drag);
  assert.deepEqual([downs,ups,lost],[cycles.length,cycles.length,cycles.length]);
  assert.deepEqual(issues,[]);
 }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1});
