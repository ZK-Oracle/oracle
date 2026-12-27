import {compile,presets,pin} from './compiler.mjs';
import {evidence} from './evidence.mjs';
import {budget} from './model.mjs';
const $=x=>document.getElementById(x),set=(id,text)=>$(id).textContent=text;
let active,receipt,busy=false,version=0;
function lock(){
 for(const k of ['code','values','preset','file','run'])$(k).disabled=busy;
 $('prove').disabled=busy||active?.digest!==pin;
 $('flip').disabled=$('save').disabled=busy||!receipt;
}
function reset(){version++;active=receipt=null;for(const k of ['result','meter','digest','checked','circuit'])set(k,'');lock()}
async function run(){
 reset();const v=version,t=performance.now();
 try{
 const p=await compile($('code').value);
 if(v!==version)return;
 const values=JSON.parse('['+$('values').value+']'),answer=p.run(values);
 active={...p,values,answer};
 set('result','Predicate → '+answer);
 set('digest',p.digest+'\n'+(p.digest===pin?'Bundled proof key ready':'Run only · key unavailable'));
 set('meter','Compile + run '+(performance.now()-t).toFixed(2)+' ms');
 set('circuit',p.circuit);
 }catch(e){set('result',e.message)}
 lock()
}
$('run').onclick=run;
$('code').oninput=$('values').oninput=reset;
$('preset').onchange=()=>{$('code').value=presets[$('preset').value];run()};
$('code').value=presets.reserve;
if(location.hash.startsWith('#src=')&&location.hash.length<16000)try{$('code').value=decodeURIComponent(location.hash.slice(5));$('preset').selectedIndex=-1}catch{}
$('share').onclick=async()=>{const url=location.href.split('#')[0]+'#src='+encodeURIComponent($('code').value);try{await navigator.clipboard.writeText(url);set('hint','Code link copied · readings excluded')}catch{set('hint',url)}};
async function verify(r){
 if(r?.id!==pin||!Array.isArray(r.publicSignals)||r.publicSignals.length!==2||!['0','1'].includes(r.publicSignals[0])||!/^\d{1,77}$/.test(r.publicSignals[1])||r.proof?.protocol!=='groth16'||r.proof?.curve!=='bn128')throw Error('Unexpected receipt format');
 const key=await (await fetch('vk.json')).json();
 return snarkjs.groth16.verify(key,r.publicSignals,r.proof)
}
async function task(fn){
 busy=true;lock();set('checked','Checking…');
 try{await fn()}catch(e){set('checked','Check failed · '+e.message);set('meter','Check failed · '+e.message)}finally{busy=false;lock()}
}
$('prove').onclick=()=>task(async()=>{
 receipt=null;set('meter','Generating proof locally…');
 const t=performance.now(),salt=BigInt('0x'+Array.from(crypto.getRandomValues(new Uint8Array(24)),x=>x.toString(16).padStart(2,'0')).join('')).toString();
 const r={id:pin,...await snarkjs.groth16.fullProve({values:active.values,salt},'policy.wasm','final.zkey',undefined,undefined,{singleThread:true})};
 const mid=performance.now();
 if(!await verify(r)||r.publicSignals[0]!==String(+active.answer))throw Error('Proof or result mismatch');
 receipt=r;set('meter','Verified · prove '+Math.round(mid-t)+' ms · verify '+Math.round(performance.now()-mid)+' ms (includes loading)');
 set('checked','Valid · ReserveCheck = '+active.answer);
});
$('flip').onclick=()=>task(async()=>{
 const copy=structuredClone(receipt);copy.publicSignals[0]=String(1-Number(copy.publicSignals[0]));
 set('checked',await verify(copy)?'Unexpected acceptance':'Rejected · flipped result')
});
$('save').onclick=()=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(receipt)],{type:'application/json'}));a.download='reserve-proof.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)};
$('file').onchange=()=>task(async()=>{
 receipt=null;const f=$('file').files[0];if(!f||f.size>16384)throw Error('Expected a small JSON file');
 const obj=JSON.parse(await f.text());
 if(!await verify(obj))throw Error('Invalid proof');
 receipt={id:pin,proof:obj.proof,publicSignals:obj.publicSignals};
 set('checked','Imported · valid ReserveCheck = '+Boolean(+obj.publicSignals[0])+' · independent of editor')
});
$('scope').onchange=()=>{
 const e=evidence($('scope').selectedIndex?['model.bounded','model.noReplay','model.revokedStops']:undefined);
 set('gaps',e.covered.join('\n')+'\n\n'+e.action.toUpperCase()+' · '+(e.issue||'No payment authority.'))
};
$('scope').onchange();
function model(){
 const signers=+$('signers').value,data=+$('data').value,b=budget({signers,data,limit:+$('cap').value});
 set('n',signers);set('d',data+' B');set('size',b.total+' B · '+Math.abs(b.remaining)+' B '+(b.fitsBytes?'free':'over'));
}
for(const id of ['signers','data','cap'])$(id).oninput=model;
model();run();
fetch('results.json').then(x=>x.json()).then(x=>set('stats','Rule       True  False  Time (ms)\n'+x.rows.map(r=>r.name.padEnd(10)+String(r.yes).padEnd(6)+String(r.no).padEnd(7)+r.ms).join('\n')));
