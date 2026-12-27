import {parse,issue,issuerKeys,shutdown} from '../src/index.mjs'
import {readFileSync} from 'node:fs'
const p=parse(readFileSync(new URL('../examples/compute.oracle',import.meta.url),'utf8'))
const r={network:p.network,to:p.to,amount:40000,nonce:'00000000000000000000000000000001'}
const {publicKey,secretKey}=issuerKeys()
try{
 const report=await issue(p,r,[109,104,120,98],secretKey,1768000000)
 console.log(JSON.stringify({policy:p.id,from:p.from,request:r,report,publicKey:Buffer.from(publicKey).toString('base64')}))
}finally{secretKey.fill(0);await shutdown()}
