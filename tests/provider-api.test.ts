import test from 'node:test'
import assert from 'node:assert/strict'
import {API_MODELS,estimateApi,runApi,keyOwner,type ExtraApi} from '../src/provider-api.ts'
import {exampleBrief,exampleDeck,exampleStudy} from '../src/example.ts'
import {parseDeck,parseStudy,task} from '../src/tasks.ts'
import {parseRevision,revisionTask} from '../src/revisions.ts'

const key = 'segredo-ficticio'
const prompt = 'Retorne exatamente a palavra “cerâmica” no campo text.'
const schema = {type:'object',properties:{text:{type:'string'}},required:['text'],additionalProperties:false}
const input = {brief:exampleBrief,study:exampleStudy,art:exampleStudy.art}
const notes = {
  brand:'',all:'',pages:exampleDeck.pages.map((p,i)=>({
    title:i===0?'Abra com uma pergunta':'',label:'',body:'',points:p.points.map(()=>''),
  })),
}
const edited = {...exampleDeck,pages:exampleDeck.pages.map((p,i)=>i===0?{...p,title:'Que peça testar?'}:p)}
const matrix = [
  {id:'openai',url:'https://api.openai.com/v1/responses',inputRate:.75,outputRate:4.5,probe:256},
  {id:'anthropic',url:'https://api.anthropic.com/v1/messages',inputRate:2,outputRate:10,probe:1024},
  {id:'xai',url:'https://api.grok.com/v1/responses',inputRate:1.25,outputRate:2.5,probe:256},
] as const

function answer(id: ExtraApi, text:string) {
  return id === 'anthropic'
    ? {type:'message',role:'assistant',stop_reason:'end_turn',content:[
        {type:'thinking',thinking:'privado'},{type:'text',text},
      ]}
    : {status:'completed',output:[
        {type:'reasoning',summary:[]},
        {type:'message',role:'assistant',status:'completed',content:[{type:'output_text',text}]},
      ]}
}

for (const {id,url,inputRate,outputRate,probe} of matrix) {
  test(id+' · usa o destino correto em teste, estudo, criação e revisão com preço local',async t=>{
    const jobs = [{prompt,schema},task('study',input),task('deck',input),revisionTask(input,exampleDeck,notes)]
    const results = [{text:'cerâmica'},exampleStudy,exampleDeck,edited]
    const calls: {endpoint:string,params:RequestInit}[] = []
    t.mock.method(globalThis,'fetch',async (endpoint:string,params:RequestInit)=>{
      calls.push({endpoint,params})
      return Response.json(answer(id,JSON.stringify(results[calls.length-1])))
    })
    for (const [index,job] of jobs.entries()) {
      const q = estimateApi(id,job.prompt,job.schema)
      assert.equal(calls.length,index)
      assert.equal(q.inputTokens,Math.ceil(Buffer.byteLength(job.prompt+JSON.stringify(job.schema))/3))
      assert.equal(q.maxOutputTokens,index===0?probe:8192)
      assert.equal(q.usd,(inputRate*q.inputTokens+outputRate*q.maxOutputTokens)/1e6)
      const raw = await runApi(id,key,job.prompt,job.schema)
      if (index===0) assert.deepEqual(JSON.parse(raw),results[0])
      if (index===1) assert.deepEqual(parseStudy(raw),exampleStudy)
      if (index===2) assert.deepEqual(parseDeck(raw),exampleDeck)
      if (index===3) assert.deepEqual(parseRevision(raw,exampleDeck,notes),edited)
      assert.equal(calls.length,index+1)
      const {endpoint,params} = calls[index]
      assert.equal(endpoint,url)
      assert.equal(params.method,'POST')
      assert.equal(params.credentials,'omit')
      assert.equal(params.redirect,'error')
      assert.ok(params.signal instanceof AbortSignal)
      assert.doesNotMatch(String(params.body),/segredo-ficticio|nota-comercial\.md|Sua amostra chega em dois dias/)
      const body = JSON.parse(String(params.body))
      assert.equal(body.model,API_MODELS[id])
      assert.equal(body.tools,undefined)
      const headers = new Headers(params.headers)
      assert.equal(headers.get('content-type'),'application/json')
      assert.equal(headers.get('authorization'),'Bearer '+key)
      assert.equal(headers.has('x-api-key'),false)
      assert.equal(headers.has('x-goog-api-key'),false)
      if (id==='anthropic') {
        assert.equal(headers.get('anthropic-version'),'2026-10-21')
        assert.equal(headers.has('anthropic-workspace-id'),false)
        assert.equal(body.output_config.effort,index===0?'low':'medium')
        assert.equal(body.temperature,undefined)
        assert.equal(body.top_p,undefined)
        assert.equal(body.top_k,undefined)
        assert.equal(body.max_tokens,q.maxOutputTokens)
        assert.deepEqual(body.messages,[{role:'user',content:job.prompt}])
        assert.deepEqual(body.output_config.format,{type:'json_schema',schema:job.schema})
      } else {
        assert.equal(headers.has('anthropic-version'),false)
        assert.equal(body.input,job.prompt)
        assert.equal(body.store,false)
        assert.equal(body.reasoning.effort,'none')
        assert.equal(body.max_output_tokens,q.maxOutputTokens)
        assert.equal(body.text.format.type,'json_schema')
        assert.deepEqual(body.text.format.schema,job.schema)
        assert.equal(body.text.format.strict,id==='openai'?true:undefined)
      }
    }
  })
}

