import { createServer } from 'node:http'
import { randomBytes } from 'node:crypto'
import { spawn } from 'node:child_process'
import { readFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { resolve } from 'node:path'
import { list, load, pdfFor, deliveryFolder, readLanguage, saveLanguage } from './storage.ts'
import { proofFile } from './release.ts'
import { action, createProject } from './workflow.ts'
import { Connections } from './connections.ts'
import type {WorkPhase,ReportPhase} from './types.ts'

const files:Record<string,string>={
  '/build/interface/progress.js':'text/javascript; charset=utf-8',
  '/proof.css':'text/css; charset=utf-8',
  '/build/src/meeting.js':'text/javascript; charset=utf-8',
  '/build/interface/locale-six.js':'text/javascript; charset=utf-8',
  '/build/interface/link-state.js':'text/javascript; charset=utf-8',
  '/build/interface/quality-copy.js':'text/javascript; charset=utf-8',
  '/build/interface/proof.js':'text/javascript; charset=utf-8',
  '/build/interface/proof-copy.js':'text/javascript; charset=utf-8',
  '/build/src/casa-layout.js':'text/javascript; charset=utf-8',
  '/build/src/casa.js':'text/javascript; charset=utf-8',
  '/build/src/samples.js':'text/javascript; charset=utf-8',
  '/build/interface/depth-copy.js':'text/javascript; charset=utf-8',
  '/build/interface/edition.js':'text/javascript; charset=utf-8',
  '/build/src/chave-layout.js':'text/javascript; charset=utf-8',
  '/build/src/chave.js':'text/javascript; charset=utf-8',
  '/ui/chave.json':'application/json; charset=utf-8',
  '/ui/casa.json':'application/json; charset=utf-8',
  '/build/src/languages.js':'text/javascript; charset=utf-8',
  '/build/interface/research-copy.js':'text/javascript; charset=utf-8',
  '/build/interface/sample-copy.js':'text/javascript; charset=utf-8',
  '/build/interface/story-copy.js':'text/javascript; charset=utf-8',
  '/build/interface/art-copy.js':'text/javascript; charset=utf-8',
  '/build/interface/i18n.js':'text/javascript; charset=utf-8',
  '/build/interface/core-copy.js':'text/javascript; charset=utf-8',
  '/build/interface/catalogue.js':'text/javascript; charset=utf-8',
  '/build/interface/terms.js':'text/javascript; charset=utf-8',
  '/languages.css':'text/css; charset=utf-8',
  '/':'text/html; charset=utf-8',
  '/brand.css':'text/css; charset=utf-8',
  '/narrative.css':'text/css; charset=utf-8',
  '/direction.css':'text/css; charset=utf-8',
  '/build/src/brand.js':'text/javascript; charset=utf-8',
  '/build/src/design.js':'text/javascript; charset=utf-8',
  '/build/src/example.js':'text/javascript; charset=utf-8',
  '/build/src/narrative.js':'text/javascript; charset=utf-8',
  '/build/interface/narrative.js':'text/javascript; charset=utf-8',
  '/build/interface/direction.js':'text/javascript; charset=utf-8',
  '/build/interface/refine.js':'text/javascript; charset=utf-8',
  '/app.css':'text/css; charset=utf-8',
  '/research.css':'text/css; charset=utf-8',
  '/materials.css':'text/css; charset=utf-8',
  '/build/interface/research.js':'text/javascript; charset=utf-8',
  '/build/interface/materials.js':'text/javascript; charset=utf-8',
  '/studio.css':'text/css; charset=utf-8',
  '/connect.css':'text/css; charset=utf-8',
  '/ui/manrope.woff2':'font/woff2',
  '/ui/instrument.woff2':'font/woff2',
  '/ui/eclipse.webp':'image/webp',
  '/ui/lentes.webp':'image/webp',
  '/build/interface/icons.js':'text/javascript; charset=utf-8',
  '/ui/orbita.png':'image/png',
  '/build/interface/connect.js':'text/javascript; charset=utf-8',
  '/build/interface/visual.js':'text/javascript; charset=utf-8',
  '/build/interface/feedback.js':'text/javascript; charset=utf-8',
  '/build/interface/app.js':'text/javascript; charset=utf-8',
  '/build/src/providers.js':'text/javascript; charset=utf-8',
  '/build/src/questions.js':'text/javascript; charset=utf-8'
}
function launch(target:string) {
  return new Promise<void>((ok,fail)=>{
    const program=process.platform==='win32'?'explorer.exe':process.platform==='darwin'?'open':'xdg-open'
    const child=spawn(program,[target],{shell:false,detached:true,windowsHide:true,stdio:'ignore'})
    child.once('error',()=>fail(Error('Não foi possível abrir automaticamente. Use o endereço exibido.')))
    child.once('spawn',()=>{child.unref();ok()})
  })
}
export async function serve(port=0) {
  let origin=''
  const desk=new Connections()
  const token=randomBytes(32).toString('hex')
  const server=createServer(async(req,res)=>{
    res.setHeader('Cache-Control','no-store')
    res.setHeader('X-Content-Type-Options','nosniff')
    res.setHeader('Referrer-Policy','no-referrer')
    res.setHeader('Cross-Origin-Resource-Policy','same-origin')
    res.setHeader('Content-Security-Policy',"default-src 'none'; font-src 'self' data:; style-src 'self' 'unsafe-inline'; img-src 'self' data:; script-src 'self'; connect-src 'self'; base-uri 'none'; frame-src 'self' blob:; frame-ancestors 'none'; form-action 'none'")
    let streaming=false
    const json=(data:unknown,status=200)=>{
      if(streaming){
        if(!res.destroyed)res.end(JSON.stringify(status===200?{result:data}:data)+'\n')
        return
      }
      res.writeHead(status,{'Content-Type':'application/json; charset=utf-8'})
      res.end(JSON.stringify(data))
    }
    try{
      if(!origin || 'http://'+req.headers.host!==origin)return json({error:'Origem inválida.'},403)
      const path=req.url||''
      if(req.method==='GET'&&Object.hasOwn(files,path)){
        const file=await readFile(new URL('../public'+(path==='/'?'/index.html':path),import.meta.url))
        res.writeHead(200,{'Content-Type':files[path]})
        return res.end(path==='/'?file.toString('utf8').replace('PRISM_SESSION',token).replace('SPECTRE_LANGUAGE',await readLanguage()):file)
      }
      if(req.method!=='POST'||path!=='/api')return json({error:'Endereço inválido.'},404)
      if(req.headers.origin!==origin || req.headers['x-prism']!==token || req.headers['content-type']!=='application/json')
        return json({error:'Sessão encerrada. Recarregue a página.'},403)
      const chunks:Buffer[]=[]
      let size=0
      for await(const chunk of req) {
        size+=chunk.length
        if(size>14000000)return json({error:'O material ultrapassa o limite local.'},413)
        chunks.push(chunk)
      }
      const body=JSON.parse(Buffer.concat(chunks).toString('utf8'))
      if(!body||typeof body!=='object'||Array.isArray(body))throw Error('Solicitação inválida.')
      if(size>550000&&body.op!=='upload'&&body.op!=='extract')return json({error:'Reduza a quantidade de texto.'},413)
      const perform=async(task:(signal:AbortSignal,report?:ReportPhase)=>Promise<unknown>)=>{
        const controller=new AbortController()
        res.once('close',()=>{if(!res.writableEnded)controller.abort()})
        if(req.headers.accept!=='application/x-ndjson')return json(await task(controller.signal))
        // Um pedido, etapas fixas e um único resultado. Nunca retransmitir
        // saídas parciais, identificadores ou diagnósticos do provedor.
        res.writeHead(200,{'Content-Type':'application/x-ndjson; charset=utf-8'})
        streaming=true
        let current:WorkPhase='preparing'
        const report=(phase:WorkPhase)=>{
          current=phase
          if(!res.destroyed&&!res.writableEnded)res.write(JSON.stringify({phase})+'\n')
        }
        report(current)
        const pulse=setInterval(()=>report(current),8000)
        try{return json(await task(controller.signal,report))}
        finally{clearInterval(pulse)}
      }
      if(body.op==='account')return json(await desk.status(body.provider))
      if(body.op==='detect')return await perform(signal=>desk.detect(body.provider,signal))
      if(body.op==='probe'||body.op==='forget')return await perform((signal,report)=>desk.manage(body,signal,report))
      if(body.op==='shutdown'){
        desk.close()
        // Release speculative browser connections that have no HTTP request yet.
        // Stop the local service only after acknowledging the explicit shutdown.
        res.once('finish',()=>server.closeAllConnections())
        server.close()
        json({closed:true})
        return
      }
      if(body.op==='list')return json(await list())
      if(body.op==='language')return json(await saveLanguage(body.language))
      if(body.op==='new')return json({project:await createProject(body.sample===true,body.provider,body.chat,body.language,body.sampleEdition)})
      if(typeof body.id!=='string')throw Error('Projeto ausente.')
      const p=await load(body.id)
      if(body.op==='load')return json({project:p})
      if(body.op==='folder'){
        const path=await deliveryFolder(p)
        await launch(path)
        return json({path})
      }
      if(body.op==='pdf'||body.op==='proofPDF'){
        const bytes=body.op==='pdf'?await pdfFor(p):await proofFile(p)
        res.writeHead(200,{'Content-Type':'application/pdf','Content-Disposition':'attachment; filename="apresentacao.pdf"'})
        return res.end(bytes)
      }
      return await perform((signal,report)=>action(p,body,signal,desk,report))
    }catch(err){
      const message=err instanceof SyntaxError?'O texto recebido não é um JSON válido.':
        err instanceof Error && !('code' in err) && !(err instanceof TypeError)?err.message:'Falha local. Confira o projeto, a instalação do navegador e a permissão de gravação.'
      if((streaming||!res.headersSent)&&!res.destroyed)json({error:message},400)
    }
  })
  await new Promise<void>((ok,fail)=>{server.once('error',fail);server.listen(port,'127.0.0.1',ok)})
  server.once('close',()=>desk.close())
  const addr=server.address()
  if(!addr||typeof addr==='string')throw Error('Porta local indisponível.')
  origin='http://127.0.0.1:'+addr.port
  return {server,origin}
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)) {
  const {origin}=await serve()
  console.log('\n  Spectre Sales Studio\n  '+origin+'/\n\n  Deixe esta janela aberta. Para encerrar, use Ctrl+C.\n')
  if(process.argv.includes('--open'))launch(origin+'/').catch(e=>console.log(e.message))
}
