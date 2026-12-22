'use strict';
const fs=require('fs'),path=require('path');
const {createCanvas,ImageData,GlobalFonts,Path2D}=require('@napi-rs/canvas');
const roles=['Arrow','Help','AppStarting','Wait','Crosshair','IBeam','NWPen','No','SizeNS','SizeWE','SizeNWSE','SizeNESW','SizeAll','UpArrow','Hand','Pin','Person'];
function* chunks(buf,begin,end){let p=begin;while(p+8<=end){const t=buf.toString('ascii',p,p+4),n=buf.readUInt32LE(p+4);if(p+8+n>end)throw Error('size');yield [t,buf.subarray(p+8,p+8+n)];p+=8+n+(n&1)}}
function readcur(b,k=0){
 if(b.readUInt16LE(2)!==2)throw Error('bad cursor');
 const e=6+16*k,w=b[e]||256,h=b[e+1]||256,x=b.readUInt16LE(e+4),y=b.readUInt16LE(e+6),off=b.readUInt32LE(e+12);
 const bpp=b.readUInt16LE(off+14);
 if(b.readUInt32LE(off)!==40||![24,32].includes(bpp))throw Error('bad cursor format');
 const step=bpp/8,row=Math.ceil(w*step/4)*4,mask=off+40+row*h,stride=Math.ceil(w/32)*4;
 const data=new Uint8ClampedArray(w*h*4);
 for(let j=0;j<h;j++)for(let i=0;i<w;i++){
  const a=(j*w+i)*4,l=off+40+(h-1-j)*row+i*step;
  data[a]=b[l+2];data[a+1]=b[l+1];data[a+2]=b[l];
  data[a+3]=bpp===32?b[l+3]:(b[mask+(h-1-j)*stride+(i>>3)]&(128>>(i&7)))?0:255;
 }
 return {w,h,x,y,data}
}
function readani(buf,k=0){
 if(buf.toString('ascii',8,12)!=='ACON'||buf.readUInt32LE(4)+8!==buf.length) throw Error('bad ANI');
 let result={frames:[]};
 for(const [tag,b] of chunks(buf,12,buf.length)){
   if(tag==='anih'){result.n=b.readUInt32LE(4);result.steps=b.readUInt32LE(8);result.speed=b.readUInt32LE(28)}
   if(tag==='LIST'&&b.toString('ascii',0,4)==='fram')
    for(const [id,c] of chunks(b,4,b.length))if(id==='icon')result.frames.push(readcur(c,k))
 }
 if(result.n!==result.frames.length)throw Error('frame count');
 return result;
}
function asCanvas(frame){const c=createCanvas(frame.w,frame.h);c.getContext('2d').putImageData(new ImageData(frame.data,frame.w,frame.h),0,0);return c}
module.exports={fs,path,createCanvas,ImageData,Path2D,GlobalFonts,roles,readani,readcur,asCanvas};
