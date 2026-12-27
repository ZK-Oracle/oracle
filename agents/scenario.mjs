import {parse,scenario} from '../src/index.mjs';
import {readFileSync} from 'node:fs';
const source=process.argv[2]??new URL('../examples/compute.oracle',import.meta.url);
const requests=process.argv[3]??new URL('../examples/requests.json',import.meta.url);
const rows=scenario(parse(readFileSync(source,'utf8')),JSON.parse(readFileSync(requests,'utf8')));
console.log(JSON.stringify({mode:'dry-run',rows},null,2));
