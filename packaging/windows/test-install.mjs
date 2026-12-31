// A mesma instalação usada no piloto, sem atalhos nem alterações no projeto real.
import { spawn, execFileSync } from 'node:child_process'
import { once } from 'node:events'
import path from 'node:path'
import os from 'node:os'
import fs from 'node:fs'
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { createHash } from 'node:crypto'
import { performance } from 'node:perf_hooks'
const dist=path.resolve(import.meta.dirname,'../dist')
const setup=path.join(dist,'Spectre-Sales-Studio-Setup-x64.exe')
const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'spectre-setup-'))
const app=path.join(tmp,'Spectre Sales Studio')
const profile=path.join(tmp,'Perfil de avaliação')
const projects=path.join(profile,'Documents/Projetos Spectre')
const env={}
for (const k of ['SystemRoot','WINDIR','ProgramFiles','ProgramFiles(x86)','ProgramData','COMSPEC','PROCESSOR_ARCHITECTURE','PATHEXT','OS','NUMBER_OF_PROCESSORS']) if(process.env[k])env[k]=process.env[k]
Object.assign(env,{PATH:path.join(env.WINDIR,'System32'),TEMP:tmp,TMP:tmp,HOME:profile,USERPROFILE:profile,LOCALAPPDATA:path.join(profile,'AppData/Local'),APPDATA:path.join(profile,'AppData/Roaming'),SPECTRE_HOME:projects,PRISM_HOME:projects})
for(const dir of [env.LOCALAPPDATA,env.APPDATA,profile])fs.mkdirSync(dir,{recursive:true})
const digest=file=>createHash('sha256').update(fs.readFileSync(file)).digest('hex')
const seconds=start=>Math.round(performance.now()-start)/1000
const report={bytes:fs.statSync(setup).size,sha256:digest(setup)}
assert.equal(fs.readFileSync(setup+'.sha256','utf8').slice(0,64),report.sha256)
let proc,browser
const startService=async()=>{
  const start=performance.now()
  proc=spawn(path.join(app,'node.exe'),['src/server.ts'],{cwd:app,env,windowsHide:true,stdio:['ignore','pipe','inherit']})
  const origin=await new Promise((resolve,reject)=>{
    const timer=setTimeout(()=>reject(Error('Serviço não iniciou')),18000)
    proc.once('exit',()=>{clearTimeout(timer);reject(Error('Servidor encerrado antes da abertura'))})
    proc.stdout.on('data',chunk=>{const url=String(chunk).match(/http:\/\/127\.0\.0\.1:\d+/)?.[0];if(url){clearTimeout(timer);resolve(url)}})
  })
  assert.equal((await fetch(origin)).status,200)
  const progress=await fetch(origin+'/build/interface/progress.js',{redirect:'error'})
  assert.equal(progress.status,200)
  assert.match(progress.headers.get('content-type')||'',/^(?:text|application)\/javascript\b/i)
  assert.deepEqual(Buffer.from(await progress.arrayBuffer()),fs.readFileSync(path.join(app,'public/build/interface/progress.js')))
  report.serverSeconds??=seconds(start)
  return origin
}
async function shutdown(origin){
  const html=await (await fetch(origin)).text()
  const key=html.match(/name="prism" content="(.*?)"/)[1]
  const ended=once(proc,'exit')
  assert.equal((await fetch(origin+'/api',{method:'POST',headers:{origin,'X-Prism':key,'content-type':'application/json'},body:JSON.stringify({op:'shutdown'})})).status,200)
  const timer=setTimeout(()=>proc.kill(),8000)
  const [code,signal]=await ended.finally(()=>clearTimeout(timer))
  assert.equal(signal,null,'O processo não encerrou sozinho')
  assert.equal(code,0,'O servidor local saiu com erro')
  proc=null
}
try{
  const start=performance.now()
  execFileSync(setup,['/S','/TEST'],{cwd:tmp,env,windowsHide:true,timeout:120000})
  report.installSeconds=seconds(start)
  assert(fs.existsSync(path.join(app,'node.exe')),'Instalação incompleta')
  assert(!fs.existsSync(projects),'Instalador criou dados particulares')
  const files=fs.readdirSync(app,{recursive:true}).filter(x=>fs.statSync(path.join(app,x)).isFile())
  report.installedBytes=files.reduce((sum,x)=>sum+fs.statSync(path.join(app,x)).size,0)
  assert(!files.some(x=>/(^|[\\/])(?:project\.json|\.env.*|\.git|\.npmrc|\.pnpm|typescript|@types|\.work)(?:$|[\\/])/.test(x)))
  for(const name of ['orbita.png','eclipse.webp','lentes.webp','manrope.woff2','instrument.woff2',
    'LICENSE-manrope.txt','LICENSE-instrument.txt','LICENSE-lucide.txt',
    'casa.json','chave.json','LICENSE-newsreader.txt','LICENSE-archivo.txt']){
    assert(fs.statSync(path.join(app,'public/ui',name)).size>0,'Faltou o recurso '+name)
  }
  const version=JSON.parse(fs.readFileSync(path.join(app,'package.json'),'utf8')).version
  assert.equal(version,'0.1.0-beta.2')
  report.version=version
  const source=path.resolve(import.meta.dirname,'../..')
  const expected=['src','public','licenses'].flatMap(root=>fs.readdirSync(path.join(source,root),{recursive:true}).map(n=>path.join(root,n)).filter(n=>fs.statSync(path.join(source,n)).isFile()))
  expected.push('LICENSE.md','THIRD_PARTY_NOTICES.md','docs/privacidade.md','docs/compatibilidade.md')
  for(const item of expected)assert.equal(digest(path.join(app,item)),digest(path.join(source,item)),item)
  report.matchingFiles=expected.length
  const notices=fs.readFileSync(path.join(app,'TERCEIROS.txt'),'utf8')
  for(const font of ['newsreader','archivo'])assert(notices.includes('public/ui/LICENSE-'+font+'.txt'))
  for(const name of ['interface/edition','interface/depth-copy','interface/progress','src/samples',
    'src/casa','src/chave','src/casa-layout','src/chave-layout']){
    assert(fs.statSync(path.join(app,'public/build',name+'.js')).size>0,'Faltou o módulo '+name)
  }
  const loaded=createRequire(path.join(app,'package.json'))
  const {chromium}=loaded('playwright-core')
  const {PDFDocument}=loaded('pdf-lib')
  const bootstrap=performance.now()
  let origin=await startService()
  browser=await chromium.launch({headless:true,channel:'msedge'}).catch(()=>chromium.launch({headless:true,channel:'chrome'}))
  const page=await browser.newPage({locale:'pt-BR',viewport:{width:1300,height:880}})
  page.setDefaultTimeout(14000)
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('request',req=>{if(/^https?:/i.test(req.url())&&!req.url().startsWith(origin+'/'))errors.push('Rede externa')})
  const click=async name=>page.locator('[data-action="'+name+'"]').first().click()
  await page.goto(origin)
  assert.equal(await page.title(),'Spectre Sales Studio')
  await page.waitForSelector('[data-action="sample"]')
  report.browserSeconds=seconds(bootstrap)
  report.languages=await page.locator('#uiLanguage option:not([value=auto])').count()
  assert.equal(report.languages,15)
  for(const [choice,lang] of [['es','es'],['auto','pt-BR']]){
    const reloaded=page.waitForEvent('load')
    await page.selectOption('#uiLanguage',choice)
    await reloaded
    await page.waitForSelector('[data-action="sample"]')
    assert.equal(await page.locator('html').getAttribute('lang'),lang)
    assert.equal(await page.inputValue('#uiLanguage'),choice)
  }
  report.manualLanguageAndReset=true
  await click('connect')
  assert.equal(await page.locator('.ways button').first().getAttribute('data-link'),'cli')
  assert.equal(await page.locator('.ways [aria-pressed="true"]').getAttribute('data-link'),'cli')
  assert.equal(await page.locator('.providers button').count(),4)
  await page.locator('[data-family="claude"]').click()
  await page.locator('[data-link="api"]').click()
  await page.waitForSelector('#secret')
  assert.equal(await page.locator('.providers button').count(),4)
  assert.equal(await page.locator('.providers [aria-pressed="true"]').getAttribute('data-family'),'claude')
  await page.locator('[data-link="manual"]').click()
  assert.equal(await page.locator('.chatPick button').count(),4)
  await page.getByRole('button',{name:'Fechar ×'}).click()
  const exercise=performance.now()
  await click('sample')
  await page.locator('[data-example=casa]').click()
  await page.locator('[data-copy-example]').click()
  await click('prepare')
  await click('accept')
  await click('strategy')
  await click('art')
  await click('accept')
  await page.waitForSelector('#note-title')
  const id=new URL(page.url()).hash.slice(1)
  assert(id)
  const note='Manter o foco na estadia da equipe.'
  await page.fill('#note-title',note)
  await page.waitForFunction(()=>document.getElementById('save')?.textContent.includes('Salvo'))
  await page.goto('about:blank')
  await shutdown(origin)
  origin=await startService()
  await page.goto(origin)
  await click('load')
  await page.waitForSelector('#note-title')
  assert.equal(await page.inputValue('#note-title'),note)
  assert.equal(new URL(page.url()).hash.slice(1),id)
  await page.fill('#note-title','')
  await page.waitForFunction(()=>document.getElementById('save')?.textContent.includes('Salvo'))
  await page.locator('#check').press('Space')
  await click('export')
  await page.waitForSelector('.finish')
  const down=page.waitForEvent('download')
  await click('pdf')
  const file=path.join(tmp,'saida.pdf')
  await (await down).saveAs(file)
  assert.equal(digest(file),digest(path.join(projects,id,'07-delivery/apresentacao.pdf')))
  const saved=JSON.parse(fs.readFileSync(path.join(projects,id,'project.json'),'utf8'))
  report.sampleEdition=saved.sampleEdition
  assert.equal(report.sampleEdition,'casa')
  assert.equal(saved.deck.brand,'Casa de Junho')
  report.pages=(await PDFDocument.load(fs.readFileSync(file))).getPageCount()
  assert.equal(report.pages,10)
  report.exerciseSeconds=seconds(exercise)
  report.pdfBytes=fs.statSync(file).size
  assert.deepEqual(errors,[])
  report.externalRequests=0
  await shutdown(origin)
  const protectedFile=path.join(app,'nota-do-usuario.txt')
  fs.writeFileSync(protectedFile,'não remover')
  const previous=digest(path.join(projects,id,'07-delivery/apresentacao.pdf'))
  const uninstall=performance.now()
  execFileSync(path.join(app,'Desinstalar.exe'),['/S'],{cwd:tmp,env,windowsHide:true,timeout:20000})
  while(fs.existsSync(path.join(app,'Desinstalar.exe'))&&performance.now()-uninstall<18000)await new Promise(done=>setTimeout(done,200))
  assert.deepEqual(fs.readdirSync(app),['nota-do-usuario.txt'])
  assert.equal(fs.readFileSync(protectedFile,'utf8'),'não remover')
  assert.equal(digest(path.join(projects,id,'07-delivery/apresentacao.pdf')),previous)
  report.uninstallPreservedProjects=true
  console.log(JSON.stringify(report,null,2))
  fs.writeFileSync(path.join(import.meta.dirname,'teste-instalação.json'),JSON.stringify(report,null,2)+'\n')
}finally{
  await browser?.close()
  if(proc&&proc.exitCode===null)proc.kill()
  if(path.dirname(tmp)===path.normalize(os.tmpdir())&&path.basename(tmp).startsWith('spectre-setup-')&&!fs.lstatSync(tmp).isSymbolicLink())fs.rmSync(tmp,{recursive:true,force:true,maxRetries:5})
}
