import {parse,issue,issuerKeys,openGate} from '../src/index.mjs';
import fs from 'node:fs';
import {randomBytes} from 'node:crypto';
import {Keypair} from '@solana/web3.js';
const {publicKey,secretKey}=issuerKeys();
try{
  for(const name of ['compute','sepolia']){
    const source=fs.readFileSync(new URL('../examples/'+name+'.oracle',import.meta.url),'utf8');
    const p=parse(source), gate=openGate(source,publicKey,':memory:');
    const r={network:p.network,to:p.to,amount:40000,nonce:randomBytes(16).toString('hex')};
    const e=await issue(p,r,[109,104,120,98],secretKey);
    const blockhash=Keypair.generate().publicKey.toString(); // synthetic
    console.log(JSON.stringify(await gate.authorize(r,e,blockhash)));
    try{await gate.authorize(r,e,blockhash);throw Error('duplicate accepted')}catch(err){if(err.message!=='replay')throw err;console.log('duplicate rejected')}
    gate.close();
  }
}finally{secretKey.fill(0)}
process.exit(0);
