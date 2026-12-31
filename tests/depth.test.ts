import test from 'node:test'
import assert from 'node:assert/strict'
import {depthPlan,validateDepth} from '../src/depth.ts'
import {exampleBrief,exampleStudy} from '../src/example.ts'
import {task} from '../src/tasks.ts'
import type {Brief,EvidenceSource,TaskInput} from '../src/types.ts'

const brief:Brief={...exampleBrief,sources:[]}
const richText=[
  'O acabamento fosco absorve a luz lateral do balcão.',
  'Escolha entre opções de borda reta e perfil curvo.',
  'O frete é calculado conforme o destino informado.',
  'Os preços variam com o diâmetro do molde.',
  'A prévia inclui desenho técnico e medidas internas.',
  'A inspeção visual ocorre antes da embalagem.',
  'O pagamento final depende de autorização por escrito.',
  'O fornecedor recolhe peças com defeito de fabricação.'
].map(s=>'- '+s).join('\n')
const document={name:'politica-de-pedidos.md',share:true,publish:true,text:richText}
const rich:TaskInput={brief:{...brief,sources:[document]}}
const web:EvidenceSource={id:'W1',title:'Referência de teste',author:'',date:'',url:'',locator:'',
  kind:'page',engine:'',accessed:'',query:'',selected:true,publish:true,excerpt:richText}
const study=(pages:number)=>({...exampleStudy,story:Array.from({length:pages},(_,n)=>({
  title:'Critério '+n,goal:'Explicar um critério.',argument:'Argumento '+n,transition:'Decisão '+n
}))})

test('a extensão recomendada orienta o estudo sem impor teto nem aceitar resumos rasos de fontes ricas',()=>{
  const plan=depthPlan(rich)
  assert.ok(plan.rich&&plan.recommended>=8)
  assert.ok(task('study',rich).prompt.includes(`${plan.recommended} páginas`))
  for(const n of [6,8,13,25,120])validateDepth(study(n),rich)
  assert.throws(()=>validateDepth(study(5),rich),/objeções/)
  const items=Array.from({length:160},(_,n)=>{
    const key=String.fromCharCode(97+Math.floor(n/26),97+n%26)
    return `- Serviço${key} com etapa${key} sob responsabilidade da equipe${key}.`
  })
  const long={...document,text:items.join('\n')}
  assert.ok(depthPlan({brief:{...brief,sources:[long]}}).recommended>12)
  const shortAnswers=['A equipe de compras pediu uma proposta.',...Array(7).fill('')]
  assert.ok(depthPlan({brief:{...brief,answers:shortAnswers,sources:[long]}}).rich)
  assert.equal(depthPlan({brief:{...brief,answers:shortAnswers,sources:[{...long,publish:false}]}}).rich,false)
})

test('uma resposta curta continua válida com pouco contexto e repetições não aumentam a extensão',()=>{
  validateDepth(exampleStudy,{brief:exampleBrief})
  validateDepth(study(3),{brief})
  const repeated=Array.from({length:8},(_,i)=>'A mesma frase sobre o pedido '+i+'. '.repeat(8))
  const sparse={...brief,answers:repeated,sources:[document]}
  assert.equal(depthPlan({brief:sparse}).rich,false)
  const copy={...document,text:document.text.repeat(20)}
  const duplicates={...brief,sources:[document,copy,copy,copy]}
  assert.deepEqual(depthPlan({brief:duplicates}),depthPlan(rich))
  const note={...document,text:'Pedido confirmado pela equipe. '.repeat(150)}
  assert.deepEqual(depthPlan({brief:{...brief,sources:[note]}}),depthPlan({brief}))
})

test('apenas trechos autorizados e pesquisa liberada para publicação fundamentam novas páginas',()=>{
  const base=depthPlan({brief})
  for(const permissions of [{share:false,publish:true},{share:true,publish:false},{share:false,publish:false}])
    assert.deepEqual(depthPlan({brief:{...brief,sources:[{...document,...permissions}]}}),base)
  const research=(ref:EvidenceSource,mode:'ready'|'review'|'limited'='ready')=>({
    brief,research:{mode,runs:[],queries:[],sources:[ref]}
  })
  assert.ok(depthPlan(research(web)).rich)
  for(const excluded of [{...web,selected:false},{...web,publish:false},{...web,kind:'metadata' as const}])
    assert.deepEqual(depthPlan(research(excluded)),base)
  for(const mode of ['limited','review'] as const)assert.deepEqual(depthPlan(research(web,mode)),base)
})

test('o estudo aprofundado admite uma coincidência isolada e rejeita o preenchimento repetido',()=>{
  for(const field of ['title','argument'] as const){
    const draft=study(8)
    draft.story[1][field]=draft.story[0][field]
    validateDepth(draft,rich)
    draft.story[2][field]=draft.story[0][field].toUpperCase()+'!'
    assert.throws(()=>validateDepth(draft,rich),/repete/)
  }
})
