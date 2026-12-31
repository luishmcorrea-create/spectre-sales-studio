import test from 'node:test'
import assert from 'node:assert/strict'
import { GEMINI_MODEL, estimateGemini, runGemini } from '../src/gemini.ts'
import { exampleBrief, exampleDeck, exampleStudy } from '../src/example.ts'
import { parseDeck, parseStudy, task } from '../src/tasks.ts'
import { parseRevision, revisionTask } from '../src/revisions.ts'

const fakeKey = 'fixture-local-para-testes'
const prompt = 'Retorne exatamente a palavra “cerâmica” no campo text.'
const schema = {type:'object',properties:{text:{type:'string'}},required:['text'],additionalProperties:false}
const input = {brief:exampleBrief,study:exampleStudy,art:exampleStudy.art}
const notes = {
  brand:'',all:'',pages:exampleDeck.pages.map((p,i)=>({
    title:i===0?'Abra com uma pergunta':'',label:'',body:'',points:p.points.map(()=>''),
  })),
}
const revise = {...exampleDeck, pages:exampleDeck.pages.map((p,i)=>i===0?{...p,title:'Que peça testar?'}:p)}
const success = (text:string,finishReason='STOP') => Response.json({candidates:[
  {finishReason,content:{parts:[{text:'ignorar',thought:true},{text:text.slice(0,5)},{text:text.slice(5)}]}},
]})

test('Gemini usa uma chamada com chave no cabeçalho e os mesmos contratos de teste, estudo, criação e revisão',async t=>{
  const jobs = [
    {prompt,schema},task('study', input),task('deck',input),revisionTask(input,exampleDeck,notes),
  ]
  const outputs = [{text:'cerâmica'},exampleStudy,exampleDeck,revise]
  const calls: {url:string,options:RequestInit}[] = []
  t.mock.method(globalThis,'fetch', async (url:string,options:RequestInit)=>{
    calls.push({url,options})
    return success(JSON.stringify(outputs[calls.length-1]))
  })
  for (const [i,job] of jobs.entries()) {
    const estimate = estimateGemini(job.prompt,job.schema)
    assert.equal(calls.length,i)
    const raw = await runGemini(fakeKey,job.prompt,job.schema)
    if (i===0) assert.deepEqual(JSON.parse(raw),outputs[i])
    if (i===1) assert.deepEqual(parseStudy(raw),exampleStudy)
    if (i===2) assert.deepEqual(parseDeck(raw),exampleDeck)
    if (i===3) assert.deepEqual(parseRevision(raw,exampleDeck,notes),revise)
    const {url,options} = calls[i]
    assert.equal(url,'https://generativelanguage.googleapis.com/v1beta/models/'+GEMINI_MODEL+':generateContent')
    assert.equal(options.method,'POST')
    assert.equal(options.redirect,'error')
    assert.equal(options.credentials,'omit')
    assert.equal(new Headers(options.headers).get('x-goog-api-key'),fakeKey)
    assert.ok(options.signal instanceof AbortSignal)
    const data = JSON.parse(String(options.body))
    assert.deepEqual(data.contents,[{role:'user',parts:[{text:job.prompt}]}])
    assert.equal(data.generationConfig.responseMimeType,'application/json')
    assert.deepEqual(data.generationConfig.responseJsonSchema,job.schema)
    assert.equal(data.generationConfig.candidateCount,1)
    assert.equal(data.generationConfig.thinkingConfig.thinkingLevel,'MINIMAL')
    assert.equal(data.generationConfig.maxOutputTokens,estimate.maxOutputTokens)
    assert.equal(estimate.maxOutputTokens,i===0?256:8192)
    assert.equal(estimate.inputTokens,Math.ceil(Buffer.byteLength(job.prompt+JSON.stringify(job.schema))/3))
    assert.equal(estimate.usd,(estimate.inputTokens*.30+estimate.maxOutputTokens*2.50)/1e6)
    assert.equal(data.tools,undefined)
    assert.doesNotMatch(String(options.body),/fixture-local-para-testes|nota-comercial\.md|Sua amostra chega em dois dias/)
  }
  assert.equal(calls.length,4)
})

