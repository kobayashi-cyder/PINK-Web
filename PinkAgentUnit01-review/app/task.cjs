
'use strict'
const e=require('./engine.cjs')
const hold=reason=>({state:'hold',reason,text:reason})
const calc=c=>!c?hold('unsupported'):c.hold?hold('単位、数の表記、演算の順番を確認してください。'):{state:'verified',value:c.value,text:c.value+'\n\n計算式　'+c.expr,evidence:[{expression:c.expr}]}
const astra=r=>({state:r.state,text:r.text,evidence:r.frame?.claims?.map(x=>x.proof)||[],ids:r.ids,conditions:r.frame?.conditions,reason:r.reason})
async function chat(t,lang){
 const a=pinkAstra12,h=PINKHarbor,g=PINKGuide15
 if(/(?:\b(?:js|javascript)\s*[:：]|コードを実行|コードを生成)/iu.test(t))return hold("code-disabled")
 const local=fullQuery(t)||askInternal08(t)
 if(local){
 a.reset();g.reset();h.reset()
 const ids=local.text.match(/(?:Source IDs|出典ID)　(.+)/)?.[1]?.split(' / ')||[]
 return {...local,state:/確認|保留/.test(local.label)||/値が矛盾/.test(local.text)?'hold':'answer',evidence:ids.map(id=>({id}))}
 }
 const info=g.take(t)
 if(info){a.reset();h.reset();return {state:'hold',text:'Offline agent: chat, math, science, define, catalog, advanced.',reason:'no-ui'}}
 const edu=a.science(t,pinkScience)
 if(edu.state!=='pass'){a.dropTopics();h.reset();return {...edu,text:edu.text+(edu.evidence.length?'\n'+edu.evidence[0].id:'')}}
 const c=pinkQuantity(t)
 if(c){a.reset();h.reset();return calc(c)}
 const r=a.step(t)
 if(r.state!=='pass'){h.reset();return astra(r)}
 const {text,label,raw}=await e.request(t,lang,r)
 return {text,label,via:raw.via,state:raw.state||raw.status||'unknown',value:raw.value,unit:raw.unit,evidence:raw.evidence||[],reason:raw.reason,trace:raw.connectome?.trace}
}
async function run(q){
 let r
 const t=q.text
 switch(q.task){
 case 'advanced':r=e.advanced.calculate(q.topic,q.input);break
 case 'catalog':r={state:'answer',models:e.advanced.catalog()};break
 case 'math':r=calc(pinkQuantity(t));break
 case 'science':r=pinkScience(t);break
 case 'define':r=astra(PINKAstra.create().step(t));break
 case 'chat':r=await chat(t,q.lang||'ja');break
 default:return hold('unsupported')
 }
 if(!r||r.state==='pass')return hold('unsupported')
 return r
}
module.exports=run

