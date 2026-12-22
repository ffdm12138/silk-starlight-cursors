'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
const {chromium}=require('playwright');
const {catalog,publicThemes,dataDir,sizes,roles,directory}=require('../src/catalog.cjs');
const {readcur}=require('../src/formats.cjs');
const local=process.argv.includes('--local');
const items=local?catalog:publicThemes;
const pageFile=path.join(dataDir(local),local?'studio':'','Preview.html');
const screens=path.join(dataDir(true),'tests');
function digest(bytes){
 let sum=2166136261;
 for(const b of bytes)sum=Math.imul(sum^b,16777619);
 return sum>>>0;
}
(async()=>{
 const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH});
 fs.mkdirSync(screens,{recursive:true});
 try{
  const issues=[];
  const page=await browser.newPage({viewport:{width:1440,height:900},reducedMotion:'reduce'});
  page.on('pageerror',e=>{console.error(e);issues.push(e.message)});
  page.on('request',r=>{if(/^https?:/.test(r.url()))issues.push(r.url())});
  await page.goto(pathToFileURL(pageFile).href);
  await page.waitForSelector('#pad.live');
  assert.deepEqual(await page.evaluate(()=>[slots,allSizes,roles,dim,slots[mode],go]),[items.map(t=>Number(t.slot)),sizes,roles,48,8,false]);
  for(const width of [1440,1140,900,721,540,390,320]){
   await page.setViewportSize({width,height:900});
   const clip=await page.evaluate(()=>{
    const issues=[];
    if(document.documentElement.scrollWidth>innerWidth)issues.push('body');
    for(const el of document.querySelectorAll('#themes button,#sizes button,.bar,.stage-controls,.space,.caption,#roles button,footer')){
     if(el.scrollWidth>el.clientWidth+2)issues.push(el.id||el.className||el.textContent);
    }
    return issues;
   });
   assert.deepEqual(clip,[],'Clipped controls at '+width+' px: '+clip.join(', '));
   if([390,1440].includes(width))await page.screenshot({path:path.join(screens,(local?'local':'public')+width+'.png'),fullPage:true});
  }
  await page.setViewportSize({width:1280,height:840});
  await page.locator('#zoom').click();
  await page.waitForSelector('#pixelGrid .native');
  assert.equal(await page.locator('#pixelGrid canvas').count(),14);
  await page.screenshot({path:path.join(screens,(local?'local':'public')+'-compare.png')});
  await page.locator('#zoomBack').click();
  for(const [m,t] of items.entries()){
   const expected=[];
   for(const r of roles)for(const w of sizes){
    const frame=readcur(fs.readFileSync(path.join(directory(t,w),'Static',r+'.cur')));
    expected.push([r,w,frame.x,frame.y,digest(frame.data)]);
   }
   const actual=await page.evaluate(async m=>{
    $('themes').children[m].click();await pending;
    const result=[];
    tick=6;showTick();
    for(const [i,r] of roles.entries()){
     $('roles').children[i].click();await pending;
     for(const [j,w] of allSizes.entries()){
      $('sizes').children[j].click();await pending;
      if(!$('pad').classList.contains('live')||!$('fail').hidden||role!==i||dim!==w||mouse.width!==w)throw Error('Preview failed: '+r+' '+w);
      const data=mouse.getContext('2d').getImageData(0,0,w,w).data;
      let sum=2166136261;
      for(const b of data)sum=Math.imul(sum^b,16777619);
      result.push([r,w,...hs[themes[mode]][i][w],sum>>>0]);
      for(const id of ['zoom','zoomBack'])if(!$(id).style.cursor.includes('image/png'))throw Error('Missing lens');
     }
    }
    return result;
   },m);
   assert.deepEqual(actual,expected);
   console.log('OK',t.folder,actual.length,'states with matching pixels and hotspots');
  }
  if(local)for(const t of items){
   await page.goto(pathToFileURL(path.join(path.dirname(pageFile),t.folder+'.html')).href);
   await page.waitForSelector('#pad.live');
   assert.deepEqual(await page.evaluate(()=>[themes,dim,roles[role],$('pick').innerText]),[[t.id],48,'Arrow','A']);
  }
  assert.deepEqual(issues,[]);
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
