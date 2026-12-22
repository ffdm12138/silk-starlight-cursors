'use strict';
// Lossless round trip of the desktop 24-bit cursor + 1-bit AND mask.
// Pixels have already been composited by the desktop encoder. Never
// resample the preview, apply opacity a second time or infer the tip.
function fromStrip(rgba,w,hot,animated){
 const count=animated?120:1,frame=w*w*4;
 if(!Number.isInteger(w)||w<1||w>128||rgba.length!==120*frame||
    hot.length!==2||!hot.every(n=>Number.isInteger(n)&&n>=0&&n<w))throw Error('Unexpected cursor strip');
 const row=(3*w+3)&~3,mask=Math.ceil(w/32)*4,bytes=62+(row+mask)*w;
 const result=new Uint8Array(animated?68+count*(8+bytes):bytes);
 const view=new DataView(result.buffer);
 let pos=0;
 const word=(...values)=>{for(const v of values){view.setUint16(pos,v,true);pos+=2}};
 const dword=(...values)=>{for(const v of values){view.setUint32(pos,v,true);pos+=4}};
 const tag=s=>{for(const c of s)result[pos++]=c.charCodeAt(0)};
 if(animated){
  tag('RIFF');dword(result.length-8);tag('ACON');tag('anih');
  dword(36,36,count,count,0,0,0,0,1,1);
  tag('LIST');dword(result.length-64);tag('fram');
 }
 for(let i=0;i<count;i++){
  if(animated){tag('icon');dword(bytes)}
  word(0,2,1,w|(w<<8),0,...hot);dword(bytes-22,22);
  dword(40,w,w*2);word(1,24);dword(0,row*w,0,0,0,0);
  let src=(animated?i:6)*frame;
  for(let y=w-1;y>=0;y--)for(let x=0;x<w;x++,src+=4){
   const a=rgba[src+3],dst=pos+row*y+x*3;
   if(a===0)result[pos+row*w+mask*y+(x>>3)]|=128>>(x&7);
   else if(a===255){
    result[dst]=rgba[src+2];result[dst+1]=rgba[src+1];result[dst+2]=rgba[src];
   }else throw Error('Scaled image. Expected opaque pixels and a binary mask.');
  }
  pos+=w*(row+mask);
 }
 if(pos!==result.length)throw Error('Incomplete cursor');
 return result;
}
module.exports={fromStrip};
