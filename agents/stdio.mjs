// MCP 2025-11-25 subset over newline-delimited JSON-RPC. Local trusted host.
import {createInterface} from 'node:readline';
import fs from 'node:fs';
import {parse,preview,passport,checkPassport,evidence,openGate,budget,shutdown} from '../src/index.mjs';
const [file,keyfile,ledger,blockhash]=process.argv.slice(2);
const source=fs.readFileSync(file??new URL('../examples/compute.oracle',import.meta.url),'utf8');
const p=parse(source);
const pin=process.env.ORACLE_RELEASE_PIN;
if(pin!==undefined)checkPassport(pin);
const gate=keyfile?openGate(source,fs.readFileSync(keyfile),ledger):null;
const request={type:'object',properties:{network:{type:'string',enum:[p.network]},to:{type:'string',enum:[p.to]},amount:{type:'integer',minimum:p.minimum,maximum:p.limit},nonce:{type:'string',pattern:'^[0-9a-f]{32}$'}},required:['network','to','amount','nonce'],additionalProperties:false};
const obj=(properties,required=Object.keys(properties))=>({type:'object',properties,required,additionalProperties:false});
const tools=[
 {name:'oracle_passport',description:'Inspect local release hashes and unresolved verification obligations. No payment authority.',inputSchema:obj({}),annotations:{readOnlyHint:true}},
 {name:'oracle_evidence',description:'Report model coverage and draft an issue for missing obligations. Never approves payment.',inputSchema:obj({required:{type:'array',items:{type:'string'}}},[]),annotations:{readOnlyHint:true}},
 {name:'oracle_preview',description:'Check recipient, network and amount only. No approval.',inputSchema:request},
 {name:'oracle_budget',description:'Estimate bytes using proposed SIMD-0759. No network call.',inputSchema:obj(Object.fromEntries(['limit','signers','accounts','data'].map(k=>[k,{type:'integer'}])))}
];
if(gate)tools.push({name:'oracle_prepare',description:'Check issuer report and proof, consume local quota and return unsigned request. No signing.',inputSchema:obj({request,report:{type:'object'}})});
if(gate)tools.push({name:'oracle_allowance',description:'Read the local daily allowance without reserving funds.',inputSchema:obj({}),annotations:{readOnlyHint:true}});
let ready=false;
async function dispatch(method,params){
 if(method==='initialize')return {protocolVersion:'2025-11-25',capabilities:{tools:{}},serverInfo:{name:'oracle',version:'0.5.0'}};
 if(method==='ping')return {};
 if(!ready)throw Error('not initialized');
 if(method==='tools/list')return {tools};
 if(method!=='tools/call')throw Error('unknown method');
 const {name,arguments:a}=params;
 if(!tools.some(t=>t.name===name))throw Error('unknown tool');
 try{
   if(name==='oracle_budget'&&Object.keys(a).sort().join(',')!=='accounts,data,limit,signers')throw Error('budget arguments');
   if(['oracle_passport','oracle_allowance'].includes(name)&&a!==undefined&&(!a||typeof a!=='object'||Array.isArray(a)||Object.keys(a).length))throw Error('expected empty arguments');
   if(name==='oracle_prepare'&&pin!==undefined)checkPassport(pin);
   const out=name==='oracle_passport'?passport():name==='oracle_evidence'?evidence(a?.required):name==='oracle_allowance'?gate.allowance():name==='oracle_preview'?preview(p,a):name==='oracle_budget'?budget(a):await gate.authorize(a.request,a.report,blockhash);
   return {content:[{type:'text',text:JSON.stringify(out)}]};
 }catch(err){return {isError:true,content:[{type:'text',text:err.message.slice(0,140)}]}}
}
for await(const line of createInterface({input:process.stdin,crlfDelay:Infinity})){
 let q;
 try{
  if(line.length>131072)throw Error('too large');
  q=JSON.parse(line);
  if(q?.jsonrpc!=='2.0'||typeof q.method!=='string')throw Error('invalid request');
  if(q.id===undefined){if(q.method==='notifications/initialized')ready=true;continue}
  if(typeof q.id!=='string'&&!Number.isSafeInteger(q.id))throw Error('invalid id');
  const result=await dispatch(q.method,q.params);
  console.log(JSON.stringify({jsonrpc:'2.0',id:q.id,result}));
 }catch(err){
  console.log(JSON.stringify({jsonrpc:'2.0',id:q?.id??null,error:{code:err instanceof SyntaxError?-32700:err.message==='unknown method'?-32601:-32602,message:'Invalid request or parameters'}}));
 }
}
gate?.close();
await shutdown();
