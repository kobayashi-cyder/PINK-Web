'use strict'
// P/R form a partial codec. Only the current turn owns the witnesses.
const ID=v=>v
const fold=s=>s.normalize('NFKC').toLowerCase().replace(/’/g,"'")
const eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b)
function P(t,raw){
 if(!t||typeof raw!=='string'||raw.length>156||fold(raw)!==t.text)return {issue:'source'}
 let txt=t.text.trim(),en=t.en
 const quotes={'「':'」','『':'』','"':'"','“':'”'}
 const quoted=Object.hasOwn(quotes,txt[0])&&quotes[txt[0]]===txt.at(-1)
 if(quoted){txt=txt.slice(1,-1).trim();en=/^[a-z]/.test(txt)}
 const x=txt.replace(/[?!.。…]+$/,'').trim()
 if(!x||/[「」『』“”"<>;:{}=]/.test(x))return {issue:'mixed-scope'}
 const base={speaker:quoted?'unknown':'user',quoted,polarity:'positive',time:'current',en,act:'unknown',reference:'none',evidence:'unchecked',authority:'none',unknown:[],atoms:[]}
 const m=en?x.match(/^((?:(?:can|could|would) you (not )?(?:tell|remind) me|(?:please )?(?:tell|remind) me|i(?:'m| am) (?:wondering|curious)|i (?:wonder|want to know)|i'd like to know) (?:about )?(?:what|which) )(.+?) (is|are|was|were)(?: again| please)?$/):
 x.match(/^(昔の|以前の|前の)?(.+?)(?:(?:って|は|が|のほうは)?(?:何|なん|なに)(?:(?:だった|でした|だ)(?:っけ|かな|か|っけな)?|か(?:知りたい|気になる|教えて|聞きたい)(?:です|な|ください)?|なのかな|だろう))(、とは聞いてないよ|とは聞いていない)?$/)
 let focusText,goal
 if(m){
  focusText=m[en?3:2]
  base.act=(en?/^i/.test(m[1]):/知りたい|聞きたい|気になる/.test(x))?'interest':'inquiry'
  base.time=(en?/^(?:was|were)$/.test(m[4]):!!m[1])?'past':'current'
  if(en?m[2]:m[3])base.polarity='negative'
  base.reference='explicit'
 }else{
  const clauses=en?x.split(/,? (?:and|but|so) /):x.split(/(?:けど|けれど|ので|から)[、,]?/)
  if(clauses.length>2||clauses.some(c=>!c)||txt.includes('?'))return {issue:'structure'}
  let cursor=t.text.indexOf(x)
  for(const clause of clauses){
   const done=en?/^i (?:just |finally )?(?:finished|completed) (?:my |the )?(?:work|project|cleaning|homework)$/:/^(?:ようやく|やっと|さっき)?(?:仕事|勉強|片付け|掃除|作業|宿題)(?:が|は)(?:終わった|済んだ)(?:ところ|ばかり)?(?:です|だ|よ)?$/
   const tired=en?/^i(?:'ve| have)? had (?:a |an )?(?:long|busy|tough|hard|hectic) (?:day|week|morning|afternoon)(?: at work)?$/:/^(?:今日|今週|昨日|最近|午前中)(?:は|も)?(?:ずっと|すごく|とても)?(?:忙しかった|慌ただしかった|疲れた|大変だった)$/
   const wish=en?/^i(?: (?:just |really )?(?:want|need|hope) to |'d like to | could use )(?:rest|relax|take a break|a break|a little time to myself|some quiet time|stay home|rest a little)$/:/^(?:今日は|今夜は|今は|明日は|週末は)?(?:ちょっと|少し|ゆっくり|静かに)?(?:休み|ゆっくりし|のんびりし|寝|ひと息つき|落ち着き)たい(?:な|よ|です|んだ|なあ)?$/
   const kind=done.test(clause)?'finished':tired.test(clause)?'strain':wish.test(clause)?'rest':null
   if(!kind)return {issue:'predicate'}
   const k=t.text.indexOf(clause,cursor)
   base.atoms.push({role:'predicate',word:clause,kind,time:kind==='rest'?'prospective':'past',k})
   cursor=k+clause.length
  }
  if(clauses.length===2&&(base.atoms[0].kind==='rest'||base.atoms[1].kind!=='rest'))return {issue:'order'}
  base.act=base.atoms.at(-1).kind==='rest'?'wish':'report'
  base.time=base.atoms.at(-1).time
 }
 if(focusText){
  const parts=focusText.split(en?/ and /:/と[、,]?/)
  if(parts.length>2)return {issue:'arity'}
  let cursor=t.text.indexOf(focusText)
  for(const [index,phrase] of parts.entries()){
   const pair=en?phrase.match(/^(?:(my(?: [a-z]+'s)?|that person's) )?([a-z]+(?: [a-z]+)?)$/):phrase.match(/^(?:([^の]{1,5})の)?([\p{Script=Han}ぁ-ゖー]{1,8})$/u)
   if(!pair)return {issue:'noun'}
   const k=t.text.indexOf(phrase,cursor)
   const owner=pair[1],field=pair[2]
   if(owner){const focus=owner==='その人'||owner==="that person's";if(focus)base.reference='focus';base.atoms.push({role:focus?'focus':'owner',word:owner,k,index})}
   else {base.reference='omitted';base.unknown.push({index,role:'owner'})}
   cursor=k+phrase.length
   base.atoms.push({role:'field',word:field,k:cursor-field.length,index})
  }
 }
 // Store gaps in normalized order and only the loss witnesses for changed spans.
 const gaps=[],loss=[]
 let prev=0,at=0
 for(const a of base.atoms){
  const span=t.range(a.k,a.k+a.word.length)
  if(!span||span[0]<prev||a.k<at||fold(raw.slice(...span))!==a.word)return {issue:'offset'}
  gaps.push(raw.slice(prev,span[0]))
  const original=raw.slice(...span)
  loss.push(original===a.word?null:original)
  a.span=span;prev=span[1];at=a.k+a.word.length
 }
 gaps.push(raw.slice(prev))
 return {vector:base,witness:{gaps,loss}}
}
function R(v,t,record){
 const w=record.witness
 if(!w||!v||w.gaps.length!==v.atoms.length+1||v.authority!=='none')return {issue:'missing-witness'}
 let raw=''
 for(const [i,a] of v.atoms.entries()){
  const piece=w.loss[i]??a.word
  raw+=w.gaps[i]
  if(fold(piece)!==a.word||!a.span||a.span[0]!==raw.length||a.span[1]!==raw.length+piece.length)return {issue:'span'}
  raw+=piece
 }
 raw+=w.gaps.at(-1)
 const check=P(t,raw)
 if(!eq(check.vector,v)||!eq(record.witness,check.witness))return {issue:'semantic-mismatch'}
 return {raw,vector:check.vector}
}
function A(v,db,aliases,focus){
 if(!v||v.quoted||v.speaker!=='user'||v.polarity!=='positive'||v.authority!=='none')return {issue:'scope'}
 if(v.reference==='none')return {kind:'social',goal:v.atoms.at(-1).kind==='finished'?'relief':'quiet',predicates:v.atoms.map(a=>a.span)}
 const slots=[]
 let subject
 for(const a of v.atoms){
  if(a.role==='focus'){
   const relative=focus?.owner
   const word=typeof relative==='string'&&relative!=='私'&&focus.kind==='attribute'&&!focus.blocked&&!focus.neg&&focus.speaker==='user'&&[...db.people].find(([k,z])=>z===relative&&(v.en?k.startsWith('my '):k===relative))
   if(!word)return {kind:'ask',slots:[]}
   subject={owner:relative,title:v.en?word[0].replace(/^my/,'your'):relative,ownerSpan:a.span}
  }else if(a.role==='owner'){
   const owner=db.people.get(a.word)
   if(!owner)return {issue:'owner'}
   subject={owner,title:v.en?a.word.replace(/^my/,'your'):owner==='私'?'あなた':a.word,ownerSpan:a.span}
  }else{
   const field=db.fields.get(a.word)||aliases[a.word]
   if(typeof field!=='string')return {issue:'field'}
   if(!subject)return {kind:'ask',slots:[]}
   const inherited=v.unknown.some(u=>u.index===a.index)
   if(slots.some(s=>s.owner===subject.owner&&s.field===field))return {issue:'duplicate'}
   slots.push({...subject,field,label:a.word,predicateSpan:a.span,span:[inherited?a.span[0]:subject.ownerSpan[0],a.span[1]],ref:inherited?'inherited':v.reference==='focus'?'focus':'explicit'})
  }
 }
 return {kind:v.time==='past'?'time':'read',slots}
}
// R checks that the result belongs to this same source, including inherited arguments.
function combine(record,t,raw,decision,db,aliases,frame,focus){
 const back=R(ID(record.vector),t,record)
 if(back.issue||back.raw!==raw)return {issue:back.issue||'source-mismatch'}
 const checked=A(back.vector,db,aliases,focus)
 if(!eq(decision,checked))return {issue:'binding-mismatch'}
 if(checked.issue)return {issue:checked.issue,restored:true}
 const {kind,...args}=checked
 return {restored:true,frame:{...frame,...args,pattern:'codec',intent:kind,time:back.vector.time}}
}
module.exports={ID,P,R,A,combine}
