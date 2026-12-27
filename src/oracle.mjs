#!/usr/bin/env node
import {readFileSync} from 'node:fs';
import {parse,preview} from './index.mjs';
try {
  const [action,file,...args]=process.argv.slice(2);
  if(!file)throw Error('usage: oracle check|emit|run|preview path.oracle [readings or JSON request file]');
  const p=parse(readFileSync(file,'utf8'));
  switch(action){
    case 'check': {
      const {predicate,...config}=p;
      console.log(JSON.stringify({...config,predicate:predicate.digest,stage:'parsed'},null,2));
      break;
    }
    case 'emit': console.log(p.predicate.circuit);break;
    case 'run': console.log(p.predicate.run(args.map(Number)));break;
    case 'preview': console.log(JSON.stringify(preview(p,JSON.parse(readFileSync(args[0],'utf8')))));break;
    default: throw Error('unknown command');
  }
}catch(e){console.error(e.message);process.exitCode=1}
