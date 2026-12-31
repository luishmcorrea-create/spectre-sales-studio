import {test} from 'node:test'
import assert from 'node:assert/strict'
import {identities,illustrationPlan,renderMatrix,sampleAt} from '../src/design.ts'
import type {Art,Deck,Project,RenderMedia,VisualHint} from '../src/types.ts'
import {parseStudy,task} from '../src/tasks.ts'
import {exampleBrief,exampleStudy} from '../src/example.ts'
import {storyFor,orderStory} from '../src/narrative.ts'

type Page=Deck['pages'][number]
const proof:Page={
  kind:'proof',label:'Verificação',title:'Confira a medida.',body:'Veja o detalhe da peça.',points:[]
}
const process:Page={
  kind:'process',label:'Processo',title:'Como testar a peça',body:'Repita na segunda amostra.',
  points:['Escolha a receita.','Sirva uma porção.','Confira a borda.']
}
const proofs=Array.from({length:15},()=>structuredClone(proof))
const repeated:Deck={brand:'Oficina',critique:'',changes:'',pages:proofs}
const mixed:Deck={...repeated,pages:[
  {...proof,kind:'cover'},process,{...proof,kind:'problem'},proof,
  {...proof,kind:'mechanism',points:['Base','Acabamento']},structuredClone(process),
  ...proofs.slice(1),{...proof,kind:'action'}
]}
const photo={
  src:'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=',
  alt:'Amostra aprovada'
}
const photos={2:photo,4:photo,9:photo}
const articles=(html:string)=>html.match(/<article\b[^>]*>[\s\S]*?<\/article>/g)??[]

function pages(deck:Deck,art:Art,media:RenderMedia) {
  const all=articles(renderMatrix(deck,art,'pt-BR',media))
  assert.equal(all.length,deck.pages.length)
  for(const [i,page] of all.entries()){
    const preview=articles(renderMatrix(deck,art,'pt-BR',media,i))
    assert.equal(preview.length,1)
    assert(preview[0]===page,'A prévia isolada divergiu da impressão na página '+(i+1))
    assert(page.includes(deck.pages[i].title)&&page.includes(deck.pages[i].body))
    for(const point of deck.pages[i].points)assert(page.includes(point))
  }
  return all
}

