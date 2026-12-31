import assert from 'node:assert/strict'
import test from 'node:test'
import {exampleBrief,exampleStudy,exampleDeck} from '../src/example.ts'
import {storyFor,localSuggestion,orderStory,alignStory} from '../src/narrative.ts'
import {parseDeck,parseStudy,readRefinement,task} from '../src/tasks.ts'
import {traceStudy} from '../src/evidence.ts'
import {revisionTask,parseRevision} from '../src/revisions.ts'
import {validateMedia,visualBrief} from '../src/media.ts'
import {brandConflicts} from '../src/brand.ts'
import {readArtDraft} from '../src/approvals.ts'
import type {Study,Deck,Project} from '../src/types.ts'

const pages=Array.from({length:12},(_,i)=>i+1)
function fixture(){
  const study:Study=structuredClone(exampleStudy)
  study.story=pages.map(n=>({title:'Decisão '+n,goal:'Orientar a compra.',argument:'Critério '+n,transition:'A seguir.'}))
  study.photo!.page=10
  study.photo!.reason='Na página 10, conferir o tamanho.'
  const finding={kind:'statement' as const,source:'R2',quote:'Pratos e tigelas personalizados',scope:'Oferta',
    check:'Consultar a ficha.',implication:'Mostrar uma amostra.'}
  study.analysis={findings:[
    {...finding,pages,claim:'Produtos personalizados.'},
    {...finding,pages:[11],claim:'A amostra precede o lote.'}
  ],comparison:[{criterion:'Custo',primary:'Pedido',alternative:'Catálogo'},{criterion:'Uso',primary:'Teste',alternative:'Foto'}],
    gaps:[],counterpoint:'Preço incerto.',creative:'Ilustração.'}
  const deck:Deck={...exampleDeck,pages:pages.map(n=>({
    ...exampleDeck.pages[n===1?0:n===12?4:1],title:'Decisão '+n,body:'Critério '+n
  }))}
  const p:Project={brief:structuredClone(exampleBrief),id:'exemplo',updated:'',rev:1,sample:false,edition:0,step:'strategy',
    study,art:study.art,question:0,route:'manual',research:{mode:'limited',runs:[],queries:[],sources:[]}}
  const trace=traceStudy(p,study)
  p.narrative=storyFor(p,trace)
  return {study,deck,p,trace}
}

test('o contrato de estudo, roteiro, revisão e criação comporta doze páginas sem ampliar outros campos',()=>{
  const {study,deck,p}=fixture()
  assert.deepEqual(parseStudy(JSON.stringify(study)),study)
  assert.deepEqual(parseDeck(JSON.stringify(deck)),deck)
  assert.throws(()=>parseStudy(JSON.stringify({...study,warnings:pages.map(String)})),/8/)
  const linked={...deck,pages:deck.pages.map((page,i)=>({...page,id:p.narrative![i].id}))}
  assert.deepEqual(parseDeck(JSON.stringify(linked),p.narrative),deck)
  linked.pages[9].id='p11'
  assert.throws(()=>parseDeck(JSON.stringify(linked),p.narrative),/p10/)
  assert.match(task('deck',p).prompt,/exatamente 12 páginas/)
  const changes=p.narrative!.map(({claimIds,...page})=>page)
  assert.deepEqual(readRefinement(JSON.stringify({revision:'r',pages:changes,why:'Clareza'}),'r',false).pages,changes)
  const notes={brand:'',all:'',pages:pages.map(n=>({label:'',title:'',body:n===12?'Esclareça o pedido.':'',points:[]}))}
  assert.match(revisionTask(p,deck,notes).prompt,/exatamente 12 páginas/)
  const candidate=structuredClone(deck)
  candidate.pages[11].body='Qual peça você quer experimentar?'
  assert.deepEqual(parseRevision(JSON.stringify(candidate),deck,notes),candidate)
  candidate.pages[10].body='Outro texto.'
  assert.throws(()=>parseRevision(JSON.stringify(candidate),deck,notes),/página 11/)
})

