import test, { type TestContext } from 'node:test'
import assert from 'node:assert/strict'
import { mkdir, mkdtemp, readdir, readFile, rm } from 'node:fs/promises'
import { randomUUID } from 'node:crypto'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { exampleStudy as studyBase, exampleDeck, exampleBrief } from '../src/example.ts'
const exampleStudy={...studyBase,analysis:{
 findings:[{kind:'statement',source:'R3',quote:'A compradora recebe.',claim:'A compradora recebe o arquivo.',scope:'Neste pedido.',implication:'Permitir encaminhamento.',check:'Conferir o destino.',pages:[1]}],
 comparison:[{criterion:'Ação',primary:'Pedir amostra.',alternative:'Pedir catálogo.'},{criterion:'Escopo',primary:'Uma peça.',alternative:'Uma linha.'}],
 gaps:['Sem busca externa.'],counterpoint:'A rede pode já ter um modelo definido.',creative:'Mostrar a peça.'
}}
import type { Project } from '../src/types.ts'

// Isolamento por arquivo do node --test. Nenhum caminho do perfil ou credencial real.
const root=await mkdtemp(join(tmpdir(),'prism-conexoes-'))
const home=process.env.SPECTRE_HOME=join(root,'projetos')
process.env.LOCALAPPDATA=join(root,'perfil')
await mkdir(process.env.LOCALAPPDATA)
await mkdir(home)
assert.equal((await import('../src/storage.ts')).home,home)
const { serve }=await import('../src/server.ts')
const { GEMINI_MODEL }=await import('../src/gemini.ts')
const localFetch=globalThis.fetch
const secret='ficticia-'+randomUUID()
const probe={op:'probe',source:'typed',provider:'gemini',secret,confirm:true}
const probeAnswer={text:'cerâmica'}
type Data=Record<string,unknown>
const id=({id,rev}:Project)=>({id,rev})
const automatic=(key:string,connection:string)=>({op:'accept',route:'gemini',confirm:true,key,connection})
test.after(async()=>{
  try{
    for(const f of await readdir(home,{recursive:true,withFileTypes:true})){
      if(!f.isFile())continue
      const data=await readFile(join(f.parentPath,f.name))
      assert(!data.includes(secret)&&!data.includes(Buffer.from(secret).toString('base64')),'Segredo encontrado em '+f.name)
    }
  }finally{await rm(root,{recursive:true,force:true,maxRetries:3})}
})

function fakeGemini(t:TestContext){
  const seen:{prompt:string,body:string,correctKey:boolean,url:string}[]=[]
  let handler: (signal:AbortSignal)=>Response|Promise<Response>
  const reply=(value:object)=>{handler=()=>Response.json({candidates:[{finishReason:'STOP',content:{parts:[{text:JSON.stringify(value)}]}}]})}
  reply(probeAnswer)
  // Nenhuma solicitação do núcleo pode sair da máquina, mesmo em caso de teste com falha.
  t.mock.method(globalThis,'fetch',async(input:string|URL|Request,options:RequestInit={})=>{
    const url=String(input)
    const body=String(options.body)
    const prompt=JSON.parse(body).contents[0].parts[0].text
    const correctKey=new Headers(options.headers).get('x-goog-api-key')===secret
    seen.push({prompt,body,correctKey,url})
    return handler(options.signal!)
  })
  t.after(()=>{
    for(const call of seen){
      assert.equal(call.url,'https://generativelanguage.googleapis.com/v1beta/models/'+GEMINI_MODEL+':generateContent')
      assert(call.correctKey&&!call.body.includes(secret))
    }
  })
  return {seen,reply,handle:(fn:typeof handler)=>{handler=fn}}
}

async function studio(t:TestContext){
  const {origin,server}=await serve()
  t.after(()=>{server.closeAllConnections();server.close()})
  const html=await (await localFetch(origin)).text()
  const session=html.match(/name="prism" content="([^"]+)"/)![1]
  async function post(body:Data,code=200,sessionKey=session,signal?:AbortSignal){
    const response=await localFetch(origin+'/api',{method:'POST',signal,
      headers:{'Content-Type':'application/json','X-Prism':sessionKey,origin},body:JSON.stringify(body)})
    const text=await response.text()
    assert(!text.includes(secret),'O servidor não pode devolver a chave ao navegador.')
    const value=JSON.parse(text)
    assert.equal(response.status,code,String(body.op)+' · '+(value.error||''))
    return value
  }
  const project=async(d:Data):Promise<Project>=>(await post(d)).project
  async function prepare(name:string){
    const fresh=await project({op:'new'})
    const brief=structuredClone(exampleBrief)
    brief.name=name
    brief.answers[0]='Exercício sintético de '+name
    brief.sources.push({name:'local-privado.md',text:'NuncaEnviarEsteRegistro',share:false,publish:false})
    const plan=await project({...id(fresh),op:'brief',to:'study',brief})
    return project({...id(plan),op:'research',kind:'select',mode:'limited'})
  }
  const stream=(body:Data,signal?:AbortSignal)=>localFetch(origin+'/api',{method:'POST',signal,
    headers:{'Content-Type':'application/json','X-Prism':session,origin,Accept:'application/x-ndjson'},body:JSON.stringify(body)})
  return {session,post,project,prepare,stream}
}

