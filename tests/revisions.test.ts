import { test } from 'node:test'
import assert from 'node:assert/strict'
import { task } from '../src/tasks.ts'
import { exampleBrief, exampleStudy, exampleDeck } from '../src/example.ts'
import { revisionTask, parseRevision } from '../src/revisions.ts'
import type { Deck, Notes } from '../src/types.ts'

const input = {
  brief: exampleBrief, study: exampleStudy, art: exampleStudy.art,
  refinement: 'Deixe espaço para a foto no segundo quadro.',
  visualBrief: 'Página 2 com foto de uma tigela. Apenas referências de marca autorizadas.',
}
const blank = (deck: Deck = exampleDeck): Notes => ({
  all: '', brand: '', pages: deck.pages.map(p => ({
    label:'', title:'', body:'', points:p.points.map(() => ''),
  })),
})
function revision(notes: Notes, update: (candidate: Deck) => void, base = exampleDeck) {
  const candidate = structuredClone(base)
  update(candidate)
  return parseRevision(JSON.stringify(candidate), base, notes)
}

test('revisão leva contexto completo e apenas os campos autorizados para os dois conectores', () => {
  const notes = {...blank(), extra:'histórico privado'}
  notes.pages[0].title = 'Abra pela oportunidade do restaurante.'
  const deck = {...exampleDeck, critique:'Parecer interno de versão anterior'}
  const project = {...input, media: {name:'privado.png', src:'data:image/png;base64,BBB'}}
  const {prompt, schema} = revisionTask(project, deck, notes)
  assert.deepEqual(schema, task('deck', input).schema)
  assert.equal(prompt.split('ESQUEMA DO RETORNO').length,2)
  const data = JSON.parse(prompt.split('DADOS AUTORIZADOS\n\n')[1])
  assert.deepEqual(data.aprovado, exampleStudy)
  assert.deepEqual(data.atual, {brand:deck.brand, pages:deck.pages})
  assert.equal(data.ajustes, input.refinement)
  assert.equal(data.orientacaoVisual, input.visualBrief)
  assert.equal(data.comentarios.pages[0].title, notes.pages[0].title)
  assert.equal(data.respostas.length,8)
  assert.equal(data.anexos.length,2)
  assert.doesNotMatch(prompt, /histórico privado|Parecer interno de versão anterior|privado.png|data:image|nota-comercial|Sua amostra chega em dois dias/)
  assert.match(prompt, /Sugira melhorias/)
  assert.throws(() => revisionTask({...input, visualBrief:'data:image/jpeg;base64,AAA'},deck,notes),/imagem/)
})

test('comentário no título não libera rótulo, corpo, outros títulos ou marca', () => {
  const notes = blank()
  notes.pages[0].title = 'Fale da mesa.'
  const result = revision(notes, deck => {
    deck.pages[0].title = 'O que chega à sua mesa?'
    deck.changes = 'Troquei a abertura para falar da mesa.'
    deck.critique = 'A menção à escala no segundo quadro poderia ser mais clara.'
  })
  assert.equal(result.pages[0].title,'O que chega à sua mesa?')
  assert.equal(result.pages[0].body,exampleDeck.pages[0].body)
  assert.deepEqual(result.pages.slice(1),exampleDeck.pages.slice(1))
  assert.throws(() => revision(notes, deck => { deck.brand = 'Oficina' }), /marca/)
  assert.throws(() => revision(notes, deck => { deck.pages[0].label = 'Uso real' }), /legenda/)
  assert.throws(() => revision(notes, deck => { deck.pages[0].body += ' Aqui.' }), /texto da página 1/)
  assert.throws(() => revision(notes, deck => { deck.pages[1].title = 'Antigo' }), /título da página 2/)
})

