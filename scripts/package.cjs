'use strict';
const fs=require('node:fs'),path=require('node:path'),JSZip=require('jszip');
const {pipeline}=require('node:stream/promises');
const {root,roles,sizes,publicThemes,dataDir}=require('../src/catalog.cjs');
const {digest}=require('./build.cjs');
const {preview}=require('./preview.cjs');
const {vector}=require('./svg.cjs');
const {checkedFiles,indexFor,setupFiles,writeTree}=require('./setup.cjs');
const output=path.join(dataDir(),'release');
const prefix='Silk-Starlight-';
const approved=['01-Firefly-Center','02-Firefly-Pure','04-Cyrene-Center','05-Cyrene-Pure','08-Frost-Pure'];
function checkPublic(){
 if(publicThemes.some(t=>t.portrait)||publicThemes.map(t=>t.folder).join()!==approved.join())
  throw Error('Unexpected release set');
}
async function archive(stem,entries){
 const zip=new JSZip();
 for(const [rel,buf] of entries){
  if(!Buffer.isBuffer(buf)||rel.includes('..')||rel.includes('\\')||rel.startsWith('/')||/-Portrait/i.test(rel))throw Error('Unexpected file '+rel);
  zip.file(stem+'/'+rel,buf,{date:new Date('2000-01-01T00:00:00Z'),createFolders:false});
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
 return files;
}
function svgFiles(){
 checkPublic();
 const entries=new Map([['LICENSE',fs.readFileSync(path.join(root,'LICENSE'))]]);
 for(const t of publicThemes)for(const r of roles){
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
 const lines=release.sort().map(file=>digest(fs.readFileSync(file))+'  '+path.basename(file));
 fs.writeFileSync(path.join(output,'SHA256SUMS.txt'),lines.join('\n')+'\n');
 console.log('Ready:',path.relative(root,output));
}
if(require.main===module)main().catch(e=>{console.error(e);process.exitCode=1});
module.exports={approved,perSize,svgFiles};
