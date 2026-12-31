import test from 'node:test'
import assert from 'node:assert/strict'
import {quality,checkLink,qualityRules} from '../src/quality.ts'
import {qualityCopy} from '../interface/quality-copy.ts'
import type {WebTransport} from '../src/web-http.ts'
import type {Project} from '../src/types.ts'
import {nativeNames} from '../src/languages.ts'
import {samplesById} from '../src/samples.ts'

function project():Project{
  return {id:'teste',step:'review',updated:'',rev:1,sample:false,edition:1,route:'manual',
    question:0,...samplesById.barro('pt')}
}

test('todos os diagnósticos oferecem motivo, impacto, correção e conferência em cada idioma',()=>{
  for(const {reason,impact,fix,verify} of Object.values(qualityRules)){
    for(const key of [reason,impact,fix,verify]){
      assert.equal(qualityCopy[key]?.length,Object.keys(nativeNames).length-1,key)
      assert.ok(qualityCopy[key].every(label=>label.trim()),key)
    }
  }
})

test('a leitura das páginas independe do briefing e dos pareceres de criação',()=>{
  const p=project()
  const {reading}=quality(p)
  assert.ok(reading.offer.includes(p.deck!.pages[0].body))
  assert.ok(reading.action.includes(p.deck!.pages.at(-1)!.body))
  assert.equal(reading.doubt,p.deck!.pages[1].title)
  p.study!.next='Compre tudo agora.'
  p.deck!.critique='Preço inventado de R$ 999.'
  p.deck!.changes='Prometer uma garantia.'
  p.brief.answers[7]='Pedir apenas uma reunião.'
  assert.deepEqual(quality(p).reading,reading)
})

test('os três exemplos em quinze idiomas passam sem alertas nem acesso à rede',()=>{
  for(const [id,create] of Object.entries(samplesById)){
    for(const code of Object.keys(nativeNames)){
      const report=quality({...project(),...create(code)})
      assert.deepEqual(report.issues,[],id+' '+code)
      assert.deepEqual(report.links,[])
    }
  }
})

test('alegações sem respaldo, prazo trocado e condições suprimidas impedem a liberação',()=>{
  const p=project()
  const sheet=p.deck!.pages[3]
  for(const body of ['Economia de 47%.','Garantimos o melhor resultado.','Custa R$ 500.','Atendemos 900 empresas.']){
    sheet.body=body
    assert.ok(quality(p).issues.some(x=>x.severity==='critical'&&x.code==='unsupported-claim'&&x.page===4),body)
  }
  sheet.body='A entrega ocorre em dois dias úteis.'
  assert.ok(quality(p).issues.some(x=>x.code==='scope'))
  sheet.body='Entrega em cinco dias.'
  assert.ok(quality(p).issues.some(x=>x.code==='unsupported-claim'))
  const shop={...project(),...samplesById.chave('pt')}
  shop.deck.pages[3].body='O pacote inclui todas as peças.'
  assert.ok(quality(shop).issues.some(x=>x.code==='scope'))
  p.brief.sources.push({name:'ficha.md',text:'Economia de até 47% no consumo.',share:true,publish:true})
  sheet.body='Economia de 47% no consumo.'
  assert.ok(quality(p).issues.some(x=>x.code==='scope'))
  sheet.body='Economia de até 47% no consumo.'
  assert.deepEqual(quality(p).issues,[])
})

test('destinos, dados privados e marcadores de edição nunca entram inadvertidamente no relatório',()=>{
  const p=project(),last=p.deck!.pages.at(-1)!
  const restricted='Contato privado CONTATO123456'
  p.brief.sources.push({name:'oculto.md',text:restricted,share:false,publish:false})
  for(const value of [restricted,'https://loja.com.br?token=segredoNUNCA999','https://loja.com.br#key=segredoNUNCA999','https://usuario:senha@loja.com.br']){
    last.body=value
    const report=quality(p)
    assert.ok(report.issues.some(x=>x.code==='private'&&x.severity==='critical'))
    assert.ok(!JSON.stringify(report).includes(value))
    assert.deepEqual(report.links,[])
  }
  last.body='Reserve em [inserir link].'
  assert.ok(quality(p).issues.some(x=>x.code==='placeholder'))
  for(const url of ['http://loja.com.br','https://example.com/proposta','https://site.invalid','https://localhost','https://127.0.0.1','https:/sem-dominio']){
    last.body='Abra '+url
    const report=quality(p)
    assert.ok(report.issues.some(x=>x.code==='invalid-link'&&x.page===5),url)
    assert.deepEqual(report.links,[])
  }
  last.body='Clique aqui para reservar.'
  assert.ok(quality(p).issues.some(x=>x.code==='missing-destination'))
})

test('a conferência compara telefone, e-mail, chamada final e argumentos duplicados',()=>{
  const p=project(),last=p.deck!.pages.at(-1)!
  p.brief.answers[7]='Peça a ficha em contato@loja.com.br ou pelo (11) 98765-1234.'
  for(const value of ['financeiro@loja.com.br','(11) 98765-4321']){
    last.body='Responda por '+value
    assert.ok(quality(p).issues.some(x=>x.code==='contact'&&x.severity==='critical'))
  }
  last.body='Compre agora mesmo.'
  assert.ok(quality(p).issues.some(x=>x.code==='cta-mismatch'))
  last.body=p.brief.answers[7]
  assert.deepEqual(quality(p).issues,[])
  p.deck!.pages[1].body=p.deck!.pages[0].body
  assert.ok(quality(p).issues.some(x=>x.code==='repeated'&&x.page===2&&x.fix&&x.reason&&x.impact&&x.verify))
})

test('o link autorizado é literal e só uma resposta 404 ou 410 comprova indisponibilidade',async()=>{
  const p=project(),last=p.deck!.pages.at(-1)!
  const url='https://vendas.loja.com.br/agenda?plano=base&origem=pdf'
  p.brief.answers[7]=url
  last.body='Escolha seu horário ('+url+').'
  assert.deepEqual(quality(p).links,[url])
  let status=200,calls=0
  const net:WebTransport={
    async resolve(){return [{address:'8.8.8.8',family:4}]},
    async load(target){
      calls++
      assert.equal(target.href,url)
      return {status,bytes:Buffer.from('OK'),headers:{'content-type':'text/plain',location:'https://outro.com.br'}}
    }
  }
  assert.equal((await checkLink(url,undefined,net)).ok,true)
  for(status of [404,410])assert.equal((await checkLink(url,undefined,net)).ok,false)
  for(status of [401,429,500,302])await assert.rejects(checkLink(url,undefined,net),/não confirmou/)
  await assert.rejects(checkLink('https://site.invalid',undefined,net))
  await assert.rejects(checkLink(url,undefined,{...net,async resolve(){return [{address:'127.0.0.1',family:4}]}}))
  await assert.rejects(checkLink(url,AbortSignal.abort(),net))
  assert.equal(calls,7)
})
