'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
const {chromium}=require('playwright');
const {catalog,publicThemes,dataDir,sizes,roles,directory}=require('../src/catalog.cjs');
const {readcur}=require('../src/formats.cjs');
const {extraPath}=require('../scripts/extras.cjs');
const {extraRoles,extraById,paletteFor}=require('../src/extra-catalog.cjs');
const allRoles=[...roles,...extraRoles];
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
  assert.deepEqual(await page.evaluate(()=>[slots,allSizes,roles,dim,slots[mode],go]),[items.map(t=>Number(t.slot)),sizes,allRoles,48,8,false]);
  for(const width of [1440,1140,900,721,540,390,320]){
   await page.setViewportSize({width,height:900});
   const clip=await page.evaluate(()=>{
    const issues=[];
    if(document.documentElement.scrollWidth>innerWidth)issues.push('body');
    for(const el of document.querySelectorAll('#themes button,#sizes button,.bar,.stage-controls,.space,.caption,#groups button,#roles button,footer')){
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
   for(const r of allRoles)for(const w of sizes){
    const root=extraById.has(r)?extraPath(paletteFor(t.id),w):directory(t,w);
    const frame=readcur(fs.readFileSync(path.join(root,'Static',r+'.cur')));
    expected.push([r,w,frame.x,frame.y,digest(frame.data)]);
   }
   const actual=await page.evaluate(async m=>{
    $('themes').children[m].click();await pending;
    const result=[];
    tick=6;showTick();
    for(const [i,r] of roles.entries()){
     if($('roles').children[i].hidden){
      $('groups').children[groupOf[i]].click();await pending;
     }
     if($('roles').children[i].hidden)throw Error('Unreachable pointer '+r);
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
  await page.locator('#search').fill('PPT');
  await page.evaluate(()=>pending);
  assert.deepEqual(await page.evaluate(()=>visible.slice(0,4).map(i=>roles[i])),['ArrowCrosshair','ArrowPrecision','ArrowMove','HandCrosshair']);
  await page.locator('#search').fill('精准选择');
  await page.evaluate(()=>pending);
  assert.equal(await page.locator('#roles button:visible').count(),4);
  await page.locator('#search').fill('nonexistent');
  await page.waitForSelector('#empty');
  await page.locator('#search').press('Escape');
  await page.evaluate(()=>pending);
  assert.equal(await page.locator('#empty').isVisible(),false);
  await page.goto(pathToFileURL(pageFile).href+'#02-48-ArrowCrosshair');
  await page.reload();
  await page.waitForSelector('#pad.live');
  assert.deepEqual(await page.evaluate(()=>[slots[mode],dim,roles[role],visible.length]),[2,48,'ArrowCrosshair',19]);
  for(const [slot,w,r] of [['02',48,'ArrowCrosshair'],['08',96,'Wait'],['04',32,'LaserPointer'],['01',60,'ZoomOut']]){
   const item=items.find(t=>t.slot===slot);
   const root=extraById.has(r)?extraPath(paletteFor(item.id),w):directory(item,w);
   await page.evaluate(async ([slot,w,r])=>{
    $('themes').children[slots.indexOf(+slot)].click();await pending;
    $('roles').children[roles.indexOf(r)].click();await pending;
    $('sizes').children[allSizes.indexOf(w)].click();await pending;
    tick=87;showTick();
   },[slot,w,r]);
   for(const type of ['ani','cur']){
    const event=page.waitForEvent('download');
    await page.locator('#'+type).click();
    const save=await event;
    assert.equal(save.suggestedFilename(),slot+'-'+w+'px-'+r+'.'+type);
    const ref=fs.readFileSync(path.join(root,type==='ani'?'':'Static',r+'.'+type));
    assert(ref.equals(fs.readFileSync(await save.path())),'Wrong bytes for '+save.suggestedFilename());
    await save.delete();
   }
  }
  console.log('OK search, deep links and individual ANI / CUR downloads');
  if(local)for(const t of items){
   await page.goto(pathToFileURL(path.join(path.dirname(pageFile),t.folder+'.html')).href);
   await page.waitForSelector('#pad.live');
   assert.deepEqual(await page.evaluate(()=>[themes,dim,roles[role],$('pick').innerText]),[[t.id],48,'Arrow','A']);
  }
  assert.deepEqual(issues,[]);
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