// Compara a geometria, inclusive cada miniatura do processo. Uma mudança de
// cor, de ID ou de dimensões externas não cria um desenho novo.
function illustrations(all:string[]){
  const seen=new Map<string,number>()
  for(const [i,page] of all.entries()){
    const drawings=[...page.matchAll(/<svg\b[^>]*>([\s\S]*?)<\/svg>/g)]
    if(/\bclass="art\b/.test(page))assert(drawings.length,'Área de ilustração vazia na página '+(i+1))
    for(const [,svg] of drawings){
      const shape=svg.replace(/\s(?:id|class|fill|stroke|color|data-[\w-]+)="[^"]*"/g,'').replace(/\s+/g,' ').trim()
      assert(shape)
      const previous=seen.get(shape)
      assert(!previous,'Mesmo desenho nas páginas '+previous+' e '+(i+1))
      seen.set(shape,i+1)
    }
  }
  return seen.size
}

// O texto é deliberadamente idêntico. Retira a numeração, os identificadores
// e a diferença h1/h2 para não confundir paginação com variação tipográfica.
const composition=(page:string)=>page.replace(/\s(?:data-page|aria-labelledby|id)="[^"]*"/g,'')
  .replace(/(<\/?h)[12]\b/g,'$1').replace(/>[^<>]*</g,'><')

test('O estudo da IA propõe apenas visuais locais, preservados pelo ID. Estudos anteriores continuam válidos.',()=>{
  const schema=JSON.parse(JSON.stringify(task('study',{brief:exampleBrief}).schema))
  const spec=schema.properties.story.items
  assert(spec.required.includes('visual')&&spec.properties.visual.enum.includes('lens'))
  const old=parseStudy(JSON.stringify(exampleStudy))
  assert(old.story.every(row=>!row.visual))
  const visual:VisualHint[]=['motif','lens','fold','photo','type']
  const proposal={...old,story:old.story.map((r,i)=>({...r,argument:r.title,transition:r.goal.slice(0,100),visual:visual[i]}))}
  assert.throws(()=>parseStudy(JSON.stringify({...proposal,story:proposal.story.map(r=>({...r,visual:'<svg>'}))})),/visual/)
  const study=parseStudy(JSON.stringify(proposal))
  const p:Project={id:'local',step:'strategy',question:0,sample:false,edition:0,rev:1,updated:'',brief:exampleBrief,study,route:'manual'}
  const rows=storyFor(p,[])
  const moved=orderStory(p,[rows[0],{...rows[2],visual:'photo'},rows[1],rows[4]],[])
  assert.deepEqual(moved.narrative.map(x=>x.visual),['motif','fold','lens','type'])
  const art={...old.art,images:'auto' as const}
  const preview=sampleAt(study,art,'Marca','pt',{},repeated,rows,1)
  const final=renderMatrix(repeated,art,'pt',{visuals:visual},1)
  assert.equal(preview.match(/<svg.*?<\/svg>/s)?.[0],final.match(/<svg.*?<\/svg>/s)?.[0])
  assert(preview.includes('<svg'))
})

test('A sugestão repetida da IA não consome desenhos reservados, não inclui foto sozinha e respeita o autor',()=>{
  const visuals:VisualHint[]=proofs.map(()=>'lens')
  visuals[3]='type'
  visuals[6]='photo'
  visuals[8]='fold'
  const art={...identities[0].art,images:'auto' as const}
  for(const format of ['vertical','horizontal'] as const){
    const plan=illustrationPlan(repeated,art,{format,visuals})
    assert.equal(plan[0].drawing,'lens')
    assert.equal(plan[3].drawing,undefined)
    assert.equal(plan[8].drawing,'fold')
    const all=pages(repeated,art,{visuals,format})
    assert.doesNotMatch(all[6],/<img/)
    assert.equal(illustrations(all),4)
    const approved=pages(repeated,art,{visuals,format,photos:{1:photo,4:photo}})
    for(const i of [0,3])assert(approved[i].includes(photo.src)&&!approved[i].includes('<svg'))
    illustrations(approved)
    const typography=pages(repeated,{...art,images:'type'},{visuals,format,photos})
    assert(!typography.join('').includes('<svg')&&!typography.join('').includes('<img'))
  }
})

test('A sequência de valores mantém a cópia original e não transforma um valor abreviado em preço isolado',()=>{
  const art:Art={...identities[0].art,motif:'geometry'}
  const deck={...repeated,pages:proofs.map((p,i)=>({...p,title:i===0?'Preço de R$ 2 milhões':'Média de R$ 4.500 por mês'}))}
  for(const format of ['vertical','horizontal'] as const){
    const all=articles(renderMatrix(deck,art,'pt',{format}))
    assert(illustrations(all)>=3)
    assert(all[0]?.includes('Preço de R$ 2 milhões'))
    assert(all.some(p=>p.includes('class="value"')))
    all.forEach((p,i)=>assert(p.replace(/<[^>]+>/g,'').includes(deck.pages[i].title)))
  }
})

for(const format of ['vertical','horizontal'] as const){
  for(const {art:base} of identities){
    for(const motif of ['geometry','ceramic'] as const){
      const art:Art={...base,motif,images:'auto'}
      const name=[format==='vertical'?'4:5':'16:9',base.style,motif].join(' · ')

      test(name+' · 15 provas alternam desenhos exclusivos e composições tipográficas',()=>{
        const all=pages(repeated,art,{format})
        assert(illustrations(all)>=3,'Esperava ao menos três desenhos distintos sem fotos.')
        const textOnly=all.filter(page=>!/<(?:svg|img)\b/.test(page))
        assert(new Set(textOnly.map(composition)).size>=2,'Faltou variar a composição após o último desenho.')
      })

      test(name+' · repetir o processo não reutiliza miniaturas nem a arte de outra página',()=>{
        const all=pages(mixed,{...art,images:'diagram'},{format})
        illustrations(all)
      })

      test(name+' · a mesma foto escolhida em várias páginas permanece em cada uma delas',()=>{
        const all=pages(mixed,art,{format,photos})
        for(const [i,page] of all.entries()){
          if(i+1 in photos){
            assert(page.includes('src="'+photo.src+'"')&&page.includes('alt="'+photo.alt+'"'))
            assert.doesNotMatch(page,/<svg\b/)
          }else assert(!page.includes(photo.src))
        }
      })

      test(name+' · o modo tipográfico não inclui fotos, ilustrações ou miniaturas',()=>{
        const all=pages(mixed,{...art,images:'type'},{format,photos})
        for(const page of all)assert.doesNotMatch(page,/<(?:svg|img)\b|\bclass="art\b/)
      })
    }
  }
}
