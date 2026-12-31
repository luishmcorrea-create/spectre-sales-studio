import test from 'node:test'
import assert from 'node:assert/strict'
import {exampleBrief,exampleStudy,exampleDeck} from '../src/example.ts'
import {storyFor,orderStory,localSuggestion} from '../src/narrative.ts'
import {realign} from '../src/workflow.ts'
import {ordered} from '../src/approvals.ts'
import {recordStudy,traceStudy} from '../src/evidence.ts'
import {pagePlan} from '../src/design.ts'
import type {Project,Study} from '../src/types.ts'

function project():Project {
  const study:Study=structuredClone(exampleStudy)
  study.analysis={
    comparison:[
      {criterion:'Prova',primary:'Amostra',alternative:'Catálogo'},
      {criterion:'Escolha',primary:'Uma peça',alternative:'Uma linha'},
    ], counterpoint:'A direção já escolheu o fornecedor.', creative:'Caderno de prova.', gaps:[],
    findings:[
      {kind:'statement',source:'R3',claim:'O chef participa.',quote:'O chef confere se funciona no serviço',
        scope:'Restaurante fictício.',implication:'Mostrar a mesa.',check:'Conferir a resposta 3.',pages:[2]},
      {kind:'statement',source:'R2',claim:'Há uma amostra física.',quote:'uma amostra física',
        scope:'Uma peça.',implication:'Mostrar o teste.',check:'Conferir a resposta 2.',pages:[2,3,4]},
    ],
  }
  const p:Project={id:'ficticio',step:'strategy',rev:1,updated:'',question:0,route:'manual',studyVia:'manual',
    sample:false,edition:0,brief:structuredClone(exampleBrief),research:{mode:'limited',sources:[],runs:[],queries:[]},
    study,art:structuredClone(study.art),media:{
      logo:'logo-local',share:[],assets:[],brandRules:'Exemplo de teste',
      photos:[{page:2,source:'prato',mode:'original',alt:'Prato de teste',scene:'',actor:'',action:'',candidate:'',approved:false}]
    }}
  p.narrative=storyFor(p,traceStudy(p,study),exampleDeck)
  return p
}

test('a mensagem da amostra é pública e os bastidores de estudos antigos ficam fora da página',()=>{
  const p=project(),rows=p.narrative!
  assert.deepEqual(rows.map(x=>x.id),['p01','p02','p03','p04','p05'])
  assert.equal(rows[3].argument,exampleDeck.pages[3].body)
  assert.match(rows[3].transition,/escolha/)
  assert.equal(pagePlan(p.study!,p.art!,p.media,rows).risk,4)
  const legacy={...p,narrative:undefined}
  legacy.study!.story[1].goal='TEXTO INTERNO '.repeat(50)
  legacy.study!.story[2].argument='Amostra primeiro.'
  legacy.study!.story[2].transition='A seguir, as condições.'
  const restored=storyFor(legacy,traceStudy(legacy,legacy.study!))
  assert.equal(restored[1].argument,legacy.study!.story[1].title)
  assert(!restored[1].argument.includes('INTERNO'))
  assert.equal(restored[2].argument,'Amostra primeiro.')
  assert.equal(restored[2].transition,'A seguir, as condições.')
  restored[2].title='outra edição'
  assert.notEqual(restored[2].title,legacy.study!.story[2].title)
})

test('mudar a ordem leva as afirmações e as fotos junto, sem alterar a marca ou o estudo de origem',()=>{
  const p=project(),original=structuredClone(p)
  const moved=localSuggestion(p.narrative!,'Mova a página 2 para a página 4')
  const result=ordered(p,{narrative:moved}),next={...p,...result}
  assert.deepEqual(p,original)
  assert.deepEqual(next.narrative.map(x=>x.id),['p01','p03','p04','p02','p05'])
  assert.deepEqual(next.study.story.map(x=>x.title),next.narrative.map(x=>x.title))
  assert.deepEqual(next.narrative[3].claimIds,original.narrative![1].claimIds)
  const claims=traceStudy(next,next.study)
  assert.deepEqual(claims[0].pages,[4])
  assert.deepEqual(claims[1].pages,[2,3,4])
  assert.equal(next.study.photo!.page,4)
  assert.match(next.study.photo!.reason,/página 04/)
  assert.equal(next.media!.photos[0].page,4)
  assert.equal(next.media!.logo,p.media!.logo)
  assert.deepEqual(next.art,p.art)
  assert.deepEqual(next.study.proof,p.study!.proof)
  assert.equal(next.narrative[0].transition,next.narrative[1].title)
})

test('retirar uma página preserva as provas, sem atribuí-las a outra página ou aceitar um novo estudo sem vínculo',()=>{
  const p=project()
  const narrative=localSuggestion(p.narrative!,'Retire a página 2')
  const next={...p,...ordered(p,{narrative})}
  const claims=traceStudy(next,next.study)
  assert.deepEqual(claims.map(x=>x.pages),[[],[2,3]])
  assert.deepEqual(next.omittedClaims,[{id:claims[0].id,removedPageIds:['p02']}])
  assert.deepEqual(claims.map(x=>x.id),traceStudy(p,p.study!).map(x=>x.id))
  assert.match(recordStudy(next,next.study).join(' '),/Fora do roteiro/)
  assert.throws(()=>traceStudy(next,structuredClone(next.study)),/Vincule/)
  assert.throws(()=>traceStudy({...next,narrative:undefined},next.study),/Vincule/)
  assert.throws(()=>traceStudy({...next,omittedClaims:undefined},next.study),/Vincule/)
  assert.throws(()=>traceStudy({...next,omittedClaims:[{id:claims[0].id,removedPageIds:['p03']}]},next.study),/Vincule/)
  assert.throws(()=>traceStudy({...next,omittedClaims:[{id:claims[0].id,removedPageIds:['p06']}]},next.study),/Vincule/)
  const attempted=structuredClone(next)
  attempted.study.analysis!.findings[1].pages=[]
  assert.throws(()=>traceStudy(attempted,attempted.study),/Vincule/)
  assert.equal(next.study.photo?.mode,'none')
  assert.deepEqual(next.media!.photos,[])
  assert.equal(next.media!.logo,p.media!.logo)
  assert.deepEqual(ordered(next,{narrative:next.narrative}).study,next.study)
})

