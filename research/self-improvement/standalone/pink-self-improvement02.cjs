'use strict';
// Machine-enumerated typed AST data + fixed interpreter; never eval, code generation or source mutation.
const fs=require('node:fs'),path=require('node:path'),{createHash}=require('node:crypto'),{types}=require('node:util'),{performance}=require('node:perf_hooks');
const sha=x=>createHash('sha256').update(x).digest('hex'),same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const PINS=Object.freeze({core:'3e725b7a47152f83e707058798a93e19c7a695dd2875a7fe037ca9704a08d180',train:'c97607e3299b25903480fb5506b5a6bc68b06e27e42c313f1595fcaffd93040f',verify:'80181b45db1307882f161fe45bd748c3db8b2fffa50174269f12a0ce6d8060fc',regression:'2589e946f20f829a14c92abca6c66fe0c41f20f62956c62f3597ea34fb0109fc',ambiguity:'cc2a555c6fdfb3013ecc58693b7dc0fd5f5289015aa8cf778b2df64f75fc18fa',mixed:'5e8b2a0891ccd57199026b1f4b17d574f52aa1628fcd67f1b2230f88361a7959'});
const read=(name,pin)=>{const b=fs.readFileSync(path.join(__dirname,name));if(sha(b)!==pin)throw Error('PIN_MISMATCH');return b;};
const corePath=path.join(__dirname,'public-cpu-sort.cjs');read('public-cpu-sort.cjs',PINS.core);if(require.cache[corePath])throw Error('CORE_NOT_FRESH');const {createDispatcher}=require(corePath);
const parts={};for(const k of ['train','verify','regression','ambiguity','mixed'])parts[k]=JSON.parse(read('fixed-'+k+'.json',PINS[k]).toString('utf8'));const normal={train:parts.train,verify:parts.verify,regression:parts.regression},amb=Object.fromEntries(['train','verify','regression'].map(k=>[k,parts.ambiguity.filter(x=>x.partition===k)])),mixed=Object.fromEntries(['train','verify','regression'].map(k=>[k,parts.mixed.filter(x=>x.partition===k)]));
if(parts.train.length!==36||parts.verify.length!==33||parts.regression.length!==21||parts.ambiguity.length!==6||parts.mixed.length!==8||new Set(Object.values(parts).flat().map(r=>JSON.stringify([r.domain,r.input]))).size!==104)throw Error('PARTITION_MISMATCH');
const D=['affine','range','unit','aggregate','order','structure'],LIMIT=Object.freeze({depth:8,nodes:40,candidates:512,rounds:8,work:60000,maxList:128}),MAX=BigInt(Number.MAX_SAFE_INTEGER);
const fail=()=>{throw Error('SCHEMA_OR_DSL');},HOLD=()=>({status:'HOLD'}),OK=value=>({status:'OK',value});
function arr(x,min,max){if(!x||types.isProxy(x)||!Array.isArray(x)||Object.getPrototypeOf(x)!==Array.prototype||x.length<min||x.length>max||Reflect.ownKeys(x).length!==x.length+1)fail();let a=[];for(let i=0;i<x.length;i++){const d=Object.getOwnPropertyDescriptor(x,''+i);if(!d||!Object.hasOwn(d,'value'))fail();a.push(d.value);}return a;}
function obj(x,keys){if(!x||types.isProxy(x)||Object.getPrototypeOf(x)!==Object.prototype||Reflect.ownKeys(x).length!==keys.length)fail();let o={};for(const k of keys){const d=Object.getOwnPropertyDescriptor(x,k);if(!d||!Object.hasOwn(d,'value'))fail();o[k]=d.value;}return o;}
const int=x=>{if(!Number.isSafeInteger(x)||Object.is(x,-0))fail();return x;},bool=x=>{if(typeof x!=='boolean')fail();return x;},en=(x,allowed)=>{if(typeof x!=='string'||!allowed.includes(x))fail();return x;};
const canon=x=>typeof x==='string'&&x.length<=17&&Number.isSafeInteger(Number(x))&&String(Number(x))===x;
const scales=Object.freeze({mm:1n,cm:10n,m:1000n});
function schema(domain,input){switch(domain){
 case 'affine':{const [x,a,b]=arr(input,3,3).map(int);return {x:BigInt(x),a:BigInt(a),b:BigInt(b)};}
 case 'range':{const [x,lo,hi,l,h]=arr(input,5,5);int(x);int(lo);int(hi);bool(l);bool(h);if(lo>hi)fail();return{x:BigInt(x),lo:BigInt(lo),hi:BigInt(hi),includeLo:l,includeHi:h};}
 case 'unit':{const [v,f,t]=arr(input,3,3);int(v);en(f,['mm','cm','m']);en(t,['mm','cm','m']);return{value:BigInt(v),fromScale:scales[f],toScale:scales[t]};}
 case 'aggregate':return{values:arr(input,0,LIMIT.maxList).map(v=>BigInt(int(v)))};
 case 'order':{const [v,d]=arr(input,2,2);const values=arr(v,0,LIMIT.maxList);if(values.some(x=>!canon(x)&&x!=='-0'))fail();return{values,direction:en(d,['asc','desc'])};}
 case 'structure':{const x=obj(input,['active','count','limit']);bool(x.active);int(x.count);int(x.limit);if(x.count<0||x.limit<0||x.count>10000||x.limit>10000)fail();return{active:x.active,count:BigInt(x.count),limit:BigInt(x.limit)};}
 default:fail();}}
