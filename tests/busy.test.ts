import test from 'node:test'
import assert from 'node:assert/strict'
import {once} from 'node:events'
import {mkdir,readFile} from 'node:fs/promises'
import {createServer,type IncomingMessage,type ServerResponse} from 'node:http'
import {join} from 'node:path'
import {fileURLToPath} from 'node:url'
import {chromium,type Browser,type Page} from 'playwright-core'
import {chats,families,routeTitle} from '../src/providers.ts'
import type {ApiProvider,CliProvider} from '../src/types.ts'

const shots=process.env.SPECTRE_WAIT_SHOTS
const assets=new URL('../public/',import.meta.url)
const stream='application/x-ndjson'
const elapsed=/^\p{Nd}{2}:\p{Nd}{2}$/u
type Kind='study'|'deck'|'proof'|'research'|'image'|'local'
type Automatic=CliProvider|ApiProvider

// Só a cópia em memória da entrada compilada expõe a função privada do estúdio.
const hook=`
window.tryWork=({kind,route})=>{
  if(kind==='local')return api('preview')
  if(kind==='proof')return work(tr('Preparando seu PDF…'),{},'proof')
  if(kind==='research')return work(tr('Pesquisando fontes…'),{},'research')
  if(kind==='image')return work(tr('Gerando a imagem…'),{provider:'api'},'generateImage')
  return work(kind==='deck'?tr('Escrevendo e revisando…'):tr('Analisando a venda…'),{route})
}
`

async function fixture(browser:Browser,origin:string,locale:string,width:number,errors:string[]){
  const page=await browser.newPage({locale,viewport:{width,height:width<500?844:900},serviceWorkers:'block'})
  page.setDefaultTimeout(5500)
  page.on('pageerror',error=>errors.push(error.message))
  await page.route('**/*',async route=>{
    const req=route.request(),url=new URL(req.url()),path=url.pathname
    if(url.origin===origin){
      if(path==='/api'&&req.method()==='POST'){
        const {op}=req.postDataJSON()
        if(op==='list')return route.fulfill({json:{items:[],unavailable:0}})
        if(['accept','proof','research','generateImage','preview'].includes(op))return route.continue()
      }
      if(req.method()==='GET'&&path==='/'){
        const html=await readFile(new URL('index.html',assets),'utf8')
        return route.fulfill({contentType:'text/html; charset=utf-8',
          body:html.replace('SPECTRE_LANGUAGE',locale).replace('PRISM_SESSION','fixture')})
      }
      if(req.method()==='GET'&&/^\/(?:build\/(?:interface|src)\/[\w-]+\.js|ui\/[\w-]+\.(?:png|webp|woff2|svg)|[\w-]+\.css)$/.test(path)){
        const file=new URL(path.slice(1),assets)
        if(path==='/build/interface/app.js')
          return route.fulfill({contentType:'text/javascript',body:await readFile(file,'utf8')+hook})
        return route.fulfill({path:fileURLToPath(file)})
      }
    }
    errors.push('Requisição inesperada: '+req.method()+' '+path)
    await route.abort()
  })
  await page.clock.install()
  await page.goto(origin)
  await page.locator('[data-action=new]').waitFor()
  return page
}

async function inspect(page:Page,filename?:string){
  await page.evaluate(async()=>{
    await document.fonts.ready
    await Promise.all(Array.from(document.querySelectorAll<HTMLImageElement>('#busy img'),img=>img.decode()))
  })
  const modal=page.locator('#busy[open]')
  assert.equal(await modal.getAttribute('aria-labelledby'),'activity')
  assert.equal(await page.locator('#busyStatus').getAttribute('role'),'status')
  assert.equal(await page.locator('#busyElapsed').getAttribute('dir'),'ltr')
  const box=await modal.evaluate(dialog=>{
    const rect=dialog.getBoundingClientRect()
    const controls=['#activity','#busyHint','#busyStatus','#busyElapsed','#waitnote','[data-action=cancel]']
    const bad=controls.filter(selector=>{
      const node=dialog.querySelector<HTMLElement>(selector)
      if(!node||!node.textContent?.trim())return true
      const r=node.getBoundingClientRect()
      return !r.width||!r.height||r.top<rect.top-1||r.bottom>rect.bottom+1||r.left<rect.left-1||
        r.right>rect.right+1||(node.clientWidth>0&&node.scrollWidth>node.clientWidth+1)
    })
    return {bad,overflow:dialog.scrollWidth>dialog.clientWidth+1||dialog.scrollHeight>dialog.clientHeight+1,
      x:rect.x,y:rect.y,right:rect.right,bottom:rect.bottom}
  })
  const {width,height}=page.viewportSize()!
  assert.deepEqual(box.bad,[])
  assert(!box.overflow&&box.x>=0&&box.y>=0&&box.right<=width&&box.bottom<=height,JSON.stringify(box))
  if(!shots||!filename)return
  const x=Math.max(0,Math.floor(box.x)-42),y=Math.max(0,Math.floor(box.y)-42)
  const clip={x,y,width:Math.min(width,Math.ceil(box.right)+42)-x,height:Math.min(height,Math.ceil(box.bottom)+42)-y}
  await page.screenshot({path:join(shots,filename),clip})
}

