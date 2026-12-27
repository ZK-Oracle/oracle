import {budget} from './budget.mjs';
import fs from 'node:fs';
import {createHash} from 'node:crypto';
const base=fs.readFileSync(new URL('../circuits/base.circom',import.meta.url),'utf8');
const limits=1_000_000_000;
export function compile(source) {
  const lines=source.split(/\r?\n/).map((s,i)=>({s:s.split('#')[0].trim().replace(/\s+/g,' '),n:i+1})).filter(l=>l.s);
  const code=[], symbols=new Map(), steps=[];
  let result, name, data, target;
  if(lines[0]?.s.startsWith('target ')){
    const m=/^target solana_v0 bytes (\d+) signature (inline|offchain)$/.exec(lines.shift().s);
    if(!m||Number(m[1])>1232||Number(m[1])<1)throw Error('expected target solana_v0 bytes 1..1232 signature inline|offchain');
    target=budget({limit:Number(m[1]),inline:m[2]==='inline'});
  }
  for(const [i,{s,n}] of lines.entries()){
    function fail(reason){throw Error('line '+n+': '+reason)}
    function lookup(id,kind){
      const x=symbols.get(id);
      if(!x||x.kind!==kind)fail('expected '+kind+' identifier, got '+id);
      return x;
    }
    let m;
    if(i===0){
      m=/^oracle ([a-zA-Z_]\w*)$/.exec(s);
      if(!m)fail('expected oracle NAME');
      name=m[1]; continue;
    }
    if(i===1){
      m=/^private ([a-zA-Z_]\w*)\[4\]$/.exec(s);
      if(!m)fail('expected one private array of length 4');
      data=m[1];symbols.set(data,{kind:'array'});continue;
    }
    if(result)fail('reveal must be last');
    if((m=/^reveal (\w+)$/.exec(s))){
      result=lookup(m[1],'bool').wire;continue;
    }
    m=/^let ([a-zA-Z_]\w*) = (.+)$/.exec(s);
    if(!m)fail('expected let or reveal');
    const [,id,expr]=m;
    if(symbols.has(id))fail('duplicate binding '+id);
    const wire='w'+i;
    let kind='bool',op;
    if((m=/^lower_median\((\w+)\)$/.exec(expr))){
      lookup(m[1],'array');kind='number';op=['median'];
      code.push('signal '+wire+' <== batch.median;');
    }else if((m=/^count_at_least\((\w+),\s*(0|[1-9]\d*)\)$/.exec(expr))){
      lookup(m[1],'array');
      const threshold=Number(m[2]);
      if(threshold>limits)fail('threshold outside 0..1000000000');
      kind='number';op=['count',threshold];
      const terms=[];
      for(let j=0;j<4;j++){
        const c='vote'+i+'_'+j;
        code.push('component '+c+' = GreaterEqThan(30);',c+'.in[0] <== values['+j+'];',c+'.in[1] <== '+threshold+';');
        terms.push(c+'.out');
      }
      code.push('signal '+wire+' <== '+terms.join(' + ')+';');
    }else if((m=/^not (\w+)$/.exec(expr))){
      const a=lookup(m[1],'bool').wire;
      op=['not',a];code.push('signal '+wire+' <== 1 - '+a+';');
    }else if((m=/^(\w+) (==|!=) (0|[1-9]\d*)$/.exec(expr))){
      const a=lookup(m[1],'number').wire,k=Number(m[3]);
      if(k>limits)fail('threshold outside 0..1000000000');
      code.push('component c'+i+' = IsEqual();','c'+i+'.in[0] <== '+a+';','c'+i+'.in[1] <== '+k+';','signal '+wire+' <== '+(m[2]==='!='?'1 - ':'')+'c'+i+'.out;');
      op=[m[2],a,k];
    }else if((m=/^(\w+) (>=|<=|<|>) (0|[1-9]\d*)$/.exec(expr))){
      const a=lookup(m[1],'number').wire, k=Number(m[3]);
      if(k>limits)fail('threshold outside 0..1000000000');
      const cmp={'>=':'GreaterEqThan','<=':'LessEqThan','<':'LessThan','>':'GreaterThan'}[m[2]];
      code.push('component c'+i+' = '+cmp+'(30);','c'+i+'.in[0] <== '+a+';','c'+i+'.in[1] <== '+k+';','signal '+wire+' <== c'+i+'.out;');
      op=[m[2],a,k];
    }else if((m=/^(\w+) (and|or) (\w+)$/.exec(expr))){
      const a=lookup(m[1],'bool').wire,b=lookup(m[3],'bool').wire;
      code.push('signal '+wire+' <== '+(m[2]==='and'?a+' * '+b:a+' + '+b+' - '+a+' * '+b)+';');
      op=[m[2],a,b];
    }else fail('unsupported expression '+expr);
    steps.push({wire,op});symbols.set(id,{wire,kind});
  }
  if(!result)throw Error('missing reveal of a boolean');
  const circuit=base+'\ntemplate Policy() {\n    '+[
    'signal input values[4];','signal input salt;','signal output answer;','signal output commitment;',
    'component batch = Median();','for (var i=0; i<4; i++) { batch.values[i] <== values[i]; }',
    'batch.salt <== salt;',...code,'answer <== '+result+';','commitment <== batch.commitment;'
  ].join('\n    ')+'\n}\ncomponent main = Policy();\n';
  const digest=createHash('sha256').update(JSON.stringify([lines.map(l=>l.s),circuit])).digest('hex');
  function run(values){
    if(!Array.isArray(values)||values.length!==4||Array.from(values).some(x=>!Number.isSafeInteger(x)||x<0||x>limits))throw Error('expected four integers in 0..1000000000');
    const env={};
    for(const {wire,op:[o,a,b]} of steps){
      const v=env[a];
      env[wire]=o==='count'?values.filter(n=>n>=a).length:
        o==='not'?!v:o==='=='?v===b:o==='!='?v!==b:o==='median'?[...values].sort((x,y)=>x-y)[1]:
        o==='and'?v&&env[b]:o==='or'?v||env[b]:o==='>='?v>=b:o==='<='?v<=b:o==='>'?v>b:v<b;
    }
    return env[result];
  }
  return {target,name,data,digest,circuit,run};
}
