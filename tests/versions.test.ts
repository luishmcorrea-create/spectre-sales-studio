import test,{after} from 'node:test'
import assert from 'node:assert/strict'
import {mkdtemp,readFile,rm,link} from 'node:fs/promises'
import {randomUUID} from 'node:crypto'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import type {Project,PhotoSlot,Asset} from '../src/types.ts'
import {exampleFor} from '../src/example.ts'
import {traceStudy} from '../src/evidence.ts'
import {storyFor,alignStory} from '../src/narrative.ts'

const base=await mkdtemp(join(tmpdir(),'spectre-versions-'))
process.env.SPECTRE_HOME=join(base,'dados')
const db=await import('../src/storage.ts')
const {emptyMedia}=await import('../src/media.ts')
const {saveVersion,hasVersion,versions,versionProject,restoreVersion,changeGuard,assertUnlocked}=await import('../src/versions.ts')
assert.equal(db.home,process.env.SPECTRE_HOME)
after(()=>rm(base,{recursive:true,force:true,maxRetries:3}))

function project():Project{
  const {brief,study,deck}=exampleFor('pt')
  const p:Project={brief,study,deck,art:study.art,updated:new Date().toISOString(),id:randomUUID(),
    sample:true,sampleEdition:'barro',route:'demo',step:'review',rev:8,edition:1,question:0,
    storyRevision:5,artRevision:6,deckVia:'demo',studyVia:'demo'}
  p.narrative=storyFor(p,[],deck)
  return p
}
function rearrange(p:Project,order:number[]){
  const original=p.narrative!
  const result=alignStory(p,original,order.map(i=>original[i]),traceStudy(p,p.study!))
  p.deck!.pages=order.map(i=>p.deck!.pages[i])
  Object.assign(p,result)
}
function edit(p:Project,i:number,text:string){
  p.deck!.pages[i].title=text
  p.narrative![i].title=text
  p.study!.story[i].title=text
}
async function asset(p:Project,role:Asset['role'],parent?:string) {
  const id=randomUUID()
  p.media??=emptyMedia()
  p.media.assets.push({id,parent,role,name:id+'.webp',mime:'image/webp',bytes:5})
  for(const variant of ['original','view'])await db.write(p.id,'05-art/assets/'+id+'.'+variant,'local')
  return id
}
const slot=(page:number,source:string,candidate=''):PhotoSlot=>({
  page,source,mode:candidate?'studio':'original',candidate,actor:'',action:'',scene:'',approved:true,alt:'Peça de teste'
})
test('travas seguem o ID ao reordenar ou reduzir e protegem composição, marca, imagem e formato',()=>{
  const p=project()
  p.media={...emptyMedia(),photos:[slot(3,'foto')]}
  changeGuard(p,{pageId:'p03',locks:['page']})
  const moved=structuredClone(p)
  rearrange(moved,[0,2,3,4])
  edit(moved,2,'Outra página')
  assert.doesNotThrow(()=>assertUnlocked(p,moved))
  assert.equal(moved.media!.photos[0].page,2)
  for(const mutate of [
    (q:Project)=>{q.deck!.pages[1].points[0]='Mudou'},
    (q:Project)=>{q.deck!.brand='Outra marca'},
    (q:Project)=>{q.format='horizontal'},
    (q:Project)=>{q.media!.font='outra'},
    (q:Project)=>{q.media!.logo='outra'},
    (q:Project)=>{q.media!.photos[0].source='outra'},
    (q:Project)=>{q.art!.style='poster'},
    (q:Project)=>{rearrange(q,[0,2,3])},
  ]){
    const next=structuredClone(moved)
    mutate(next)
    assert.throws(()=>assertUnlocked(p,next),/trava/i)
  }
  for(const field of ['title','body','label','points','image'] as const){
    changeGuard(p,{pageId:'p03',locks:[field]})
    const next=structuredClone(p)
    next.deck!.pages[1].title='Mudança permitida'
    assert.doesNotThrow(()=>assertUnlocked(p,next))
    if(field==='image')next.media!.photos=[]
    else if(field==='points')next.deck!.pages[2].points.reverse()
    else next.deck!.pages[2][field]='Alteração proibida'
    assert.throws(()=>assertUnlocked(p,next),/trava/i)
  }
})
test('travas e regiões usam apenas IDs conhecidos, sem alterar o projeto ao rejeitar uma região',()=>{
  const p=project(),mark={x:0.5,y:0,w:0.5,h:1,note:'  Conferir o fundo  '}
  const ok={pageId:'p03',locks:['image'],marks:[mark]}
  changeGuard(p,ok)
  assert.equal(p.marks?.p03[0].note,'Conferir o fundo')
  const original=structuredClone(p)
  for(const bad of [{pageId:'__proto__'},{pageId:'p06'},{locks:['brand']},{locks:['image','image']},
    {locks:'title'},{marks:[{...mark,format:'desconhecido'}]},{marks:[{...mark,x:-1}]},{marks:[{...mark,h:NaN}]},{marks:[{...mark,w:0}]},
    {marks:[{...mark,y:0.01}]},{marks:[{...mark,note:'x'.repeat(501)}]},{marks:Array(21).fill(mark)}]){
    assert.throws(()=>changeGuard(p,{...ok,locks:['title'],...bad}))
    assert.deepEqual(p,original)
  }
  changeGuard(p,{pageId:'p03',locks:[],marks:[]})
  assert.equal(p.locks?.p03,undefined)
  assert.equal(p.marks?.p03,undefined)
})
test('restauração pontual preserva páginas vizinhas, IDs, travas e regiões após reabrir o projeto',async()=>{
  const p=project()
  await saveVersion(p,'creation')
  p.edition++
  edit(p,1,'Outra dúvida')
  edit(p,2,'Correção local')
  p.lastPageId=22
  p.rounds={used:1,limit:2}
  changeGuard(p,{pageId:'p02',locks:['title'],marks:[{x:0,y:0,h:0.5,w:0.5,note:'Local'}]})
  await saveVersion(p,'edit')
  await db.save(p)
  const current=await db.load(p.id)
  const before=structuredClone(current)
  assert.deepEqual((await versions(current)).map(x=>[x.edition,x.restorable]),[[2,true],[1,true]])
  const view=await versionProject(current,1)
  const restored=await restoreVersion(current,1,'p03')
  assert.deepEqual(restored.deck!.pages[2],view.deck!.pages[2])
  for(const i of [0,1,3,4])assert.deepEqual(restored.deck!.pages[i],before.deck!.pages[i])
  assert.equal(restored.narrative![2].title,view.narrative![2].title)
  assert.equal(restored.edition,2)
  assert.equal(restored.lastPageId,22)
  assert.deepEqual(restored.locks,current.locks)
  assert.deepEqual(restored.marks,current.marks)
  assert.deepEqual(restored.rounds,current.rounds)
  assert.deepEqual(current,before)
  await assert.rejects(restoreVersion(current,1),/trava/i)
  await assert.rejects(restoreVersion(current,1,'p02'),/trava/i)
  changeGuard(current,{pageId:'p02',locks:[]})
  current.format='horizontal'
  await assert.rejects(restoreVersion(current,1,'p03'),/formato/)
  const full=await restoreVersion(current,1)
  assert.equal(full.format,'vertical')
  assert.equal(full.lastPageId,22)
  assert.deepEqual(full.deck,view.deck)
  full.edition++
  await saveVersion(full,'restore')
  assert.deepEqual((await versions(full)).map(x=>x.edition),[3,2,1])
})
test('os arquivos novos permanecem, fotos voltam pelo ID e a versão não concede acesso a manuais, fontes ou imagens revogadas',async()=>{
  const p=project()
  const source=await asset(p,'source'),candidate=await asset(p,'candidate',source)
  const manual=await asset(p,'identity')
  p.media!.assets.at(-1)!.text='Manual de uso restrito da marca, sem publicação.'
  p.media!.share=[manual]
  p.media!.photos=[slot(2,source,candidate)]
  await saveVersion(p,'creation')
  const snapshot=await readFile(await db.file(p.id,'06-production/v001/version.json'),'utf8')
  assert.ok(!snapshot.includes(p.brief.sources[1].text.split('\n').find(s=>s.startsWith('> '))!))
  assert.ok(!snapshot.includes(manual))
  assert.ok(!snapshot.includes(p.media!.assets.at(-1)!.text!))
  const added=await asset(p,'source')
  p.media!.share=[]
  p.media!.photos=[slot(2,added)]
  rearrange(p,[0,2,1,3,4])
  const restored=await restoreVersion(p,1,'p02')
  assert.deepEqual(restored.media!.photos,[slot(3,source,candidate)])
  assert.deepEqual(restored.media!.share,[])
  assert.deepEqual(restored.media!.assets,p.media!.assets)
  p.media!.photos=[{...slot(3,source,candidate),approved:false}]
  await assert.rejects(restoreVersion(p,1),/aprova/)
  p.media!.photos=[slot(3,added)]
  p.media!.font=await asset(p,'font')
  p.edition=2
  await saveVersion(p,'font')
  delete p.media!.font
  await assert.rejects(restoreVersion(p,2),/fonte/)
  await db.write(p.id,'05-art/assets/'+candidate+'.view','alterado')
  await assert.rejects(restoreVersion(p,1),/mudou/)
  const safe=await versionProject(p,1)
  assert.equal(safe.media,undefined)
  assert.equal(safe.art!.images,'type')
})
test('o histórico não reabre permissões antigas e não executa prévias antigas',async()=>{
  const p=project()
  await db.write(p.id,'06-production/v001/deck.json',p.deck)
  await db.write(p.id,'06-production/v001/preview.html','<script>throw 0</script>')
  assert.equal(await hasVersion(p),false)
  p.edition=2
  await saveVersion(p,'creation')
  assert.equal(await hasVersion(p),true)
  p.brief.sources[0].publish=false
  await assert.rejects(restoreVersion(p,2),/permissões/)
  assert.ok((await versions(p)).every(x=>!x.restorable))
  const legacy=await versionProject(p,1)
  assert.deepEqual(legacy.deck,p.deck)
  assert.equal(legacy.narrative,undefined)
  assert.equal(legacy.media,undefined)
  await assert.rejects(restoreVersion(p,1),/aprovações/)
  for(const n of [-1,0,1.5,3,Number.NaN])await assert.rejects(versionProject(p,n))
  const path=await db.file(p.id,'06-production/v002/version.json')
  const raw=JSON.parse(await readFile(path,'utf8'))
  raw.data.edition=1
  await db.write(p.id,'06-production/v002/version.json',raw)
  await assert.rejects(versionProject(p,2),/validar/)
  assert.equal((await versions(p))[1].pages,5)
  await link(path,join(base,'outra-copia.json'))
  await assert.rejects(versionProject(p,2),/documento local comum/)
})
test('a restauração completa volta a ligar a afirmação à página antes removida sem recriar evidência',async()=>{
  const p=project()
  p.research={mode:'limited',sources:[],runs:[],queries:[]}
  p.study!.analysis={findings:[{kind:'statement',claim:'A compradora avalia a peça.',source:'R3',quote:p.brief.answers[2],
    scope:'Apenas briefing',implication:'Mostrar uma peça',check:'Verificar',pages:[3]}],
    comparison:['prazo','oferta'].map(criterion=>({criterion,primary:'A',alternative:'B'})),gaps:[],creative:'Teste',counterpoint:'Alternativa'}
  delete p.narrative
  const trace=traceStudy(p,p.study!)
  p.narrative=storyFor(p,trace,p.deck)
  await saveVersion(p,'creation')
  rearrange(p,[0,1,3,4])
  assert.equal(p.omittedClaims?.[0].id,trace[0].id)
  assert.deepEqual(traceStudy(p,p.study!)[0].pages,[])
  const restored=await restoreVersion(p,1)
  assert.deepEqual(traceStudy(restored,restored.study!)[0].pages,[3])
  assert.equal(restored.narrative![2].id,'p03')
  assert.equal(restored.omittedClaims,undefined)
  assert.deepEqual(restored.research,p.research)
})