test('um pedido no segundo item deixa o primeiro e o terceiro protegidos', () => {
  const notes = blank()
  notes.pages[2].points[1] = 'Especifique a condição.'
  const changed = revision(notes, d => { d.pages[2].points[1] = 'Autorize o custo antes da produção.' })
  assert.equal(changed.pages[2].points[1], 'Autorize o custo antes da produção.')
  for (const index of [0,2]) {
    assert.throws(() => revision(notes, d => { d.pages[2].points[index] = 'Outro texto.' }), /item .* página 3/)
  }
  assert.throws(() => revision(notes, d => { d.pages[1].points.push('Acréscimo') }), /quantidade/)
})

test('marca pode ser alterada sozinha. Texto vazio não concede liberdade geral', () => {
  const notes = {...blank(), all:'  \n', brand:'Use o nome curto.'}
  assert.equal(revision(notes, d => { d.brand = 'Barro' }).brand, 'Barro')
  assert.throws(() => revision(notes, d => { d.pages[2].title = 'Serviço' }), /título/)
})

test('geral autoriza conteúdo, preservando tipos, quantidade e ordem das páginas', () => {
  const notes = {...blank(), all:'Revise como texto para a equipe de compras.'}
  notes.pages[4].body = 'Mantenha WhatsApp como canal.'
  const changed = revision(notes, d => {
    d.brand = 'Oficina Linha de Barro'
    d.pages[2].points[0] = 'Escolham uma peça para testar.'
    d.pages[4].body = 'Digam qual peça querem testar por WhatsApp.'
  })
  assert.equal(changed.pages[2].points[0],'Escolham uma peça para testar.')
  assert.throws(() => revision(notes, d => { d.pages.splice(1,1) }), /número de páginas/)
  assert.throws(() => revision(notes, d => { d.pages[1].kind = 'proof' }), /tipo/)
  assert.throws(() => revision(notes, d => { d.pages[3].points.pop() }), /quantidade/)
  const base = structuredClone(exampleDeck)
  base.pages[3].kind = 'problem'
  assert.throws(() => revision(notes, d => {
    const page = d.pages[1]
    d.pages[1] = d.pages[3]
    d.pages[3] = page
  }, base), /ordem/)
})

test('rejeita comentários vazios ou defasados antes de solicitar e ao importar', () => {
  const stale = blank()
  stale.pages.pop()
  const extra = blank()
  extra.pages[0].points.push('Aponte o motivo.')
  for (const notes of [blank(), stale, extra]) {
    assert.throws(() => revisionTask(input, exampleDeck, notes), /coment/)
    assert.throws(() => parseRevision(JSON.stringify(exampleDeck), exampleDeck, notes), /coment/)
  }
})

test('a revisão mantém a formatação preexistente nos campos protegidos', () => {
  const base = structuredClone(exampleDeck)
  base.pages[0].body = 'Linha 01.\nLinha 02.'
  const notes = {...blank(base), brand:'Corrija a marca.'}
  const revised = revision(notes, d => { d.brand = 'Barro' }, base)
  assert.equal(revised.pages[0].body,base.pages[0].body)
})

test('a origem da página tem de ser válida e não pode deslocar comentários específicos',()=>{
  const notes={...blank(),all:'Resuma as páginas sobre a amostra.'}
  const mapped=(origins:number[])=>JSON.stringify({...exampleDeck,pages:origins.map((sourcePage,i)=>({
    ...exampleDeck.pages[i===0?0:i===origins.length-1?4:sourcePage-1],sourcePage
  }))})
  const valid=mapped([1,3,4,5])
  assert.equal(parseRevision(valid,exampleDeck,notes).pages.length,4)
  assert.throws(()=>parseRevision(mapped([1,2,2,5]),exampleDeck,notes),/ordem/)
  assert.throws(()=>parseRevision(mapped([0,2,3,4,5]),exampleDeck,notes),/capa/)
  assert.throws(()=>parseRevision(mapped([1,2,3,4,0]),exampleDeck,notes),/última/)
  notes.pages[1].body='Destaque a prova.'
  assert.throws(()=>parseRevision(valid,exampleDeck,notes),/comentários específicos/)
  notes.all=''
  assert.throws(()=>parseRevision(valid,exampleDeck,notes),/campos adicionais/)
})
