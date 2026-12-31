import test from 'node:test'
import assert from 'node:assert/strict'
import {registerHooks} from 'node:module'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { mkdtemp, rm } from 'node:fs/promises'
import { chromium } from 'playwright-core'
import sharp from 'sharp'
import { exampleDeck } from '../src/example.ts'
import type {PhotoSlot} from '../src/types.ts'

test('reuso de foto proposta · compara as imagens escolhidas sem alterar aprovações',async()=>{
  // Os imports da interface usam o sufixo da saída para o navegador. Leia os
  // fontes diretamente, sem depender da última compilação nem abrir o app.
  const hooks=registerHooks({
    resolve(id,context,next){
      return next(context.parentURL?.endsWith('.ts')&&id.startsWith('.')?id.replace(/\.js$/,'.ts'):id,context)
    }
  })
  const {photoReuse}=await import('../interface/visual.ts').finally(()=>hooks.deregister())
  const current:PhotoSlot={
    page:5,candidate:'nova',source:'origem',mode:'studio',approved:false,
    alt:'Peça',action:'',actor:'',scene:''
  }
  const slots:PhotoSlot[]=[
    current,
    {...current,page:11,approved:true},
    {...current,page:8,candidate:'outro-id'},
    {...current,page:2,mode:'original',source:'copia',candidate:'',approved:true},
    {...current,page:1,candidate:'mesma-miniatura'},
    {...current,page:6,candidate:'outra-cena',references:['nova']},
    {...current,page:4,candidate:''}
  ]
  const before=structuredClone(slots)
  const local=async(id:string,large:boolean)=>{
    if(id==='outra-cena'||id==='mesma-miniatura'&&large)return 'diferente'
    return large?'mesma imagem':'miniatura'
  }
  assert.deepEqual(await photoReuse(current,slots,local),{pages:[2,8,11],incomplete:false})
  const missing=async()=>{throw Error('Imagem local indisponível')}
  assert.deepEqual(await photoReuse(current,slots,missing),{pages:[11],incomplete:true})
  assert.deepEqual(await photoReuse(current,[current,slots[1]],missing),{pages:[11],incomplete:false})
  for(const slot of [slots[3],slots[6]])assert.deepEqual(await photoReuse(slot,slots,missing),{pages:[],incomplete:false})
  assert.deepEqual(slots,before)
})

