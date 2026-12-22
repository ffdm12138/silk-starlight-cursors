'use strict';
// The README illustration is drawn only from the five public vector themes.
const fs=require('node:fs'),path=require('node:path');
const sharp=require('sharp');
const {createCanvas}=require('@napi-rs/canvas');
const {root,publicThemes}=require('../src/catalog.cjs');
const {artist,draw}=require('../src/collection.cjs');
const W=1440,H=502,frames=40;
const accents=['#7bf5cf','#7bf5cf','#ffb5dd','#ffb5dd','#92d9ff'];
const canvas=createCanvas(W,H),g=canvas.getContext('2d');
const sky=createCanvas(W,H),bg=sky.getContext('2d');
const x=i=>168+276*i;
function star(ctx,x,y,size,ink){
 ctx.save();ctx.translate(x,y);ctx.scale(size,size);ctx.fillStyle=ink;
 ctx.beginPath();ctx.moveTo(0,-1);
 ctx.quadraticCurveTo(.095,-.095,1,0);ctx.quadraticCurveTo(.095,.095,0,1);
 ctx.quadraticCurveTo(-.095,.095,-1,0);ctx.quadraticCurveTo(-.095,-.095,0,-1);
 ctx.closePath();ctx.fill();ctx.restore();
}
function lettering(ctx,s,font,cx,y,tracking,fill){
 ctx.save();ctx.font=font;ctx.fillStyle=fill;ctx.textAlign='left';
 const chars=Array.from(s),width=ch=>ctx.measureText(ch).width;
 let left=cx-(chars.reduce((n,ch)=>n+width(ch),0)+tracking*(chars.length-1))/2;
 for(const ch of chars){ctx.fillText(ch,left,y);left+=width(ch)+tracking}
 ctx.restore();
}
function background(){
 const base=bg.createLinearGradient(0,0,W,H);
 base.addColorStop(0,'#08252b');base.addColorStop(.32,'#0c1927');base.addColorStop(.65,'#21172c');base.addColorStop(1,'#081b33');
 bg.fillStyle=base;bg.fillRect(0,0,W,H);
 let seed=31;
 function random(){seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/2**32}
 for(let i=0;i<164;i++){
  const cx=random()*W,cy=14+random()*(H-28);
  bg.globalAlpha=.11+random()*.3;
  star(bg,cx,cy,.9+random()*2.3,'#fff6df');
 }
 bg.globalAlpha=1;
 const gold='#e6c790';
 const line=bg.createLinearGradient(0,0,W,0);
 line.addColorStop(0,'#e6c79000');line.addColorStop(.35,'#e6c790ad');line.addColorStop(.65,'#e6c790ad');line.addColorStop(1,'#e6c79000');
 bg.fillStyle=line;bg.fillRect(0,59,436,1);bg.fillRect(1004,59,W-1004,1);
 star(bg,448,59,11,gold);star(bg,992,59,11,gold);
 lettering(bg,'Silk & Starlight','52px Georgia, serif',W/2,76,2.8,'#fff7e9');
 lettering(bg,'萤晶与花信','22px "Noto Serif SC", "Microsoft YaHei", serif',W/2,117,11,gold);
 publicThemes.forEach((t,i)=>{
  const cx=x(i),color=accents[i],cy=238;
  const glow=bg.createRadialGradient(cx,cy,0,cx,cy,158);
  glow.addColorStop(0,color+'28');glow.addColorStop(.67,color+'09');glow.addColorStop(1,color+'00');
  bg.fillStyle=glow;bg.fillRect(cx-163,cy-158,326,316);
  bg.strokeStyle=color+'38';bg.lineWidth=1;bg.beginPath();bg.arc(cx,cy,95,0,Math.PI*2);bg.stroke();
  bg.beginPath();bg.ellipse(cx,cy,125,41,-Math.PI*.156,0,Math.PI*2);bg.stroke();
  star(bg,cx+81,cy-50,6,color);star(bg,cx-88,cy+37,4,gold);
  const label=t.name.split(' · ').at(-1);
  lettering(bg,t.slot,'italic 21px Georgia, serif',cx-2,367,2,gold);
  lettering(bg,label,'28px "Noto Serif SC", "Microsoft YaHei", serif',cx,406,4,'#faf5ef');
 });
}
function stamp(t,r,i,cx,cy,w,ctx=g){
 ctx.save();ctx.translate(cx-w*.5,cy-w*.5);ctx.scale(w/32,w/32);
 draw(artist(ctx,t.id,i/120),t.id,r,i,null);
 ctx.restore();
}
function render(frame){
 g.drawImage(sky,0,0);
 publicThemes.forEach((t,i)=>{
  stamp(t,'Arrow',frame,x(i),238,174);
  ['Hand','Wait','Crosshair','ZoomIn'].forEach((r,j)=>stamp(t,r,frame,x(i)+(j-1.5)*56,453,42));
 });
}
async function dragonGallery(out){
 const width=1200,height=376,count=60;
 const art=createCanvas(width,height),ctx=art.getContext('2d');
 const base=createCanvas(width,height),b=base.getContext('2d');
 const tones=b.createLinearGradient(0,0,width,height);
 tones.addColorStop(0,'#092a2d');tones.addColorStop(.46,'#0e1b2a');tones.addColorStop(1,'#0b2443');
 b.fillStyle=tones;b.fillRect(0,0,width,height);
 const divider=b.createLinearGradient(0,10,0,height-10);
 divider.addColorStop(0,'#c9b68200');divider.addColorStop(.5,'#c9b68280');divider.addColorStop(1,'#c9b68200');
 b.fillStyle=divider;b.fillRect(width/2,18,1,height-36);
 star(b,width/2,height/2,8,'#f2d798');
 const sides=[['02','青龙','青珀翼','#7bf5cf'],['08','蓝龙','霜羽','#92d9ff']];
 const columns=[['Wait',172,226,'忙碌'],['AppStarting',436,196,'后台运行']];
 const gold='#e9ce95';
 sides.forEach(([id,dragon,theme,accent],i)=>{
  const x=i*width/2;
  const font='28px "Noto Serif SC","Microsoft YaHei",serif';
  lettering(b,id,'italic 26px Georgia,serif',x+169,52,2,gold);
  lettering(b,theme,font,x+265,53,6,'#f9f5f0');
  star(b,x+342,44,7,gold);
  lettering(b,dragon,font,x+412,53,6,accent);
  b.fillStyle=accent+'45';b.fillRect(x+46,44,78,1);b.fillRect(x+477,44,78,1);
  for(const [,pos,w,label] of columns){
   const cx=x+pos,cy=195;
   const glow=b.createRadialGradient(cx,cy,0,cx,cy,142);
   glow.addColorStop(0,accent+'1b');glow.addColorStop(1,accent+'00');
   b.fillStyle=glow;b.fillRect(cx-142,cy-142,284,284);
   b.beginPath();b.arc(cx,cy,w*.53,0,Math.PI*2);
   b.lineWidth=1;b.strokeStyle=accent+'27';b.stroke();
   star(b,cx-.437*w,cy+.299*w,5,accent);star(b,cx+.437*w,cy-.299*w,4,gold);
   lettering(b,label,'20px "Microsoft YaHei","Noto Sans SC",sans-serif',cx,347,4,'#dbe9f1');
  }
 });
 const raw=Buffer.alloc(width*height*count*4);
 for(let j=0;j<count;j++){
  ctx.drawImage(base,0,0);
  const frame=(6+2*j)%120;
  sides.forEach(([id],i)=>{
   const t=publicThemes.find(t=>t.slot===id);
   for(const [role,pos,w] of columns)stamp(t,role,frame,i*width/2+pos,195,w,ctx);
  });
  if(j===0)fs.writeFileSync(path.join(out,'dragons.png'),art.toBuffer('image/png'));
  raw.set(ctx.getImageData(0,0,width,height).data,j*width*height*4);
 }
 const file=path.join(out,'dragons.webp');
 const delay=Array.from({length:count},(_,i)=>i%3===1?34:33);
 const result=await sharp(raw,{raw:{width,height:height*count,pageHeight:height,channels:4}})
  .webp({lossless:true,effort:4,delay,loop:0}).toFile(file);
 const metadata=await sharp(file,{animated:true}).metadata();
 if(metadata.pages!==count||metadata.delay.reduce((n,v)=>n+v,0)!==2000)throw Error('Dragon loop timing');
 console.log('Dragons',result.pages,'frames',result.size,'bytes');
}
async function main(){
 const out=path.join(root,'docs');fs.mkdirSync(out,{recursive:true});
 background();
 const raw=Buffer.alloc(W*H*4*frames);
 for(let i=0;i<frames;i++){
  render(i*3);
  if(i===2)fs.writeFileSync(path.join(out,'overview.png'),canvas.toBuffer('image/png'));
  raw.set(g.getImageData(0,0,W,H).data,i*W*H*4);
 }
 const info=await sharp(raw,{raw:{width:W,height:H*frames,channels:4,pageHeight:H}})
  .webp({lossless:true,effort:4,delay:Array(frames).fill(50),loop:0}).toFile(path.join(out,'motion.webp'));
 const meta=await sharp(path.join(out,'motion.webp'),{animated:true}).metadata();
 if(meta.pages!==frames||meta.delay.some(ms=>ms!==50))throw Error('Unexpected cover timing');
 console.log(info);
 await dragonGallery(out);
}
if(require.main===module)main().catch(e=>{console.error(e);process.exitCode=1});
