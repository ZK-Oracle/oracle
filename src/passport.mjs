// Release integrity only. The expected fingerprint belongs to the operator.
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {evidence} from './evidence.mjs';
import {compile} from './compiler.mjs';
const read=path=>readFileSync(new URL('../'+path,import.meta.url));
const sha=bytes=>createHash('sha256').update(bytes).digest('hex');
const paths=['package.json','src/compiler.mjs','src/evidence.mjs','src/index.mjs','src/passport.mjs',
 'src/fleet.mjs','agents/stdio.mjs','circuits/base.circom','examples/reserve.zko','formal/Gate.lean',
 'artifacts/program.id','artifacts/policy.circom','artifacts/policy.wasm','artifacts/final.zkey','artifacts/vk.json'];
export function passport(){
 const files=paths.map(path=>({path,sha256:sha(read(path))}));
 const program=compile(read('examples/reserve.zko').toString());
 if(program.digest!==read('artifacts/program.id').toString().trim()||program.circuit!==read('artifacts/policy.circom').toString())throw Error('ReserveCheck artifacts inconsistent');
 const manifest={schema:'oracle/release/1',version:JSON.parse(read('package.json')).version,program:program.digest,files};
 return {manifest,fingerprint:sha(JSON.stringify(manifest)),evidence:evidence(),authorizesPayment:false};
}
export function checkPassport(expected){
 if(typeof expected!=='string'||!/^[0-9a-f]{64}$/.test(expected))throw Error('expected 64 lowercase hex digits');
 const report=passport();
 if(report.fingerprint!==expected)throw Error('Oracle release fingerprint mismatch');
 return report;
}
