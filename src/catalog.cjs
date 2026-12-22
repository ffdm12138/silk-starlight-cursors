'use strict';
const {themes,names,roles,labels,systemRoles}=require('./collection.cjs');
const {sizes}=require('./layers.cjs');
const path=require('node:path');
const root=path.resolve(__dirname,'..');
const catalog=themes.map((id,i)=>{
 const slot=String(i+1).padStart(2,'0');
 return {id,slot,folder:slot+'-'+id,name:names[i],portrait:id.endsWith('Portrait')};
});
// This allowlist is also checked by the release packager. Personal artwork
// never enters the public output, even when it exists on the same computer.
const publicSlots=['01','02','04','05','08'];
const publicThemes=catalog.filter(t=>publicSlots.includes(t.slot));
const personal=catalog.filter(t=>t.portrait);
function select(items,value){
 if(!value)return items;
 const chosen=items.filter(t=>t.slot===value.padStart(2,'0')||t.id===value);
 if(!chosen.length)throw Error('Unknown or unavailable theme: '+value);
 return chosen;
}
function dimensions(value){
 if(!value)return [...sizes];
 const list=[...new Set(value.split(',').map(Number))];
 if(!list.length||list.some(w=>!Number.isInteger(w)||w<32||w>128))
  throw Error('Expected a size between 32 and 128 px');
 return list;
}
const dataDir=(local=false)=>path.join(root,local?'private':'dist');
const directory=(item,w)=>path.join(dataDir(item.portrait),'Cursors',item.folder,w+'px');
module.exports={root,roles,labels,systemRoles,sizes,catalog,publicSlots,publicThemes,personal,select,dimensions,dataDir,directory};
