import test,{after} from 'node:test'
import assert from 'node:assert/strict'
import {mkdtemp,readFile,readdir,rm,writeFile} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import {tmpdir} from 'node:os'
import {basename,dirname,join,resolve} from 'node:path'
import type {Project} from '../src/types.ts'

const temp=await mkdtemp(join(tmpdir(),'spectre-release-'))
const home=join(temp,'projetos')
process.env.SPECTRE_HOME=process.env.PRISM_HOME=home
process.env.LOCALAPPDATA=join(temp,'perfil')
delete process.env.PRISM_TEST_CODEX
const db=await import('../src/storage.ts')
assert.equal(db.home,home)
const {serve}=await import('../src/server.ts')
const {server,origin}=await serve()
after(async()=>{
  server.closeAllConnections()
  await new Promise<void>(done=>server.close(()=>done()))
  assert.equal(dirname(resolve(temp)),resolve(tmpdir()))
  assert.match(basename(temp),/^spectre-release-[\w-]+$/)
  await rm(temp,{recursive:true,force:true,maxRetries:3})
})

// A única conexão é com a própria instância de teste em loopback. Não chamar
// a abertura de pastas do sistema nem a verificação externa dos endereços.
assert.match(origin,/^http:\/\/127\.0\.0\.1:\d+$/)
const html=await (await fetch(origin,{redirect:'error'})).text()
const token=html.match(/name="prism" content="([^"]+)"/)?.[1]
assert(token)
type Input=Record<string,unknown>
const post=(op:string,p?:Project,fields:Input={})=>fetch(origin+'/api',{
  method:'POST',redirect:'error',headers:{origin,'x-prism':token,'content-type':'application/json'},
  body:JSON.stringify({op,id:p?.id,rev:p?.rev,...fields})
})
async function json(op:string,p?:Project,fields:Input={}){
  const response=await post(op,p,fields)
  const body=await response.json()
  assert.equal(response.status,200,op+' · '+(body.error??response.status))
  return body
}
async function change(op:string,p?:Project,fields:Input={}):Promise<Project>{
  const body=await json(op,p,fields)
  assert(body.project)
  return body.project
}
async function blocked(op:string,p:Project,fields:Input,why:RegExp){
  const response=await post(op,p,fields)
  assert.equal(response.status,400,op)
  assert.match((await response.json()).error,why)
  assert.equal((await db.load(p.id)).rev,p.rev)
}
async function pdf(op:'pdf'|'proofPDF',p:Project){
  const response=await post(op,p)
  assert.equal(response.status,200)
  assert.equal(response.headers.get('content-type'),'application/pdf')
  assert.match(response.headers.get('content-disposition')!,/filename="apresentacao\.pdf"/)
  assert.equal(response.headers.get('cache-control'),'no-store')
  const bytes=Buffer.from(await response.arrayBuffer())
  assert.equal(bytes.subarray(0,5).toString(),'%PDF-')
  return bytes
}
async function review(){
  async function demo(p:Project){
    const job=await json('prompt',p)
    assert.equal(job.demo,true)
    return change('accept',p,{key:job.key,route:'demo'})
  }
  let p=await change('new',undefined,{sample:true,sampleEdition:'barro',language:'pt'})
  p=await change('brief',p,{brief:p.brief,to:'study'})
  p=await demo(p)
  p=await change('strategy',p,{story:p.study!.story})
  p=await change('art',p,{art:p.study!.art,refinement:''})
  p=await demo(p)
  assert.equal(p.step,'review')
  assert.equal(p.edition,1)
  return p
}
const production=(p:Project,n=p.edition)=>join(db.directory(p.id),'06-production',db.edition({...p,edition:n}))
const delivery=(p:Project)=>join(db.directory(p.id),'07-delivery')
const hash=(b:Buffer)=>createHash('sha256').update(b).digest('hex')

test('A prova 16:9 fica privada. Só os bytes aprovados são liberados na pasta do comprador',async()=>{
  let p=await review()
  p=await change('format',p,{format:'horizontal'})
  p=await change('proof',p)
  assert.equal(p.step,'review')
  assert.equal(p.checks?.status,'proof')
  assert.equal(p.checks?.format,'16:9')
  const bytes=await pdf('proofPDF',p)
  assert.equal(hash(bytes),p.proof?.hash)
  assert(bytes.equals(await readFile(join(production(p),'prova.pdf'))))
  assert(!(await readdir(db.directory(p.id))).includes('07-delivery'))
  await blocked('pdf',p,{},/não foi liberado/i)
  await blocked('export',p,{confirm:false},/etapa|conferência|confirm/i)
  const proofHash=p.proof!.hash
  p=await change('export',p,{confirm:true})
  assert.equal(p.step,'delivery')
  assert.equal(p.release?.hash,proofHash)
  assert.equal(p.release?.format,'horizontal')
  assert.equal(p.checks?.status,'released')
  assert((await pdf('pdf',p)).equals(bytes))
  await blocked('proofPDF',p,{},/nova prova/i)
  const folder=await db.deliveryFolder(p)
  assert.equal(folder,delivery(p))
  assert.deepEqual(await readdir(folder),['apresentacao.pdf'])
  assert(bytes.equals(await readFile(join(folder,'apresentacao.pdf'))))
  const checks=JSON.parse(await readFile(join(production(p),'checks.json'),'utf8'))
  assert.equal(checks.approval.human,true)
  assert.equal(checks.hash,proofHash)
  assert.equal(checks.inspection.pages,p.deck!.pages.length)
  await writeFile(join(folder,'apresentacao.pdf'),'alterada')
  await assert.rejects(db.deliveryFolder(p),/pasta de entrega mudou/i)
  assert((await pdf('pdf',p)).equals(bytes))
  await writeFile(join(production(p),'apresentacao.pdf'),'alterada')
  await blocked('pdf',p,{},/mudou após a aprovação/i)
})