function inspectInput(d,x){try{schema(d,x);return{status:'VALID',executed:false};}catch{return{status:'HOLD',executed:false};}}
// Grammar factories: role names have typed interpretation; commutative trees use canonical child order.
const leaf=(slot,type)=>({op:'slot',type,slot}),constant=(value,type)=>({op:'const',type,value}),comm=new Set(['add','mul','and','or','eq']);
function bin(op,type,a,b){if(comm.has(op)&&JSON.stringify(a)>JSON.stringify(b))[a,b]=[b,a];return{op,type,a,b};}
const not=a=>({op:'not',type:'bool',a}),N=s=>leaf(s,'int'),B=s=>leaf(s,'bool'),cmp=(op,a,b)=>bin(op,'bool',a,b),logic=(op,a,b)=>bin(op,'bool',a,b),num=(op,a,b)=>bin(op,'int',a,b);
const scale=(n,d)=>({op:'scale-ratio',type:'rational',value:N('value'),numerator:N(n),denominator:N(d)}),fold=(operator,seed)=>({op:'fold',type:'int',operator,seed,slot:'values'}),sort=(direction,tie)=>({op:'sort',type:'ordered',direction,tie,slot:'values'});
const lower=(mode)=>mode==='guard'?logic('or',cmp('gt',N('x'),N('lo')),logic('and',cmp('eq',N('x'),N('lo')),B('includeLo'))):cmp(mode==='strict'?'gt':'ge',N('x'),N('lo'));
const upper=(mode)=>mode==='guard'?logic('or',cmp('lt',N('x'),N('hi')),logic('and',cmp('eq',N('x'),N('hi')),B('includeHi'))):cmp(mode==='strict'?'lt':'le',N('x'),N('hi'));
const BASE={affine:num('add',num('add',N('x'),N('a')),N('b')),range:logic('and',lower('closed'),upper('closed')),unit:scale('fromScale','fromScale'),aggregate:fold('sub',0),order:sort('asc','reverse'),structure:logic('or',cmp('le',N('count'),N('limit')),B('active'))};
function freezeTree(x){if(x&&typeof x==='object'){Object.values(x).forEach(freezeTree);Object.freeze(x);}return x;}freezeTree(BASE);
const ROLE=Object.freeze({affine:'INTEGER_EXPRESSION_TREE',range:'ENDPOINT_BOOLEAN_COMPOSITION',unit:'DIMENSIONAL_RATIO_ROLES',aggregate:'BOUNDED_INTEGER_FOLD',order:'DIRECTION_AND_STABLE_TIE',structure:'RECORD_BOOLEAN_COMPOSITION'});
function generate(domain,grammar='FULL'){const out=[];switch(domain){
 case 'affine':{const slots=['x','a','b'];for(let i=0;i<3;i++)for(let j=0;j<3;j++)if(i!==j){const k=3-i-j;for(const op1 of ['add','mul','sub'])for(const op2 of ['add','mul','sub']){const inner=num(op1,N(slots[i]),N(slots[j]));out.push(num(op2,inner,N(slots[k])));if(op2==='sub')out.push(num(op2,N(slots[k]),inner));}}break;}
 case 'range':{const edges=grammar==='UNIFORM_ENDPOINT_ONLY'?['strict','closed']:['strict','closed','guard'];for(const l of edges)for(const h of edges)for(const combine of ['and','or'])if(grammar!=='UNIFORM_ENDPOINT_ONLY'||l===h)out.push(logic(combine,lower(l),upper(h)));break;}
 case 'unit':for(const n of ['fromScale','toScale'])for(const d of ['fromScale','toScale'])out.push(scale(n,d));break;
 case 'aggregate':for(const op of ['add','sub','mul'])for(const seed of [0,1])out.push(fold(op,seed));break;
 case 'order':for(const direction of ['input','asc','desc'])for(const tie of ['stable','reverse'])out.push(sort(direction,tie));break;
 case 'structure':for(const op of ['lt','le','eq','ge','gt'])for(const combine of ['and','or'])for(const polarity of [false,true])out.push(logic(combine,cmp(op,N('count'),N('limit')),polarity?not(B('active')):B('active')));break;
 default:fail();}
 return [...new Map(out.map(a=>[JSON.stringify(a),a])).values()];}
