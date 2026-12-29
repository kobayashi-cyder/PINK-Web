// SPDX-License-Identifier: MIT
// Copyright (c) 2026 PINK Project (kobayashi-cyder)
// Data-free, local structural correspondence for an explicitly supplied basis.
// No inference, authorization, IO, external actions, or mathematical inverse claim.
'use strict';
const {createHash}=require('node:crypto');
const {isProxy}=require('node:util').types;
const MAX={nodes:64,edges:256,coords:256,rows:1024,depth:8,entries:512,text:8192,aggregateEntries:32768,aggregateBytes:4*1024*1024};
const str=(x,max=256)=>typeof x==='string'&&x.length>0&&x.length<=max&&!/\p{C}/u.test(x)&&x.isWellFormed();
const hex=x=>typeof x==='string'&&/^[a-f0-9]{64}$/.test(x);
const own=(o,k)=>Object.hasOwn(o,k);
const exact=(o,k)=>o&&typeof o==='object'&&!Array.isArray(o)&&Object.keys(o).length===k.length&&k.every(x=>own(o,x));
// Limits count every unfolded occurrence, including repeated shared references.
const budget=()=>({entries:0,bytes:0});
function charge(b,entries,bytes){
 b.entries+=entries;b.bytes+=bytes;
 if(b.entries>MAX.aggregateEntries||b.bytes>MAX.aggregateBytes)throw Error('aggregate-budget');
}
const jsonBytes=v=>Buffer.byteLength(JSON.stringify(v),'utf8');
function copy(value,depth=0,seen=new Set(),b=budget()){
 if(depth>MAX.depth)throw Error('depth');
 // isProxy uses native object classification; it does not invoke proxy traps.
 if(isProxy(value))throw Error('proxy');
 charge(b,1,0);
 if(value===null||typeof value==='boolean'){charge(b,0,jsonBytes(value));return value;}
 if(typeof value==='number'){if(!Number.isFinite(value)||Object.is(value,-0))throw Error('number');charge(b,0,jsonBytes(value));return value;}
 if(typeof value==='string'){if(value.length>MAX.text||!value.isWellFormed()||/\p{C}/u.test(value))throw Error('text');charge(b,0,jsonBytes(value));return value;}
 if(typeof value!=='object'||seen.has(value))throw Error('json');seen.add(value);
 // The count check precedes descriptor construction and recursive expansion.
 const keys=Reflect.ownKeys(value),array=Array.isArray(value);
 if(keys.length>MAX.entries+(array?1:0)||keys.some(k=>typeof k!=='string'))throw Error('entries');
 const desc=Object.getOwnPropertyDescriptors(value);
 let out;
 if(array){
  const length=desc.length?.value;
  if(!Number.isSafeInteger(length)||length>MAX.entries||keys.length!==length+1)throw Error('array');out=[];
  charge(b,0,2+Math.max(0,length-1));
  for(let i=0;i<length;i++){const d=desc[i];if(!d||!own(d,'value')||!d.enumerable)throw Error('array-hole');out.push(copy(d.value,depth+1,seen,b));}
 }else{
  const proto=Object.getPrototypeOf(value);
  if(proto!==Object.prototype&&proto!==null)throw Error('object');
  out=Object.create(null);charge(b,0,2+Math.max(0,keys.length-1));
  for(const k of keys){const d=desc[k];if(!str(k,128)||['__proto__','prototype','constructor'].includes(k)||!own(d,'value')||!d.enumerable)throw Error('property');charge(b,1,jsonBytes(k)+1);out[k]=copy(d.value,depth+1,seen,b);}
 }
 seen.delete(value);return out;
}
const freeze=o=>{if(o&&typeof o==='object'){for(const v of Object.values(o))freeze(v);Object.freeze(o);}return o;};
const canonical=o=>o===null||typeof o!=='object'?JSON.stringify(o):Array.isArray(o)?'['+o.map(canonical).join(',')+']':'{'+Object.keys(o).sort().map(k=>JSON.stringify(k)+':'+canonical(o[k])).join(',')+'}';
const digest=o=>createHash('sha256').update(canonical(o)).digest('hex');
const same=(a,b)=>canonical(a)===canonical(b);
function basisDigest(def){return digest(copy(def));}
const result=(state,extra={})=>freeze({state,verifiedAnswer:false,executionAuthorized:false,automaticWrites:0,automaticAdoption:false,basisProof:false,...extra});
function createSparseTransfer(config){
 const c=copy(config);
 if(!exact(c,['basis','expectedBasisDigest','sourceEvidenceSha256','accepts']))throw Error('configuration');
 const g=c.basis;if(!hex(c.expectedBasisDigest)||!hex(c.sourceEvidenceSha256)||basisDigest(g)!==c.expectedBasisDigest)throw Error('basis-digest');
 if(g.schema!=='pink.sparse-connectome/1'||!str(g.id)||!Number.isSafeInteger(g.version)||!str(g.start)||!Number.isSafeInteger(g.maxSteps)||g.maxSteps<1||g.maxSteps>64||!Array.isArray(g.nodes)||!g.nodes.length||g.nodes.length>MAX.nodes||!Array.isArray(g.edges)||g.edges.length>MAX.edges)throw Error('basis-schema');
 const nodes=new Map(),edges=new Map();
 for(const n of g.nodes){if(!str(n.id)||nodes.has(n.id)||!(n.terminal===true?exact(n,['id','terminal']):exact(n,['id','action'])&&str(n.action)))throw Error('basis-node');nodes.set(n.id,n);}
 if(!nodes.has(g.start))throw Error('basis-start');
 for(const e of g.edges){if(!exact(e,['from','event','to'])||!str(e.event)||!nodes.has(e.from)||!nodes.has(e.to)||nodes.get(e.from).terminal||edges.has(e.from+'\0'+e.event))throw Error('basis-edge');edges.set(e.from+'\0'+e.event,e.to);}
 if(!Array.isArray(c.accepts))throw Error('acceptance');const types=new Map();
 for(const row of c.accepts){if(!exact(row,['basisId','types'])||!nodes.has(row.basisId)||types.has(row.basisId)||!Array.isArray(row.types)||!row.types.length||row.types.length>64||row.types.some(x=>!str(x,128))||new Set(row.types).size!==row.types.length)throw Error('acceptance-row');types.set(row.basisId,new Set(row.types));}
 const basis=freeze({id:g.id,version:g.version,digest:c.expectedBasisDigest,sourceEvidenceSha256:c.sourceEvidenceSha256,nodeIds:[...nodes.keys()]});
 const issued=new WeakSet();
 const coordinateKeys=['source','recordId','path','type','role','value','sourceSha'];
 const mapKeys=['source','recordId','path','coordinateType','role','expectedValue','sourceSha','basisDigest','basisId','coefficient','approvedByHost'];
 const key=r=>canonical([r.source,r.recordId,r.path]);
 const coordinateValid=r=>exact(r,coordinateKeys)&&['source','recordId','path','type','role'].every(k=>str(r[k],512))&&hex(r.sourceSha);
 const policyOK=p=>exact(p,['readAllowed','sourcePolicyChecked','restrictionActive','allowSources','denySources'])&&p.readAllowed===true&&p.sourcePolicyChecked===true&&p.restrictionActive===false&&[p.allowSources,p.denySources].every(a=>Array.isArray(a)&&a.length<=128&&a.every(v=>str(v,512))&&new Set(a).size===a.length);
 function project(coordinates,table,policy){
  let aa,bb,pp;try{const b=budget();aa=copy(coordinates,0,new Set(),b);bb=copy(table,0,new Set(),b);pp=copy(policy,0,new Set(),b);}catch{return result('INVALID');}
  if(!Array.isArray(aa)||!aa.length||aa.length>MAX.coords||!Array.isArray(bb)||bb.length>MAX.rows||aa.some(r=>!coordinateValid(r))||new Set(aa.map(key)).size!==aa.length)return result('INVALID');
  if(!policyOK(pp)||aa.some(r=>!pp.allowSources.includes(r.source)||pp.denySources.includes(r.source)))return result('BLOCKED');
  const choices=new Map();for(const r of bb){if(!exact(r,mapKeys)||!['source','recordId','path','coordinateType','role','basisId'].every(k=>str(r[k],512)))return result('INVALID');const k=key(r);if(!choices.has(k))choices.set(k,[]);choices.get(k).push(r);}
  const mapped=[],residual=[];for(const [index,v] of aa.entries()){
   const rows=choices.get(key(v))||[];
   if(rows.length!==1){residual.push({index,coordinate:v,reason:rows.length?'AMBIGUOUS_MAPPING':'NO_APPROVED_MAPPING'});continue;}
   const r=rows[0];
   if(r.approvedByHost!==true||r.coefficient!==1||r.sourceSha!==v.sourceSha||r.basisDigest!==basis.digest||r.coordinateType!==v.type||r.role!==v.role||!same(r.expectedValue,v.value)||!types.get(r.basisId)?.has(v.type)){
    residual.push({index,coordinate:v,reason:'COORDINATE_OR_BASIS_MISMATCH'});continue;
   }
   mapped.push({index,coordinate:v,basisId:r.basisId,coefficient:1});
  }
  const out=result(mapped.length?'PROJECTED_CANDIDATES':'UNMAPPED',{basis,mapped,residual,coverage:{mapped:mapped.length,total:aa.length},originalDigest:digest(aa),notice:'Structural correspondence only. No proof of semantic equality, diagonalization, or inverse.'});issued.add(out);return out;
 }
 function restore(p){if(!issued.has(p))return result('INVALID');const arr=[...p.mapped,...p.residual].sort((a,b)=>a.index-b.index).map((r,i)=>r.index===i?r.coordinate:undefined);if(arr.some(v=>v===undefined)||digest(arr)!==p.originalDigest)return result('INVALID');return result('RESTORED',{coordinates:arr,identityPreserved:true,originalDigest:p.originalDigest});}
 function reverse(id,p){if(!issued.has(p)||!nodes.has(id))return result('INVALID');const preimages=p.mapped.filter(r=>r.basisId===id);return result(preimages.length?'PREIMAGES':'UNMAPPED',{basisId:id,preimages,notice:'Enumerated source preimages, not an inverse matrix.'});}
 function verifyTrace(trace){let a;try{a=copy(trace);}catch{return false;}if(!Array.isArray(a)||!a.length||a.length>g.maxSteps)return false;let state=g.start;for(let i=0;i<a.length;i++){const t=a[i];if(!t||typeof t!=='object'||Array.isArray(t)||t.node!==state)return false;const n=nodes.get(state);if(!n)return false;if(n.terminal)return i===a.length-1&&exact(t,['node','terminal'])&&t.terminal===true;if(!exact(t,['node','event','next'])||!str(t.event)||!str(t.next)||edges.get(state+'\0'+t.event)!==t.next)return false;state=t.next;}return false;}
 return Object.freeze({basis,project,restore,reverse,verifyTrace});
}
module.exports=Object.freeze({basisDigest,createSparseTransfer});