test('andamento chega antes da resposta, sem novo envio, dados privados ou perda do erro', {timeout:10000},async t=>{
  const model=fakeGemini(t),a=await studio(t)
  const p=await a.prepare('Espera-controlada')
  const {token}=await a.post(probe)
  const job=await a.post({op:'prompt',...id(p)})
  const req={...id(p),...automatic(job.key,token)}
  const rejected=await a.stream({...req,confirm:false})
  const denied=(await rejected.text()).trim().split('\n').map(line=>JSON.parse(line))
  assert.deepEqual(denied.slice(0,-1),[{phase:'preparing'}])
  assert.match(denied.at(-1).error,/autorize/)
  assert.equal(model.seen.length,1)

  let finish!:(value:Response)=>void
  const pending=new Promise<Response>(resolve=>{finish=resolve})
  model.handle(()=>pending)
  const response=await a.stream(req)
  assert.match(response.headers.get('content-type')!,/^application\/x-ndjson/)
  const reader=response.body!.getReader()
  const decoder=new TextDecoder()
  let data='',answered=false
  while(true){
    const {done,value}=await reader.read()
    if(done)break
    data+=decoder.decode(value,{stream:true})
    if(!answered&&data.includes('"provider"')){
      answered=true
      finish(Response.json({candidates:[{finishReason:'STOP',content:{parts:[{text:JSON.stringify(exampleStudy)}]}}]}))
    }
  }
  assert(!data.includes(secret))
  const lines=data.trim().split('\n').map(line=>JSON.parse(line))
  assert.deepEqual(lines.slice(0,-1),['preparing','provider','receiving','checking','saving'].map(phase=>({phase})))
  assert.equal(lines.at(-1).result.project.step,'strategy')
  assert.equal(model.seen.length,2)
})

test('conexão exige autorização e o teste sintético nunca usa os materiais do projeto',async t=>{
  const model=fakeGemini(t),app=await studio(t)
  const p=await app.prepare('Cliente-Ficticio-804')
  const initial=await app.post({op:'account'})
  assert(!initial.active&&!initial.stored&&!initial.token)
  await app.post(probe,403,'sessao-invalida')
  await app.post({...probe,confirm:false},400)
  await app.post({...probe,secret:'in válida'},400)
  assert.equal(model.seen.length,0)
  model.reply({text:'cerâmica',outro:'campo inesperado'})
  await app.post(probe,400)
  assert.equal((await app.post({op:'account'})).active,false)
  model.reply(probeAnswer)
  const result=await app.post({...probe,...id(p),brief:p.brief,prompt:'Conteúdo extra'})
  assert(result.active&&result.token&&!result.stored&&!result.persistent)
  assert.equal(model.seen.length,2)
  assert.equal(model.seen[0].body,model.seen[1].body)
  assert.match(model.seen[1].prompt,/cerâmica/)
  assert.doesNotMatch(model.seen[1].body,/Cliente-Ficticio|NuncaEnviar|Conteúdo extra|local-privado/)
  assert.equal((await app.post({op:'budget',...id(p)})).used,0)
  await app.post(probe,400)
  assert.equal(model.seen.length,2)
})

