'use strict';
const {chromium}=require('playwright');
const {pathToFileURL}=require('node:url');
const {join}=require('node:path');
const {readFileSync}=require('node:fs');
const sharp=require('sharp');
const assert=require('node:assert/strict');
const {dataDir,sizes,publicThemes,directory}=require('../src/catalog.cjs');
const {readcur}=require('../src/formats.cjs');
const url=pathToFileURL(join(dataDir(),'Preview.html')).href;
const t=publicThemes.at(-1);
async function checkFrame(png,box,w,dpr,background){
 assert(Math.abs(box[2]-w)<.05&&Math.abs(box[3]-w)<.05);
 const [left,top]=box.map(Math.round);
 const got=await sharp(png).extract({left,top,width:w,height:w}).removeAlpha().raw().toBuffer();
 const ref=readcur(readFileSync(join(directory(t,w),'Static/Arrow.cur'))).data;
 let mismatch=0;
 for(let k=0;k<w*w;k++)for(let ch=0;ch<3;ch++){
  const expect=ref[4*k+3]?ref[4*k+ch]:background[ch];
  if(got[3*k+ch]!==expect)mismatch++;
 }
 assert.equal(mismatch,0,'physical pixels at '+dpr+'× / '+w+' px, rectangle '+box);
}
(async()=>{
 const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH});
 try{
  for(const dpr of [1,1.25,1.5,1.75,2]){
   const page=await browser.newPage({viewport:{width:1160,height:800},deviceScaleFactor:dpr,reducedMotion:'reduce'});
   await page.goto(url+'#08-48-Arrow');
   await page.waitForSelector('#pad.live');
   await page.evaluate(()=>{mouse.style.background='rgb(12,23,34)';tick=6;showTick()});
   for(const [i,w] of sizes.entries()){
    const box=await page.evaluate(async i=>{
     $('sizes').children[i].click();await pending;
     const b=mouse.getBoundingClientRect();
     return [b.left,b.top,b.width,b.height].map(v=>v*devicePixelRatio);
    },i);
    await checkFrame(await page.screenshot(),box,w,dpr,[12,23,34]);
   }
   await page.locator('#zoom').click();
   await page.waitForSelector('#pixelGrid .native');
   const boxes=await page.evaluate(()=>[...document.querySelectorAll('.native canvas')].map(c=>{
    const b=c.getBoundingClientRect();
    const bg=getComputedStyle(c.parentElement).backgroundColor.match(/\d+/g).map(Number);
    return [[b.left,b.top,b.width,b.height].map(v=>v*devicePixelRatio),bg];
   }));
   assert.equal(boxes.length,14);
   const png=await page.screenshot();
   for(const [i,[box,bg]] of boxes.entries())await checkFrame(png,box,sizes[i>>1],dpr,bg);
   console.log(dpr+'×',sizes.join('/'),'px, exact screen pixels on the pad and both comparison backgrounds');
   await page.close();
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
