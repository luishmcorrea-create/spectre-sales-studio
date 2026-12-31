import {test,after} from 'node:test'
import assert from 'node:assert/strict'
import {mkdtemp,readFile,rm} from 'node:fs/promises'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import type {Project,Art} from '../src/types.ts'
import {exampleStudy} from '../src/example.ts'
import {parseStudy,task} from '../src/tasks.ts'
import {identities} from '../src/design.ts'
import {exampleBrief} from '../src/example.ts'

const base=await mkdtemp(join(tmpdir(),'spectre-aprovacao-'))
process.env.SPECTRE_HOME=base
after(async()=>rm(base,{force:true,recursive:true}))
const {action,createProject,parse}=await import('../src/workflow.ts')
const {demoPages}=await import('../src/approvals.ts')
const {protectGuides}=await import('../src/approvals.ts')
const {load,home}=await import('../src/storage.ts')
assert.equal(home,base,'As aprovações de teste só podem escrever na pasta temporária.')
const {Connections}=await import('../src/connections.ts')
type Data=Record<string,unknown>
const run=(p:Project,op:string,d:Data={})=>action(structuredClone(p),{op,rev:p.rev,...d})
const save=async(p:Project,op:string,d:Data={})=>{
 const result=await run(p,op,d)
 assert('project' in result&&result.project)
 return result.project
}
const content=(prompt:string)=>JSON.parse(prompt.split('DADOS AUTORIZADOS\n\n')[1])
const file=async(p:Project,name:string)=>JSON.parse(await readFile(join(base,p.id,name),'utf8'))
async function demo(p:Project){
 const job=await run(p,'prompt')
 assert('key' in job)
 return save(p,'accept',{key:job.key,route:'demo'})
}
async function script(){
 const p=await createProject(true)
 return demo(await save(p,'brief',{to:'study',brief:p.brief}))
}
const strategy=(p:Project)=>save(p,'strategy',{narrative:p.narrative})
const approve=(p:Project,art:Art)=>save(p,'art',{art,refinement:''})

test('o contrato novo de estudo aceita direção, argumento e transição e ainda lê estudos antigos',()=>{
 const complete={...exampleStudy,art:{...identities[1].art,background:'fixed'},story:exampleStudy.story.map(x=>({...x,argument:'Texto para o comprador.',transition:'Preparar a próxima decisão.'}))}
 const {schema}=task('study',{brief:exampleBrief})
 assert.match(JSON.stringify(schema),/transition/)
 assert.match(JSON.stringify(schema),/technical/)
 assert.deepEqual(parseStudy(JSON.stringify(complete)),complete)
 assert.deepEqual(parseStudy(JSON.stringify(exampleStudy)),exampleStudy)
 assert.throws(()=>parseStudy(JSON.stringify({...complete,art:{...complete.art,style:'script'}})),/style/)
 assert.throws(()=>parseStudy(JSON.stringify({...complete,story:complete.story.map(x=>({...x,argument:'z'.repeat(181)}))})),/180/)
})

