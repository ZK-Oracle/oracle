import {parse,preview,budget, type Intent} from '@zkoracle/oracle';
import {readFileSync} from 'fs';
const p=parse(readFileSync(new URL('../examples/compute.oracle',import.meta.url),'utf8'));
const request:Intent={to:p.to,network:p.network,nonce:'a'.repeat(32),amount:40_000};
console.log(preview(p,request), budget({signers:2,limit:8192}));
