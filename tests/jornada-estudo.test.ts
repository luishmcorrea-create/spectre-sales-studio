import test,{type TestContext} from 'node:test'
import assert from 'node:assert/strict'
import {mkdir,mkdtemp,readFile,rm} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {chromium,type Browser} from 'playwright-core'
import {exampleBrief,exampleStudy} from '../src/example.ts'
import type {Study} from '../src/types.ts'
import type {WebHit} from '../src/web-search.ts'
import {collect} from '../src/research.ts'

const base=await mkdtemp(join(tmpdir(),'spectre-jornada-estudo-'))
process.env.SPECTRE_HOME=join(base,'projetos')
process.env.LOCALAPPDATA=join(base,'perfil')
await mkdir(process.env.LOCALAPPDATA)
const db=await import('../src/storage.ts')
assert.equal(db.home,process.env.SPECTRE_HOME)
const {createProject}=await import('../src/workflow.ts')
const {serve}=await import('../src/server.ts')
const {origin,server}=await serve()
let browser:Browser
test.before(async()=>{
  browser=await chromium.launch({channel:'chrome'}).catch(()=>chromium.launch({channel:'msedge'}))
})
test.after(async()=>{
  await browser?.close()
  server.close()
  server.closeAllConnections()
  await rm(base,{recursive:true,force:true,maxRetries:3})
})

const resposta:Study={...exampleStudy,analysis:{
  findings:[{kind:'statement',source:'R3',quote:'A compradora recebe.',claim:'A compradora é a primeira leitora.',
    scope:'Declaração da equipe.',implication:'Preparar a leitura sem narrador.',check:'Confirmar a destinatária.',pages:[1]}],
  comparison:[
    {criterion:'Leitura',primary:'Primeiro a amostra.',alternative:'Começar pelo catálogo.'},
    {criterion:'Ação',primary:'Pedir uma peça para teste.',alternative:'Solicitar os modelos disponíveis.'}
  ],
  gaps:['A data de entrega ainda precisa de confirmação.'],
  creative:'Uma peça por vez para observar a textura.',
  counterpoint:'Um catálogo pode ajudar quem já conhece as peças.'
}}
const termo='porcelana e restaurantes'
const endereco='https://example.org/oficina'
const original:WebHit={title:'Oficina experimental',kind:'page',locator:'Seção de produção',
  url:endereco,author:'Ateliê fictício',date:'2026-01-03',engine:'Transporte simulado',
  excerpt:'Um protótipo permite conferir a proporção do prato em uma mesa.'}
const resumo:WebHit={...original,title:'Resumo de teste',kind:'abstract',url:'https://example.org/resumo',
  excerpt:'Uma referência isolada. <img src="https://example.org/nunca-abrir">'}
const pista:WebHit={...original,title:'Somente metadados',kind:'metadata',url:'https://example.org/pista',
  excerpt:'Sem texto para usar no estudo.'}

