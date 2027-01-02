'use strict';
// Standalone bounded CPU-only stable sort for the public finite educational DSL.
// No private core, WASM bytes, network, subprocess, runtime code generation or host telemetry.
const {types}=require('node:util');
const own=(o,k)=>Object.getOwnPropertyDescriptor(o,k);
const typed=Object.getPrototypeOf(Float64Array.prototype);
const len=own(typed,'length').get,buf=own(typed,'buffer').get;
const ablen=own(ArrayBuffer.prototype,'byteLength').get;
const resizable=own(ArrayBuffer.prototype,'resizable')?.get;
const HOLD=()=>({status:'HOLD',reason:'PUBLIC_CPU_SORT_BOUNDARY',wasmCalls:0});
function plain(o,keys){
 if(!o||types.isProxy(o)||Object.getPrototypeOf(o)!==Object.prototype||Reflect.ownKeys(o).length!==keys.length)return null;
 const v={};for(const key of keys){const d=own(o,key);if(!d||!Object.hasOwn(d,'value'))return null;v[key]=d.value;}return v;
}
function createDispatcher(options){
 const o=plain(options,['allowMeasuredAcceleration']);if(!o||o.allowMeasuredAcceleration!==false)throw Error('PUBLIC_CPU_ONLY');
 return Object.freeze({reset(){return {status:'OK'};},run(command,backend){
  if(backend!=='cpu')return HOLD();
  let x,n;
  try{
   const c=plain(command,['op','x','direction']);
   if(!c||c.op!=='sort.f64'||!['asc','desc'].includes(c.direction)||!c.x||types.isProxy(c.x)||Object.getPrototypeOf(c.x)!==Float64Array.prototype)return HOLD();
   const a=c.x,b=buf.call(a);n=len.call(a);if(!Number.isSafeInteger(n)||n<0||n>128||Object.getPrototypeOf(b)!==ArrayBuffer.prototype||resizable?.call(b)||ablen.call(b)>1048576)return HOLD();
   ArrayBuffer.prototype.slice.call(b,0,0); // detached buffers rejected, lawful empty accepted
   const keys=Reflect.ownKeys(a);if(keys.length!==n||keys.some((k,i)=>k!==String(i)))return HOLD();
   x=new Float64Array(n);for(let i=0;i<n;i++){const d=own(a,String(i));if(!d||!Object.hasOwn(d,'value')||!Number.isSafeInteger(d.value))return HOLD();x[i]=d.value;}
   const indices=Uint32Array.from({length:n},(_,i)=>i),less=(i,j)=>c.direction==='asc'?x[i]<x[j]:x[i]>x[j];
   for(let i=1;i<n;i++){const v=indices[i];let j=i;while(j>0&&less(v,indices[j-1])){indices[j]=indices[j-1];j--;}indices[j]=v;}
   const values=new Float64Array(n);for(let i=0;i<n;i++)values[i]=x[indices[i]];
   return {status:'OK',backend:'cpu',wasmCalls:0,value:{values,indices}};
  }catch{return HOLD();}
 }});
}
module.exports=Object.freeze({createDispatcher});