test('espera · fases da resposta, tempo, cancelamento, JSON comum e leiaute em português e persa',async t=>{
  // Somente o transporte das respostas controladas usa loopback. Não há servidor
  // do produto, conta, biblioteca ou conexão real com um provedor.
  const server=createServer()
  const errors:string[]=[]
  let browser:Browser|undefined
  t.after(async()=>{await browser?.close();server.close();server.closeAllConnections()})
  server.listen(0,'127.0.0.1')
  await once(server,'listening')
  const address=server.address()
  assert(address&&typeof address==='object')
  const origin='http://127.0.0.1:'+address.port
  browser=await chromium.launch({channel:'chrome'}).catch(()=>chromium.launch({channel:'msedge'}))
  if(shots)await mkdir(shots,{recursive:true})

  async function begin(page:Page,kind:Kind='study',route:Automatic='codex'){
    const request=once(server,'request',{signal:AbortSignal.timeout(6500)})
    const done=page.evaluate(async args=>{
      const win=window as typeof window&{tryWork:(value:typeof args)=>Promise<unknown>}
      try{return {value:await win.tryWork(args)}}
      catch(e){return {name:(e as Error).name,error:(e as Error).message}}
    },{kind,route})
    const [req,res]=await request as [IncomingMessage,ServerResponse]
    req.resume()
    assert.equal(req.url,'/api')
    if(kind==='local')res.setHeader('Content-Type','application/json')
    else{
      assert(req.headers.accept?.includes(stream),'A espera precisa solicitar progresso por NDJSON.')
      await page.locator('#busy[open]').waitFor()
      res.setHeader('Content-Type',stream+'; charset=utf-8')
    }
    const phase=(name:string)=>res.write(JSON.stringify({phase:name})+'\n')
    return {res,done,phase}
  }

  for(const [locale,width,filename] of [['pt-BR',1440,'desktop.png'],['pt-BR',390,'mobile.png'],['fa',390,'fa.png']] as const){
    const page=await fixture(browser,origin,locale,width,errors)
    const modal=page.locator('#busy'),status=page.locator('#busyStatus'),timer=page.locator('#busyElapsed')
    const waitStatus=(text:string)=>status.and(page.getByText(text,{exact:true})).waitFor()
    const {res,done,phase}=await begin(page)
    phase('preparing')
    if(locale==='pt-BR'){
      await waitStatus('Preparando o pedido…')
      phase('connecting')
      await waitStatus('Verificando a conexão com o Codex…')
    }
    // Exercita a leitura incremental de uma mesma linha em duas entregas.
    res.write('{"phase":"pro')
    await timer.filter({hasText:elapsed}).waitFor()
    res.write('vider"}\n')
    await waitStatus(locale==='pt-BR'?'Aguardando a resposta do Codex…':'در انتظار پاسخ Codex…')
    if(locale==='pt-BR'){
      assert.equal(await page.locator('#activity').innerText(),'Analisando a venda…')
      assert.equal(await page.locator('#busyHint').innerText(),'Pode levar alguns minutos.')
    }else{
      assert.equal(await page.locator('html').getAttribute('dir'),'rtl')
      assert.match(await status.innerText(),/\p{Script=Arabic}/u)
    }
    phase('processing')
    await waitStatus(locale==='pt-BR'?'O Codex está processando seu pedido…':'Codex در حال پردازش درخواست شماست…')
    const initial=await timer.innerText()
    await page.clock.runFor(4200)
    assert.match(await timer.innerText(),elapsed)
    assert.notEqual(await timer.innerText(),initial)
    await inspect(page,filename)
    if(width<500){
      await page.setViewportSize({width:320,height:568})
      await inspect(page)
      const closed=once(res,'close',{signal:AbortSignal.timeout(6000)})
      if(locale==='fa')await page.keyboard.press('Escape')
      else await modal.locator('[data-action=cancel]').click()
      await modal.waitFor({state:'hidden'})
      await closed
      assert.equal((await done).name,'AbortError')
      await page.close()
      continue
    }
    await page.clock.fastForward(21000)
    await waitStatus('Ainda aguardando uma atualização do estúdio…')
    await page.clock.fastForward(40000)
    assert.match(await timer.innerText(),/^01:[0-5]\d$/)
    phase('checking')
    await waitStatus('Conferindo a resposta…')
    // Faz a leitura atravessar a divisão de um caractere UTF-8 entre blocos.
    const final=Buffer.from('{"phase":"saving"}\n{"result":{"text":"cerâmica"}}\n')
    const cut=final.indexOf('â')+1
    res.write(final.subarray(0,cut))
    await waitStatus('Salvando o resultado…')
    res.end(final.subarray(cut))
    await modal.waitFor({state:'hidden'})
    assert.deepEqual(await done,{value:{text:'cerâmica'}})
    const idle=await timer.textContent()
    await page.clock.runFor(2200)
    assert.equal(await timer.textContent(),idle)

    const broken=await begin(page,'proof')
    broken.phase('rendering')
    await waitStatus('Montando as páginas…')
    assert.match(await timer.innerText(),/^00:/)
    assert.equal(await page.locator('#waitnote').innerText(),'O PDF é gerado neste computador.')
    broken.phase('inspecting')
    await waitStatus('Conferindo o PDF…')
    broken.res.end('{"error":"Falha controlada."}\n')
    await modal.waitFor({state:'hidden'})
    assert.equal((await broken.done).error,'Falha controlada.')

    const partial=await begin(page,'research')
    partial.phase('research')
    await waitStatus('Consultando as fontes autorizadas…')
    partial.phase('desconhecida')
    await waitStatus('O pedido continua em andamento.')
    partial.res.end('{"result":')
    await modal.waitFor({state:'hidden'})
    assert.match((await partial.done).error??'',/resposta do estúdio foi interrompida/)

    const legacy=await begin(page,'deck')
    legacy.res.setHeader('Content-Type','application/json')
    legacy.res.flushHeaders()
    await page.clock.runFor(3500)
    await waitStatus('O pedido continua em andamento.')
    assert.equal(await page.locator('#activity').innerText(),'Escrevendo e revisando…')
    await inspect(page,'sem-etapa.png')
    legacy.res.end('{"ok":true}')
    await modal.waitFor({state:'hidden'})
    assert.deepEqual(await legacy.done,{value:{ok:true}})
    const local=await begin(page,'local')
    await page.clock.runFor(1200)
    await page.locator('.slowProgress .busyStatus',{hasText:'Preparando a prévia…'}).waitFor()
    assert(!await modal.isVisible())
    local.res.end('{"ok":true}')
    assert.deepEqual(await local.done,{value:{ok:true}})
    assert.equal(await page.locator('.slowProgress').count(),0)
    await page.close()
  }

  // Cada origem usa uma página nova. A geração de imagem informa provider
  // em vez de route, como ocorre nas solicitações do painel de materiais.
  const routes=chats.flatMap(chat=>[families[chat].cli,families[chat].api])
  for(const route of [...routes.filter(id=>id!=='codex'),'image'] as const){
    const image=route==='image'
    const name=routeTitle(image?'openai':route)
    await t.test((image?'Imagem via ':'')+name,async sub=>{
      const page=await fixture(browser!,origin,'pt-BR',1440,errors)
      sub.after(()=>page.close())
      const modal=page.locator('#busy'),status=page.locator('#busyStatus')
      const {res,done,phase}=await begin(page,image?'image':'deck',image?'openai':route)
      phase('provider')
      const reply='Aguardando a resposta '+(image||route==='openai'?'da ':'do ')+name+'…'
      await status.and(page.getByText(reply,{exact:true})).waitFor()
      assert.equal(await page.locator('#activity').innerText(),image?'Gerando a imagem…':'Escrevendo e revisando…')
      assert.doesNotMatch(await modal.innerText(),/Codex/i)
      await page.clock.runFor(4200)
      assert.equal(await status.innerText(),reply)
      await inspect(page,route==='claude-code'?'claude.png':route==='gemini'?'gemini.png':undefined)
      if(!image){
        // Mesmo se outro terminal ou API começar a reportar processamento,
        // a mensagem deve continuar atribuindo a ação ao provedor em uso.
        phase('processing')
        await status.filter({hasText:'está processando seu pedido…'}).waitFor()
        assert((await status.innerText()).includes(name))
        assert.doesNotMatch(await modal.innerText(),/Codex/i)
      }
      phase('receiving')
      await status.and(page.getByText('Recebendo a resposta…',{exact:true})).waitFor()
      phase('checking')
      await status.and(page.getByText('Conferindo a resposta…',{exact:true})).waitFor()
      res.end('{"result":{"ok":true}}\n')
      await modal.waitFor({state:'hidden'})
      assert.deepEqual(await done,{value:{ok:true}})
    })
  }
  assert.deepEqual(errors,[])
})