async function abrir(t:TestContext,comRespostas=false){
  const projeto=await createProject(false,'manual','claude')
  if(comRespostas){
    projeto.step='sources'
    projeto.brief={...structuredClone(exampleBrief),sources:[]}
    await db.save(projeto)
  }
  const context=await browser.newContext({locale:'pt-BR',viewport:{width:1280,height:900},serviceWorkers:'block'})
  const pagina=await context.newPage()
  pagina.setDefaultTimeout(9000)
  const falhas:string[]=[],operacoes:string[]=[],destinos:string[]=[]
  pagina.on('pageerror',e=>falhas.push(e.message))
  t.after(async()=>{
    await context.close()
    assert.deepEqual(falhas,[])
  })
  // Só o transporte da coleta é simulado. O navegador usa o servidor do
  // estúdio para todo o restante, sem abrir provedores nem consultas reais.
  await context.route('**/*',async route=>{
    const req=route.request()
    if(req.url().startsWith(origin+'/')){
      if(req.method()==='GET')return route.continue()
      if(req.method()==='POST'&&req.url()===origin+'/api'){
        const body=req.postDataJSON()
        const {op,kind}=body
        operacoes.push(op==='research'?'research/'+kind:op)
        if(op==='research'&&kind==='collect'){
          const p=await db.load(projeto.id)
          try{
            assert.equal(body.id,p.id)
            assert.equal(body.rev,p.rev)
            assert.equal(body.authorized,true)
            const network={
              async searchDetailed(q:string){destinos.push(q);return {hits:[resumo,pista],gaps:[] as string[]}},
              async readWeb(url:string){destinos.push(url);return [original]}
            }
            p.research=await collect(p.brief,p.research,body,new AbortController().signal,network)
            await db.researchFiles(p)
            return route.fulfill({json:{project:await db.save(p)}})
          }catch(e){
            falhas.push((e as Error).message)
            return route.abort()
          }
        }
        if(['list','load','brief','plan','prompt','parse','trace','strategy'].includes(op)
          || op==='research'&&['select','reopen','remove'].includes(kind)
          || op==='accept'&&body.route==='manual')return route.continue()
      }
    }
    falhas.push('Destino externo ou ação não prevista.')
    return route.abort()
  })
  await pagina.goto(origin+'/#'+projeto.id)
  const campo=(seletor:string)=>pagina.locator(seletor)
  const clicar=(nome:string)=>campo('[data-action="'+nome+'"]').first().click()
  const prompt=async()=>{
    await campo('#chat').waitFor()
    const instrucao=await campo('.paper pre').textContent()
    assert(instrucao)
    return JSON.parse(instrucao.split('DADOS AUTORIZADOS\n\n')[1])
  }
  const largura=async()=>{
    for(const width of [320,390,768,1280]){
      await pagina.setViewportSize({width,height:width<400?740:900})
      const extra=await pagina.evaluate(()=>document.documentElement.scrollWidth-innerWidth)
      assert(extra<=1,'A pesquisa ultrapassou a largura de '+width+' px em '+extra+' px.')
    }
  }
  return {pagina,campo,clicar,prompt,largura,operacoes,destinos,projeto}
}