test('as APIs recusam segredo no corpo, chave incompatível, excesso, provedor inválido e cancelamento antes do envio',async t=>{
  const send = t.mock.method(globalThis,'fetch',async()=>{throw Error('envio indevido')})
  for (const {id} of matrix) {
    for (const invalid of ['','1234',key+'\n','x'.repeat(513),'AIza-ficticia','AQ.ficticia',id==='anthropic'?'sk-proj-ficticio':'sk-ant-ficticio'])
      await assert.rejects(runApi(id,invalid,prompt,schema),/chave/)
    await assert.rejects(runApi(id,key,prompt+key,schema),/retire/)
    await assert.rejects(runApi(id,key,prompt,{...schema,description:key}),/retire/)
    await assert.rejects(runApi(id,key,'á'.repeat(300_000),schema),/volume/)
    await assert.rejects(runApi(id,key,prompt,schema,AbortSignal.abort()),/interrompida/)
  }
  await assert.rejects(runApi('constructor' as ExtraApi,key,prompt,schema),/API/)
  assert.equal(send.mock.callCount(),0)
})

test('o prefixo de uma chave identifica trocas de provedor antes de qualquer envio',async t=>{
  const send=t.mock.method(globalThis,'fetch',async()=>{throw Error('envio indevido')})
  const keys={openai:['sk-proj-fake','sk-test-only'],anthropic:['sk-ant-fake'],xai:['xai-test-only'],gemini:['AIza-test-only','AQ.test-only']}
  for(const [owner,examples] of Object.entries(keys))for(const value of examples){
    assert.equal(keyOwner(value),owner)
    for(const {id} of matrix)if(id!==owner)await assert.rejects(runApi(id,value,prompt,schema),/chave/)
  }
  assert.equal(send.mock.callCount(),0)
})

test('a estimativa local do Grok muda de faixa no limiar documentado, sem enviar texto',()=>{
  for(const n of [199_999,200_000,200_001]){
    const prompt='x'.repeat(n*3-Buffer.byteLength(JSON.stringify(schema)))
    const quote=estimateApi('xai',prompt,schema)
    assert.equal(quote.inputTokens,n)
    assert.equal(quote.usd,(n>=200_000?2:1)*(n*1.25+256*2.5)/1e6)
  }
})