test('interface de materiais, original, cena, notas salvas e comparação antes da aprovação', async t=>{
  const base=await mkdtemp(join(tmpdir(),'prism-interface-'))
  process.env.SPECTRE_HOME=base
  const {serve}=await import('../src/server.ts')
  const {server,origin}=await serve()
  t.after(async()=>{server.close();await rm(base,{recursive:true,force:true})})
  const browser=await chromium.launch({channel:'chrome',headless:true}).catch(()=>chromium.launch({channel:'msedge',headless:true}))
  t.after(async()=>{await browser.close()})
  const page=await browser.newPage({locale:'pt-BR',viewport:{width:390,height:845}})
  const errors:string[]=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('request',r=>{if(r.url().startsWith('http')&&!r.url().startsWith(origin+'/'))errors.push('Acesso externo')})
  page.setDefaultTimeout(9000)
  const click=(key:string)=>page.locator('[data-action="'+key+'"]').first().click()
  const panel=(key:string)=>page.locator('[data-visual="'+key+'"]').first().click()
  const look=(s:string)=>page.locator(s).first().waitFor({state:'visible'})
  const photo=await sharp({create:{width:320,height:200,channels:3,background:'#a54229'}}).png().toBuffer()
  const upload=(role:string)=>page.setInputFiles('[data-role="'+role+'"]',{name:'teste-local.png',mimeType:'image/png',buffer:photo})
  await page.goto(origin)
  await click('sample')
  await page.locator('[data-example=barro]').click()
  await page.locator('[data-copy-example]').click()
  await click('prepare')
  await click('accept')
  await click('strategy')
  await click('identity')
  await upload('logo')
  await look('[data-visual=selectLogo]')
  await page.setInputFiles('[data-role="identity"]',{name:'manual.md',mimeType:'text/markdown',buffer:Buffer.from('Texto privado indisponível para o provedor. Cor #DAABCC.')})
  await look('[data-share]')
  await page.locator('button[data-hex="#DAABCC"]').first().click()
  await panel('photos')
  await upload('source')
  await look('#alt')
  await page.fill('#alt','Tigela pequena')
  await page.click('[data-mode="interaction"]')
  await page.fill('#actor','Chef')
  await page.fill('#action','Serve uma porção de salada.')
  await page.locator('.photoPlan summary').click()
  await upload('angle')
  await look('[data-angle]')
  await panel('preparePhoto')
  await look('#provider')
  assert.match(await page.locator('.makeImage pre').innerText(),/Chef/)
  assert.equal(await page.locator('.makeImage .pic').count(),2)
  await upload('candidate')
  await look('.compare')
  await panel('apply')
  await look('#alertVisual')
  assert.match(await page.locator('#alertVisual').innerText(),/aprove/)
  await page.locator('label:has(#approved)').click()
  await panel('apply')
  await page.locator('.visual').waitFor({state:'hidden'})
  await look('#miniBrand img')
  assert.equal((await page.inputValue('#color2')).toUpperCase(),'#DAABCC')
  await click('art')
  await click('accept')
  await page.frameLocator('#page').locator('article[data-page="1"] .logo img').waitFor({state:'visible'})
  await page.locator('[data-action=goto][data-i="1"]').click()
  await page.frameLocator('#page').locator('article[data-page="2"] .photo img').waitFor({state:'visible'})
  assert.equal(await page.inputValue('#note-title'),'')
  await page.fill('#note-title','Pergunte como o cliente vai verificar a cor.')
  await page.fill('#note-all','Preserve a voz da marca.')
  await page.waitForFunction(()=>document.querySelector('#save')?.textContent?.includes('Salvo'))
  await page.reload()
  await look('#note-all')
  assert.equal(await page.inputValue('#note-all'),'Preserve a voz da marca.')
  assert(await page.locator('#export').isDisabled())
  await page.frameLocator('#page').locator('article[data-page="1"] .logo img').waitFor({state:'visible'})
  await click('whole')
  await page.waitForFunction(()=>document.activeElement?.id==='note-all')
  await click('revise')
  await page.locator('[data-mode="api"]').click()
  assert.equal(await page.locator('.providers button').count(),4)
  await page.locator('.providers [data-to="anthropic"]').click()
  await page.waitForFunction(()=>document.querySelector('#codexTitle')?.textContent==='Conectar Claude')
  await page.locator('[data-mode="cli"]').click()
  assert.equal(await page.locator('.providers button').count(),4)
  assert.equal(await page.locator('.providers [aria-pressed=true]').getAttribute('data-to'),'claude-code')
  await click('revManual')
  await look('#revisionText')
  const text=await page.locator('pre').first().textContent()||''
  assert.match(text,/Tigela pequena/)
  assert.match(text,/Pergunte como o cliente/)
  assert.match(text,/Preserve a voz/)
  assert.doesNotMatch(text,/Texto privado|teste-local.png|data:image/)
  const result=structuredClone(exampleDeck)
  result.pages[1].title='Como avaliar a cor na mesa?'
  await page.fill('#revisionText',JSON.stringify(result))
  await click('propose')
  await look('.diff')
  assert.equal(await page.locator('.diff').count(),1)
  assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
  await click('apply')
  await look('#page')
  assert.equal(await page.inputValue('#note-all'),'')
  await page.frameLocator('#page').locator('article[data-page="1"] .logo img').waitFor({state:'visible'})
  await page.locator('#check').press('Space')
  await click('export')
  await look('.finish')
  assert.deepEqual(errors,[])
})
