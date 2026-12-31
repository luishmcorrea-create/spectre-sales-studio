import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtemp,rm} from 'node:fs/promises'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import {chromium,type Browser} from 'playwright-core'
import {exampleBrief,exampleStudy} from '../src/example.ts'

test('narrativa no navegador, da evidência ao ajuste local e à aprovação, sem chamadas externas',async t=>{
  const base=await mkdtemp(join(tmpdir(),'spectre-narrativa-'))
  process.env.SPECTRE_HOME=join(base,'projetos')
  process.env.LOCALAPPDATA=base
  const {serve}=await import('../src/server.ts')
  const {load,save}=await import('../src/storage.ts')
  const {createProject,parse}=await import('../src/workflow.ts')
  const {origin,server}=await serve()
  let browser:Browser|undefined
  t.after(async()=>{
    await browser?.close()
    server.close()
    server.closeAllConnections()
    await rm(base,{recursive:true,force:true,maxRetries:3})
  })
  browser=await chromium.launch({channel:'chrome'}).catch(()=>chromium.launch({channel:'msedge'}))
  const page=await browser.newPage({locale:'pt-BR',reducedMotion:'reduce'})
  page.setDefaultTimeout(10000)
  const failures:string[]=[],requests:string[]=[]
  page.on('pageerror',err=>failures.push(err.message))
  await page.route('**/*',route=>{
    const r=route.request()
    if(!r.url().startsWith(origin+'/')){failures.push('Acesso externo');return route.abort()}
    if(r.method()==='POST')requests.push(r.postDataJSON().op)
    return route.continue()
  })
  const at=(selector:string)=>page.locator(selector)
  const click=(action:string)=>at('[data-action="'+action+'"]').first().click()
  const act=(key:string)=>at('[data-script="'+key+'"]').first().click()
  const removeConfirmed=async()=>{
    const count=await at('#nGrid nav button').count()
    await Promise.all([page.waitForEvent('dialog').then(dialog=>dialog.accept()),act('remove')])
    await page.waitForFunction(n=>document.querySelectorAll('#nGrid nav button').length===n,count-1)
  }
  const checkWidth=async()=>{
    for(const [width,height] of [[320,740],[390,844],[768,1024],[976,768],[1366,768]]){
      await page.setViewportSize({width,height})
      const overflow=await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth)
      assert(overflow<=1,'Excesso de '+overflow+'px em '+width+'px')
    }
  }
  await page.goto(origin)
  await click('sample')
  await page.locator('[data-example=barro]').click()
  await page.locator('[data-copy-example]').click()
  await click('prepare')
  await click('accept')
  await at('#narrative').waitFor()
  const id=new URL(page.url()).hash.slice(1)
  await checkWidth()
  await click('sequence')
  assert.equal(await page.evaluate(()=>document.activeElement?.id),'sequence')
  await at('#nRisk button').press('Enter')
  assert.match(await at('#nCurrent').innerText(),/04/)
  await act('origins')
  assert.match(await at('#origin-p04 blockquote').first().innerText(),/dois dias úteis após receber os dados completos/)
  await at('#origin-p04 [data-script=return]').press('Enter')
  assert.equal(await page.evaluate(()=>document.activeElement?.id),'nCurrent')
  await act('up')
  assert.match(await at('#nCurrent').innerText(),/03/)
  assert.equal(await at('#nGrid h3').innerText(),exampleStudy.story[3].title)
  await act('undo')
  assert.match(await at('#nCurrent').innerText(),/04/)
  await removeConfirmed()
  assert.equal(await at('#nGrid nav button').count(),4)
  await act('undo')
  assert.equal(await at('#nGrid nav button').count(),5)
  await at('#nGrid nav button').first().click()
  await act('edit')
  await at('#title0').fill('')
  await click('strategy')
  assert(await at('#title0').isVisible())
  const long='Á'.repeat(78)+' sob condição'
  await at('#title0').fill(long)
  assert.equal(await at('#title0').inputValue(),long)
  await click('strategy')
  assert.equal(await at('#title0').getAttribute('aria-invalid'),'true')
  await at('#title0').fill('Teste a louça da casa.')
  await checkWidth()
  await act('done')
  assert.equal(await at('#nGrid h3').innerText(),'Teste a louça da casa.')
  await act('refine')
  assert.equal(await at('#nScope').inputValue(),'p01')
  await at('#nInstruction').fill('Mude o título para “A sua receita à mesa.”')
  await act('predict')
  assert.equal(await at('#nProposal ins').innerText(),'A sua receita à mesa.')
  assert(await at('#nApprove').isHidden())
  assert.equal(await at('#nGrid h3').innerText(),'Teste a louça da casa.')
  await checkWidth()
  await act('apply')
  assert(await at('#nApprove').isVisible())
  assert.equal(await at('#nGrid h3').innerText(),'A sua receita à mesa.')
  await act('refine')
  await at('#nScope').selectOption('')
  await at('#nInstruction').fill('Troque “peça” por “produto”')
  await act('predict')
  assert(await at('#nProposal ins').count()>1)
  await act('discard')
  await act('cancel')
  assert(!requests.includes('refinePrompt'))
  await click('strategy')
  await at('.stage-art').waitFor()
  const saved=await load(id)
  assert.equal(saved.narrative?.[0].title,'A sua receita à mesa.')
  assert.equal(saved.study?.story[0].title,saved.narrative?.[0].title)
  assert.equal(saved.study?.story[4].title,exampleStudy.story[4].title)
  assert.deepEqual(saved.study?.art,exampleStudy.art)

  // Um projeto da etapa anterior ainda não tem narrative. A tela deve
  // reconhecer os vínculos, inclusive se uma das páginas sair do roteiro.
  const legacy=await createProject(false,'manual','chatgpt')
  legacy.step='strategy'
  legacy.brief=structuredClone(exampleBrief)
  legacy.research={mode:'limited',sources:[],runs:[],queries:[]}
  legacy.studyVia='manual'
  legacy.study={...exampleStudy,analysis:{
    findings:[{kind:'statement',source:'R3',quote:'O chef confere se funciona no serviço',
      claim:'O chef avalia a aplicação.',pages:[2],scope:'Apenas este pedido.',implication:'Mostrar a mesa.',check:'Pergunta 3.'}],
    comparison:[{criterion:'Ação',primary:'Peça',alternative:'Lote'},{criterion:'Risco',primary:'Menor',alternative:'Maior'}],
    creative:'Diagrama de escala.',counterpoint:'Lote já contratado.',gaps:[]
  }}
  await save(legacy)
  await click('home')
  await at('[data-action="load"][data-id="'+legacy.id+'"]').click()
  await at('#nGrid nav button').nth(1).click()
  await act('citation')
  assert.match(await at('.finding blockquote').innerText(),/chef confere/)
  await at('[data-reviewed]').check()
  await act('return')
  await removeConfirmed()
  assert.match(await at('.finding summary').innerText(),/fora do roteiro/i)
  await click('strategy')
  await at('.stage-art').waitFor()
  const updated=await load(legacy.id)
  assert.deepEqual(updated.omittedClaims,[{id:updated.checkedClaims![0],removedPageIds:['p02']}])
  assert.throws(()=>parse({...updated,step:'study'},JSON.stringify(updated.study)),/Vincule/)
  await page.reload()
  await click('back')
  await at('.finding summary').click()
  assert(await at('[data-reviewed]').isChecked())
  assert.match(await at('.finding summary').innerText(),/fora do roteiro/i)
  assert.equal(await at('#nGrid nav button').count(),4)
  await click('strategy')
  await at('.stage-art').waitFor()
  assert.deepEqual(failures,[])
})
