import fs from 'node:fs';
const read=file=>fs.readFileSync(file,'utf8');
import {compile} from './src/compiler.mjs';
if(compile(read('examples/reserve.zko')).digest!==read('artifacts/program.id'))throw Error('Use default artifacts');
const text=read('playground.html').replace('/*ENGINE*/',()=>read('node_modules/snarkjs/build/snarkjs.min.js').replaceAll('</script','<\\/script'))
  .replace('/*VK*/null',()=>read('artifacts/vk.json')).replace('WASM_B64',fs.readFileSync('artifacts/policy.wasm').toString('base64'))
  .replace('ZKEY_B64',fs.readFileSync('artifacts/final.zkey').toString('base64'));
fs.writeFileSync('ZKOracle-Playground.html',text);
