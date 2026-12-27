import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {scenario,parse,preview,budget} from './src/index.mjs';
const source=readFileSync('examples/compute.oracle','utf8');
const policy=parse(source);
const inputs=JSON.parse(readFileSync('examples/requests.json'));
const rows=scenario(policy,inputs);
assert.deepEqual(rows.map(r=>r.reason),['eligible','replay','amount','recipient','network','daily limit','eligible','daily limit']);
assert.equal(rows.at(-1).remaining,0);
for(const amount of [-1,0,0.5,1,50000,50001,Number.MAX_SAFE_INTEGER]){
  const r={...inputs[0],amount};
  const [result]=scenario(policy,[r]);
  if(result.reason==='eligible')assert.equal(preview(policy,r).amount,amount);
  else assert.throws(()=>preview(policy,r));
}
let checks=0,fit=0;
for(const limit of [4096,8192,12288])for(let signers=1;signers<=3;signers++)for(let accounts=0;accounts<=48;accounts++)for(const data of [32,369,515,516]){
  const model=budget({limit,signers,accounts,data});
  const record=Buffer.alloc(1+1+1312+2420);
  const tx=Buffer.concat([Buffer.alloc(42),Buffer.alloc(32*(accounts+1+signers)),Buffer.alloc(4),Buffer.alloc(signers-1+accounts),Buffer.alloc(data),...Array(signers).fill(record)]);
  assert.equal(tx.length,model.total);assert.equal(model.fitsBytes,tx.length<=limit);
  if(model.fitsBytes)fit++;
  checks++;
}
console.log({checks,fit,over:checks-fit});
