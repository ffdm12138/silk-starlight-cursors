'use strict';
function u32(...n){let b=Buffer.alloc(n.length*4);for(let i=0;i<n.length;++i)b.writeUInt32LE(n[i],4*i);return b;}
function u16(...n){let b=Buffer.alloc(n.length*2);for(let i=0;i<n.length;++i)b.writeUInt16LE(n[i],2*i);return b;}
function chunk(id,buf){return Buffer.concat([Buffer.from(id,'ascii'),u32(buf.length),buf,Buffer.alloc(buf.length&1)])}
function bitmap(f) {
 const {w,h,data}=f, stride=Math.ceil(w/32)*4, length=w*h*4, body=Buffer.alloc(length+stride*h);
 if(data.length!==length)throw Error('pixel count');
 for(let j=0;j<h;j++){
   const row=(h-1-j)*w*4,mask=length+(h-1-j)*stride;
   for(let i=0;i<w;i++){
      const k=(j*w+i)*4,o=row+i*4,a=data[k+3];
      if(!a)body[mask+(i>>3)]|=128>>(i&7);
      else {body[o]=data[k+2];body[o+1]=data[k+1];body[o+2]=data[k];body[o+3]=a}
   }
 }
 return Buffer.concat([u32(40,w,h*2),u16(1,32),u32(0,length,0,0,0,0),body]);
}
// At non-default pointer scales, a copy of an ARGB Windows cursor can lose
// colour at semi-transparent pixels. For each native desktop resource, keep
// full RGB and put transparency in the original, independent 1-bit AND mask.
// Choose the closer of opaque and transparent over light and dark surfaces.
// This preserves smooth colour transitions inside the contour, with no dither.
const mid=132,variance=108**2; // average and variance of 24 and 240
function covered(data,i){
 const a=data[i+3];
 if(a>=128)return true;
 if(a<96)return false;
 const contrast=((data[i]-mid)**2+(data[i+1]-mid)**2+(data[i+2]-mid)**2)/3;
 return a*a*(contrast+variance)>=(255-a)**2*variance;
}
function desktopBitmap(f,outline){
 const {w,h,data}=f;
 if(w<1||w>256||h!==w||data.length!==4*w*h)throw Error('Invalid native-size source');
 const stride=Math.ceil(w/32)*4,row=Math.ceil(w*3/4)*4,len=row*h;
 const body=Buffer.alloc(len+stride*h);
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const i=(y*w+x)*4,j=h-1-y,a=data[i+3],o=j*row+3*x;
  if(!(outline?outline[i>>2]:covered(data,i))){
   body[len+j*stride+(x>>3)]|=128>>(x&7);
  }else{
   for(let k=0;k<3;k++)body[o+k]=Math.round(mid+(data[i+2-k]-mid)*a/255);
  }
 }
 return Buffer.concat([u32(40,w,h*2),u16(1,24),u32(0,len,0,0,0,0),body]);
}
function encodeCur(images,encode) {
 let parts=[u16(0,2,images.length)], blocks=[],offset=6+images.length*16;
 for(const f of images){
  const b=encode(f);
  if(!Number.isInteger(f.x)||f.x<0||f.x>=f.w||!Number.isInteger(f.y)||f.y<0||f.y>=f.h) throw Error('bad hotspot');
  parts.push(Buffer.from([f.w&255,f.h&255,0,0]),u16(f.x,f.y),u32(b.length,offset));
  blocks.push(b);offset+=b.length;
 }
 return Buffer.concat([...parts,...blocks]);
}
function ani(frames,speed) {
 if(!frames.length||speed<1) throw Error('timing');
 const hdr=chunk('anih',u32(36,frames.length,frames.length,0,0,0,0,speed,1));
 const seq=chunk('LIST',Buffer.concat([Buffer.from('fram'),...frames.map(b=>chunk('icon',b))]));
 return chunk('RIFF',Buffer.concat([Buffer.from('ACON'),hdr,seq]));
}
function cur(images){return encodeCur(images,bitmap)}
function desktopFrames(images,rotates){
 const {w,h,x,y}=images[0];
 if(images.some(f=>f.w!==w||f.h!==h||f.x!==x||f.y!==y))throw Error('Inconsistent native image size or hotspot');
 // Use the majority contour across a full loop so an edge highlight cannot
 // toggle a mask bit while the button is held. Spinning glyphs need motion.
 let outline;
 if(!rotates){
  const votes=new Uint16Array(w*h);
  for(const {data} of images)for(let k=0;k<votes.length;k++)if(covered(data,k*4))votes[k]++;
  outline=votes.map(n=>n>images.length/2?1:0);
 }
 return images.map(f=>encodeCur([f],im=>desktopBitmap(im,outline)));
}
module.exports={cur,desktopFrames,ani};
