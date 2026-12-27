import fs from 'node:fs';
import assert from 'node:assert/strict';
import {compile} from './src/compiler.mjs';
import {prove,check} from './src/runtime.mjs';
import {measure} from './src/size.mjs';
import {groth16} from 'snarkjs';

const source=fs.readFileSync('examples/reserve.zko','utf8');
const policy=compile(source);
const band=compile(fs.readFileSync('examples/band.zko','utf8'));
assert.equal(band.run([94,95,110,110]),true);
assert.equal(band.run([94,110,110,110]),false);
assert.throws(()=>compile(source.replace('reveal enough','reveal midpoint')),/bool/);
assert.throws(()=>policy.run([1,-1,3,4]));
assert.throws(()=>policy.run([1,2,3,1000000001]));
assert.throws(()=>policy.run([1,2,3]));
const vk=JSON.parse(fs.readFileSync('artifacts/vk.json'));
const epoch=4500;
for(const [values,answer] of [[[109,104,120,98],true],[[99,0,100,110],false],[[0,100,100,1e9],true]]){
  const {receipt:r,signer}=await prove(policy,values,epoch);
  const context={signer,expectedCommitment:r.publicSignals[1],now:epoch*30+1};
  const status=await check(policy,r,context);
  assert.equal(status,'verified '+answer);
  console.log('Synthetic readings',values,'=>',status);
  assert.equal(await check(policy,r,{...context,now:r.expiry}),'outside time window');
  assert.equal(await check(policy,r,{...context,lastEpoch:epoch}),'replay');
  assert.equal(await check(policy,r,{...context,expectedCommitment:'0'}),'wrong batch');
  assert.equal(await check(policy,{...r,id:'different'},context),'wrong program');
  const flipped=[answer?'0':'1',r.publicSignals[1]];
  assert.equal(await groth16.verify(vk,flipped,r.proof),false);
  assert.equal(await check(policy,{...r,publicSignals:flipped},context),'invalid signature');
  const sizes=measure(r);
  assert.equal(sizes.proofPayload,369);
  assert(sizes.remaining>0);
  assert(sizes.withRawReportSignatureAtLeast>1232);
  console.log(sizes);
}
console.log('Checks passed. Local simulation only.');
process.exit(0);
