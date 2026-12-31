import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdir,mkdtemp,rm} from 'node:fs/promises'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import {chromium,type Browser} from 'playwright-core'

test('antes do briefing a escolha é explícita, cancelável e reaproveitada na aba', async t=>{
 const temp=await mkdtemp(join(tmpdir(),'spectre-first-'))
 process.env.SPECTRE_HOME=join(temp,'projetos')
 process.env.LOCALAPPDATA=join(temp,'perfil')
 await mkdir(process.env.LOCALAPPDATA)
 const {serve}=await import('../src/server.ts')
 const db=await import('../src/storage.ts')
 const {server,origin}=await serve()
 let browser:Browser|undefined
 t.after(async()=>{
   await browser?.close()
   server.close()
   server.closeAllConnections()
   await rm(temp,{recursive:true,force:true,maxRetries:3})
 })
 browser=await chromium.launch({channel:'chrome'}).catch(()=>chromium.launch({channel:'msedge'}))
 const page=await browser.newPage({locale:'pt-BR',viewport:{width:390,height:844}})
 const errors:string[]=[],operations:string[]=[]
 page.on('pageerror',e=>errors.push(e.message))
 await page.route('**/*',route=>{
   const req=route.request()
   if(!req.url().startsWith(origin+'/')){errors.push('Rede externa');return route.abort()}
   if(req.method()==='POST'){
     const {op}=req.postDataJSON()
     operations.push(op)
     if(['detect','probe','accept','image','propose'].includes(op)){errors.push('Operação não solicitada');return route.abort()}
   }
   return route.continue()
 })
 page.setDefaultTimeout(6500)
 const create=page.locator('[data-action=new]')
 const setup=page.locator('dialog.setup[open]')
 const home=page.locator('header [data-action=home]')
 const brief=page.locator('#answer')
 const checkProject=async(provider:string,chat:string)=>{
   await brief.waitFor()
   assert.equal(await setup.count(),0)
   const project=await db.load(new URL(page.url()).hash.slice(1))
   assert.equal(project.step,'brief')
   assert.equal(project.preferred,provider)
   assert.equal(project.chat,chat)
 }
 await page.goto(origin)
 for(const cancel of ['Escape','Fechar ×','Voltar ao início']){
   await create.click()
   await setup.waitFor()
   assert.equal(await setup.locator('.ways [aria-pressed=true]').getAttribute('data-link'),'cli')
   assert.equal(await setup.locator('.providers button').count(),4)
   const details=setup.locator('.linkState')
   assert.match(await details.locator('summary').innerText(),/Resposta ainda não testada/)
   await details.locator('summary').click()
   await details.locator('.powers').waitFor()
   assert.match(await details.innerText(),/JSON Schema/)
   assert.match(await setup.locator('.powers').innerText(),/Fontes do estudo/)
   assert.doesNotMatch(await setup.locator('.powers').innerText(),/Desativada/)
   assert.equal(await brief.count(),0)
   assert.equal(new URL(page.url()).hash,'')
   if(cancel==='Escape')await page.keyboard.press('Escape')
   else await setup.getByRole('button',{name:cancel,exact:true}).click()
   await setup.waitFor({state:'detached'})
   assert(await create.evaluate(e=>e===document.activeElement))
   assert.equal((await db.list()).items.length,0)
 }
 assert.equal(operations.includes('new'),false)
 await create.click()
 await setup.locator('[data-link=chat]').click()
 await setup.locator('[data-chat=claude]').click()
 assert.equal((await db.list()).items.length,0)
 await setup.getByRole('button',{name:'Ir para o briefing'}).click()
 await checkProject('manual','claude')
 await home.click()
 await create.waitFor()
 await page.reload()
 await create.click()
 await checkProject('manual','claude')
 assert.equal((await db.list()).items.length,2)
 await home.click()
 await create.waitFor()
 await page.locator('header [data-action=connect]').click()
 await setup.locator('[data-chat=grok]').click()
 await setup.locator('[data-link=use]').click()
 await create.click()
 await checkProject('manual','grok')
 assert.equal((await db.list()).items.length,3)
 assert.deepEqual(errors,[])
})