test('arte, fatos, roteiro e composição local têm aprovações independentes e inspecionáveis',async()=>{
 const first=await script()
 const art=await strategy(first)
 const approved=await approve(art,identities[1].art)
 const review=await demo(approved)
 const deck=await save(review,'back')
 const editing=await save(deck,'back')
 const second=await approve(editing,identities[2].art)
 assert.equal(second.storyRevision,first.rev+1)
 assert.notEqual(second.artRevision,approved.artRevision)
 assert.deepEqual(second.study,approved.study)
 const stored=await file(second,'internal/approvals.json')
 assert.equal(stored.storyRevision,second.storyRevision)
 const tokens=await file(second,'05-art/tokens.json')
 assert.equal(tokens.composition.style,'poster')
 const map=await file(second,'05-art/mapa-visual.json')
 assert.equal(map.pages[map.risk-1].id,'p04')
 const prep=await run(second,'prompt')
 assert('prompt' in prep&&prep.prompt)
 const input=content(prep.prompt)
 assert.deepEqual(input.composicao.tokens.palette,tokens.palette)
 assert.equal(input.composicao.storyRevision,stored.storyRevision)
 assert.deepEqual(input.roteiro,second.narrative)
 const reused=await save(second,'recompose')
 assert.deepEqual(reused.deck,review.deck)
 assert.equal(reused.edition,review.edition+1)
 assert.match(await readFile(join(base,first.id,'06-production/v002/preview.html'),'utf8'),/body class="poster/)
 const back=await save(await save(reused,'back'),'back')
 const draft={...identities[1].art,colors:['#1E3250','#EEEEEE','#54CCFF']}
 const reopened=await save(back,'back',{art:draft,refinement:'Quero uma leitura técnica.'})
 const editingScript=await load(reopened.id)
 assert.deepEqual(editingScript.artDraft?.art,draft)
 const narrative=structuredClone(editingScript.narrative!)
 narrative[1].argument='Confira o esmalte à luz do seu salão.'
 const accepted=await save(editingScript,'strategy',{narrative})
 assert.notEqual(accepted.storyRevision,approved.storyRevision)
 assert.deepEqual(accepted.artDraft?.art,draft)
 assert.deepEqual(accepted.study?.evidence,first.study?.evidence)
 const newArt=await approve(accepted,draft)
 await assert.rejects(save(newArt,'recompose'))
 const next=await demo(newArt)
 assert.equal(next.deck!.pages[1].body,'Confira o esmalte à luz do seu salão.')
 assert.deepEqual(next.deck!.pages[3],review.deck!.pages[3])
})

test('ajuste de roteiro com IA só retorna proposta, verifica escopo, revisão, autorização e texto privado',async()=>{
 const p=await script(),row=p.narrative![3]
 const edit={narrative:p.narrative,pageId:row.id,instruction:'Esclareça o que a oficina vai responder.'}
 const info=await run(p,'refinePrompt',edit)
 assert('prompt' in info&&info.prompt&&info.key)
 assert.doesNotMatch(info.prompt,/nota-comercial|Sua amostra chega em dois dias/)
 const request=content(info.prompt)
 assert.deepEqual(request.editar,['p04'])
 const {id,title,goal,transition,argument}=row
 const patch={id,title,goal,transition,argument:'Respondemos ao pedido completo em até dois dias úteis. A entrega tem prazo próprio.'}
 const answer={revision:request.revision,pages:[patch],why:'A entrega tem uma condição separada.'}
 const fields={...edit,key:info.key,route:'manual',text:JSON.stringify(answer)}
 const result=await run(p,'refine',fields)
 assert('proposal' in result&&result.proposal?.narrative)
 assert.equal(result.proposal.narrative[3].argument,patch.argument)
 assert.equal(row.argument,argument)
 assert.deepEqual(await load(p.id),p)
 await assert.rejects(run(p,'refine',{...fields,instruction:'Outro pedido'}),/mudou/)
 await assert.rejects(run(p,'refine',{...fields,route:'codex'}),/autorize/)
 for(const wrong of [{revision:'antiga'},{pages:[{...patch,id:'p01'}]},{pages:[{...patch,claimIds:[]}]},{pages:[{...patch,argument:'Sua amostra chega em dois dias.'}]}])
   await assert.rejects(run(p,'refine',{...fields,text:JSON.stringify({...answer,...wrong})}))
 await assert.rejects(run(p,'refinePrompt',{...edit,instruction:'Sua amostra chega em dois dias.'}),/privada/)
})

test('a IA de arte não pode substituir o roteiro nem anexar ativos e o terminal simulado exige aceite em separado',async()=>{
 const p=await strategy(await script())
 const fields={art:p.study!.art,refinement:'',instruction:'Um cartaz para uma oficina de flores.'}
 const job=await run(p,'refinePrompt',fields)
 assert('prompt' in job&&job.prompt&&job.key)
 const art={...identities[2].art,background:'rhythm'}
 const good={revision:content(job.prompt).revision,art,why:'A abertura destaca a escolha.'}
 const data={...fields,op:'refine',rev:p.rev,key:job.key,route:'manual'}
 await assert.rejects(run(p,'refine',{...data,text:JSON.stringify({...good,narrative:[]})}))
 await assert.rejects(run(p,'refine',{...data,text:JSON.stringify({...good,art:{...art,logo:'externo'}})}))
 const desk=new Connections()
 const original=desk.generate.bind(desk)
 let calls=0
 desk.generate=async (project,body,request,signal)=>{
   if(!body.confirm)return original(project,body,request,signal)
   ++calls
   assert.equal(request.prompt,job.prompt)
   return JSON.stringify(good)
 }
 await assert.rejects(action(p,{...data,route:'codex'},undefined,desk),/autorize/)
 const result=await action(p,{...data,route:'codex',confirm:true},undefined,desk)
 assert.equal(calls,1)
 assert('proposal' in result&&result.proposal&&'art' in result.proposal)
 assert.deepEqual(result.proposal.art,art)
 assert.deepEqual(await load(p.id),p)
 desk.close()
})

test('um manual reservado impede vazamento por instrução, incluindo identificadores curtos',async()=>{
 const p=await strategy(await script())
 const r=await run(p,'upload',{role:'identity',name:'confidencial-842991.txt',data:Buffer.from('Código interno RESERVA-679331, nunca divulgar.').toString('base64')})
 assert('project' in r&&r.project)
 const data={art:p.study!.art,refinement:'',instruction:'Mude o destaque na peça.'}
 const preview=await run(r.project,'refinePrompt',data)
 assert('prompt' in preview&&preview.prompt)
 assert.doesNotMatch(preview.prompt,/842991|679331/)
 await assert.rejects(run(r.project,'refinePrompt',{...data,instruction:'Use RESERVA-679331'}),/privada/)
 await assert.rejects(run(r.project,'refinePrompt',{...data,instruction:'Veja confidencial-842991.txt'}),/privada/)
 const named=structuredClone(r.project)
 named.brief.sources.push({name:'confidencial-842991.txt',text:'Nota liberada.',share:true,publish:false})
 assert.doesNotThrow(()=>protectGuides(named,'Veja confidencial-842991.txt'))
 assert.throws(()=>protectGuides(named,'Veja confidencial-842991.txt',true),/publicação/)
 assert.throws(()=>protectGuides(named,'Use RESERVA-679331'),/privada/)
})

test('a criação rejeita páginas deslocadas mesmo com a quantidade certa e preserva IDs após retirada',async()=>{
 const p=await script()
 const rows=structuredClone(p.narrative!)
 rows.splice(1,1)
 const ready=await approve(await save(p,'strategy',{narrative:rows}),identities[1].art)
 const reply=demoPages(ready.narrative)
 const parsed=parse(ready,JSON.stringify(reply))
 assert('pages' in parsed)
 assert.equal(parsed.pages[1].title,rows[1].title)
 assert(!('id' in parsed.pages[1]))
 const [cover,a,b,end]=reply.pages
 for(const pages of [[cover,b,a,end],[cover,a,a,end],[cover,{...a,id:'p02'},b,end]]){
   assert.throws(()=>parse(ready,JSON.stringify({...reply,pages})),/ordem do roteiro/)
 }
})

test('uma peça antiga em revisão preserva o texto revisado ao trocar só a arte',async()=>{
 const old=await demo(await approve(await strategy(await script()),identities[0].art))
 delete old.narrative
 delete old.storyRevision
 delete old.artRevision
 old.deck!.pages[1].body='Confira a amostra no salão antes de fechar o lote.'
 const different=structuredClone(old)
 different.deck!.pages.splice(1,1)
 await assert.rejects(save(different,'back',{to:'art'}),/quantidade/)
 const migrated=await save(old,'back',{to:'art'})
 assert.equal(migrated.narrative![1].argument,old.deck!.pages[1].body)
 assert.equal(migrated.storyRevision,migrated.rev)
 const recomposed=await save(await approve(migrated,identities[1].art),'recompose')
 assert.deepEqual(recomposed.deck,old.deck)
})

test('a troca de público invalida o estudo e o roteiro e guarda a identidade como rascunho',async()=>{
 const approved=await approve(await strategy(await script()),identities[1].art)
 const strategyAgain=await save(await save(approved,'back'),'back')
 const p=await save(strategyAgain,'audience')
 assert.equal(p.step,'brief')
 assert.equal(p.question,2)
 assert(!p.study&&!p.narrative&&!p.artRevision&&!p.storyRevision)
 assert.deepEqual(p.artDraft?.art,approved.art)
 assert.deepEqual(await file(p,'04-story/paginas.json'),[])
 assert.equal((await file(p,'internal/approvals.json')).status,'pending')
})
