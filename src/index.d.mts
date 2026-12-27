export type Network='solana-devnet'|'ethereum-sepolia';
export type Readings=[number,number,number,number];
export interface Predicate {
 readonly digest:string; readonly name:string; readonly data:string; readonly circuit:string;
 readonly target?:{target:string;bytes:number;limit:number;headroom:number;reportSignature:string};
 run(values:Readings):boolean;
}
export interface Policy {
 readonly id:string; readonly agent:string; readonly network:Network; readonly unit:'wei'|'lamports';
 readonly from:string; readonly to:string; readonly limit:number; readonly daily:number; readonly ttl:number;
 readonly minimum:number; readonly requests:number|null; readonly predicate:Predicate;
}
export interface Intent {network:Network;to:string;amount:number;nonce:string}
export interface Report {issued:number;signals:[string,string];proof:unknown;signature:string}
export interface Decision {
 stage:'unsigned';policy:string;intent:Intent;remaining:number;digest:string;
 unsigned:{base64:string;bytes:number}|{chainId:'0xaa36a7';from:string;to:string;value:string;input:'0x'};
}
export function parse(source:string):Policy;
export function compile(source:string):Predicate;
export function preview(policy:Policy,request:Intent):Intent & {stage:'unchecked-proof';unit:string;from:string;policy:string};
export function issuerKeys():{secretKey:Uint8Array;publicKey:Uint8Array};
export function issue(policy:Policy,request:Intent,values:Readings,key:Uint8Array,issued?:number):Promise<Report>;
export function openGate(source:string,publicKey:Uint8Array,file:string,clock?:()=>number):{
 revoke():void;
 allowance():{revoked:boolean;policy:string;unit:string;daily:number;reserved:number;remaining:number;requestsLeft:number|null;maxRequest:number;resetsAt:number};
 authorize(request:Intent,report:Report,blockhash?:string):Promise<Decision>;close():void;
};
export function simulate(base64:string,rpc:string,transport?:typeof fetch):Promise<unknown>;
export function shutdown():Promise<void>;
export {budget} from './oracle-budget.mjs';

export function scenario(policy:Policy,requests:Intent[]):Array<{index:number;reason:string;remaining:number}>;
export function evidence(required?:string[]):{scope:string;covered:string[];missing:string[];action:'hold'|'model-only';authorizesPayment:false;issue:string|null};
export function openFleet(config:Array<{source:string;publicKey:Uint8Array}>,file:string,clock?:()=>number):{
 authorize(agent:string,request:Intent,report:Report,blockhash?:string):Promise<Decision>;
 revoke(agent:string):void; status():Array<{agent:string}&ReturnType<ReturnType<typeof openGate>['allowance']>>; close():void;
};
export interface ReleasePassport {
 manifest:{schema:'oracle/release/1';version:string;program:string;files:Array<{path:string;sha256:string}>};
 fingerprint:string;evidence:ReturnType<typeof evidence>;authorizesPayment:false;
}
export function passport():ReleasePassport;
export function checkPassport(expected:string):ReleasePassport;