test('Gemini rejeita chave indevida, segredo no corpo, excesso de volume e cancelamento antes do envio',async t=>{
  const send = t.mock.method(globalThis,'fetch',async()=>{throw Error('envio proibido')})
  for (const key of ['', '1234', 'chave errada', fakeKey+'\n', 'x'.repeat(513),'sk-ant-fake','sk-proj-fake','sk-test-only','xai-test-only'])
    await assert.rejects(runGemini(key,prompt,schema),/chave/)
  await assert.rejects(runGemini(fakeKey,prompt+fakeKey,schema),/retire/)
  await assert.rejects(runGemini(fakeKey,prompt,{...schema,description:fakeKey}),/retire/)
  await assert.rejects(runGemini(fakeKey,'á'.repeat(300_000),schema),/volume/)
  await assert.rejects(runGemini(fakeKey,prompt,schema,AbortSignal.abort()),/interrompida/)
  assert.equal(send.mock.callCount(),0)
})

test('erros do Gemini distinguem causa sem repetir a chamada nem expor chave, diagnóstico ou prompt',async t=>{
  const cases:[number,string,RegExp][] = [
    [400,'API_KEY_INVALID',/chave/],[401,'',/chave/],[403,'',/permissões/],[400,'',/estruturada/],
    [404,'',/modelo/],[403,'BILLING_DISABLED',/faturamento/],[402,'',/saldo/],
    [429,'',/cota/],[503,'',/indisponível/],[504,'',/rede/],[413,'',/volume/],
    [403,'API_KEY_SERVICE_BLOCKED',/restrições/],[403,'API_KEY_HTTP_REFERRER_BLOCKED',/restrições/],
    [400,'UNAUTHENTICATED',/chave/],[500,'DEADLINE_EXCEEDED',/rede/],
  ]
  let i = 0
  const send = t.mock.method(globalThis,'fetch',async()=>{
    const [status,label] = cases[i]
    return Response.json({error:{message:fakeKey+' '+prompt+' '+label+' DEBUG'}},{status})
  })
  for (const [, , msg] of cases) {
    await assert.rejects(runGemini(fakeKey,prompt,schema),(e:Error)=>{
      assert.match(e.message,msg)
      assert.doesNotMatch(e.message,/DEBUG|fixture-local-para-testes|cerâmica/)
      return true
    })
    assert.equal(send.mock.callCount(),++i)
  }
})

test('Gemini nunca entrega respostas bloqueadas, incompletas, de ferramenta ou com credencial',async t=>{
  const cases:[Response,RegExp][] = [
    [success('{}','MAX_TOKENS'),/limite/],[success('{}','SAFETY'),/bloqueou/],
    [success('{}','LANGUAGE'),/idioma/],[success('{}','CONTINUATION'),/limite/],
    [Response.json({error:{status:'RESOURCE_EXHAUSTED'}}),/cota/],
    [Response.json({promptFeedback:{blockReason:'BLOCKLIST'}}),/bloqueou/],
    [Response.json({candidates:[{finishReason:'STOP',content:{parts:[{text:'{}',functionCall:{}}]}}]}),/formato/],
    [Response.json({candidates:[{finishReason:'STOP',content:{role:'user',parts:[{text:'{}'}]}}]}),/formato/],
    [new Response('x'.repeat(1_000_001)),/rede/],
    [success('{"text":"'+fakeKey+'"}'),/formato/],
    [success('{"text":"'+fakeKey.replace('f','\\u0066')+'"}'),/formato/],
    [success('{"text":'),/formato/],[success('[]'),/formato/],[success('{}','OTHER'),/formato/],
    [new Response('sem JSON'),/formato/],[success('x'.repeat(100001)),/formato/],
  ]
  for(const field of ['fileData','executableCode','codeExecutionResult','functionResponse','inlineData','toolCall']){
    const parts=[{thought:true,[field]:{}},{text:'{"text":"cerâmica"}'}]
    cases.push([Response.json({candidates:[{finishReason:'STOP',content:{role:'model',parts}}]}),/formato/])
  }
  let i = 0
  const send = t.mock.method(globalThis,'fetch',async()=>cases[i][0])
  for (const [, expected] of cases) {
    await assert.rejects(runGemini(fakeKey,prompt,schema),expected)
    assert.equal(send.mock.callCount(),++i)
  }
})

test('falha de rede ou cancelamento de uma chamada em curso não repetem o envio nem repassam o erro externo',async t=>{
  const cancel = new AbortController()
  let stop = false
  const send = t.mock.method(globalThis,'fetch',async()=>{
    if(stop) cancel.abort()
    throw Error(fakeKey)
  })
  await assert.rejects(runGemini(fakeKey,prompt,schema),/rede/)
  stop = true
  await assert.rejects(runGemini(fakeKey,prompt,schema,cancel.signal),/interrompida/)
  assert.equal(send.mock.callCount(),2)
})
