// ZKOracle Research | Oracle budget model 0.1 | MIT
// Node 20+. Models proposed SIMD-0759 on SIMD-0385. No RPC or signing.
// One instruction, zero config values, one fee payer omitted from instruction
// accounts, all other keys except the program referenced exactly once.
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
export function budget({limit=8192,signers=2,accounts=2,data=369}={}){
  for(const v of [limit,signers,accounts,data]) if(!Number.isSafeInteger(v)||v<0)throw RangeError('expected nonnegative integers');
  const addresses=signers+accounts+1;
  if(!signers||addresses>255||data>65535||limit>65535)throw RangeError('outside model');
  const signatures=signers*(1+1+1312+2420);
  const framing=42+32*addresses+4+addresses-2;
  const total=signatures+framing+data;
  const remaining=limit-total;
  return {limit,signers,accounts,data,signatures,framing,total,remaining,fitsBytes:remaining>=0};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const args=process.argv.slice(2);
  if(args.length){
    if(args.length!==4||!args.every(v=>/^\d+$/.test(v)))throw Error('usage: node oracle-budget.mjs LIMIT PQ_SIGNERS NONSIGNER_ACCOUNTS DATA_BYTES');
    const [limit,signers,accounts,data]=args.map(Number);
    const row=budget({limit,signers,accounts,data});
    console.log(JSON.stringify(row,null,2));
    if(!row.fitsBytes)process.exitCode=1;
  }else{
    const rows=[[4096,1,2],[8192,1,2],[8192,2,2],[8192,2,6],[8192,2,7],[12288,3,2]].map(([limit,signers,accounts])=>budget({limit,signers,accounts}));
    assert.deepEqual(rows.map(r=>r.remaining),[-183,3913,146,14,-19,475]);
    assert.equal(budget({data:515}).remaining,0);
    assert.equal(budget({data:516}).fitsBytes,false);
    assert.throws(()=>budget({signers:0}));
    console.table(rows);
  }
}
