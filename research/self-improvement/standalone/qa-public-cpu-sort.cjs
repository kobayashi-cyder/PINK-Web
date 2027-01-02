'use strict';
const A=require('node:assert/strict');const {createDispatcher}=require('./public-cpu-sort.cjs');
let checks=0,trap=0;const eq=(a,b)=>{A.deepEqual(a,b);checks++;};
const d=createDispatcher({allowMeasuredAcceleration:false});
for(const direction of ['asc','desc'])for(const source of [[],[0,-0,0,-0],[4,2,-1,4,2],[-Number.MAX_SAFE_INTEGER,Number.MAX_SAFE_INTEGER,0],Array.from({length:128},(_,i)=>i%7-3)]){
 const x=Float64Array.from(source),before=Array.from(x),q=d.run({op:'sort.f64',x,direction},'cpu');eq(q.status,'OK');eq(q.wasmCalls,0);
 const expected=source.map((_,i)=>i).sort((i,j)=>source[i]===source[j]?i-j:direction==='asc'?(source[i]<source[j]?-1:1):(source[i]>source[j]?-1:1));
 eq(Array.from(q.value.indices),expected);eq(Array.from(q.value.values),expected.map(i=>source[i]));eq(Array.from(x),before);
}
const shadow=new Float64Array([1,2]);Object.defineProperty(shadow,'length',{value:4});
const proxy=new Proxy(new Float64Array([1]),{get(){trap++;throw Error('no');}});
const accessor={op:'sort.f64',direction:'asc',get x(){trap++;throw Error('no');}};
const shared=new Float64Array(new SharedArrayBuffer(8));const detached=new Float64Array([1]);structuredClone(detached.buffer,{transfer:[detached.buffer]});
for(const x of [null,[],proxy,shadow,shared,detached,new Float64Array([NaN]),new Float64Array([Infinity]),new Float64Array([0.1]),new Float64Array(129)])eq(d.run({op:'sort.f64',x,direction:'asc'},'cpu').status,'HOLD');
eq(d.run(accessor,'cpu').status,'HOLD');eq(d.run({op:'sort.f64',x:new Float64Array([1]),direction:'up'},'cpu').status,'HOLD');eq(d.run({op:'sort.f64',x:new Float64Array([1]),direction:'asc'},'wasm').status,'HOLD');eq(trap,0);console.log({checks,trap,wasmCalls:0});
