'use strict';
const fs=require('node:fs'),path=require('node:path'),JSZip=require('jszip');
const {pipeline}=require('node:stream/promises');
const {Readable}=require('node:stream');
const {extraRoles,extraPalettes}=require('../src/extra-catalog.cjs');
const {checkedExtras,styleSheet}=require('./extras.cjs');
const {root,roles,sizes,publicThemes,dataDir}=require('../src/catalog.cjs');
const {digest}=require('./build.cjs');
const {powerpointFiles}=require('./powerpoint.cjs');
const {preview}=require('./preview.cjs');
const {vector}=require('./svg.cjs');
const {checkedFiles,indexFor,setupFiles,writeTree}=require('./setup.cjs');
const output=path.join(dataDir(),'release');
const prefix='Silk-Starlight-';
const approved=['01-Firefly-Center','02-Firefly-Pure','04-Cyrene-Center','05-Cyrene-Pure','08-Frost-Pure'];
function checkPublic(){
 if(publicThemes.some(t=>t.portrait)||publicThemes.map(t=>t.folder).join()!==approved.join())
  throw Error('Unexpected release set');
 if(extraPalettes.map(p=>p.id+'-'+p.theme).join()!=='Jade-Firefly-Pure,Rose-Cyrene-Pure,Frost-Frost-Pure')
  throw Error('Unexpected tool palettes');
}
async function archive(stem,entries){
 const zip=new JSZip();
 for(const [rel,buf] of entries){
  const lazy=typeof buf==='function';
  if((!lazy&&!Buffer.isBuffer(buf))||rel.includes('..')||rel.includes('\\')||rel.startsWith('/')||/-Portrait/i.test(rel))throw Error('Unexpected file '+rel);
  // Start reading and checking the next large ANI only as the ZIP consumes it.
  const data=lazy?Readable.from((function*(){yield buf()})(),{objectMode:false}):buf;
  zip.file(stem+'/'+rel,data,{date:new Date('2000-01-01T00:00:00Z'),createFolders:false});
 }
 const target=path.join(output,stem+'.zip');
 await pipeline(zip.generateNodeStream({compression:'DEFLATE',compressionOptions:{level:6},streamFiles:false}),fs.createWriteStream(target));
 console.log(stem+'.zip',entries.size,'files',fs.statSync(target).size,'bytes');
 return target;
}
function perSize(w){
 checkPublic();
 const files=setupFiles(indexFor(publicThemes,[w]));
 for(const t of publicThemes){
  for(const [rel,bytes] of checkedFiles(t,w)){
   files.set('Cursors/'+t.folder+'/'+w+'px/'+rel,bytes);
  }
 }
 for(const pal of extraPalettes){
  for(const [name,read] of checkedExtras(pal,w,true))files.set('Extras/'+pal.id+'/'+w+'px/'+name,read);
 }
 for(const t of publicThemes)files.set('Extras/'+t.folder+'-'+w+'px.css',styleSheet(t,w));
 files.set('Extras/README.md',fs.readFileSync(path.join(root,'docs','EXTRAS.md')));
 return files;
}
function svgFiles(){
 checkPublic();
 const entries=new Map([['LICENSE',fs.readFileSync(path.join(root,'LICENSE'))]]);
 const collections=[...publicThemes.map(t=>({...t,list:roles})),
  ...extraPalettes.map(p=>({id:p.theme,folder:'Extras/'+p.id,list:extraRoles}))];
 for(const t of collections)for(const r of t.list){
  const rel=t.folder+'/'+r+'.svg';
  const src=fs.readFileSync(path.join(root,'svg',rel),'utf8').replace(/\r\n/g,'\n');
  if(src!==vector(t.id,r))throw Error('Run npm run svg before packaging '+rel);
  entries.set(rel,Buffer.from(src));
 }
 return entries;
}
async function main(){
 checkPublic();
 fs.mkdirSync(output,{recursive:true});
 writeTree(dataDir(),setupFiles(indexFor(publicThemes,sizes)));
 const release=[];
 release.push(await archive(prefix+'SVG',svgFiles()));
 for(const w of sizes)release.push(await archive(prefix+w+'px',perSize(w)));
 const page=path.join(output,prefix+'Preview.html');
 // Regenerate the public preview from the allowlisted themes every time.
 fs.copyFileSync(await preview(),page);
 release.push(page);
 release.push(await archive(prefix+'PowerPoint',await powerpointFiles()));
 const lines=release.sort().map(file=>digest(fs.readFileSync(file))+'  '+path.basename(file));
 fs.writeFileSync(path.join(output,'SHA256SUMS.txt'),lines.join('\n')+'\n');
 console.log('Ready:',path.relative(root,output));
}
if(require.main===module)main().catch(e=>{console.error(e);process.exitCode=1});
module.exports={approved,perSize,svgFiles,archive};
