import {spawnSync} from 'node:child_process';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {parse,issue,issuerKeys} from './src/index.mjs';
const file='examples/compute.oracle',p=parse(fs.readFileSync(file,'utf8'));
const request={to:p.to,network:p.network,amount:1,nonce:'0'.repeat(32)};
const {publicKey,secretKey}=issuerKeys();
const report=await issue(p,request,[50,100,130,120],secretKey);
secretKey.fill(0);
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'mcp-'));
try{
 const key=path.join(dir,'issuer.pub');fs.writeFileSync(key,publicKey);
 const input=[['initialize',{}],['notifications/initialized'],['tools/list',{}],
 ...[['oracle_budget',{limit:8192,signers:2,accounts:2,data:369}],['oracle_preview',request],['oracle_prepare',{request,report}],['oracle_prepare',{request,report}],['oracle_allowance',{}],['oracle_evidence',{}],['oracle_passport',{}]].map(([name,args])=>['tools/call',{name,arguments:args}])].map(([method,params],id)=>JSON.stringify({jsonrpc:'2.0',method,params,id:params?id:undefined})).join('\n')+'\n';
 const child=spawnSync(process.execPath,['agents/stdio.mjs',file,key,':memory:','11111111111111111111111111111111'],{input,encoding:'utf8',timeout:90000});
 assert.equal(child.status,0,child.stderr);
 const rows=child.stdout.trim().split('\n').map(l=>JSON.parse(l).result);
 assert.equal(rows[1].tools.length,6);
 assert.equal(JSON.parse(rows[2].content[0].text).remaining,146);
 assert.equal(JSON.parse(rows[3].content[0].text).stage,'unchecked-proof');
 assert.equal(JSON.parse(rows[4].content[0].text).stage,'unsigned');
 assert.equal(rows[5].content[0].text,'replay');
 assert.equal(JSON.parse(rows[6].content[0].text).remaining,79999);
 assert.equal(JSON.parse(rows[7].content[0].text).action,'hold');
 assert.equal(JSON.parse(rows[8].content[0].text).authorizesPayment,false);
 console.log('MCP subprocess passed');
}finally{fs.rmSync(dir,{recursive:true,force:true})}
process.exit(0);