test('falhas não repetem chamadas nem expõem chave, diagnóstico ou pedido na mensagem',async t=>{
  const cases:[number,string,RegExp][]=[
    [401,'',/chave/],[403,'',/permissões/],[400,'',/estruturada/],[404,'',/modelo/],
    [429,'insufficient_quota',/saldo/],[402,'',/saldo/],[429,'',/cota/],
    [503,'',/indisponível/],[504,'',/rede/],[413,'',/volume/],
    [429,'project_spend_limit_exceeded',/gastos/],[429,'credit_balance_exhausted',/saldo/],
    [429,'slow_down',/frequência/],[500,'timeout_error',/rede/],[529,'overloaded_error',/sobrecarregada/],
  ]
  let status = 0, description = '', count = 0
  const send = t.mock.method(globalThis,'fetch',async()=>Response.json(
    {error:{message:description+' DEBUG '+prompt+' '+key}},{status}))
  for (const {id} of matrix) {
    for (const [code,label,expected] of cases) {
      status = code
      description = label
      await assert.rejects(runApi(id,key,prompt,schema),(err:Error)=>{
        assert.match(err.message,expected)
        assert.doesNotMatch(err.message,/DEBUG|cerâmica|segredo-ficticio/)
        return true
      })
      assert.equal(send.mock.callCount(),++count)
    }
  }
})

test('rejeita recusas, truncamentos, ferramentas, JSON inválido, credenciais e resposta excessiva',async t=>{
  const providerCases: [ExtraApi,object,RegExp][] = [
    ['openai',{status:'incomplete'},/incompleta/],
    ['openai',{status:'failed',error:{code:'project_spend_limit_exceeded'}},/gastos/],
    ['openai',{status:'completed',incomplete_details:{reason:'max_output_tokens'}},/incompleta/],
    ['xai',{status:'cancelled'},/interrompida/],
    ['xai',{status:'completed',output:[{status:'incomplete',type:'message'}]},/incompleta/],
    ['openai',{status:'incomplete',incomplete_details:{reason:'content_filter'}},/recusou/],
    ['xai',{status:'completed',output:[{type:'message',role:'assistant',content:[{type:'refusal'}]}]},/recusou/],
    ['openai',{status:'completed',output:[{type:'function_call'}]},/formato/],
    ['anthropic',{stop_reason:'max_tokens'},/incompleta/],
    ['anthropic',{stop_reason:'refusal'},/recusou/],
    ['anthropic',{stop_reason:'model_context_window_exceeded'},/incompleta/],
    ['anthropic',{stop_reason:'end_turn',role:'assistant',type:'message',content:[{type:'tool_use'}]},/formato/],
  ]
  let reply: Response
  t.mock.method(globalThis,'fetch',async()=>reply)
  for (const [id,envelope,message] of providerCases) {
    reply = Response.json(envelope)
    await assert.rejects(runApi(id,key,prompt,schema),message)
  }
  for (const {id} of matrix) {
    for (const invalid of ['[]','{"text":','{"text":"'+key+'"}','{"text":"\\u0073egredo-ficticio"}','x'.repeat(100_001)]) {
      reply = Response.json(answer(id,invalid))
      await assert.rejects(runApi(id,key,prompt,schema),/formato/)
    }
    reply = new Response('x'.repeat(1_000_001))
    await assert.rejects(runApi(id,key,prompt,schema),/rede/)
  }
})

test('uma chave do Claude vinculada à organização leva a uma orientação específica, sem repetir a chamada',async t=>{
  const send=t.mock.method(globalThis,'fetch',async()=>Response.json(
    {error:{message:'Required anthropic-workspace-id '+key}},{status:400}))
  await assert.rejects(runApi('anthropic',key,prompt,schema),/único espaço de trabalho/)
  assert.equal(send.mock.callCount(),1)
})

test('cancelamento em curso e indisponibilidade descartarão qualquer conteúdo da resposta',async t=>{
  const controller = new AbortController()
  let stop = false
  const send = t.mock.method(globalThis,'fetch',async()=>{
    if (!stop) throw Error(key)
    controller.abort()
    return Response.json(answer('xai','{"text":"cerâmica"}'))
  })
  await assert.rejects(runApi('openai',key,prompt,schema),/rede/)
  stop = true
  await assert.rejects(runApi('xai',key,prompt,schema,controller.signal),/interrompida/)
  assert.equal(send.mock.callCount(),2)
})
