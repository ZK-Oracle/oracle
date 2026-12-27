// Local gate, then unsigned simulation only. No submit or wallet APIs.
import {openGate,parse,issue,issuerKeys,simulate,shutdown} from './src/index.mjs';
import fs from 'node:fs';
import {execFileSync} from 'node:child_process';
const source=fs.readFileSync('examples/compute.oracle','utf8').replace(/^from .*$/m,'from ARPTZMx7BHqBy1y1Qg23avzN74PgjbKRnmcf3rrs2suX').replace(/^to .*$/m,'to HP7sKuDQNwDjKXEwGvBvKc1tiYcJyAeWBR6PKPp3XRWM'), policy=parse(source);
const {publicKey,secretKey}=issuerKeys(),gate=openGate(source,publicKey,':memory:');
const req={amount:42000,network:policy.network,to:policy.to,nonce:'0'.repeat(32)};
const rpc='https://api.devnet.solana.com';
try{
 const report=await issue(policy,req,[99,100,101,130],secretKey);
 const {unsigned}=await gate.authorize(req,report,'11111111111111111111111111111111');
 let receipt;
 const transport=async(url,init)=>{
 const res=process.argv.includes('--curl')?new Response(execFileSync('curl',['--max-time','20','-fsS',url,'-H','Content-Type: application/json','-d',init.body])):await fetch(url,init);
 const {result,error}=await res.clone().json();
 if(error)throw Error(JSON.stringify(error));
 receipt={rpc,method:'simulateTransaction',signed:false,submitted:false,localGate:'accepted',bytes:unsigned.bytes,slot:result.context.slot,err:result.value.err,units:result.value.unitsConsumed,logs:result.value.logs};
 console.log(JSON.stringify(receipt,null,2));return res;
 };
 await simulate(unsigned.base64,rpc,transport);
}finally{gate.close();secretKey.fill(0);await shutdown()}
