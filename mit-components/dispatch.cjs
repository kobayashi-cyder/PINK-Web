'use strict'
function createResponseConnectome(def,realizer){
const nodes=new Map(),edges=new Map(),actions=new Set(['validatePacket','resolveWithPINK','classifyOutcome','checkEvidenceShape','realize','preserveState','holdNoNewFact']);
if(def?.schema!=='pink.sparse-connectome/1'||!Array.isArray(def.nodes)||!Array.isArray(def.edges)||def.maxSteps<1||def.maxSteps>64||def.nodes.length>64||def.edges.length>256)throw Error('graph-schema');
for(const n of def.nodes){if(nodes.has(n.id)||typeof n.id!=='string'||(!n.terminal&&!actions.has(n.action)))throw Error('graph-node');nodes.set(n.id,n);}
if(!nodes.has(def.start))throw Error('graph-start');
for(const e of def.edges){const k=e.from+'\0'+e.event;if(edges.has(k)||!nodes.has(e.from)||!nodes.has(e.to)||nodes.get(e.from).terminal)throw Error('graph-edge');edges.set(k,e.to)}
function guard(reason){return {state:'hold',reason,evidence:[],view:{learned:false,allowExternalAction:false}}}
async function run(host,p){let ctx={p,raw:null,surface:null,reason:null},trace=[],state=def.start;
const handlers={
validatePacket(){if(!p||typeof p.text!=='string'||!p.text.trim()||p.text.length>32000||!['ja','en'].includes(p.lang??'ja')){ctx.reason='invalid-dialogue-input';return 'invalid'}return 'valid'},
async resolveWithPINK(){try{ctx.raw=await host(p);return ctx.raw&&typeof ctx.raw==='object'?'resolved':'failed'}catch{ctx.reason='core-request-failed';return 'failed'}},
classifyOutcome(){return ctx.raw.state==='explain'&&['lexical-fact','project-metadata'].includes(ctx.raw.sourceType)?'claim':'nonclaim'},
checkEvidenceShape(){const e=ctx.raw.evidence;if(Array.isArray(e)&&e.length&&e.every(x=>x&&typeof x.text==='string'&&x.text.length)){return 'present'}ctx.reason='missing-source-evidence';return 'missing'},
realize(){try{const v=realizer?.realize(ctx.raw,{lang:p.lang??'ja',mode:p.mode??'auto'});if(v&&v.semanticState===ctx.raw.state&&v.realizationOnly===true&&v.verifiedFactAdded===false&&v.automaticWrites===0&&typeof v.main==='string'){ctx.surface=v;return 'realized'}}catch{}return 'failed'},
preserveState(){return 'pass'},
holdNoNewFact(){ctx.raw=guard(ctx.reason??'unavailable');ctx.surface=null;return 'held'}
};
for(let i=0;i<def.maxSteps;i++){const n=nodes.get(state);if(n.terminal){trace.push({node:state,terminal:true});return {...ctx.raw,surface:ctx.surface,connectome:{id:def.id,trace,nodeCount:nodes.size,edgeCount:edges.size,learning:false,automaticAdoption:false}}}
const event=await handlers[n.action](),next=edges.get(state+'\0'+event);if(!next)return guard('graph-unmapped-event');trace.push({node:state,event,next});state=next;}
return guard('graph-budget')}
return {run};
}
const dispatch={"schema":"pink.sparse-connectome/1","id":"pink.response.dispatch.v1","version":1,"start":"input","maxSteps":12,"nodes":[
{"id":"input","action":"validatePacket"},{"id":"meaning","action":"resolveWithPINK"},{"id":"classify","action":"classifyOutcome"},{"id":"evidence","action":"checkEvidenceShape"},{"id":"surface","action":"realize"},{"id":"preserve","action":"preserveState"},{"id":"hold","action":"holdNoNewFact"},{"id":"done","terminal":true}],
"edges":[
{"from":"input","event":"valid","to":"meaning"},{"from":"input","event":"invalid","to":"hold"},
{"from":"meaning","event":"resolved","to":"classify"},{"from":"meaning","event":"failed","to":"hold"},
{"from":"classify","event":"claim","to":"evidence"},{"from":"classify","event":"nonclaim","to":"surface"},
{"from":"evidence","event":"present","to":"surface"},{"from":"evidence","event":"missing","to":"hold"},
{"from":"surface","event":"realized","to":"preserve"},{"from":"surface","event":"failed","to":"preserve"},
{"from":"preserve","event":"pass","to":"done"},{"from":"hold","event":"held","to":"done"}]}
const net=createResponseConnectome(dispatch,null)
const inspect=text=>net.run(()=>null,{text,lang:/[ぁ-んァ-ン一-龥]/u.test(text)?'ja':'en'})
module.exports={createResponseConnectome,dispatch,inspect}
if(require.main===module)inspect(process.argv.slice(2).join(' ')).then(x=>console.log(JSON.stringify(x)))