test('troca de projeto, consentimento, esquecimento, token anterior e reinicialização',async t=>{
  const model=fakeGemini(t),a=await studio(t)
  const p=await a.prepare('Projeto-A-113'),q=await a.prepare('Projeto-B-271')
  const one=await a.post({op:'prompt',...id(p)})
  const two=await a.post({op:'prompt',...id(q)})
  const old=await a.post(probe)
  const stale={...id(q),...automatic(two.key,old.token)}
  await a.post({...stale,confirm:false},400)
  await a.post({...stale,key:one.key},400)
  const cleared=await a.post({op:'forget'})
  assert(!cleared.token&&!cleared.active&&!cleared.stored)
  await a.post(stale,400)
  const now=await a.post(probe)
  assert.notEqual(old.token,now.token)
  await a.post(stale,400)
  assert.equal((await a.post({op:'budget',...id(q)})).used,0)
  assert.equal(model.seen.length,2)
  model.reply(exampleStudy)
  const approved=await a.project({...stale,connection:now.token})
  assert.equal(approved.studyVia,'gemini')
  assert.equal(approved.step,'strategy')
  assert.equal(model.seen[2].prompt,two.prompt)
  assert.match(model.seen[2].body,/Projeto-B-271/)
  assert.doesNotMatch(model.seen[2].body,/Projeto-A-113|NuncaEnviar|local-privado/)
  assert.equal((await a.post({op:'budget',...id(p)})).used,0)
  await a.post({op:'shutdown'})
  const b=await studio(t)
  await b.post({op:'account'},403,a.session)
  const disconnected=await b.post({op:'account'})
  assert(!disconnected.active&&!disconnected.token&&!disconnected.stored)
  await b.post({...id(p),...automatic(one.key,now.token)},400)
  assert.equal((await b.post({op:'budget',...id(approved)})).used,1)
  assert.equal(model.seen.length,3)
})

test('teto em dólares e limite de tentativas sobrevivem à falha e o chat segue disponível',async t=>{
  const model=fakeGemini(t),a=await studio(t)
  const p=await a.prepare('Teto-de-teste')
  const {token}=await a.post(probe)
  const job=await a.post({op:'prompt',...id(p)})
  assert(job.quote.usd>0&&job.quote.inputTokens>0&&job.quote.maxOutputTokens>0)
  const set={op:'setBudget',...id(p),limit:1,cap:0}
  for(const invalid of [{limit:-1},{limit:51},{limit:1.2},{cap:-1},{cap:501}]){
    await a.post({...set,...invalid},400)
  }
  const req={...id(p),...automatic(job.key,token)}
  await a.post(set)
  await a.post(req,400)
  assert.equal(model.seen.length,1)
  assert.equal((await a.post({op:'budget',...id(p)})).used,0)
  await a.post({...set,cap:1})
  model.handle(()=>new Response('provider-error-'+secret,{status:429}))
  const failed=await a.post(req,400)
  assert.match(failed.error,/cota|limite/)
  const charged=await a.post({op:'budget',...id(p)})
  assert.equal(charged.used,1)
  assert(charged.estimated>=job.quote.usd)
  assert.deepEqual(await a.post({...set,cap:1,used:0,estimated:0}),charged)
  const blocked=await a.post(req,400)
  assert.match(blocked.error,/limite.*chat/)
  assert.deepEqual(await a.project({op:'load',id:p.id}),p)
  assert.equal(model.seen.length,2)
  const resumed=await a.project({...id(p),op:'accept',key:job.key,route:'manual',text:JSON.stringify(exampleStudy)})
  assert.equal(resumed.step,'strategy')
  assert.equal(resumed.studyVia,'manual')
  assert.deepEqual(await a.post({op:'budget',...id(resumed)}),charged)
  assert.equal(model.seen.length,2)
})

for(const stream of [false,true])test('interrupção cancela o envio sem repetir a tarefa nem perder o briefing'+(stream?' · com andamento':''),{timeout:10000},async t=>{
  const model=fakeGemini(t),a=await studio(t)
  const p=await a.prepare('Cancelamento-76')
  const {token}=await a.post(probe)
  const job=await a.post({op:'prompt',...id(p)})
  const req={...id(p),...automatic(job.key,token)}
  const controller=new AbortController()
  let started!:()=>void,stopped!:()=>void
  const running=new Promise<void>(r=>{started=r}), ended=new Promise<void>(r=>{stopped=r})
  model.handle(signal=>new Promise<Response>((_,reject)=>{
    signal.addEventListener('abort',()=>{stopped();reject(signal.reason)},{once:true})
    started()
  }))
  const pending=stream?a.stream(req,controller.signal).then(r=>r.text()):a.post(req,200,a.session,controller.signal)
  await running
  await a.post(req,400)
  controller.abort()
  await assert.rejects(pending,{name:'AbortError'})
  await ended
  assert.equal((await a.post({op:'budget',...id(p)})).used,1)
  assert.equal(model.seen.length,2)
  assert.deepEqual(await a.project({op:'load',id:p.id}),p)
})

