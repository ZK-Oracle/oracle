import {groth16} from 'snarkjs';
import {ml_dsa65} from '@noble/post-quantum/ml-dsa.js';
import {randomBytes} from 'node:crypto';
import fs from 'node:fs';

function pin(program){
  if(fs.readFileSync('artifacts/program.id','utf8')!==program.digest)
    throw Error('Program differs from local artifacts. Run bash setup.sh <program.zko> first.');
}
const bytes=r=>Buffer.from(JSON.stringify(['zko/demo/1',r.id,r.epoch,r.expiry,r.publicSignals,r.proof]));
export async function prove(p,values,epoch){
  pin(p);
  const expected=p.run(values);
  const salt=BigInt('0x'+randomBytes(24).toString('hex')).toString();
  const {proof,publicSignals}=await groth16.fullProve({values,salt},'artifacts/policy.wasm','artifacts/final.zkey',undefined,undefined,{singleThread:true});
  if(publicSignals[0]!==String(+expected))throw Error('Interpreter disagrees with proof');
  const body={id:p.digest,epoch,expiry:(epoch+1)*30,proof,publicSignals};
  const {secretKey,publicKey}=ml_dsa65.keygen();
  try{
    const signature=Buffer.from(ml_dsa65.sign(bytes(body),secretKey)).toString('base64');
    return {receipt:{...body,signature},signer:publicKey};
  }finally{secretKey.fill(0)}
}
export async function check(p,r,{signer,now,lastEpoch=-1,expectedCommitment}){
  pin(p);
  if(r.id!==p.digest) return 'wrong program';
  if(!Number.isSafeInteger(now)||now<0||!Number.isSafeInteger(lastEpoch)||!Number.isSafeInteger(r.epoch)||r.epoch<0||r.expiry!==(r.epoch+1)*30) return 'invalid context';
  if(!ml_dsa65.verify(Buffer.from(r.signature,'base64'),bytes(r),signer))return 'invalid signature';
  if(r.epoch!==Math.floor(now/30))return 'outside time window';
  if(r.epoch<=lastEpoch)return 'replay';
  if(!Array.isArray(r.publicSignals)||r.publicSignals.length!==2||!['0','1'].includes(r.publicSignals[0])||r.publicSignals[1]!==expectedCommitment)return 'wrong batch';
  const vk=JSON.parse(fs.readFileSync('artifacts/vk.json'));
  if(!await groth16.verify(vk,r.publicSignals,r.proof))return 'invalid proof';
  return r.publicSignals[0]==='1'?'verified true':'verified false';
}
