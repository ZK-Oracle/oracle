import {Keypair, TransactionMessage, VersionedTransaction, TransactionInstruction} from '@solana/web3.js';
import {createHash} from 'node:crypto';

function word(n){
  return Buffer.from(BigInt(n).toString(16).padStart(64,'0'),'hex');
}

// Application-specific test framing. No verifier deployed or called.
export function measure(report){
  const payer=Keypair.generate();
  const programId=Keypair.generate().publicKey;
  const keys=[false,true].map(isWritable=>({pubkey:Keypair.generate().publicKey,isSigner:false,isWritable}));
  const recentBlockhash=Keypair.generate().publicKey.toBase58();
  const {pi_a:a,pi_b:b,pi_c:c}=report.proof;
  const points=[a[0],a[1],...b[0],...b[1],c[0],c[1]];
  const metadata=Buffer.alloc(17);
  metadata[0]=1;
  metadata.writeBigUInt64LE(BigInt(report.epoch),1);
  metadata.writeBigUInt64LE(BigInt(report.expiry),9);
  const data=Buffer.concat([metadata,Buffer.from(report.id,'hex'),...report.publicSignals.map(word),...points.map(word)]);
  function frame(payload){
    const ix=new TransactionInstruction({programId,keys,data:payload});
    const tx=new VersionedTransaction(new TransactionMessage({payerKey:payer.publicKey,recentBlockhash,instructions:[ix]}).compileToV0Message());
    tx.sign([payer]);
    const raw=tx.serialize();
    const decoded=VersionedTransaction.deserialize(raw);
    if(!Buffer.from(decoded.message.compiledInstructions[0].data).equals(payload))throw Error('Wire round trip failed');
    return raw.length;
  }
  const size=frame(data);
  const digest=createHash('sha256').update(data).digest();
  return {proofPayload:data.length,v0Bytes:size,remaining:1232-size,digestOnlyV0Bytes:frame(digest),
    withRawReportSignatureAtLeast:size+Buffer.from(report.signature,'base64').length};
}
