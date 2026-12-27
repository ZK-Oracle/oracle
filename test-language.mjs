import {parse,compile,preview,scenario,issue,issuerKeys,openGate,shutdown} from './src/index.mjs'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const src=readFileSync('examples/metered.oracle','utf8'),p=parse(src)
const q=readFileSync('examples/quorum.zko','utf8'), program=compile(q)
for(let mask=0;mask<16;mask++){
 const values=[1,2,4,8].map(bit=>mask&bit?100:99)
 assert.equal(program.run(values),values.filter(n=>n>=100).length>=2)
}
assert.throws(()=>compile(q.replace('not below','not votes')))
assert.throws(()=>compile(q.replace('100','1000000001')))
assert.throws(()=>parse(src.replace('5000 lamports\nrequests','5000 wei\nrequests')))
assert.throws(()=>parse(src.replace('requests 2','requests 0')))
assert.throws(()=>parse(src.replace('requests 2','requests 1 per_day\nrequests 2')))
const req=i=>({to:p.to,network:p.network,amount:5000,nonce:String(i).padStart(32,'0')})
assert.throws(()=>preview(p,{...req(0),amount:4999}))
assert.deepEqual(scenario(p,[req(1),req(1),req(2),req(3)]).map(x=>x.reason),['eligible','replay','eligible','request limit'])
const {secretKey,publicKey}=issuerKeys()
let t=1768000000
const gate=openGate(src,publicKey,':memory:',()=>t)
try{
 for(let i=1;i<=3;i++){
   const r=req(i),e=await issue(p,r,[100,101,102,99],secretKey,t)
   const job=gate.authorize(r,e,'11111111111111111111111111111111')
   if(i<3)await job
   else await assert.rejects(job,/request limit/)
 }
 assert.equal(gate.allowance().maxRequest,0)
 assert.equal(gate.allowance().remaining,70000)
 t+=86400
 assert.equal(gate.allowance().requestsLeft,2)
 console.log('Metered gate and 16 quorum patterns passed')
} finally {secretKey.fill(0);gate.close();await shutdown()}
