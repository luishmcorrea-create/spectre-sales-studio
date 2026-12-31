import test from 'node:test'
import {once} from 'node:events'
import assert from 'node:assert/strict'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { mkdtemp, rm, readFile } from 'node:fs/promises'
import { exampleBrief } from '../src/example.ts'
import type { Project } from '../src/types.ts'
const base=await mkdtemp(join(tmpdir(),'prism-fluxo-'))
process.env.SPECTRE_HOME=base
const {load, directory}=await import('../src/storage.ts')
const {action,createProject,briefOf}=await import('../src/workflow.ts')
async function change(p:Project,op:string,data:Record<string,unknown>={}){
 const r=await action(structuredClone(p),{op,rev:p.rev,...data})
 if(!('project' in r)||!r.project)throw Error('Esperava projeto salvo.')
 return r.project
}
async function demo(p:Project){
 const r=await action(p,{op:'prompt',rev:p.rev})
 if(!('demo' in r)||!r.demo)throw Error('Demonstração indisponível.')
 return change(p,'accept',{key:r.key,route:'demo'})
}
test.after(async()=>{await rm(base,{recursive:true,force:true})})
test('rejeita anexos binários, inválidos e extensos, restringe caminhos',()=>{
 assert.throws(()=>directory('../privado'))
 assert.throws(()=>directory('c:\\outro'))
 for(const [name,text] of [['relatorio.pdf','teste'],['../x.md','segredo'],['file.txt','t\u0000x'],['a.txt','x'.repeat(24001)]]){
  assert.throws(()=>briefOf({...exampleBrief,sources:[{name,text}]}))
 }
 const b=briefOf({...exampleBrief,sources:[{name:'nota.txt',text:'privado'}]})
 assert(!b.sources[0].share&&!b.sources[0].publish)
})
test('rascunho preservado, outra revisão e resposta sem consentimento bloqueadas',async()=>{
 const p=await createProject()
 const planned=await change(p,'brief',{brief:exampleBrief,to:'study'})
 assert.equal(planned.research?.mode,'review')
 await assert.rejects(action(planned,{op:'prompt',rev:planned.rev}),/Confira as fontes/)
 await assert.rejects(change(planned,'accept',{route:'codex',key:'inválido'}),/Confira as fontes/)
 const newer=await change(planned,'research',{kind:'select',mode:'limited'})
 assert.equal((await load(p.id)).step,'study')
 await assert.rejects(change(p,'brief',{brief:exampleBrief}),/atualiz/)
 await assert.rejects(change(newer,'accept',{route:'codex',key:'inválido'}),/prévia/)
 const job=await action(newer,{op:'prompt',rev:newer.rev})
 assert('key' in job)
 await assert.rejects(change(newer,'accept',{route:'codex',key:job.key}),/autorize/)
 await assert.rejects(change(newer,'accept',{route:'demo',key:job.key}),/exemplo/)
 assert.equal((await load(p.id)).rev,newer.rev)
})
test('a aprovação valida a arte, revisões e entregas só seguem após confirmação', async()=>{
 let p=await createProject(true)
 const invalid=structuredClone(exampleBrief)
 invalid.sources[1].share=true
 await assert.rejects(change(p,'brief',{brief:invalid}),/nota antiga/)
 p=await change(p,'brief',{brief:p.brief,to:'study'})
 p=await demo(p)
 p=await change(p,'strategy',{story:p.study!.story})
 const art=p.study!.art
 await assert.rejects(change(p,'art',{art:{...art,colors:['#ffffff','#fffeee','#111111']},refinement:''}),/contraste/)
 p=await change(p,'art',{art,refinement:''})
 p=await demo(p)
 assert.equal(p.step,'review')
 await assert.rejects(change(p,'export',{confirm:false}))
 const revised=structuredClone(p.deck!)
 revised.pages[1].body='Sua amostra chega em dois dias.'
 await assert.rejects(change(p,'edit',{deck:revised}),/fonte|ficha/)
 revised.pages[1].body='Uma amostra ajuda o chef a avaliar a montagem da porção.'
 p=await change(p,'edit',{deck:revised})
 assert.equal(p.edition,2)
 assert(!(await readFile(join(directory(p.id),'06-production/v001/deck.json'),'utf8')).includes(revised.pages[1].body))
 assert((await readFile(join(directory(p.id),'06-production/v002/deck.json'),'utf8')).includes(revised.pages[1].body))
 for(const next of ['deck','art','strategy','study']){
   p=await change(p,'back')
   assert.equal(p.step,next)
 }
 assert(!p.study&&!p.deck&&!p.art)
})
test('a sessão local exige origem e identificador válidos',async t=>{
 const {serve}=await import('../src/server.ts')
 const {origin,server}=await serve()
 t.after(()=>{server.close()})
 const token=(await (await fetch(origin)).text()).match(/name="prism" content="(.*?)"/)![1]
 const request=(o:string,key:string)=>fetch(origin+'/api',{method:'POST',headers:{origin:o,'x-prism':key,'content-type':'application/json'},body:'{"op":"list"}'})
 assert.equal((await request('https://example.org',token)).status,403)
 assert.equal((await request(origin,'')).status,403)
 assert.equal((await request(origin,token)).status,200)
 assert.equal((await fetch(origin+'/project.json')).status,404)
})

test('encerramento libera conexões abertas pelo navegador sem pedido HTTP',async t=>{
 const {serve}=await import('../src/server.ts')
 const {createConnection}=await import('node:net')

 const {origin,server}=await serve()
 const socket=createConnection(Number(new URL(origin).port),'127.0.0.1')
 let timer:ReturnType<typeof setTimeout>
 t.after(()=>{clearTimeout(timer);socket.destroy();server.closeAllConnections();server.close()})
 await once(socket,'connect')
 const token=(await (await fetch(origin)).text()).match(/name="prism" content="(.*?)"/)![1]
 const closed=once(server,'close')
 const result=await fetch(origin+'/api',{method:'POST',headers:{origin,'x-prism':token,'content-type':'application/json'},body:'{"op":"shutdown"}'})
 assert.deepEqual(await result.json(),{closed:true})
 await Promise.race([closed,new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('Conexão pendente')),1800)})])
})