test('estudo, criação e revisão aprovados usam o mesmo conector com três autorizações',async t=>{
  const model=fakeGemini(t),a=await studio(t)
  const {token}=await a.post(probe)
  let p=await a.prepare('Teste-completo')
  const first=await a.post({op:'prompt',...id(p)})
  model.reply(exampleStudy)
  p=await a.project({...id(p),...automatic(first.key,token)})
  p=await a.project({...id(p),op:'strategy',story:p.study!.story})
  p=await a.project({...id(p),op:'art',art:p.study!.art,refinement:''})
  const second=await a.post({op:'prompt',...id(p)})
  model.reply({...exampleDeck,pages:exampleDeck.pages.map((page,i)=>({...page,id:p.narrative![i].id}))})
  p=await a.project({...id(p),...automatic(second.key,token)})
  assert.equal(p.deckVia,'gemini')
  const notes={all:'',brand:'',pages:p.deck!.pages.map(pg=>({label:'',title:'',body:'',points:pg.points.map(()=> '')}))}
  notes.pages[0].title='Convidar para testar a louça'
  p=await a.project({...id(p),op:'notes',notes})
  const third=await a.post({op:'revisionPrompt',...id(p)})
  assert.equal(third.budget.used,2)
  const edit={...id(p),...automatic(third.key,token),op:'propose'}
  const change=structuredClone(exampleDeck)
  change.pages[0].title='Vamos testar a louça em uma receita?'
  model.reply(change)
  await a.post({...edit,confirm:false},400)
  p=await a.project(edit)
  assert.equal(p.proposed?.via,'gemini')
  assert.equal(p.deck!.pages[0].title,exampleDeck.pages[0].title)
  p=await a.project({...id(p),op:'apply'})
  assert.equal(p.deck!.pages[0].title,change.pages[0].title)
  assert.equal((await a.post({op:'budget',...id(p)})).used,3)
  assert.deepEqual(model.seen.slice(1).map(v=>v.prompt),[first.prompt,second.prompt,third.prompt])
})

test('perfil isolado restaura a chave do cofre somente com confirmação e permite esquecê-la',{skip:process.platform!=='win32'},async t=>{
  const model=fakeGemini(t),a=await studio(t)
  const account=await a.post({op:'account'})
  if(!account.vault){t.skip('DPAPI indisponível para este perfil');return}
  assert(!account.stored)
  const details={...probe,remember:true}
  model.reply({text:'resposta incorreta'})
  await a.post(details,400)
  assert.equal((await a.post({op:'account'})).stored,false)
  model.reply(probeAnswer)
  const saved=await a.post(details)
  assert(saved.active&&saved.persistent&&saved.stored)
  await a.post({op:'shutdown'})
  const b=await studio(t)
  const disconnected=await b.post({op:'account'})
  assert(!disconnected.active&&!disconnected.token&&disconnected.stored)
  const use={op:'probe',provider:'gemini',source:'stored'}
  await b.post(use,400)
  await b.post(probe,400)
  assert.equal(model.seen.length,2)
  const restored=await b.post({...use,confirm:true})
  assert(restored.token!==saved.token&&restored.active&&restored.persistent)
  const cleared=await b.post({op:'forget'})
  assert(!cleared.active&&!cleared.token&&!cleared.stored)
  await b.post({...use,confirm:true},400)
  assert.equal(model.seen.length,3)
})

