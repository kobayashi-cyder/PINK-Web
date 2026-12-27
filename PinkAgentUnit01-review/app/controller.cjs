
'use strict'
const {Worker}=require('node:worker_threads')
const version='pink.agent/1',dataSHA='0464989127271917e2d376298f15d3747ce8facdb820e2f653f6282187e20109'
const key=x=>typeof x==='string'&&/^[a-zA-Z0-9_.:-]{1,64}$/.test(x)
function validate(q,n){
 if(!q||Object.getPrototypeOf(q)!==Object.prototype||!key(q.id)||typeof q.task!=='string')return false
 const fields={chat:['text','lang','lane'],math:['text'],science:['text'],define:['text'],advanced:['topic','input'],catalog:[],cancel:['target'],reset:['lane'],stop:[]}
 if(!Object.hasOwn(fields,q.task))return false
 const f=fields[q.task]
 if(Object.keys(q).some(k=>!['id','task','deadline',...f].includes(k)))return false
 if(q.deadline!==undefined&&!Number.isSafeInteger(q.deadline))return false
 if(f.includes('text')&&(typeof q.text!=='string'||!q.text.trim()||q.text.length>4096||!q.text.isWellFormed()||/[\x00-\x08\x0b-\x1f\x7f-\x9f\u202a-\u202e\u2066-\u2069]/u.test(q.text)||/^\s*[\[{]/.test(q.text)))return false
 if(q.lang!==undefined&&!['ja','en'].includes(q.lang))return false
 if(q.lane!==undefined&&(!Number.isInteger(q.lane)||q.lane<0||q.lane>=n))return false
 if(q.task==='cancel'&&!key(q.target))return false
 if(q.task==='advanced'&&(!key(q.topic)||!q.input||Object.getPrototypeOf(q.input)!==Object.prototype||Object.entries(q.input).some(([k,v])=>!key(k)||!(Number.isFinite(v)||Array.isArray(v)&&v.length<=1024&&v.every(Number.isFinite)))))return false
 return true
}
function aggregate(rows){
 if(!Array.isArray(rows)||!rows.length||rows.length>9||rows.some(x=>!x||!key(x.id)||x.dataSHA!==dataSHA||x.version!==version||x.task!==rows[0].task)||new Set(rows.map(x=>x.id)).size!==rows.length)return {state:'hold',error:'invalid-group'}
 const groups=new Map()
 for(const x of rows){
 if(x.error||!x.result)return {state:'hold',error:'incomplete'}
 const k=JSON.stringify([x.state,x.result,x.evidence])
 if(!groups.has(k))groups.set(k,[])
 groups.get(k).push(x.id)
 }
 return groups.size===1?{state:rows[0].state,agreement:true,ids:rows.map(x=>x.id),result:rows[0].result,evidence:rows[0].evidence}:{state:'hold',error:'conflict'}
}
function create(n=1){
 if(!Number.isInteger(n)||n<1||n>9)throw Error('workers 1..9')
 const sha=require('node:crypto').createHash('sha256')
 for(const file of ['engine.cjs','knowledge.json'])sha.update(require('node:fs').readFileSync(__dirname+'/'+file))
 if(sha.digest('hex')!==dataSHA)throw Error('engine-data-mismatch')
 const lanes=Array.from({length:n},(_,i)=>({i,epoch:0})),pending=new Map(),seen=new Set(),queue=[]
 let serial=0,stopped=false,late=0,round=0
 const wrap=(q,state,error=null,extra={})=>({version,dataSHA,id:key(q?.id)?q.id:null,task:key(q?.task)?q.task:null,state,error,result:null,evidence:[],limits:['offline','no-actions'],...extra})
 const ready=Promise.all(lanes.map(l=>new Promise(resolve=>{l.init=resolve;spawn(l)})))
 function spawn(l){
 if(stopped)return
 l.epoch++;l.ready=false
 const w=l.w=new Worker(__dirname+'/worker.cjs',{resourceLimits:{maxOldGenerationSizeMb:192,stackSizeMb:4}})
 w.on('message',x=>receive(l,w,x))
 w.on('error',()=>{})
 w.on('exit',()=>{
 if(w!==l.w)return
 l.init?.(false);l.init=null;l.ready=false;l.dead=true
 if(l.job)finish(l.job,'error','worker-exit')
 pump()
 })
 }
 function receive(l,w,x){
 if(stopped||w!==l.w){late++;return}
 if(x.ready&&!l.ready){l.ready=true;l.init?.(true);l.init=null;pump();return}
 const j=l.job
 if(!j||x.nonce!==j.nonce){late++;return}
 if(Date.now()>=j.until){abort(j,'deadline');return}
 if(x.error||!x.result||typeof x.result.state!=='string'||(x.result.value!==undefined&&typeof x.result.value==='number'&&!Number.isFinite(x.result.value))){abort(j,'engine');return}
 const {state,evidence,...result}=x.result
 finish(j,state,null,{result,evidence:Array.isArray(evidence)?evidence:evidence?[evidence]:[]});pump()
 }
 function finish(j,state,error,extra){
 clearTimeout(j.timer);pending.delete(j.q.id)
 const i=queue.indexOf(j);if(i>=0)queue.splice(i,1)
 if(j.l)j.l.job=null
 j.done(wrap(j.q,state,error,{lane:j.l?.i??null,epoch:j.l?.epoch??null,...extra}))
 }
 function replace(l){
 if(l.retiring)return
 const w=l.w;l.w=null;l.ready=false;l.retiring=true
 w.terminate().finally(()=>{l.retiring=false;l.dead=false;spawn(l)})
 }
 function abort(j,error){
 if(j.l&&!stopped){
 replace(j.l)
 for(const k of [...queue])if(k.q.task==='chat'&&(k.q.lane??0)===j.l.i)finish(k,'error','context-lost')
 }
 finish(j,'error',error);pump()
 }
 function pump(){
 if(stopped)return
 for(const j of [...queue]){
 if(!pending.has(j.q.id))continue
 const lane=j.q.task==='chat'?lanes[j.q.lane??0]:null
 if(lane?.dead||lanes.every(l=>l.dead)){finish(j,'error','unavailable');continue}
 const l=lane||Array.from({length:n},(_,i)=>lanes[(i+round)%n]).find(l=>l.ready&&!l.job)
 if(!l?.ready||l.job)continue
 if(Date.now()>=j.until){finish(j,'error','deadline');continue}
 round=(l.i+1)%n
 queue.splice(queue.indexOf(j),1);l.job=j;j.l=l
 l.w.postMessage({nonce:j.nonce,job:j.q})
 }
 }
 function close(){
 stopped=true
 for(const j of [...pending.values()])finish(j,'error','stopped')
 for(const l of lanes){l.init?.(false);l.w?.terminate()}
 }
 async function verify(q){
 await ready
 if(!validate(q,n)||!['math','science','advanced','define'].includes(q.task)||q.id.length>60)return wrap(q,'error','invalid')
 if(seen.has(q.id))return wrap(q,'error','duplicate')
 if(seen.size+n+1>=50000)return wrap(q,'error','id-limit')
 seen.add(q.id)
 if(pending.size||lanes.some(l=>!l.ready)||stopped)return wrap(q,'error','busy')
 const rows=await Promise.all(lanes.map(l=>submit({...q,id:q.id+'.'+l.i})))
 if(new Set(rows.map(r=>r.lane)).size!==n||rows.some(r=>r.error))return wrap(q,'hold','incomplete')
 return wrap(q,'hold',null,aggregate(rows))
 }
 async function submit(q){
 const bad=reason=>wrap(q,'error',reason)
 if(!validate(q,n))return bad('invalid')
 if(stopped)return bad('closed')
 if(seen.has(q.id))return bad('duplicate')
 if(seen.size>=50000&&q.task!=='stop')return bad('id-limit')
 seen.add(q.id)
 const until=Math.min(q.deadline??Infinity,Date.now()+30000)
 if(until<=Date.now())return bad('deadline')
 if(q.task==='stop'){close();return wrap(q,'stopped')}
 if(q.task==='cancel'){
 const j=pending.get(q.target);if(!j)return bad('not-pending')
 abort(j,'cancelled');return wrap(q,'cancelled')
 }
 if(q.task==='reset'){
 const l=lanes[q.lane??0]
 if(l.job||l.retiring||queue.some(j=>j.q.task==='chat'&&(j.q.lane??0)===l.i))return bad('busy')
 replace(l);return wrap(q,'reset')
 }
 if(pending.size>=256)return bad('busy')
 return new Promise(done=>{
 const j={q:structuredClone(q),done,nonce:++serial,until}
 j.timer=setTimeout(()=>{if(pending.has(q.id))abort(j,'deadline')},Math.max(1,until-Date.now()))
 pending.set(q.id,j);queue.push(j);pump()
 })
 }
 return {submit,verify,ready,close,stats:()=>({pending:pending.size,late,lanes:lanes.map(l=>({i:l.i,epoch:l.epoch,ready:l.ready}))})}
}
module.exports={create,aggregate,dataSHA,version}