test('as oito respostas levam ao plano e a análise limitada funciona até a aprovação, sem consultas',async t=>{
  const {pagina,campo,clicar,prompt,largura,operacoes,destinos,projeto}=await abrir(t)
  await campo('#name').fill(exampleBrief.name)
  for(const [i,resposta] of exampleBrief.answers.entries()){
    await campo('[data-action=question][data-i="'+i+'"][aria-current=step]').waitFor()
    await campo('#answer').fill(resposta)
    await clicar('next')
  }
  await campo('#market').fill(exampleBrief.market)
  await clicar('prepare')
  await campo('#researchPanel').waitFor()
  assert.deepEqual((await db.load(projeto.id)).brief.answers,exampleBrief.answers)
  assert(!operacoes.includes('prompt'))
  assert(await campo('#goSearch').isDisabled())
  assert(!await campo('#webConsent').isChecked())
  assert(!operacoes.some(s=>s.startsWith('research/')))
  await largura()
  await clicar('limited')
  const pedido=await prompt()
  assert.equal(pedido.respostas.length,8)
  assert.deepEqual(pedido.referencias,[])
  assert.match(pedido.escopo,/limitada/i)
  assert.match(await campo('.researchStatus').innerText(),/Sem verificação externa/i)
  await pagina.reload()
  assert.deepEqual(await prompt(),pedido)

  // Uma resposta sem o estudo rastreável ou com uma citação inventada
  // precisa ser corrigida antes de ficar disponível para aprovação.
  const incorreta=structuredClone(resposta)
  incorreta.analysis!.findings[0].quote='Texto que não consta no briefing.'
  await campo('#chat').fill(JSON.stringify(incorreta))
  await clicar('parse')
  await campo('#validation [data-action=fix]').waitFor()
  assert.match(await campo('#validation').innerText(),/não foi localizado/)
  assert.equal(await campo('#validation [data-action=accept]').count(),0)
  await campo('#chat').fill(JSON.stringify(resposta))
  await clicar('parse')
  await clicar('accept')
  await campo('.rationale').waitFor()
  assert.match(await campo('.rationale .webGaps').innerText(),/Sem verificação em fontes externas/)
  await campo('.finding summary').click()
  assert.equal(await campo('.finding blockquote').innerText(),'A compradora recebe.')
  await campo('[data-reviewed]').check()
  await largura()
  await clicar('strategy')
  await campo('.stage-art').waitFor()
  const salvo=await db.load(projeto.id)
  assert.equal(salvo.research?.mode,'limited')
  assert.equal(salvo.checkedClaims?.length,1)
  const estudo=await readFile(join(db.directory(projeto.id),'03-research/estudo.md'),'utf8')
  assert.match(estudo,/Análise dos materiais fornecidos/)
  assert.deepEqual(destinos,[])
  assert.equal(operacoes.includes('research/collect'),false)
})
test('qualquer edição exige novo consentimento, e ler, enviar à IA e publicar são permissões distintas',async t=>{
  const {pagina,campo,clicar,prompt,largura,operacoes,destinos,projeto}=await abrir(t,true)
  await clicar('prepare')
  await campo('#researchPanel').waitFor()
  const consentir=campo('#webConsent'),buscar=campo('#goSearch')
  const semPermissao=async()=>{
    assert(!await consentir.isChecked())
    assert(await buscar.isDisabled())
    assert.equal(operacoes.includes('research/collect'),false)
  }
  const originais=await campo('#terms').inputValue()
  assert(originais.trim().length>0)
  await semPermissao()
  await consentir.check()
  assert(await buscar.isEnabled())
  await campo('#terms').fill('outro assunto')
  await semPermissao()
  await consentir.check()
  await campo('[data-preset]').click()
  await semPermissao()
  assert.equal(await campo('#terms').inputValue(),originais)
  await campo('#terms').fill(termo)
  await consentir.check()
  await campo('#links').fill(endereco+'\n'+endereco)
  await semPermissao()
  for(const link of await campo('.referencePick').all()){
    if(!await link.isChecked())continue
    await consentir.check()
    await link.uncheck()
    await semPermissao()
  }
  assert.equal(await campo('#webPreview').textContent(),termo+'\n'+endereco)
  await consentir.check()
  await buscar.click()
  await campo('.webGroups').waitFor()
  assert.deepEqual(destinos.sort(),[termo,endereco].sort())
  assert(!operacoes.includes('prompt'))
  assert.equal(await campo('.citation').count(),3)
  assert.equal(await campo('.citation img').count(),0)
  assert.equal(await campo('[data-include]').count(),2)
  assert.equal(await campo('[data-include]:checked').count(),0)
  assert.equal(await campo('[data-public]:disabled').count(),2)
  assert(await campo('#useResearch').isDisabled())
  await campo('#filterEvidence').fill(original.title)
  const incluir=campo('.citation:visible [data-include]')
  const publicar=campo('.citation:visible [data-public]')
  await incluir.check()
  assert(!await publicar.isChecked())
  await publicar.check()
  await incluir.uncheck()
  assert(await publicar.isDisabled())
  assert(!await publicar.isChecked())
  assert(await campo('#useResearch').isDisabled())
  await incluir.check()
  await largura()
  await clicar('useResearch')
  const pedido=await prompt()
  assert.equal(pedido.referencias.length,1)
  assert.equal(pedido.referencias[0].trecho,original.excerpt)
  assert.equal(pedido.referencias[0].publicar,false)
  assert(!JSON.stringify(pedido).includes(resumo.url))
  assert(!JSON.stringify(pedido).includes(pista.url))

  await clicar('reopenResearch')
  await campo('.webGroups').waitFor()
  assert(!await consentir.isChecked())
  assert(await buscar.isDisabled())
  assert.equal(await campo('[data-include]:checked').count(),1)
  pagina.once('dialog',d=>d.accept())
  await clicar('limited')
  const semWeb=await prompt()
  assert.deepEqual(semWeb.referencias,[])
  assert(!JSON.stringify(semWeb).includes(endereco))
  const r=(await db.load(projeto.id)).research!
  assert.equal(r.mode,'limited')
  assert.equal(r.sources.length,3)
  assert(r.sources.every(x=>!x.selected&&!x.publish))
  assert.equal(operacoes.filter(s=>s==='research/collect').length,1)
})