test('Escolher outra edição conserva o trabalho atual e entrega o texto e o formato selecionados',async()=>{
  let p=await review()
  const original=structuredClone(p.deck!)
  p=await change('proof',p)
  p=await change('format',p,{format:'horizontal'})
  assert.equal(p.proof,undefined)
  await blocked('proofPDF',p,{},/nova prova/i)
  const modified=structuredClone(p.deck!)
  modified.pages[1].body='Uma amostra ajuda o chef a avaliar a montagem da porção.'
  p=await change('edit',p,{deck:modified})
  assert.equal(p.edition,3)
  await blocked('proof',p,{edition:998},/consulta|versão/i)
  const previous=await json('preview',p,{edition:1})
  assert.equal(previous.display.format,'vertical')
  assert.deepEqual(previous.display.pages,original.pages)
  assert.equal(previous.history.length,3)
  p=await change('proof',p,{edition:1})
  assert.equal(p.proof?.edition,1)
  assert.equal(p.checks?.format,'4:5')
  const bytes=await pdf('proofPDF',p)
  p=await change('export',p,{edition:1,confirm:true})
  p=await change('load',p)
  assert.deepEqual([p.edition,p.exported,p.release?.edition],[3,1,1])
  assert.equal(p.format,'horizontal')
  assert.equal(p.release?.format,'vertical')
  assert.deepEqual(p.deck,modified)
  assert.deepEqual((await json('preview',p)).display.pages,original.pages)
  assert(bytes.equals(await pdf('pdf',p)))
  assert(bytes.equals(await readFile(join(production(p,1),'apresentacao.pdf'))))
  assert(!(await readdir(production(p))).includes('apresentacao.pdf'))
  p=await change('back',p)
  assert.deepEqual((await json('preview',p)).display.pages,modified.pages)
  await blocked('pdf',p,{},/não foi liberado/i)
})

test('Uma prova adulterada bloqueia a leitura e a exportação. Arquivos alheios impedem a entrega',async()=>{
  let p=await change('proof',await review())
  const path=join(production(p),'prova.pdf')
  const bytes=await readFile(path)
  bytes[bytes.length-1]^=1
  await writeFile(path,bytes)
  await blocked('proofPDF',p,{},/prova foi alterada/i)
  await blocked('export',p,{confirm:true},/prova foi alterada/i)
  assert(!(await readdir(db.directory(p.id))).includes('07-delivery'))
  p=await change('proof',p)
  await db.write(p.id,'07-delivery/nota.txt','Arquivo de teste.')
  await blocked('export',p,{confirm:true},/outros arquivos/i)
  assert.deepEqual(await readdir(delivery(p)),['nota.txt'])
  assert.equal(await readFile(join(delivery(p),'nota.txt'),'utf8'),'Arquivo de teste.')
  const privateFiles=await readdir(production(p))
  assert(!privateFiles.includes('apresentacao.pdf')&&!privateFiles.includes('checks.json'))
  const report=JSON.parse(await readFile(join(production(p),'qualidade.json'),'utf8'))
  assert.equal(report.status,'proof')
  assert.equal(report.approval,undefined)
  assert.equal((await db.load(p.id)).step,'review')
  await blocked('pdf',p,{},/não foi liberado/i)
})

test('O aceite de alertas não ignora um bloqueador nem substitui a autorização de cada link',async()=>{
  let p=await review()
  const deck=structuredClone(p.deck!)
  deck.pages.at(-1)!.body='Responda à mensagem ou acesse [inserir link].'
  p=await change('edit',p,{deck})
  const {report}=await json('preview',p)
  assert(report.issues.some((x:{code:string,severity:string})=>x.code==='placeholder'&&x.severity==='critical'))
  await blocked('export',p,{confirm:true,acceptRisks:true},/Página 5/i)
  const url='https://louca.com.br/agenda'
  deck.pages.at(-1)!.body='Responda à mensagem com a peça escolhida ou acesse '+url+'.'
  p=await change('edit',p,{deck})
  assert.deepEqual((await json('preview',p)).report.links,[url])
  await blocked('export',p,{confirm:true,links:[url]},/alertas importantes/i)
  await blocked('export',p,{confirm:true,acceptRisks:true,links:[url+'-outro']},/autorize os links/i)
  p=await change('proof',p)
  assert.deepEqual(p.checks?.links,[])
  const unsigned=p.proof!.hash
  p=await change('export',p,{confirm:true,acceptRisks:true,links:[url]})
  assert.notEqual(p.release?.hash,unsigned)
  assert.deepEqual(p.checks?.links,[{page:5,url}])
  assert.deepEqual(p.checks?.approval,{human:true,important:true,links:[url]})
})
