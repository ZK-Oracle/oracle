import {readFileSync} from 'node:fs';
import {budget} from '../../src/oracle-budget.mjs';
import assert from 'node:assert/strict';
const f=process.argv[2];
if(!f)throw Error('Pass a locally built budget.wasm file');
const {instance:{exports:x}}=await WebAssembly.instantiate(readFileSync(f),{});
x.__wasm_call_ctors?.();
const js=(s,a,d)=>42+32*(s+a+1)+4+s+a-1+d+3734*s;
const wasm=x.oracle_bytes;
let checks=0;
for(let s=1;s<=3;s++)for(let a=0;a<=48;a++)for(const d of [0,32,369,515,516,65535]){
  const ref=budget({signers:s,accounts:a,data:d}).total;
  assert.equal(js(s,a,d),ref);assert.equal(wasm(s,a,d),ref);checks++;
}
function measure(fn){
  let sum=0;
  const start=performance.now();
  for(let i=0;i<1000000;i++)sum+=fn(i%3+1,i%49,i%1024);
  return [performance.now()-start,sum];
}
const results={js:[],wasm:[]};
for(let n=0;n<13;n++){
  const order=n%2?['js','wasm']:['wasm','js'];
  const pairs=order.map(k=>measure(k==='js'?js:wasm));
  assert.equal(pairs[0][1],pairs[1][1]);
  if(n>=2)order.forEach((k,i)=>results[k].push(pairs[i][0]));
}
console.log({checks,medianMsPerMillion:Object.fromEntries(Object.entries(results).map(([k,l])=>[k,l.sort((a,b)=>a-b)[5]]))});
