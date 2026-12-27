import {compile} from './compiler.mjs';
import {prove,check} from './runtime.mjs';
import fs from 'node:fs';
const [cmd,path,...args]=process.argv.slice(2);
try{
  const p=compile(fs.readFileSync(path,'utf8'));
  const now=Math.floor(Date.now()/1000);
  if(cmd==='check')console.log(p.name,p.target??'local only');
  else if(cmd==='compile')console.log(p.circuit);
  else if(cmd==='run')console.log(p.run(args.map(Number)));
  else if(cmd==='prove'){
    const {receipt,signer}=await prove(p,args.map(Number),Math.floor(now/30));
    fs.writeFileSync('receipt.json',JSON.stringify(receipt));
    fs.writeFileSync('local-pin.json',JSON.stringify({signer:[...signer],expectedCommitment:receipt.publicSignals[1]}));
    console.log('Public answer:',receipt.publicSignals[0]==='1',' | valid until',new Date(receipt.expiry*1000).toISOString());
  }else if(cmd==='verify'){
    const pin=JSON.parse(fs.readFileSync('local-pin.json'));
    const status=await check(p,JSON.parse(fs.readFileSync('receipt.json')),{...pin,signer:Uint8Array.from(pin.signer),now});
    console.log(status);
    process.exit(status==='verified true'?0:1);
  }else throw Error('Usage: node src/cli.mjs check|run|compile|prove|verify file.zko [four readings]');
  process.exit(0);
}catch(e){console.error(e.message);process.exit(1)}
