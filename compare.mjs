import {compile} from './src/compiler.mjs';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {createRequire} from 'node:module';
import fs from 'node:fs';
import assert from 'node:assert/strict';
const dir=fs.mkdtempSync('.build.'),rows=[],require=createRequire(import.meta.url);
try{
 for(const name of ['reserve','band','quorum']){
  const p=compile(fs.readFileSync('examples/'+name+'.zko','utf8'));
  fs.writeFileSync(dir+'/p.circom',p.circuit);
  execFileSync('node_modules/.bin/circom2',[dir+'/p.circom','-l','node_modules','--wasm','--O2','-o',dir]);
  fs.writeFileSync(dir+'/p_js/package.json','{"type":"commonjs"}');
  const bytes=fs.readFileSync(dir+'/p_js/p.wasm');
  const mod='./'+dir+'/p_js/witness_calculator.js';
  delete require.cache[require.resolve(mod)];
  const calc=await require(mod)(bytes);
  const grid=[0,94,95,99,100,109,110,1000000000];
  let yes=0;
  const t=performance.now();
  for(let k=0;k<4096;k++){
   const v=Array.from({length:4},(_,j)=>grid[(k>>(3*j))&7]);
   const out=(await calc.calculateWitness({values:v,salt:'17'},true))[1];
   assert.equal(out,BigInt(p.run(v)),JSON.stringify({name,v}));yes+=Number(out)
  }
  rows.push({name,id:p.digest,wasmSHA256:createHash('sha256').update(bytes).digest('hex'),cases:4096,yes,no:4096-yes,ms:Math.round(performance.now()-t)})
 }
 console.log(JSON.stringify({node:process.version,platform:process.platform,arch:process.arch,rows},null,2));
}finally{fs.rmSync(dir,{recursive:true,force:true})}
