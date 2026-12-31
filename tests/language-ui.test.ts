import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtemp,mkdir,rm,readFile} from 'node:fs/promises'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import {chromium} from 'playwright-core'
import {detectLocale,localeOf,nativeNames,tag,translated} from '../src/languages.ts'
import {questions} from '../src/questions.ts'
import {exampleFor} from '../src/example.ts'
import {task} from '../src/tasks.ts'

test('detecção por preferências regionais, opção manual e conteúdo em outra língua',()=>{
  assert.equal(Object.keys(nativeNames).length,15)
  assert.equal(detectLocale(['da-DK','es-MX','en-US']),'es')
  assert.equal(detectLocale(['pt-PT']),'pt')
  assert.equal(detectLocale(['zh-Hans-SG']),'zh')
  assert.equal(detectLocale(['fa-IR']),'fa')
  assert.equal(detectLocale(['sv-SE']),'en')
  assert.equal(localeOf('__proto__'),undefined)
  for(const lang of Object.keys(nativeNames) as (keyof typeof nativeNames)[]){
    const sample=exampleFor(lang)
    assert.equal(sample.brief.language,tag(lang))
    const brief={...sample.brief,language:'fr-CA'}
    const context=JSON.parse(task('study',{brief,questionLocale:lang}).prompt.split('DADOS AUTORIZADOS\n\n')[1])
    assert.equal(context.idioma,'fr-CA')
    assert.equal(context.respostas[0].pergunta,questions[lang][0][0])
    assert.equal(context.respostas[0].resposta,brief.answers[0])
    assert.deepEqual(context.anexos.map((a:{nome:string})=>a.nome),[brief.sources[0].name,brief.sources[2].name])
  }
})

test('troca manual sobrevive à porta, mantém os dados, aceita outro exemplo e volta ao automático',async t=>{
  const base=await mkdtemp(join(tmpdir(),'spectre-locale-'))
  process.env.SPECTRE_HOME=join(base,'work')
  process.env.LOCALAPPDATA=join(base,'profile')
  await mkdir(process.env.LOCALAPPDATA)
  const db=await import('../src/storage.ts')
  assert.equal(db.home,process.env.SPECTRE_HOME)
  const {serve}=await import('../src/server.ts')
  const {action}=await import('../src/workflow.ts')
  let {server,origin}=await serve()
  const browser=await chromium.launch({channel:'chrome'}).catch(()=>chromium.launch({channel:'msedge'}))
  const close=()=>new Promise<void>(resolve=>{server.close(()=>resolve());server.closeAllConnections()})
  t.after(async()=>{await browser.close();await close();await rm(base,{recursive:true,force:true,maxRetries:3})})
  const errors:string[]=[]
  const page=await browser.newPage({locale:'fr-CA',viewport:{width:390,height:844}})
  page.setDefaultTimeout(7500)
  page.on('pageerror',e=>errors.push(e.message))
  await page.route('**/*',r=>{
    const req=r.request()
    if((req.url().startsWith('http')&&!req.url().startsWith(origin+'/'))||
       req.method()==='POST'&&['accept','probe','detect','refine','collect'].includes(req.postDataJSON().op)){
      errors.push('Requisição inesperada')
      return r.abort()
    }
    return r.continue()
  })
  const click=(k:string)=>page.locator('[data-action="'+k+'"]:visible').first().click()
  const project=()=>db.load(new URL(page.url()).hash.slice(1))
  const change=async(code:string)=>{
    const ready=page.waitForEvent('load')
    await page.selectOption('#uiLanguage',code)
    await ready
    await page.locator('#uiLanguage').waitFor()
  }
  await page.goto(origin)
  await page.locator('[data-action=sample]').waitFor()
  assert.equal(await page.locator('html').getAttribute('lang'),'fr')
  assert.equal(await page.inputValue('#uiLanguage'),'auto')
  await change('de')
  assert.equal(await db.readLanguage(),'de')
  await page.goto('about:blank')
  await close()
  ;({server,origin}=await serve())
  await page.goto(origin)
  await click('sample')
  await page.locator('[data-example=barro]').click()
  await page.locator('[data-copy-example]').click()
  await page.locator('#exampleLanguage').waitFor()
  assert.deepEqual((await project()).brief,exampleFor('de').brief)
  await page.selectOption('#exampleLanguage','zh-CN')
  await page.waitForFunction(()=>document.documentElement.lang==='de'&&document.querySelector<HTMLInputElement>('#market')?.value==='巴西')
  const chinese=await project()
  assert.deepEqual(chinese.brief,exampleFor('zh').brief)
  assert.equal(chinese.questionLocale,'zh')
  await change('ja')
  await page.locator('#exampleLanguage').waitFor()
  assert.deepEqual(await project(),chinese)
  await page.fill('#name','Briefing')
  await click('home')
  await page.locator('[data-action=sample]').waitFor()
  const altered=await db.load(chinese.id)
  assert.equal(altered.brief.name,'Briefing')
  await assert.rejects(action(altered,{op:'sampleLanguage',language:'de',rev:altered.rev}),/mudou/)
  await change('auto')
  await page.locator('[data-action=new]').waitFor()
  assert.equal(await page.locator('html').getAttribute('lang'),'fr')
  assert.equal(await page.locator('.projectInfo strong').first().innerText(),'Briefing')
  await click('new')
  await page.locator('[data-link=chat]').click()
  await page.locator('[data-link=use]').click()
  await page.locator('#answer').waitFor()
  assert.equal(await page.inputValue('#qlang'),'fr')
  assert.equal((await project()).brief.language,'fr')
  await page.fill('#answer','Criar apresentação')
  await page.selectOption('#qlang','it')
  await click('next')
  await page.waitForFunction(s=>document.querySelector('main h1')?.textContent===s,questions.it[1][0])
  const edited=await project()
  assert.equal(edited.brief.answers[0],'Criar apresentação')
  assert.equal(edited.questionLocale,'it')
  assert.equal(await page.locator('main h1').getAttribute('lang'),'it')
  assert.equal(await page.locator('#translationNote').count(),1)
  assert.equal(edited.brief.language,'fr')
  await page.reload()
  await page.locator('#answer').waitFor()
  assert.equal(await page.inputValue('#qlang'),'it')
  assert.equal(await page.locator('html').getAttribute('lang'),'fr')
  await assert.rejects(db.saveLanguage('../foo'))
  assert.equal(await readFile(join(db.home,'.spectre-language'),'utf8'),'auto')
  assert.deepEqual(errors,[])
})


test('catálogos compilados têm texto para cada um dos idiomas e as duas partes dos títulos',async()=>{
  for(const name of ['proof-copy','quality-copy','depth-copy','core-copy','art-copy','sample-copy','research-copy','story-copy','terms','catalogue']){
    const file=new URL('../public/build/interface/'+name+'.js',import.meta.url)
    const modules:Record<string,Record<string,string[]>>=await import(file.href)
    for(const [id,dict] of Object.entries(modules)){
      assert.ok(Object.keys(dict).length>0)
      for(const [key,values] of Object.entries(dict)){
        assert.equal(values.length,translated.length,id+' / '+key)
        for(const value of values){
          assert.ok(value.trim()&&!value.includes('\\uE000'),id+' / '+key)
          if(id==='headings')assert.equal(value.split('|').filter(s=>s.trim()).length,2,key)
        }
      }
    }
  }
})