test('pedido local compara alterações por página e no conjunto, sem executar linguagem ambígua',()=>{
  const p=project(),rows=p.narrative!,before=structuredClone(rows)
  const title=localSuggestion(rows,'Mude o título para “Teste uma peça.”','p01')
  assert.equal(title[0].title,'Teste uma peça.')
  assert.deepEqual(title.slice(1),rows.slice(1))
  const content=localSuggestion(rows,'Troque o argumento da página 2 por A cozinha avalia o tamanho.')
  assert.equal(content[1].argument,'A cozinha avalia o tamanho.')
  const all=localSuggestion(rows,'Troque “peça” por “produto”')
  assert(all.filter((r,i)=>JSON.stringify(r)!==JSON.stringify(rows[i])).length>1)
  assert.deepEqual(rows,before)
  assert.throws(()=>localSuggestion(rows,'Mova a página 3 para a 2','p01'),/difere/)
  assert.throws(()=>localSuggestion(rows,'Mude o título para um prato'),/Selecione/)
  assert.throws(()=>localSuggestion(rows,'Reescreva com mais ritmo','p01'),/interpretar/)
  assert.throws(()=>localSuggestion(rows,'Troque geladeira por forno'),/Nenhuma alteração/)
  assert.throws(()=>localSuggestion(rows,'Remova a página 1'),/entre a capa/)
  assert.throws(()=>localSuggestion(rows,'Mova a página 2 para 5'),/entre a capa/)
  assert.throws(()=>localSuggestion(rows.slice(0,3),'Remova a página 2'),/pelo menos/)
})

test('a validação recusa IDs falsos, limites quebrados, alteração de vínculo e conteúdo privado',()=>{
  const p=project(),rows=p.narrative!,trace=traceStudy(p,p.study!)
  for (const change of [
    {id:'p03'}, {id:'fake'}, {id:0}, {title:' '}, {goal:'x'.repeat(901)}, {transition:'x'.repeat(241)},
    {argument:'x'.repeat(181)}, {title:'x'.repeat(77)}, {argument:'texto\u202Edireção'}, {claimIds:[]},
    {claimIds:[rows[1].claimIds[1],rows[1].claimIds[0]]}, {claimIds:null}, {claimIds:{length:2}},
  ]) {
    const bad=structuredClone(rows)
    Object.assign(bad[1],change)
    assert.throws(()=>orderStory(p,bad,trace))
  }
  assert.throws(()=>orderStory(p,null,trace))
  assert.throws(()=>orderStory(p,rows.slice(2),trace),/capa/)
  const leak=structuredClone(rows)
  leak[0].argument='Sua amostra chega em dois dias.'
  assert.throws(()=>ordered(p,{narrative:leak}),/privada/)
  const clean=structuredClone(rows)
  Object.assign(clean[0],{script:'não incluir'})
  assert.equal(Object.hasOwn(orderStory(p,clean,trace).narrative[0],'script'),false)
})

test('a revisão geral move as provas e as fotos com a página certa e não as atribui a uma página nova',()=>{
  const p={...project(),deck:structuredClone(exampleDeck)}
  const originals=structuredClone(p.narrative!)
  const inserted={...exampleDeck.pages[1],title:'Do balcão até o salão',body:'Confira a peça com a equipe.'}
  const next={...exampleDeck,pages:[exampleDeck.pages[0],inserted,...exampleDeck.pages.slice(1)]}
  realign(p,next,[1,0,2,3,4,5])
  assert.deepEqual(p.narrative!.map(row=>row.id),['p01','p06','p02','p03','p04','p05'])
  assert.deepEqual(p.narrative![1].claimIds,[])
  assert.equal(p.narrative![1].argument,inserted.body)
  assert.deepEqual(p.narrative![2].claimIds,originals[1].claimIds)
  assert.equal(p.study!.photo!.page,3)
  assert.equal(p.media!.photos[0].page,3)
  assert.deepEqual(traceStudy(p,p.study!).map(row=>row.pages),[[3],[3,4,5]])
  p.deck=next
  realign(p,{...next,pages:[next.pages[0],...next.pages.slice(3)]},[1,4,5,6])
  assert.deepEqual(p.narrative!.map(row=>row.id),['p01','p03','p04','p05'])
  assert.equal(p.media!.photos.length,0)
  assert.equal(p.study!.photo!.mode,'none')
  assert.deepEqual(traceStudy(p,p.study!).map(row=>row.pages),[[],[2,3]])
  assert.deepEqual(p.omittedClaims?.[0].removedPageIds,['p02'])
  assert.equal(p.lastPageId,6)
})
