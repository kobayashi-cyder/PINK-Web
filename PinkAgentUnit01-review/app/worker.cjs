
'use strict'
const {parentPort}=require('node:worker_threads')
const run=require('./task.cjs')
parentPort.on('message',async ({nonce,job})=>{
 try{
 const result=await run(job)
 parentPort.postMessage({nonce,result})
 }catch{parentPort.postMessage({nonce,error:'engine'})}
})
parentPort.postMessage({ready:true})

