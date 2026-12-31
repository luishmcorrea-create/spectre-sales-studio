import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdir, mkdtemp, readFile, rm, readdir } from 'node:fs/promises'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { chromium, type Browser } from 'playwright-core'
import { PDFDocument } from 'pdf-lib'
import { task } from '../src/tasks.ts'
import { exampleBrief } from '../src/example.ts'
import { parseStudy } from '../src/tasks.ts'


test('jornada por chat, sem chaves e com retomada, resposta inválida e aprovação', async t=>{
  const base=await mkdtemp(join(tmpdir(),'prism-journey-'))
  process.env.SPECTRE_HOME=base
  const {serve}=await import('../src/server.ts')
  const {designFor}=await import('../src/approvals.ts')
  let {server,origin}=await serve()
  let browser:Browser|undefined
  t.after(async()=>{
    await browser?.close()
    server.close()
    await rm(base,{recursive:true,force:true})
  })
  browser=await chromium.launch({channel:'chrome',headless:true}).catch(()=>chromium.launch({channel:'msedge',headless:true}))
  const page=await browser.newPage({locale:'pt-BR',viewport:{width:390,height:840},permissions:['clipboard-read','clipboard-write']})
  const problems:string[]=[]
  page.on('pageerror',e=>problems.push(e.message))
  page.on('request',r=>{if(r.url().startsWith('http')&&!r.url().startsWith(origin+'/'))problems.push('Rede externa')})
  page.setDefaultTimeout(6000)
  const control=(action:string)=>page.locator('[data-action="'+action+'"]').first()
  const click=async(action:string)=>control(action).click()
  const see=async(s:string)=>page.locator(s).first().waitFor({state:'visible'})
  const response1=await readFile(new URL('./fixtures/resposta1.json',import.meta.url),'utf8')
  const study=parseStudy(response1)
  await page.goto(origin)
  await click('sample')
  await page.locator('[data-example=barro]').click()
  await page.locator('[data-copy-example]').click()
  await click('prepare')
  const run=async(phase:'study'|'deck')=>{
    await see('.choice')
    await page.locator('[data-to="manual"]').click()
    await click('copy')
    await page.waitForFunction(()=>document.getElementById('toast')?.innerText==='Texto copiado.')
    const prompt=await page.evaluate(()=>navigator.clipboard.readText())
    const project=await (await import('../src/storage.ts')).load(new URL(page.url()).hash.slice(1))
    const input=phase==='study'?{brief:exampleBrief}:{brief:exampleBrief,study,art:study.art,
      narrative:project.narrative,storyRevision:project.storyRevision,design:designFor(project)}
    if(phase==='deck'){
      assert.equal(project.narrative?.length,study.story.length)
      assert(project.storyRevision&&project.artRevision)
    }
    assert.equal(prompt.replaceAll('\r\n','\n'),task(phase,input).prompt)
    assert(!prompt.includes('nota-comercial.md'))
    if(phase==='study'){
      await page.fill('#chat','{}')
      await click('parse')
      await see('[data-action=fix]')
      await page.fill('#chat',response1)
    }else{
        const reply=JSON.parse(await readFile(join(import.meta.dirname,'fixtures','resposta2.json'),'utf8'))
        reply.pages.forEach((x:{id:string},i:number)=>x.id=project.narrative![i].id)
        await page.setInputFiles('#import',{name:'resposta2.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(reply))})
      await page.waitForFunction(()=>!!(document.getElementById('chat') as HTMLTextAreaElement)?.value)
    }
    await click('parse')
    await click('accept')
  }
  await run('study')
  await see('.focus')
  const id=new URL(page.url()).hash.slice(1)
  assert(id)
  await page.goto('about:blank')
  await new Promise<void>(ok=>server.close(()=>ok()))
  ;({server,origin}=await serve())
  await page.goto(origin)
  await click('load')
  await see('.focus')
  assert.equal(new URL(page.url()).hash.slice(1),id)
  await click('strategy')
  await click('art')
  await run('deck')
  await see('iframe')
  for(let i=0;i<5;i++){
    await page.locator('[data-action=goto][data-i="'+i+'"]').click()
    await see('.selected[data-i="'+i+'"]')
    await page.frameLocator('#page').locator('[data-page="'+(i+1)+'"]').waitFor({state:'visible'})
    assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
  }
  await page.locator('#check').scrollIntoViewIfNeeded()
  await page.locator('label.check').click()
  assert(await page.isChecked('#check'))
  await click('export')
  // PDF export starts a second browser. Allow for simultaneous platform builds.
  await page.locator('.finish').waitFor({state:'visible',timeout:20000})
  const download=page.waitForEvent('download')
  await click('pdf')
  const path=await (await download).path()
  const bytes=await readFile(path)
  const doc=await PDFDocument.load(bytes)
  assert.equal(doc.getPageCount(),5)
  assert.deepEqual(await readdir(join(base,id,'07-delivery')),['apresentacao.pdf'])
  assert(bytes.equals(await readFile(join(base,id,'07-delivery/apresentacao.pdf'))))
  assert.deepEqual(problems,[])
  if(process.env.PRISM_CAPTURE){
    const folder=join(process.cwd(),'amostras')
    await mkdir(folder,{recursive:true})
    await (await download).saveAs(join(folder,'Linha-de-Barro-chat.pdf'))
  }
})
