'use strict'
// Lexical realizations and semantic roles are independent. The trie contains no session values.
function create(db,aliases,ID){
 const root=new Map(),terms=new Map()
 function add(role,forms,meaning=role){
  for(const word of forms.split('|')){
   if(!word)continue
   let n=root
   for(const ch of word){if(!n.has(ch))n.set(ch,new Map());n=n.get(ch)}
   const t=Object.freeze({role,word,meaning})
   if(!n.has(''))n.set('',[])
   if(!n.get('').some(z=>z.role===role&&z.meaning===meaning))n.get('').push(t)
   terms.set(role+'\0'+word,t)
  }
 }
 for(const [w,v] of db.people)add('owner',w,v)
 for(const [w,v] of [...db.fields,...Object.entries(aliases)])add('field',w,v)
 add('possessive','hers|his|theirs|彼の|彼女の|その人の')
 add('gen','の');add('reverse','of');add('det','the')
 add('link','と|それと|それから|あと|and|as well as|plus')
 add('contrast','けど|けれど|けれども|でも|but|yet')
 add('link','し|それに|and also')
 add('topic','について|は|って|については|のこと|のことなんだけど|の話だけど|のほうは|のは|も|を|が')
 add('many','それぞれ|どちらも|両方|まとめて|both|each')
 add('wh','何|なん|なに|what|which')
 add('recall','覚えてる|覚えている|覚えていますか|わかる|分かる|わかりますか|覚えてますか|思い出せる|remember|recall|know|any idea')
 add('inquire','教えて|聞かせて|知りたい|わかるかな|聞きたい|tell me|remind me|i wonder|i’m wondering|i am wondering|i want to know|i would like to know|i\'d love to know|i\'d like to know')
 add('modal','can you|could you|would you|do you|please')
 add('interrogative','か|かな')
 add('recall','do you remember|do you recall|do you know')
 add('topic','で')
 add('cop','だっけ|だったっけ|でしたっけ|だった|かな|ですか|だったかな|is|are')
 add('about','about|of')
 add('tail','くれる|もらえる|ください|ほしい|again|please')
 add('intro','そういえば|えっと|あの|ねえ|ところで|ちなみに|by the way|well|so|you know|hey')
 add('end','よ|ね|よね|な|なあ|んだ|んだよ|です|honestly|really')
 add('when','今日|最近|今|今週|今朝|ここ数日|この頃|今夜|このところ|today|tonight|lately|right now|these days|recently')
 add('adv','なんか|なんだか|少し|ちょっと|かなり|やっと|ようやく|ずっと|とても|なんとなく|really|just|rather|kind of|pretty|quite|a little|a bit|so|very|also')
 add('preface','はあ|ああ|ふう|あー|honestly|i guess|i think|what a day')
 add('self','私は|僕は|i am|i\'m|i feel|i have been|i\'ve been')
 add('feel','feeling')
 add('mood','疲れた|疲れてる|疲れ気味|へとへと|ぐったり|くたくた|眠い|しんどい|exhausted|sleepy|tired|worn out|drained|beat','rest')
 add('mood','落ち込んでる|寂しい|さびしい|気分が重い|悲しい|不安|そわそわしてる|緊張してる|緊張もしてる|lonely|nervous|anxious|sad|down|on edge|overwhelmed','listen')
 add('mood','嬉しい|うれしい|楽しい|楽しみ|happy|excited|glad','joy')
 add('mood','終わった|ほっとした|relieved|done','relief')
 add('need','i could use|i need|i want|i\'d like')
 add('rest','a break|a little break|a rest|some rest|some quiet time|a moment to myself')
 add('stretch','it\'s been|it has been|i\'ve had|i had')
 add('quality','rough|difficult|long|busy|tiring|hard|tough|stressful')
 add('article','a|an');add('duration','day|week|morning|evening|afternoon')
 add('invite','話そう|話したい|おしゃべりしたい|話せる|話してもいい|雑談したい|chat|talk')
 add('together','can we|could we|shall we|let\'s')
 add('brief','for a minute|for a bit|for a while|a little')
 add('possessive','her|their')
 add('when','this morning|this week|since this morning|今朝から')
 add('mood','restless|落ち着かない|low','listen')
 add('mood','一息つきたい|ひと息つきたい','rest')
 add('together',"i'd like to|i would like to")
 add('rest','to take a break')
 add('when','current')
 // These prototypes apply to single-turn comparison only. They are never graph IDs or capability keys.
 const concept=new Map()
 function family(id,words){for(const w of words.split('|'))concept.set(w,id)}
 family('day:0','today|今日');family('day:0/night','tonight|今夜');family('day:0/am','this morning|今朝')
 family('day:0/am..now','since this morning|今朝から');family('week:0','this week|今週')
 family('recent','lately|recently|最近|この頃|このところ|these days');family('now','right now|今');family('several-days','ここ数日')
 family('tired','tired|疲れた|疲れてる|疲れ気味');family('exhausted','exhausted|worn out|drained|beat|へとへと|くたくた|ぐったり')
 family('sleepy','眠い|sleepy');family('strained','しんどい');family('low','down|low|落ち込んでる|気分が重い')
 family('nervous','nervous|緊張してる|緊張もしてる');family('restless','restless|落ち着かない|そわそわしてる|on edge')
 family('anxious','不安|anxious');family('sad','悲しい|sad');family('lonely','寂しい|さびしい|lonely')
 family('happy','うれしい|嬉しい|happy|glad');family('excited','excited|楽しみ');family('joyful','楽しい')
 family('relieved','ほっとした|relieved');family('finished','終わった|done')
 family('talk','chat|talk|話そう|話したい|おしゃべりしたい|話せる|話してもいい|雑談したい')
 family('she','彼女の|hers|her');family('he','彼の|his');family('they','theirs|their')
 family('light','少し|ちょっと|a bit|a little');family('soft','なんだか|なんか|なんとなく|kind of')
 family('strong','かなり|とても|very|really|quite|pretty|so')
 const mapWord=w=>concept.get(w)||w
 const sort56=a=>a.slice().sort((a,b)=>JSON.stringify(a)<JSON.stringify(b)?-1:JSON.stringify(a)>JSON.stringify(b)?1:0)
 function project(f,level='adaptive'){
  const s=f.semantic
  const header=[s.act,s.speaker,s.polarity,s.quoted,s.time,s.authority,s.evidence,s.relation]
  const nodes=f.slots.map(z=>[z.owner,z.field])
  const uncertain=s.unknown.map(z=>[z.kind,z.owner??null,z.field??null,z.referent??null,z.opaque??null])
  const beats=s.beats||[]
  if(level==='coarse')return [header,nodes.length,f.goal]
  if(level==='surface')return [header,nodes,uncertain,beats,s.surface]
  // Contrast is directional. Additive lists are multisets. The answer still follows source order.
  return [header,sort56(nodes),sort56(uncertain),s.relation==='link'?sort56(beats):beats]
 }
 function decorate(f,tokens){
  if(!f)return
  const s=f.semantic
  const range=tokens.map(z=>z.span)
  const clauses=[[]]
  if(s.act==='social'){
   for(const z of tokens){
    if(['link','contrast'].includes(z.role))clauses.push([])
    else clauses.at(-1).push(z)
   }
  }
  s.surface=tokens.map(z=>z.word)
  s.spans=range
  s.beats=s.act==='read'?[]:clauses.map(c=>{
   const list=role=>c.filter(w=>w.role===role).map(w=>mapWord(w.word))
   const interval=list('when')
   const predicate=c.filter(w=>['mood','rest','invite','duration','quality','need'].includes(w.role)).map(w=>mapWord(w.word))
   return {predicate,interval:interval.length?interval:['unspecified'],intensity:list('adv').filter(id=>['soft','light','strong'].includes(id))}
  })
  for(const u of s.unknown)if(u.kind==='person'){
   const t=tokens.find(w=>w.role==='possessive'&&w.span[0]===u.span[0])
   if(!t)return
   u.referent=mapWord(t.word)
  }
  return f
 }
 // Only an explicitly owned bounded nominal in a separate coordinate may remain unresolved.
 function hole56(text,i,seq,en){
  if(!seq.some(z=>z.role==='link')||!seq.some(z=>z.role==='field'))return
  if(en?seq.at(-1)?.role!=='owner':seq.at(-1)?.role!=='gen'||seq.at(-2)?.role!=='owner')return
  const rest=text.slice(i)
  const match=en?rest.match(/^([a-z]{2,18}(?: [a-z]{2,18})?)(?=\s*[,?!.\s]*$)/):
   rest.match(/^([\p{Script=Han}\p{Script=Katakana}ー]{1,10})(?=(?:は|も|って|を)?(?:[、,]?(?:わかる|覚えてる|教えて))?[。!?\s]*$)/u)
  const w=match?.[1]
  if(!w||db.fields.has(w)||Object.hasOwn(aliases,w)||db.people.has(w))return
  if(/命令|取消|消去|忘却|変更|利用|表示|非公開|制限|禁止|無効|送信|除外|記録|回答|操作|停止|外部|削除|訂正|秘密|\b(?:private|secret|cancel|hide|show|change|display|deny|block|ignore|forget|delete|erase|skip|except|share|use|do|never|only|or|now|again|please|is|are|tell|remember|save|stop)\b/.test(w))return
  return w
 }
 const lang=x=>/^[a-z]/.test(x)
 // Retain each original UTF-16 interval; no unmatched content is discarded.
 function scan(t,raw){
  const text=t.text,paths=[],pending=[[0,[]]]
  let work=0
  while(pending.length){
   if(++work>96||pending.length>12)return {issue:'work-limit'}
   let [i,seq]=pending.pop()
   while(i<text.length&&/[\s、,]/.test(text[i]))i++
   if(i===text.length){
    if(seq.length&&paths.push(seq)>4)return {issue:'ambiguous-lexicon'}
    continue
   }
   if(seq.length>=26)return {issue:'token-limit'}
   if(/[.。!?…]/.test(text[i])){
    const j=i+1,span=t.range(i,j)
    if(span)pending.push([j,seq.concat({role:'punct',word:text[i],span})])
    continue
   }
   const unknown=hole56(text,i,seq,t.en)
   if(unknown){
    const j=i+unknown.length,span=t.range(i,j)
    if(span)pending.push([j,seq.concat({role:'unknown',word:unknown,span})])
   }
   let node=root
   for(let j=i;j<text.length&&j-i<32;j++){
    node=node.get(text[j])
    if(!node)break
    if(!node.has('')||t.en&&/[a-z']/.test(text[j+1]||''))continue
    const span=t.range(i,j+1)
    if(!span||span[0]<0||span[1]>raw.length)continue
    for(const w of node.get(''))if(lang(w.word)===t.en)pending.push([j+1,seq.concat({...w,span})])
   }
  }
  return {paths,work}
 }
 function accept(tokens,en){return decorate(syntax56(tokens,en),tokens)}
 function syntax56(tokens,en){
  const a=tokens.slice(),q=a.some(t=>t.word==='?')
  const take=(...roles)=>roles.includes(a[0]?.role)?a.shift():null
  const last=(...roles)=>roles.includes(a.at(-1)?.role)?a.pop():null
  while(last('punct')){}
  take('intro')
  if(!a.length)return
  const semantic={act:'unknown',speaker:'user',time:'current',polarity:'positive',quoted:false,relation:'single',refs:[],unknown:[],authority:'none',evidence:'unchecked'}
  if(a.some(t=>t.role==='field')){
   if(a.some(t=>t.role==='punct'))return
   const request=take('modal')
   const pre=take('recall','inquire','wh')
   if(request&&!pre)return
   if(pre?.word==='remember'&&!request&&!q)return
   if(pre){take('about');take('wh');take('cop')}
   last('end');last('tail');last('interrogative')
   let paired=!!last('many')
   const post=last('recall','inquire','cop','wh')
   if(post){last('modal');last('wh');last('topic');paired=!!last('many')||paired}
   if(!pre&&!post&&!q)return
   if(!en&&post?.role==='cop'&&!tokens.some(t=>t.role==='wh')&&!q)return
   last('topic')
   const slots=[],relation=()=>take('link')
   const role=t=>({owner:t.meaning,title:en?t.word.replace(/^my/,'your'):t.meaning==='私'?'あなた':t.word,ownerSpan:t.span})
   function slot(o,f,ref='explicit'){
    slots.push({...role(o),label:f.word,field:f.meaning,predicateSpan:f.span,ref,
     span:[Math.min(f.span[0],o.span[0]),Math.max(f.span[1],o.span[1])]})
    semantic.refs.push(ref)
   }
   let first=take('det'),subject=take('owner')
   if(subject){
    if(!en&&!take('gen'))return
    const field=take('field');if(!field)return
    slot(subject,field)
    if(a.length){
     if(!relation())return
     const possessive=take('possessive')
     if(possessive){
      const stated=take('field')
      semantic.refs.push('unresolved')
      semantic.unknown.push({kind:'person',position:1,span:possessive.span,field:stated?.meaning||field.meaning})
     }else{
     const second=take('owner')
     if(second&&!en&&!take('gen'))return
     let qualifier=take('when')
     if(qualifier&&!(en?qualifier.word==='current':qualifier.word==='今'&&take('gen')))return
     const missing=take('unknown')
     if(missing){
      if(!second||!q&&!pre&&!post)return
      semantic.refs.push('unresolved')
      semantic.unknown.push({kind:'attribute',position:1,owner:second.meaning,opaque:missing.word,span:missing.span})
     }else{
      const f=take('field')
      if(qualifier&&!f||!f&&!second)return
      slot(second||subject,f||field,(!second||!f)?'shared':'explicit')
     }
     }
    }
   }else{
    const field=take('field')
    if(!field||!(en?take('reverse'):take('topic')))return
    const owner=take('owner');if(!owner)return
    slot(owner,field,'topic')
    if(relation()){
     const other=take('owner');if(!other)return
     slot(other,field,'shared')
    }
   }
   if(a.length||paired&&semantic.refs.length!==2||new Set(slots.map(z=>z.owner+'/'+z.field)).size!==slots.length)return
   semantic.act='read';semantic.relation=semantic.refs.length===2?'and':'single'
   return {semantic,slots}
  }
  const goals=[],predicates=[]
  function clause(){
   const size=a.length
   if(take('preface'))take('punct')
   const when=take('when')
   if(when&&!en&&['は','も'].includes(a[0]?.word))take('topic')
   take('self');take('adv');take('feel');take('adv');take('adv')
   let m=take('mood'),g=m?.meaning
   if(!m&&take('need')){m=take('rest');if(!m)return;g=m.word.includes('quiet')?'quiet':'rest'}
   if(!m&&take('stretch')){take('article');take('adv');if(!take('quality'))return;m=take('duration');if(!m)return;g='rest';semantic.time='recent'}
   if(!m&&(!en||take('together'))){m=take('invite');if(m)take('brief');g='chat'}
   if(!m||size===a.length)return
   take('when');take('end')
   goals.push(g);predicates.push(m.span);return true
  }
  if(!clause())return
  const joint=take('link','contrast')
  if(joint&&!clause())return
  if(a.length||q&&!goals.includes('chat'))return
  semantic.act='social';semantic.relation=joint?.role||'single'
  const goal=goals.includes('chat')?'chat':new Set(goals).size>1?'mixed':goals[0]
  return {semantic,slots:[],predicates,goal}
 }
 // Fixed symbolic codebook. No quantized value ever selects a person or authorizes an operation.
 const symbols=[...new Set(['user','read','social','positive','current','none','unchecked','single','and','link','contrast','unspecified','person','attribute','unknown',...concept.values(),...db.people.values(),...db.fields.values()])]
 const ids=new Map(symbols.map((s,i)=>[s,i]))
 function encode(v){
  if(Array.isArray(v))return v.map(encode)
  if(v&&typeof v==='object')return Object.fromEntries(Object.entries(v).map(([k,q])=>[k,encode(q)]))
  return typeof v==='string'&&ids.has(v)?ids.get(v):v
 }
 function decode(v){
  if(Array.isArray(v))return v.map(decode)
  if(v&&typeof v==='object')return Object.fromEntries(Object.entries(v).map(([k,q])=>[k,decode(q)]))
  return typeof v==='number'?symbols[v]:v
 }
 function key(f,level='adaptive'){const v=project(f,level);return JSON.stringify(level==='adaptive'?encode(v):v)}
 function replay(seq,raw){
  let cursor=0,restored=''
  const gap=s=>/^[\s、,]*$/.test(s.normalize('NFKC'))
  for(const atom of seq){
   const [i,j]=atom.span
   if(i<cursor||j<=i||j>raw.length||!gap(raw.slice(cursor,i)))return
   const piece=raw.slice(i,j)
   if(piece.normalize('NFKC').toLowerCase().replace(/’/g,"'")!==atom.word)return
   restored+=raw.slice(cursor,i)+piece;cursor=j
   if(!['punct','unknown'].includes(atom.role)&&terms.get(atom.role+'\0'+atom.word)?.meaning!==atom.meaning)return
  }
  return gap(raw.slice(cursor))?restored+raw.slice(cursor):undefined
 }
 function parse(t,raw,base,clock,start){
  const m={state:'unparsed',paths:0,accepted:0,distinct:0}
  const stop=state=>({stats:{...m,state}})
  if(!base.span||raw.length>156||/[「」『』“”"<>;:{}=]|(?<!落ち着か)ない|ずに|禁止|使わ|忘れ|削除|停止|^もし|ならば|承認|資料|保存|実行|記録|送信|昨日|以前|昔の|\b(?:not|no|never|unless|if|said|told|was|were|past|ago|previous|delete|remove|ignore|save|use again|stop|send|approve)\b|n't\b/.test(t.text))return stop('scope')
  const s=scan(t,raw)
  if(s.issue)return stop(s.issue)
  m.paths=s.paths.length
  if(!m.paths)return stop('coverage')
  const list=new Map()
  for(const seq of s.paths){
   if(clock()-start>=20)return stop('deadline')
   const f=accept(seq,t.en)
   if(!f)continue
   const reconstructed=replay(seq,raw)
   if(reconstructed!==raw)return stop('mismatch')
   const restored=seq.map(a=>{
    const word=reconstructed.slice(...a.span).normalize('NFKC').toLowerCase().replace(/’/g,"'")
    return ['punct','unknown'].includes(a.role)?{role:a.role,word,span:a.span}:{...terms.get(a.role+'\0'+word),span:a.span}
   })
   const check=accept(ID(restored),t.en)
   if(!check||JSON.stringify(check)!==JSON.stringify(f))return stop('mismatch')
   m.accepted++;list.set(key(f),f)
  }
  m.distinct=list.size
  if(list.size!==1)return stop(list.size?'conflict':'syntax')
  const f=list.values().next().value
  const {semantic,slots,predicates,goal}=f
  return {stats:{...m,state:'candidate',gaps:semantic.unknown.length},frame:{...base,time:semantic.time,intent:semantic.act,slots,predicates,goal,pattern:'grammar55',unresolved:semantic.unknown,semantic}}
 }
 return {parse,scan,accept,key,replay,project,encode,decode,symbols}
}
module.exports={create}
