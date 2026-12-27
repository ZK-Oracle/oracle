import {openGate,parse} from './index.mjs';
// Host owns the mapping. Untrusted requests cannot supply policies or issuer pins.
export function openFleet(config,file,clock){
 const gates=new Map();
 function close(){for(const g of gates.values())g.close();gates.clear()}
 function get(name){if(!gates.has(name))throw Error('unknown agent');return gates.get(name)}
 try{
  for(const {source,publicKey} of config){
   const {agent}=parse(source);
   if(gates.has(agent))throw Error('duplicate agent');
   gates.set(agent,openGate(source,publicKey,file,clock))
  }
 }catch(e){close();throw e}
 return {authorize:(agent,...args)=>get(agent).authorize(...args),revoke:agent=>get(agent).revoke(),
  status:()=>Array.from(gates,([agent,g])=>({agent,...g.allowance()})),close}
}
