import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {passport,checkPassport} from './src/index.mjs';
const result=passport();
assert.equal(result.evidence.action,'hold');
assert.equal(result.authorizesPayment,false);
assert.deepEqual(checkPassport(result.fingerprint),result);
const bad='0'.repeat(64);
assert.throws(()=>checkPassport(bad),/mismatch/);
assert.throws(()=>checkPassport(''),/hex/);
for(const pin of [bad,result.fingerprint]){
 const r=spawnSync(process.execPath,['agents/stdio.mjs'],{input:'',env:{...process.env,ORACLE_RELEASE_PIN:pin},encoding:'utf8'});
 if(pin===bad){assert.notEqual(r.status,0);assert.match(r.stderr,/fingerprint mismatch/)}
 else assert.equal(r.status,0,r.stderr);
}
console.log('Passport and MCP pin checks passed');
