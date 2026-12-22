'use strict';
const {loadImage}=require('@napi-rs/canvas');
const {cos}=require('./optics.cjs');
const {magnifier}=require('./magnifier.cjs');
const {eyes,moment,iceEyes}=require('./eyelids.cjs');
const {roseEyes}=require('./rose-eyes.cjs');
const bounds=require('./bounds.json');
const path=require('node:path');
const framed=['Arrow','Help','AppStarting','Wait','Crosshair','IBeam','No','UpArrow','Hand','Pin','Person','ZoomIn','ZoomOut'];
async function library(directory){
 const out={};
 for(let name of ['Firefly','Cyrene','Frost']){
  const atlas=await loadImage(directory?path.join(directory,name+'-HD.png'):name+'-HD.png');
  let dic=out[name+'-Portrait']={};
  if(atlas.width!==1448||atlas.height!==1086)throw Error('unexpected sheet');
  for(const [i,r] of framed.entries()){
   const n=r==='ZoomIn'?1:r==='ZoomOut'?11:i;
   dic[r]={atlas,b:bounds[name][n],n};
  }
 }
 return out
}
const gems={
 Frost:[[.513,.16],[.51,.17],[.516,.16],[.504,.176],[.514,.15],[.23,.20],[.51,.153],[.505,.16],[.45,.168],[.513,.164],[.52,.166]],
 Firefly:[[.857,.221],[.801,.192],[.852,.22],[.846,.244],[.85,.26],[.89,.237],[.87,.216],[.80,.225],[.754,.132],[.851,.217],[.80,.247]],
 Cyrene:[[.163,.448],[.151,.462],[.15,.432],[.147,.451],[.179,.382],[.175,.367],[.146,.438],[.173,.454],[.191,.406],[.175,.395],[.145,.409]]
};
const props={
 Frost:[[.622,.923],null,[.587,.805],null,[.350,.589],[.167,.532],null,[.546,.829],null,[.55,.864],[.548,.67]],
 Firefly:[null,null,[.538,.781],null,[.335,.607],[.167,.536],null,[.458,.824],null,[.59,.851],[.52,.717]],
 Cyrene:[[.52,.927],null,[.515,.845],null,[.351,.629],[.113,.627],null,[.522,.855],null,[.44,.876],[.50,.768]]
};
// All measurements are in 32 px design units. The different headdresses
// need different amounts of space under the leading tool. Keep the face,
// eyelids, costume and highlights in the same undistorted atlas transform.
const fit={
 Firefly:{size:28.25,Arrow:28.5,IBeam:25.5,Hand:26.16,Crosshair:27.1},
 Cyrene:{size:29.12,Arrow:29.45,IBeam:27.15,Hand:29.34,Crosshair:28.1},
 Frost:{size:27.34,IBeam:25.6,Hand:27.1,Crosshair:26.8}
};
// In a 32 px canvas, aim for a 12 × 15 arrow and a 12 × 14 hand.
// Keep the click point fixed and allow room for the rotating badge next
// to each blade. The ice wings reach farther right than the jade blade.
const portraitTools={
 Firefly:{arrow:.53,hand:.445,badgeX:16.45},
 Cyrene:{arrow:.52,hand:.45,badgeX:16.24},
 Frost:{arrow:.48,hand:.445,badgeX:17.26}
};
// The cutout under each tool grows with it so hair stays out of the opening.
const openings={Crosshair:[7.47,7.47,2.74,.428],No:[7.22,7.22,4.70,.438]};
function art(a,s,r,index){
 const g=a.g,[l,t,R,B]=s.b,fw=R+1-l,fh=B+1-t;
 const nm=a.p.iceMode?'Frost':a.p.lily?'Cyrene':'Firefly',layout=fit[nm];
 const dim=layout[r]??layout.size;
 const k=dim/Math.max(fw,fh),w=fw*k,h=fh*k;
 const offset=a.p.lily&&r!=='IBeam' ? .76 : 0;
 const x=30.94-w-offset,y=30.96-h;
 if(!a.lightsOnly){
   g.save();g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high';
   if(openings[r]){
     const [cx,cy,rad]=openings[r];
     g.beginPath();g.rect(0,0,32,32);g.moveTo(cx+rad,cy);
     g.arc(cx,cy,rad,0,Math.PI*2,true);g.clip();
   }
   g.drawImage(s.atlas,l-3,t-3,fw+6,fh+6,x-3*k,y-3*k,w+6*k,h+6*k);
   if(r==='Arrow'&&(moment(index)||a.p.lily)){
     g.translate(x-l*k,y-t*k);g.scale(k,k);
     if(a.p.lily)roseEyes(a,moment(index));else if(a.p.iceMode)iceEyes(a,moment(index));else eyes(a,false,moment(index));
   }
   g.restore();
 }
 if(a.noEffects)return;
 const m=gems[nm][s.n]??gems[nm][0],p=props[nm][s.n];
 let l1=cos(a.t-.28)**6,l2=cos(a.t-.78)**5;
 if(l1>.01)a.glint(x+w*m[0],y+h*m[1],.67+1.18*l1,l1*.96,.13);
 if(p&&l2>.01)a.glint(x+w*p[0],y+h*p[1],(.65+1.11*l2)*(r==='Arrow'?.77:1),.98*l2,-.12)
}
function portrait(a,s,r,index,onlyArt=false){
 art(a,s,r,index);
 if(onlyArt)return;
 const ice=a.p.iceMode;
 const tools=portraitTools[ice?'Frost':a.p.lily?'Cyrene':'Firefly'];
 const tip=ice?[3.23,2.08]:[2.16,2.12],finger=[5.07,2.14];
 switch(r){
  case 'ZoomIn':case 'ZoomOut':return magnifier(a,r,'portrait');
  case 'Arrow':case 'Help':case 'AppStarting':
   a.arrow(...tip,tools.arrow);
   if(r==='Help')a.question(26.28,6.05,ice?.67:.65);
   if(r==='AppStarting')a.busy(tools.badgeX,5.64,.326,true);
   return tip;
  case 'Wait':a.busy(7.33,7.33,.435,true);return [7.33,7.33];
  case 'Crosshair':case 'No':{
   const [x,y,,scale]=openings[r];
   if(r==='Crosshair')a.precision(x,y,scale,true);
   else a.forbidden(x,y,scale);
   return [x,y]
  }
  case 'IBeam':
   a.at(4.44,15.67,0,.566,()=>a.text(0,0),.968);
   return [4.44,15.67];
  case 'UpArrow':a.up(6.28,2.21,.538);return [6.28,2.21];
  case 'Hand':case 'Pin':case 'Person':
   a.hand(...finger,tools.hand);
   if(r==='Pin')a.pin(26.34,6.28,.658);
   if(r==='Person')a.person(26.28,6.28,.67);
   return finger;
  default:throw Error('No portrait overlay '+r)
 }
}
module.exports={framed,art,library,portrait};
