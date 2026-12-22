'use strict';
const {createCanvas,ImageData}=require('./formats.cjs');
const kernels=new Map();
function kernel(n,w){
 const key=n+':'+w;let z=kernels.get(key);if(z)return z;
 const f=n/w;
 let offsets=[0],indices=[],weights=[];
 for(let i=0;i<w;i++){
  const l=i*f,r=(i+1)*f;
  for(let j=Math.floor(l);j<Math.ceil(r);j++){
   const weight=Math.max(0,Math.min(r,j+1)-Math.max(l,j))/f;
   if(weight>1e-6){indices.push(j);weights.push(weight)}
  }
  offsets.push(indices.length)
 }
 z={offsets:new Uint32Array(offsets),indices:new Uint32Array(indices),weights:new Float64Array(weights)};
 kernels.set(key,z);return z
}
// Box integration in premultiplied space avoids dark colored fringes after the AND-mask pass.
function down(raw,n,w){
 const out=new Uint8ClampedArray(4*w*w),k=kernel(n,w),tmp=new Float32Array(4*n*w);
 for(let j=0;j<n;j++)for(let i=0;i<w;i++){
  let a=0,r=0,g=0,b=0;
  for(let t=k.offsets[i];t<k.offsets[i+1];t++){
   const q=4*(j*n+k.indices[t]),v=raw[q+3]*k.weights[t];
   r+=v*raw[q];g+=v*raw[q+1];b+=v*raw[q+2];a+=v;
  }
  const o=4*(j*w+i);tmp[o]=r;tmp[o+1]=g;tmp[o+2]=b;tmp[o+3]=a;
 }
 for(let j=0;j<w;j++)for(let i=0;i<w;i++){
  let a=0,r=0,g=0,b=0;
  for(let t=k.offsets[j];t<k.offsets[j+1];t++){
   const q=4*(k.indices[t]*w+i),v=k.weights[t];
   r+=v*tmp[q];g+=v*tmp[q+1];b+=v*tmp[q+2];a+=v*tmp[q+3];
  }
  const o=4*(j*w+i);
  if(a>2){out[o]=r/a;out[o+1]=g/a;out[o+2]=b/a;out[o+3]=a}
 }
 return out
}
function enforce(data,w,mode){
 if(!mode||mode==='blade')return;
 for(let y=0;y<w;y++)for(let x=0;x<w;x++){
  let i=y*w+x,j=mode==='turn'?w*w-1-i:mode==='mirror'?y*w+(w-1-x):mode==='axis'?x*w+y:i;
  if(i>=j)continue;
  i*=4;j*=4;
  let a=data[i+3],b=data[j+3],s=a+b;
  if(s>0){
   for(let c=0;c<3;c++)data[i+c]=data[j+c]=Math.round((a*data[i+c]+b*data[j+c])/s);
   data[i+3]=data[j+3]=Math.round(s/2);
  }
 }
}
const masterSize=192;
function scene(size=masterSize){const c=createCanvas(size,size),g=c.getContext('2d');g.scale(size/32,size/32);return {c,g,size}}
function clear(o){o.g.clearRect(0,0,32,32)}
function pixels(o){return o.g.getImageData(0,0,o.size,o.size).data}
function frame(data,w,hot,mode,n=masterSize){
 let a=down(data,n,w);
 enforce(a,w,mode);return {w,h:w,x:Math.floor(hot[0]*w/32),y:Math.floor(hot[1]*w/32),data:a};
}
// Local contrast in the opaque vector artwork. Do not spread RGB into
// empty pixels, sharpen the alpha mask, or change the position of the tip.
function detail(f,amount){
 const {w,data}=f,src=data.slice(),row=w*4;
 for(let y=1;y<w-1;y++)for(let x=1;x<w-1;x++){
  const p=y*row+x*4;
  if(src[p+3]<190)continue;
  const a=src[p-1],b=src[p+7],c=src[p-row+3],d=src[p+row+3],s=a+b+c+d;
  if(s<255)continue;
  for(let i=p;i<p+3;i++){
   const local=(a*src[i-4]+b*src[i+4]+c*src[i-row]+d*src[i+row])/s;
   const diff=(src[i]-local)*amount;
   data[i]=src[i]+Math.max(-26,Math.min(26,diff));
  }
 }
}
module.exports={scene,clear,pixels,frame,enforce,down,detail,masterSize};