test('a centésima página pode mudar de posição sem trocar foto ou perder a referência da anterior',()=>{
  const {study,p,deck}=fixture()
  study.story=Array.from({length:101},(_,i)=>({title:'Opção '+(i+1),goal:'Escolher.'}))
  study.photo!.page=100
  study.photo!.reason='Conferir na página 100.'
  study.analysis!.findings[1].pages=[99]
  study.analysis!.findings[0].pages=study.story.map((_,i)=>i+1)
  const long=parseStudy(JSON.stringify(study))
  const trace=traceStudy(p,long)
  const script=storyFor({...p,narrative:undefined,study:long},trace)
  const original={...p,study:long,narrative:script}
  const full={...deck,pages:script.map((row,i)=>({...deck.pages[i===0?0:i===100?11:1],id:row.id,title:row.title}))}
  assert.equal(parseDeck(JSON.stringify(full),script).pages.length,101)
  const move=localSuggestion(script,'Mova a página 100 para a página 08')
  const cut=localSuggestion(move,'Remova a página 100')
  const edited={...original,...orderStory(original,cut,trace)}
  assert.equal(edited.study.photo?.page,8)
  assert.match(edited.study.photo!.reason,/página 08/)
  assert.equal(edited.narrative[7].id,'p100')
  assert.equal(edited.narrative.at(-1)?.id,'p101')
  assert.deepEqual(edited.omittedClaims[0].removedPageIds,['p99'])
  assert.deepEqual(traceStudy(edited,edited.study)[1].pages,[])
})

test('edições nas páginas 10 a 12 preservam ordem, fotos, evidências e a remoção explícita',()=>{
  const {p,trace}=fixture()
  const rows=p.narrative!
  const edit=localSuggestion(rows,'Mude o título da página 12 para Qual peça?')
  assert.equal(edit[11].title,'Qual peça?')
  const move=localSuggestion(edit,'Mova a página 10 para a página 11')
  assert.equal(move[10].id,'p10')
  const reordered={...p,...orderStory(p,move,trace)}
  assert.equal(reordered.study.photo?.page,11)
  assert.match(reordered.study.photo!.reason,/página 11/)
  const next=traceStudy(reordered,reordered.study)
  assert.deepEqual(next[1].pages,[10])
  const cut=localSuggestion(reordered.narrative,'Remova a página 10')
  const edited={...reordered,...orderStory(reordered,cut,next)}
  assert.deepEqual(edited.omittedClaims[0].removedPageIds,['p11'])
  assert.equal(edited.narrative[10].id,'p12')
  assert.deepEqual(traceStudy(edited,edited.study)[1].pages,[])
  assert.throws(()=>traceStudy(edited,structuredClone(edited.study)),/página existente/)
  assert.throws(()=>localSuggestion(rows,'Remova a página 12'),/chamada final/)
  assert.throws(()=>localSuggestion(rows,'Mova a página 11 para a página 13'),/chamada final/)
})

test('uma inserção da revisão pode ter ID superior ao da última página sem herdar vínculos',()=>{
  const {p,trace}=fixture()
  const rows=p.narrative!
  const added={...rows[10],id:'p13',title:'Uma condição nova',claimIds:[]}
  const changed={...p,...alignStory(p,rows,[...rows.slice(0,10),added,rows[11]],trace)}
  assert.deepEqual(changed.omittedClaims[0].removedPageIds,['p11'])
  const findings=traceStudy(changed,changed.study)
  assert.deepEqual(findings[1].pages,[])
  assert.ok(!findings[0].pages.includes(11))
  const remove=orderStory(changed,localSuggestion(changed.narrative,'Retire a página 11'),findings)
  assert.deepEqual(remove.omittedClaims,changed.omittedClaims)
  assert.equal(remove.narrative.at(-1)?.id,'p12')
})

test('as fotos podem acompanhar todas as páginas, inclusive na exceção do manual',()=>{
  const {p}=fixture()
  const slots=Array.from({length:24},(_,i)=>i+1)
  p.study!.story=slots.map(n=>({title:'Item '+n,goal:'Mostrar o item.'}))
  const asset={id:'c7fef015-a6e5-42fd-995e-a57f46cb7a24',name:'amostra.png',role:'source' as const,mime:'image/png',bytes:20}
  const guide={...asset,id:'f744a2cf-8415-4315-865d-b244c643ae83',name:'manual.md',role:'identity' as const,text:'Sem fotos.'}
  p.media={logo:'',brandRules:'',assets:[asset,guide],guides:[guide.id],share:[],photos:slots.map(page=>({
    page,source:asset.id,mode:'original',alt:'Amostra '+page,scene:'',actor:'',action:'',candidate:'',approved:true
  }))}
  p.media=validateMedia(p,p.media)
  assert.match(visualBrief(p),/Página 24 com foto de Amostra 24/)
  const [conflict]=brandConflicts(p.media,p.art!)
  assert.match(conflict.current,/23, 24/)
  const draft=readArtDraft({art:p.art,refinement:'',exceptions:[conflict.key]})
  assert.deepEqual(draft.exceptions,[conflict.key])
})
