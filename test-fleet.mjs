import {openFleet,issuerKeys,evidence} from './src/index.mjs';
import fs from 'node:fs';
import assert from 'node:assert/strict';
const src=fs.readFileSync('examples/compute.oracle','utf8');
const config=['Scout','Buyer'].map(name=>({source:src.replace('ComputeBuyer',name),publicKey:issuerKeys().publicKey}));
const f=openFleet(config,':memory:');
try{
 assert.throws(()=>f.revoke('Other'),/unknown/);
 f.revoke('Scout');
 assert.deepEqual(f.status().map(r=>r.revoked),[true,false]);
 assert.throws(()=>openFleet([config[0],config[0]],':memory:'),/duplicate/);
 assert.equal(evidence(['unknown']).action,'hold');
 assert.equal(evidence(['model.bounded']).authorizesPayment,false);
 console.log('Fleet isolation and evidence checks passed')
}finally{f.close()}
