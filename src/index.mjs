export {scenario} from './batch.mjs';
import {compile} from './compiler.mjs';
import {PublicKey,SystemProgram,TransactionMessage,VersionedTransaction} from '@solana/web3.js';
import {createHash,randomBytes} from 'node:crypto';
import {DatabaseSync} from 'node:sqlite';
import {ml_dsa44} from '@noble/post-quantum/ml-dsa.js';
import {groth16} from 'snarkjs';
import fs from 'node:fs';
export {compile};
export {budget} from './oracle-budget.mjs';
const bytes=x=>Buffer.from(JSON.stringify(x));
const hash=x=>createHash('sha256').update(bytes(x)).digest('hex');
const artifact=f=>new URL('../artifacts/'+f,import.meta.url);
const read=f=>fs.readFileSync(artifact(f),'utf8');
function need(condition,reason){if(!condition)throw Error(reason)}
const positive=n=>Number.isSafeInteger(n)&&n>0;
function address(s,sol){
  need(typeof s==='string'&&(sol?new PublicKey(s).toBase58()===s:/^0x[0-9a-f]{40}$/.test(s)),'address');
}
export function parse(source){
  const lines=source.split(/\r?\n/).map(l=>l.split('#')[0].trim()).filter(Boolean);
  function field(pattern){const m=pattern.exec(lines.shift()??'');need(m,'expected '+pattern);return m[1]}
  const agent=field(/^agent ([A-Za-z_]\w*)$/);
  const network=field(/^network (solana-devnet|ethereum-sepolia)$/);
  const sol=network==='solana-devnet', unit=sol?'lamports':'wei';
  const from=field(/^from (\S+)$/),to=field(/^to (\S+)$/);
  address(from,sol);address(to,sol);need(from!==to,'self transfer');
  const limit=+field(new RegExp('^limit ([1-9][0-9]*) '+unit+'$'));
  const daily=+field(new RegExp('^daily ([1-9][0-9]*) '+unit+'$'));
  const ttl=+field(/^ttl ([1-9]\d*)$/);
  need(positive(limit)&&positive(daily)&&limit<=daily&&positive(ttl)&&ttl<=3600,'limits');
  const options = {};
  while (/^(minimum|requests) /.test(lines[0]??'')) {
    const m=/^(minimum|requests) ([1-9]\d*) (lamports|wei|per_day)$/.exec(lines.shift());
    need(m && m[3]===(m[1]==='minimum'?unit:'per_day') && positive(+m[2]),'invalid option');
    need(!(m[1] in options),'duplicate option');
    options[m[1]]=+m[2];
  }
  const minimum=options.minimum??1,requests=options.requests??null;
  need(minimum<=limit,'minimum exceeds limit');
  need(!lines[0]?.startsWith('target '),'use network for agents');
  const predicate=compile(lines.join('\n'));
  const id=hash(['oracle/agent/2',agent,network,from,to,limit,daily,ttl,predicate.digest,...(Object.keys(options).length?[minimum,requests]:[])]);
  return Object.freeze({id,agent,network,unit,from,to,limit,daily,ttl,minimum,requests,predicate:Object.freeze(predicate)});
}
function intent(p,r){
  need(r&&Object.keys(r).sort().join(',')==='amount,network,nonce,to','request fields');
  need(r.network===p.network,'network');need(r.to===p.to,'recipient');
  need(positive(r.amount)&&r.amount>=p.minimum&&r.amount<=p.limit,'amount');
  need(typeof r.nonce==='string'&&/^[a-f0-9]{32}$/.test(r.nonce),'nonce');
  return {network:p.network,to:p.to,amount:r.amount,nonce:r.nonce};
}
export function preview(p,r){return {...intent(p,r),from:p.from,unit:p.unit,policy:p.id,stage:'unchecked-proof'}}
export const issuerKeys=()=>ml_dsa44.keygen();
function pin(p){need(p.predicate.digest===read('program.id'),'unbuilt predicate')}
const transcript=(p,r,e)=>bytes(['oracle/report/2',p.id,r.network,p.from,r.to,r.amount,r.nonce,e.issued,e.signals,e.proof]);
export async function issue(p,request,values,secretKey,issued=Math.floor(Date.now()/1000)){
  pin(p);const r=intent(p,request);need(positive(issued),'time');
  const expected=p.predicate.run(values);
  const salt=BigInt('0x'+randomBytes(24).toString('hex')).toString();
  const {proof,publicSignals:signals}=await groth16.fullProve({values,salt},fs.readFileSync(artifact('policy.wasm')),fs.readFileSync(artifact('final.zkey')),undefined,undefined,{singleThread:true});
  need(signals[0]===String(+expected),'interpreter mismatch');
  const e={issued,signals,proof};
  return {...e,signature:Buffer.from(ml_dsa44.sign(transcript(p,r,e),secretKey)).toString('base64')};
}
function prepare(p,r,blockhash){
  if(p.network==='ethereum-sepolia')return {chainId:'0xaa36a7',from:p.from,to:p.to,value:'0x'+r.amount.toString(16),input:'0x'};
  address(blockhash,true);
  const payerKey=new PublicKey(p.from);
  const ix=SystemProgram.transfer({fromPubkey:payerKey,toPubkey:new PublicKey(p.to),lamports:r.amount});
  const tx=new VersionedTransaction(new TransactionMessage({payerKey,recentBlockhash:blockhash,instructions:[ix]}).compileToV0Message());
  const raw=tx.serialize();need(raw.length<=1232,'size');
  return {base64:Buffer.from(raw).toString('base64'),bytes:raw.length};
}
// Call only with a trusted RPC endpoint. No submission or wallet method is exposed.
export async function simulate(base64,rpc,transport=fetch){
  const res=await transport(rpc,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({
    jsonrpc:'2.0',id:1,method:'simulateTransaction',params:[base64,{encoding:'base64',sigVerify:false,replaceRecentBlockhash:true}]
  }),signal:AbortSignal.timeout(15000)});
  need(res.ok,'rpc http');const j=await res.json();need(!j.error&&j.result?.value?.err===null,'simulation failed');return j.result.value;
}
export function openGate(source,publicKey,file,clock=()=>Math.floor(Date.now()/1000)){
  const p=parse(source);pin(p);const key=Buffer.from(publicKey);need(key.length===1312,'issuer');
  need(typeof file==='string'&&file.length,'ledger');
  const db=new DatabaseSync(file);
  db.exec('PRAGMA busy_timeout=5000; CREATE TABLE IF NOT EXISTS grants(policy TEXT,nonce TEXT,day INTEGER,amount INTEGER,PRIMARY KEY(policy,nonce))');
  db.exec('CREATE TABLE IF NOT EXISTS revoked(policy TEXT PRIMARY KEY)');
  const stopped=db.prepare('SELECT 1 FROM revoked WHERE policy=?');
  const isRevoked=()=>!!stopped.get(p.id);
  const revoke=()=>{db.prepare('INSERT OR IGNORE INTO revoked VALUES(?)').run(p.id)};
  const used=db.prepare('SELECT coalesce(sum(amount),0) AS n,count(*) AS count FROM grants WHERE policy=? AND day=?');
  const seen=db.prepare('SELECT 1 FROM grants WHERE policy=? AND nonce=?');
  const add=db.prepare('INSERT INTO grants VALUES(?,?,?,?)');
  function fresh(e){const t=clock();need(positive(t)&&positive(e.issued)&&t>=e.issued&&t-e.issued<p.ttl,'expired or future');return Math.floor(t/86400)}
  async function authorize(request,report,blockhash){
    const r=intent(p,request),e=structuredClone(report);fresh(e);
    need(typeof e.signature==='string'&&ml_dsa44.verify(Buffer.from(e.signature,'base64'),transcript(p,r,e),key),'signature');
    need(Array.isArray(e.signals)&&e.signals.length===2&&e.signals[0]==='1','predicate');
    need(await groth16.verify(JSON.parse(read('vk.json')),e.signals,e.proof),'proof');
    const unsigned=prepare(p,r,blockhash);
    db.exec('BEGIN IMMEDIATE');
    try{
      need(!isRevoked(),'revoked');const day=fresh(e);
      need(!seen.get(p.id,r.nonce),'replay');
      const totals=used.get(p.id,day);
      need(p.requests===null||totals.count<p.requests,'request limit');
      const left=p.daily-totals.n;
      need(r.amount<=left,'daily limit');
      add.run(p.id,r.nonce,day,r.amount);db.exec('COMMIT');
      return {stage:'unsigned',policy:p.id,intent:r,remaining:left-r.amount,unsigned,digest:hash(unsigned)};
    }catch(err){db.exec('ROLLBACK');throw err}
  }
  // A snapshot only. The final check stays inside the reservation transaction.
  function allowance(){
    const t=clock();
    need(positive(t),'time');
    const day=Math.floor(t/86400);
    const {n:reserved,count}=used.get(p.id,day);
    const requestsLeft=p.requests===null?null:p.requests-count;
    const remaining=p.daily-reserved;
    const revoked=isRevoked();return {revoked,policy:p.id,unit:p.unit,daily:p.daily,reserved,remaining,
      requestsLeft,maxRequest:revoked||requestsLeft===0||remaining<p.minimum?0:Math.min(remaining,p.limit),resetsAt:(day+1)*86400};
  }
  return {revoke,authorize,allowance,close:()=>db.close()};
}
// snarkjs caches a process-wide ffjavascript worker pool. Only call after all jobs finish.
export async function shutdown(){await globalThis.curve_bn128?.terminate()}
export {evidence} from './evidence.mjs';
export {openFleet} from './fleet.mjs';
export {passport,checkPassport} from './passport.mjs';