test('as quatro APIs mantêm chaves separadas e o orçamento acompanha a troca na revisão',async t=>{
  const a=await studio(t)
  const requests:string[]=[]
  const hosts:Record<string,string>={
    openai:'api.openai.com',anthropic:'api.anthropic.com',xai:'api.grok.com',gemini:'generativelanguage.googleapis.com',
  }
  const tokens:Record<string,string>={}
  const ids=Object.keys(hosts)
  let value:object=probeAnswer
  t.mock.method(globalThis,'fetch',async(input:string,options:RequestInit)=>{
    const host=new URL(input).hostname
    const provider=ids.find(k=>hosts[k]===host)!
    const headers=new Headers(options.headers)
    const key=(headers.get('authorization')||'').replace('Bearer ','')||headers.get('x-api-key')||headers.get('x-goog-api-key')
    assert.equal(key,secret+provider)
    assert(!String(options.body).includes(secret))
    requests.push(provider)
    const text=JSON.stringify(value)
    if(provider==='gemini')return Response.json({candidates:[{finishReason:'STOP',content:{parts:[{text}]}}]})
    if(provider==='anthropic')return Response.json({type:'message',role:'assistant',stop_reason:'end_turn',content:[{type:'text',text}]})
    return Response.json({status:'completed',output:[{type:'message',role:'assistant',content:[{type:'output_text',text}]}]})
  })
  for(const op of ['account','forget','detect','probe'])await a.post({...probe,op,provider:'constructor'},400)
  await a.post({...probe,secret:'sk-ant-test-wrong-vendor'},400)
  await a.post({...probe,provider:'openai',secret:'xai-synthetic'},400)
  assert.equal(requests.length,0)
  for(const provider of ids){
    const response=await a.stream({...probe,provider,secret:secret+provider})
    const data=await response.text()
    assert(!data.includes(secret))
    const events=data.trim().split('\n').map(line=>JSON.parse(line))
    assert.deepEqual(events.slice(0,-1),['preparing','provider','receiving','checking'].map(phase=>({phase})))
    const status=events.at(-1).result
    assert.equal(status.provider,provider)
    assert(status.active&&status.test.usd>0)
    tokens[provider]=status.token
  }
  assert.equal(new Set(Object.values(tokens)).size,4)
  let p=await a.prepare('Projeto com quatro chaves')
  const first=await a.post({op:'prompt',...id(p)})
  for(const k of ids)assert(first.quotes[k].usd>0)
  const call=(k:string,provider:string)=>({...id(p),...automatic(k,tokens[provider]),route:provider})
  await a.post({...call(first.key,'anthropic'),connection:tokens.openai},400)
  await a.post({...call(first.key,'anthropic'),confirm:false},400)
  assert.equal(requests.length,4)
  value=exampleStudy
  p=await a.project(call(first.key,'anthropic'))
  assert.equal(p.studyVia,'anthropic')
  assert.equal(p.chat,'claude')
  p=await a.project({...id(p),op:'strategy',story:p.study!.story})
  p=await a.project({...id(p),op:'art',art:p.study!.art,refinement:''})
  const second=await a.post({op:'prompt',...id(p)})
  value={...exampleDeck,pages:exampleDeck.pages.map((page,i)=>({...page,id:p.narrative![i].id}))}
  p=await a.project(call(second.key,'openai'))
  assert.equal(p.deckVia,'openai')
  assert.equal(p.chat,'chatgpt')
  const notes={all:'Reveja a abertura',brand:'',pages:p.deck!.pages.map(pg=>({label:'',title:'',body:'',points:pg.points.map(()=> '')}))}
  p=await a.project({...id(p),op:'notes',notes})
  const third=await a.post({op:'revisionPrompt',...id(p)})
  const change=structuredClone(exampleDeck)
  change.pages[0].title='Vamos testar a louça em uma receita?'
  value=change
  const edit={...call(third.key,'xai'),op:'propose'}
  await a.post({...id(p),op:'setBudget',limit:6,cap:third.budget.estimated})
  await a.post(edit,400)
  await a.post({...id(p),op:'setBudget',limit:6,cap:null})
  p=await a.project(edit)
  assert.equal(p.proposed?.via,'xai')
  assert.equal(p.chat,'grok')
  const b=await a.post({op:'budget',...id(p)})
  assert.equal(b.used,3)
  assert(b.estimated>=first.quotes.anthropic.usd+second.quotes.openai.usd+third.quotes.xai.usd-1e-9)
  await a.post({op:'forget',provider:'anthropic'})
  for(const provider of ids){
    const state=await a.post({op:'account',provider})
    assert.equal(state.token,provider==='anthropic'?'':tokens[provider])
  }
  assert.deepEqual(requests,[...ids,'anthropic','openai','xai'])
})
test('preferência de terminal e chat correspondente sobrevivem ao recarregamento',async t=>{
  const a=await studio(t)
  const fresh=await a.project({op:'new'})
  assert.equal(fresh.preferred,'codex')
  const fromClaude=await a.project({op:'new',chat:'claude'})
  assert.equal(fromClaude.preferred,'claude-code')
  const withChoice=await a.project({op:'new',provider:'manual',chat:'claude'})
  assert.equal(withChoice.preferred,'manual')
  for(const [provider,chat] of [['codex','chatgpt'],['claude-code','claude'],['grok-build','grok'],['antigravity','gemini']]){
    const p=await a.project({op:'new',provider})
    assert.equal(p.preferred,provider)
    assert.equal((await a.project({op:'load',id:p.id})).chat,chat)
    const next=await a.project({op:'prefer',...id(p),provider:'manual'})
    assert.equal(next.chat,chat)
    await a.post({op:'prefer',...id(next),provider:'unknown'},400)
  }
})