// Fixed interpreter, type checks and AST budget on every node. No compiled code.
const arith=(op,a,b)=>op==='add'?a+b:op==='sub'?a-b:a*b;
function gcd(a,b){a=a<0n?-a:a;while(b){const t=a%b;a=b;b=t;}return a||1n;}
function interpret(ast,env,core,metrics){let nodes=0;
 function walk(a,depth){if(++nodes>LIMIT.nodes||depth>LIMIT.depth)fail();if(!a||typeof a!=='object'||!['int','bool','rational','ordered'].includes(a.type))fail();
  switch(a.op){
  case 'slot':{const v=env[a.slot];if(a.type==='int'&&typeof v==='bigint'||a.type==='bool'&&typeof v==='boolean')return v;fail();}
  case 'const':if(a.type==='bool'&&typeof a.value==='boolean')return a.value;fail();
  case 'add':case 'sub':case 'mul':{const x=walk(a.a,depth+1),y=walk(a.b,depth+1);if(a.type!=='int'||typeof x!=='bigint'||typeof y!=='bigint')fail();return arith(a.op,x,y);}
  case 'gt':case 'ge':case 'lt':case 'le':case 'eq':{const x=walk(a.a,depth+1),y=walk(a.b,depth+1);if(a.type!=='bool'||typeof x!=='bigint'||typeof y!=='bigint')fail();return a.op==='gt'?x>y:a.op==='ge'?x>=y:a.op==='lt'?x<y:a.op==='le'?x<=y:x===y;}
  case 'and':case 'or':{const x=walk(a.a,depth+1),y=walk(a.b,depth+1);if(a.type!=='bool'||typeof x!=='boolean'||typeof y!=='boolean')fail();return a.op==='and'?x&&y:x||y;}
  case 'not':{const x=walk(a.a,depth+1);if(a.type!=='bool'||typeof x!=='boolean')fail();return !x;}
  case 'scale-ratio':{let x=walk(a.value,depth+1),n=walk(a.numerator,depth+1),d=walk(a.denominator,depth+1);if(a.type!=='rational'||typeof x!=='bigint'||typeof n!=='bigint'||typeof d!=='bigint'||n<=0n||d<=0n)fail();x*=n;const g=gcd(x,d);return{n:(x/g).toString(),d:(d/g).toString()};}
  case 'fold':{if(a.type!=='int'||a.slot!=='values'||!['add','sub','mul'].includes(a.operator)||![0,1].includes(a.seed)||!Array.isArray(env.values))fail();let n=BigInt(a.seed);for(const v of env.values){if(typeof v!=='bigint')fail();n=arith(a.operator,n,v);if(n>MAX**4n||n<-(MAX**4n))fail();}return n;}
  case 'sort':{if(a.type!=='ordered'||a.slot!=='values'||!['input','asc','desc'].includes(a.direction)||!['stable','reverse'].includes(a.tie)||!Array.isArray(env.values))fail();const v=env.values,n=Float64Array.from(v,Number),direction=a.direction==='input'?env.direction:a.direction;metrics.coreCalls++;const r=core.run({op:'sort.f64',x:n,direction},'cpu');if(r.status!=='OK'||r.backend!=='cpu'||r.wasmCalls!==0)fail();let i=Array.from(r.value.indices);if(i.some((j,k)=>!Object.is(r.value.values[k],n[j])))fail();
   if(a.tie==='reverse')for(let l=0;l<i.length;){let z=l+1;while(z<i.length&&n[i[l]]===n[i[z]])z++;i.splice(l,z-l,...i.slice(l,z).reverse());l=z;}return{values:i.map(j=>v[j]),indices:i};}
  default:fail();}}
 const v=walk(ast,1);metrics.astNodes+=nodes;if(typeof v==='bigint'){if(v>MAX||v<-MAX)return HOLD();return OK(Number(v));}return OK(v);
}
function evaluate(policy,fixture,core,metrics){const e={};for(const [part,rows] of Object.entries(fixture)){const items=rows.map(r=>{let observed,inputStatus='VALID',interpreterFault=false,env;try{env=schema(r.domain,r.input);}catch{observed=HOLD();inputStatus='HOLD';}if(inputStatus==='VALID'){try{observed=interpret(policy[r.domain],env,core,metrics);}catch{observed=HOLD();interpreterFault=true;}}metrics.evaluations++;return{id:r.id,domain:r.domain,inputStatus,interpreterFault,expected:r.expected,observed,pass:!interpreterFault&&same(observed,r.expected)};});e[part]={total:items.length,correct:items.filter(r=>r.pass).length,items};}return e;}
const score=e=>Object.fromEntries(Object.entries(e).map(([k,v])=>[k,{correct:v.correct,total:v.total}]));
const losses=(a,b)=>Object.keys(a).flatMap(k=>a[k].items.filter((r,i)=>r.pass&&!b[k].items[i].pass).map(r=>({partition:k,id:r.id})));
const checksum=p=>sha(JSON.stringify(p));
function run(options={scenario:'FULL',maxRounds:8,maxCandidates:512}){const o=obj(options,['scenario','maxRounds','maxCandidates']);en(o.scenario,['FULL','AMBIGUITY','MIXED','DUPLICATE']);int(o.maxRounds);int(o.maxCandidates);if(o.maxRounds<1||o.maxRounds>LIMIT.rounds||o.maxCandidates<1||o.maxCandidates>LIMIT.candidates)fail();
 const fixture=o.scenario==='AMBIGUITY'?amb:o.scenario==='MIXED'?mixed:normal,core=createDispatcher({allowMeasuredAcceleration:false}),metrics={evaluations:0,astNodes:0,coreCalls:0};let policy={...BASE};if(o.scenario==='AMBIGUITY')policy.range=constant(false,'bool');if(o.scenario==='MIXED')policy.range=logic('and',lower('strict'),upper('closed'));
 let evaluation=evaluate(policy,fixture,core,metrics),baseline=score(evaluation),rounds=0,attempts=0,accepted=0,rejected=0,stop='ROUND_LIMIT',prev=null;
 const ledger=[],visited=new Set([checksum(policy)]),t0=performance.now();
 function log(kind,body){const d=new Date(),r={kind,utc:d.toISOString(),jst:new Date(d.getTime()+32400000).toISOString().replace('Z','+09:00'),...body,previousSha:prev};r.recordSha=checksum(r);prev=r.recordSha;ledger.push(r);}
 log('BASELINE',{scenario:o.scenario,policy,score:baseline,allOutcomes:evaluation,pins:PINS});
 if(evaluation.regression.correct!==evaluation.regression.total)throw Error('BASELINE_REGRESSION');
 while(rounds<o.maxRounds){if(evaluation.train.correct===evaluation.train.total&&evaluation.verify.correct===evaluation.verify.total){stop='FIXED_FINITE_GOAL';break;}rounds++;
  const failedDomains=D.filter(d=>evaluation.train.items.some(x=>x.domain===d&&!x.pass)),viables=[];let ambiguous=0;
  log('FAILURE_CLASSIFICATION',{round:rounds,domains:failedDomains.map(d=>({domain:d,role:ROLE[d],failedTrain:evaluation.train.items.filter(x=>x.domain===d&&!x.pass).map(x=>x.id)}))});
  for(const domain of failedDomains){let generated=generate(domain,o.scenario==='MIXED'?'UNIFORM_ENDPOINT_ONLY':'FULL');if(o.scenario==='DUPLICATE'&&generated.length)generated.push(generated[0]);const local=[];
   log('GENERATE',{round:rounds,domain,role:ROLE[domain],generated:generated.length,source:'role grammar only; no expected values passed to generator'});
   for(const ast of generated){if(attempts>=o.maxCandidates||metrics.evaluations+Object.values(fixture).reduce((n,r)=>n+r.length,0)>LIMIT.work||performance.now()-t0>5000){stop=attempts>=o.maxCandidates?'CANDIDATE_BUDGET':metrics.evaluations+Object.values(fixture).reduce((n,r)=>n+r.length,0)>LIMIT.work?'WORK_BUDGET':'TIME_BUDGET';break;}const cand={...policy,[domain]:ast},digest=checksum(cand);attempts++;
    if(visited.has(digest)){rejected++;log('REJECT',{round:rounds,domain,ast,policySha:digest,reason:'REPEAT'});continue;}visited.add(digest);
    const e=evaluate(cand,fixture,core,metrics),loss=losses(evaluation,e),tg=e.train.correct-evaluation.train.correct,vg=e.verify.correct-evaluation.verify.correct;const fault=Object.values(e).some(p=>p.items.some(r=>r.interpreterFault));const eligible=!fault&&!loss.length&&tg>0&&vg>0&&e.regression.correct===e.regression.total;
    log('CANDIDATE_TEST',{round:rounds,domain,ast,policySha:digest,score:score(e),trainGain:tg,verifyGain:vg,regression:loss,interpreterFault:fault,eligible,changedTrain:e.train.items.filter((x,i)=>x.pass!==evaluation.train.items[i].pass),changedVerify:e.verify.items.filter((x,i)=>x.pass!==evaluation.verify.items[i].pass)});
    if(eligible)local.push({domain,ast,cand,digest,e,tg,vg});else{rejected++;log('REJECT',{round:rounds,domain,ast,policySha:digest,reason:fault?'INTERPRETER_FAULT':loss.length?'REGRESSION':'NO_STRICT_BOTH_GAIN'});}
   }
   if(['CANDIDATE_BUDGET','WORK_BUDGET','TIME_BUDGET'].includes(stop)){for(const v of local){rejected++;log('REJECT',{round:rounds,domain,policySha:v.digest,reason:'BUDGET_ABORT_ROUND'});}break;}
   if(local.length){const best=Math.max(...local.map(x=>x.tg)),ties=local.filter(x=>x.tg===best);for(const v of local.filter(x=>x.tg!==best)){rejected++;log('REJECT',{round:rounds,domain,policySha:v.digest,reason:'LESS_TRAIN_GAIN'});}
    if(ties.length!==1){ambiguous++;const signatures=new Set(ties.map(x=>checksum(Object.values(x.e).flatMap(y=>y.items.map(z=>z.observed)))));log('AMBIGUOUS',{round:rounds,domain,count:ties.length,observedOutputSignatures:signatures.size,reason:signatures.size===1?'OBSERVATIONAL_EQUALITY_NOT_PROOF':'DIFFERENT_OUTPUT_SEMANTICS'});for(const v of ties){rejected++;log('REJECT',{round:rounds,domain,policySha:v.digest,reason:'UNPROVEN_EQUIVALENCE_OR_TIE'});}}
    else viables.push(ties[0]);}
  }
  if(['CANDIDATE_BUDGET','WORK_BUDGET','TIME_BUDGET'].includes(stop)){for(const v of viables){rejected++;log('REJECT',{round:rounds,domain:v.domain,policySha:v.digest,reason:'BUDGET_ABORT_ROUND'});}break;}
  if(!viables.length){stop=ambiguous?'AMBIGUOUS_CANDIDATES':'NO_IMPROVEMENT';break;}
  viables.sort((a,b)=>b.tg-a.tg||D.indexOf(a.domain)-D.indexOf(b.domain));const best=viables[0];for(const v of viables.slice(1)){rejected++;log('REJECT',{round:rounds,domain:v.domain,policySha:v.digest,reason:'ELIGIBLE_NOT_SELECTED'});}
  policy=best.cand;evaluation=best.e;accepted++;log('ACCEPT',{round:rounds,domain:best.domain,ast:best.ast,policy,policySha:best.digest,score:score(evaluation),reason:'UNIQUE_BEST_DOMAIN_TRAIN_GAIN_AND_VERIFY_GAIN_NO_REGRESSION'});
 }
 if(evaluation.train.correct===evaluation.train.total&&evaluation.verify.correct===evaluation.verify.total)stop='FIXED_FINITE_GOAL';const final=score(evaluation);log('STOP',{reason:stop,baseline,final,policy,rounds,attempts,accepted,rejected,metrics,allOutcomes:evaluation});core.reset();return{scenario:o.scenario,stop,baseline,final,policy,rounds,attempts,accepted,rejected,metrics,elapsedMs:performance.now()-t0,ledger,lastSha:prev,sourceModified:false,externalSWE:false,wasmCalls:0,independent:'NOT_RUN'};
}
module.exports=Object.freeze({run,inspectInput,pins:PINS,limits:LIMIT});
