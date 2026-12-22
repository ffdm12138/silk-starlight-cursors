'use strict';
const sharp=require('sharp');
const {Ice}=require('./frost.cjs');
const {Atelier,Firefly,Cyrene}=require('./optics.cjs');
const {scene,pixels}=require('./raster.cjs');
const {library,art}=require('./portraits.cjs');
const {moment}=require('./eyelids.cjs');
function faceKey(r,i){return r==='Arrow'?moment(i):0}
const sizes=[32,40,48,60,64,72,96];
async function prepare(directory,requested=sizes){
 const lib=await library(directory);
 for(const [theme,frames] of Object.entries(lib)){
  for(const [r,sprite] of Object.entries(frames)){
   sprite.planes=new Map();
   for(let i of (r==='Arrow'?[0,81,82,83,84,87,88,89,90]:[0])){
    const screen=scene(384),a=new Atelier(screen.g,theme.startsWith('Cyrene')?Cyrene:theme.startsWith('Frost')?Ice:Firefly,i/120);
    a.noEffects=true;art(a,sprite,r,i);
    const input=pixels(screen),tints={};
    await Promise.all(requested.map(async w=>{
     const radius=Math.max(.40,.56-w/640);
     const data=await sharp(input,{raw:{width:384,height:384,channels:4}}).resize(w,w,{kernel:'lanczos3'}).sharpen(radius).raw().toBuffer();
     for(let i=0;i<w*w;i++){
      let o=i*4;
      if(data[o+3]<9||i%w===0||i%w===w-1||i<w||i>=w*(w-1))data.fill(0,o,o+4);
     }
     tints[w]=data;
    }));
    sprite.planes.set(faceKey(r,i),tints)
   }
  }
 }
 return lib;
}
// Preserve the antialiased contour of each hand-drawn vector foreground, then place it at its native hotspot.
function over(f,sprite,role,i){
 const art=sprite.planes.get(faceKey(role,i))[f.w];
 if(!art)throw Error('missing native plane');
 const pix=f.data;
 for(let o=0;o<pix.length;o+=4){
  const top=pix[o+3],bottom=art[o+3];
  if(!bottom||top===255)continue;
  if(top===0){pix[o]=art[o];pix[o+1]=art[o+1];pix[o+2]=art[o+2];pix[o+3]=bottom;continue}
  const back=bottom*(1-top/255),coverage=top+back;
  for(let c=0;c<3;c++)pix[o+c]=(pix[o+c]*top+art[o+c]*back)/coverage;
  pix[o+3]=coverage
 }
 return f
}
module.exports={prepare,over,sizes};
