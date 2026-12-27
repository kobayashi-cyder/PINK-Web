
'use strict'
const args=process.argv.slice(2),json=args[0]==='--jsonl'
if(json)args.shift()
const verify=json&&args[0]==='--verify'
if(verify)args.shift()
const n=args[0]==='--workers'?(args.shift(),Number(args.shift())):1
if(!Number.isInteger(n)||n<1||n>9||json&&args.length){console.error('node agent.cjs --jsonl --workers 1..9');process.exit(2)}
const pool=require('./controller.cjs').create(n),live=new Set()
let seq=0,stop=false
function send(q){
 const p=(verify&&q?.task!=='stop'?pool.verify(q):pool.submit(q)).then(x=>{
 if(json)console.log(JSON.stringify(x))
 else console.log('['+x.state+'] '+(x.error||x.result?.text||JSON.stringify(x.result??'')))
 if(x.state==='stopped'){stop=true;process.stdin.destroy()}
 }).finally(()=>live.delete(p))
 live.add(p);return p
}
async function line(t){
 if(json){
 let q
 try{if(t.length<=16384)q=JSON.parse(t)}catch{}
 const run=send(q);if(verify)await run;return
 }
 if(t==='/exit'){stop=true;return}
 await send({id:String(++seq),...(t==='/reset'?{task:'reset'}:{task:'chat',text:t})})
}
async function main(){
 if(args.length)await line(args.join(' '))
 else{
 process.stdin.setEncoding('utf8')
 if(!json&&process.stdin.isTTY)console.log('PINK Agent 01 | /reset /exit')
 let buf='',skip=false
 outer:for await(const chunk of process.stdin){
 let start=0
 while(start<chunk.length){
 const end=chunk.indexOf('\n',start)
 if(!skip)buf+=chunk.slice(start,end<0?undefined:end)
 if(buf.length>16384){skip=true;buf=''}
 if(end<0)break
 await line(buf.replace(/\r$/,''));buf='';skip=false;start=end+1
 if(stop)break outer
 if(process.stdout.writableNeedDrain)await require('node:events').once(process.stdout,'drain')
 }
 }
 if(!stop&&(buf||skip))await line(buf)
 }
 await Promise.all([...live])
}
main().catch(()=>{if(!stop)process.exitCode=1}).finally(pool.close)

