import test, { after } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { basename, dirname, join, resolve } from 'node:path'
import type { Deck, Notes, Project } from '../src/types.ts'

const previous = process.env.SPECTRE_HOME
const root = await mkdtemp(join(resolve(tmpdir()), 'spectre-partial-'))
process.env.SPECTRE_HOME = root
const db = await import('../src/storage.ts')
const { Connections } = await import('../src/connections.ts')
const { action, createProject } = await import('../src/workflow.ts')
assert.equal(db.home, root)
after(async () => {
  if (previous === undefined) delete process.env.SPECTRE_HOME
  else process.env.SPECTRE_HOME = previous
  assert.equal(dirname(root), resolve(tmpdir()))
  assert.match(basename(root), /^spectre-partial-[a-z0-9]+$/i)
  await rm(root, {recursive:true, force:true, maxRetries:3})
})

// Nenhum pedido sai do processo, mesmo se uma transição inesperada chamar generate.
class LocalReplies extends Connections {
  replies:string[] = []
  calls = 0
  override async generate() {
    this.calls++
    const reply = this.replies.shift()
    assert(reply !== undefined, 'Houve uma chamada automática inesperada.')
    return reply
  }
}
type Fields = Record<string,unknown>
const run = (p:Project, op:string, body:Fields = {}, desk = new LocalReplies()) =>
  action(structuredClone(p), {op, rev:p.rev, ...body}, undefined, desk)

// Cada ação usa o arquivo recém-gravado, como em uma reabertura em outra sessão.
async function save(p:Project, op:string, body:Fields = {}, desk?:LocalReplies) {
  const result = await run(p, op, body, desk)
  assert('project' in result && result.project, 'Esperava salvar o projeto em ' + op)
  const persisted = await db.load(p.id)
  assert.equal(persisted.rev, p.rev + 1)
  assert.deepEqual(persisted, JSON.parse(JSON.stringify(result.project)))
  return persisted
}
async function prompt(p:Project, op='revisionPrompt') {
  const result = await run(p, op)
  assert('prompt' in result && result.prompt && result.key)
  return {key:result.key, prompt:result.prompt}
}
async function demo(p:Project) {
  return save(p, 'accept', {route:'demo', key:(await prompt(p, 'prompt')).key})
}
async function start() {
  let p = await createProject(true)
  p = await demo(await save(p, 'brief', {brief:p.brief, to:'study'}))
  p = await save(p, 'strategy', {story:p.study!.story})
  p = await demo(await save(p, 'art', {art:p.study!.art, refinement:''}))
  assert.equal(p.step, 'review')
  assert.equal(p.edition, 1)
  return p
}
async function annotate(p:Project) {
  const notes:Notes = {
    all:'Revise a abertura e os exemplos de uso da cerâmica.', brand:'',
    pages:p.deck!.pages.map(row=>({label:'', title:'', body:'', points:row.points.map(()=>'')})),
  }
  return save(p, 'notes', {notes})
}
async function manual(p:Project, deck:Deck) {
  return {route:'manual', key:(await prompt(p)).key, text:JSON.stringify(deck)}
}
async function automatic(p:Project) {
  return {route:'codex', confirm:true, key:(await prompt(p)).key}
}
function revise(p:Project, title:string) {
  const deck = structuredClone(p.deck!)
  deck.pages[0].title = title
  return deck
}
async function record(p:Project, file:string) {
  return JSON.parse(await readFile(await db.file(p.id, '06-production/'+file), 'utf8'))
}

test('a seleção aprova páginas não consecutivas, preserva a marca e registra só a escolha aplicada', async () => {
  const first = await annotate(await start())
  const draft = revise(first, 'Qual peça vale testar no salão?')
  draft.brand = 'Oficina Linha de Barro'
  draft.pages[1].title = 'Título descartado'
  draft.pages[2].body = 'Escolha uma peça e teste o empratamento com a equipe.'
  draft.pages[2].points[0] = 'Separe a receita que vai servir.'
  draft.pages[3].label = 'Legenda descartada'
  const proposed = await save(first, 'propose', await manual(first, draft))
  assert.deepEqual(proposed.deck, first.deck)
  assert.deepEqual(proposed.proposed?.deck, draft)
  for (const keep of [[], [-1], [2,5], ['1'], [0,1.5], true]) {
    await assert.rejects(run(proposed, 'apply', {keep}))
    assert.deepEqual(await db.load(first.id), proposed)
  }
  const applied = await save(proposed, 'apply', {keep:[2,0], brand:false})
  assert.equal(applied.edition, 2)
  assert.equal(applied.deck!.brand, first.deck!.brand)
  assert.deepEqual(applied.deck!.pages, first.deck!.pages.map((page,i)=>i===0||i===2 ? draft.pages[i] : page))
  assert.deepEqual(applied.narrative!.map(row=>row.id), first.narrative!.map(row=>row.id))
  assert.equal(applied.narrative![0].title, draft.pages[0].title)
  assert.equal(applied.study!.story[0].title, draft.pages[0].title)
  assert.equal(applied.narrative![2].argument, draft.pages[2].body)
  for (const i of [1,3,4]) assert.deepEqual(applied.narrative![i], first.narrative![i])
  assert.equal(applied.proposed, undefined)
  assert.equal(applied.notes, undefined)
  assert.deepEqual(await record(first, 'v001/deck.json'), first.deck)
  assert.deepEqual(await record(first, 'v002/deck.json'), applied.deck)
  const history = await record(first, 'v002/orientacoes.json')
  assert.deepEqual(history.keep, [2,0])
  assert.equal(history.brand, false)
  assert.equal(history.previous, 'v001')
  const next = await annotate(applied)
  const again = await save(next, 'propose', await manual(next, draft))
  const brandOnly = await save(again, 'apply', {keep:[], brand:true})
  assert.equal(brandOnly.deck!.brand, draft.brand)
  assert.deepEqual(brandOnly.deck!.pages, applied.deck!.pages)
  assert.deepEqual(brandOnly.narrative, applied.narrative)
})

test('uma sequência nova é indivisível e a página protegida acompanha a renumeração e a restauração', async () => {
  const first = await save(await start(), 'guard', {pageId:'p03', locks:['page']})
  const p = await annotate(first)
  const mapped = (order:number[]) => ({
    ...p.deck!, pages:order.map(sourcePage=>({...p.deck!.pages[sourcePage-1], sourcePage})),
  })
  const denied = await run(p, 'propose', await manual(p, mapped([1,2,4,5])))
  assert('repair' in denied && denied.repair && /trava/i.test(denied.message!))
  assert.deepEqual(await db.load(first.id), p)
  const proposed = await save(p, 'propose', await manual(p, mapped([1,3,4,5])))
  assert.deepEqual(proposed.proposed?.origins, [1,3,4,5])
  await assert.rejects(run(proposed, 'apply', {keep:[0,1]}))
  assert.deepEqual(await db.load(first.id), proposed)
  const shorter = await save(proposed, 'apply')
  assert.equal(shorter.narrative![1].id, 'p03')
  assert.deepEqual(shorter.deck!.pages[1], first.deck!.pages[2])
  assert.deepEqual(shorter.locks, first.locks)
  const restored = await save(shorter, 'restore', {edition:1})
  assert.equal(restored.edition, 3)
  assert.equal(restored.narrative![2].id, 'p03')
  assert.deepEqual(restored.locks, first.locks)
  assert.deepEqual(restored.deck, first.deck)
})

test('a proteção persiste no disco, bloqueia alterações diretas e revisão, e impede voltar sem desbloquear', async () => {
  const first = await start()
  const marks = [{x:0.1, y:0.2, w:0.3, h:0.4, note:'Anotação visual exclusiva da revisão local'}]
  let p = await save(first, 'guard', {pageId:'p01', locks:['page'], marks})
  const draft = revise(first, 'Outro título')
  const {title, label, body, points} = draft.pages[0]
  await assert.rejects(run(p, 'editPage', {pageId:'p01', content:{title, label, body, points}}), /trava/i)
  await assert.rejects(run(p, 'edit', {deck:draft}), /trava/i)
  await assert.rejects(run(p, 'format', {format:'horizontal'}), /trava/i)
  await assert.rejects(run(p, 'back', {to:'art'}), /protegidas/i)
  await assert.rejects(run(p, 'back'), /protegidas/i)
  assert.deepEqual(await db.load(first.id), p)
  p = await save(p, 'guard', {pageId:'p01', locks:['title']})
  p = await annotate(p)
  const job = await prompt(p)
  assert.match(job.prompt, /"page":1,"fields":\["title"\]/)
  assert.ok(!job.prompt.includes(marks[0].note))
  const result = await run(p, 'propose', await manual(p, draft))
  assert('repair' in result && result.repair && /trava/i.test(result.message!))
  assert.deepEqual(await db.load(first.id), p)
  const allowed = structuredClone(first.deck!)
  allowed.pages[0].body = 'Cerâmica para experimentar no serviço do restaurante.'
  p = await save(p, 'propose', await manual(p, allowed))
  await assert.rejects(run(p, 'guard', {pageId:'p01', locks:[]}))
  p = await save(p, 'apply', {keep:[0]})
  assert.deepEqual(p.deck, allowed)
  assert.deepEqual(p.locks?.p01, ['title'])
  assert.deepEqual(p.marks?.p01, marks)
  p = await save(p, 'guard', {pageId:'p01', locks:[]})
  p = await save(p, 'back', {to:'art'})
  assert.equal(p.step, 'art')
  p = await save(p, 'art', {art:p.art, refinement:''})
  p = await save(p, 'recompose')
  assert.deepEqual(p.deck, allowed)
  assert.deepEqual(p.marks?.p01, marks)
  assert.equal(p.locks?.p01, undefined)
})

test('os limites 0, 1 e 2 sobrevivem a reabertura, aplicação e descarte sem impedir a revisão manual', async () => {
  const desk = new LocalReplies()
  let p = await annotate(await start())
  assert.deepEqual(p.rounds, {limit:2, used:0})
  for (const limit of [-1,3,1.5,'2']) await assert.rejects(run(p, 'rounds', {limit}))
  p = await save(p, 'rounds', {limit:0})
  const stale = await automatic(p)
  await assert.rejects(run(p, 'propose', stale, desk), /pausadas/i)
  p = await save(p, 'rounds', {limit:1})
  await assert.rejects(run(p, 'propose', stale, desk), /orientação mudou/i)
  assert.equal(desk.calls, 0)
  assert.deepEqual(await db.load(p.id), p)
  const first = revise(p, 'Cerâmica para testar no salão')
  desk.replies.push(JSON.stringify(first))
  p = await save(p, 'propose', await automatic(p), desk)
  assert.deepEqual(p.rounds, {limit:1, used:1})
  assert.deepEqual(p.proposed?.deck, first)
  p = await save(p, 'apply', {keep:[0]})
  p = await annotate(p)
  await assert.rejects(run(p, 'propose', await automatic(p), desk), /pausadas/i)
  assert.equal(desk.calls, 1)
  p = await save(p, 'rounds', {limit:2})
  const second = revise(p, 'Qual prato combina com o cardápio?')
  desk.replies.push(JSON.stringify(second))
  p = await save(p, 'propose', await automatic(p), desk)
  assert.deepEqual(p.rounds, {limit:2, used:2})
  p = await save(p, 'discard')
  assert.deepEqual(p.deck, first)
  p = await save(p, 'rounds', {limit:0})
  p = await save(p, 'rounds', {limit:2})
  await assert.rejects(run(p, 'propose', await automatic(p), desk), /pausadas/i)
  p = await save(p, 'propose', await manual(p, second), desk)
  p = await save(p, 'apply', {keep:[0]})
  assert.deepEqual(p.deck, second)
  assert.equal(p.edition, 3)
  assert.deepEqual(p.rounds, {limit:2, used:2})
  assert.equal(desk.calls, 2)
})

test('resposta automática que viola uma trava pausa as rodadas e preserva a edição e os comentários', async () => {
  const desk = new LocalReplies()
  const p = await annotate(await save(await start(), 'guard', {pageId:'p01', locks:['title']}))
  const reply = JSON.stringify(revise(p, 'Troca indevida do título protegido'))
  desk.replies.push(reply)
  const result = await run(p, 'propose', await automatic(p), desk)
  assert('repair' in result && result.repair === reply && /trava/i.test(result.message!))
  const paused = await db.load(p.id)
  assert.deepEqual(paused.rounds, {limit:2, used:1, stop:'repair'})
  assert.deepEqual(paused.locks, p.locks)
  assert.deepEqual(paused.deck, p.deck)
  assert.deepEqual(paused.notes, p.notes)
  assert.equal(paused.proposed, undefined)
  assert.equal(paused.edition, 1)
  await assert.rejects(run(paused, 'propose', await automatic(paused), desk), /pausadas/i)
  assert.equal(desk.calls, 1)
})

test('a revisão automática para se repetir o texto ou introduzir uma falha crítica', async () => {
  const desk = new LocalReplies()
  let p = await annotate(await start())
  const initial = structuredClone(p.deck!)
  desk.replies.push(JSON.stringify(initial))
  p = await save(p, 'propose', await automatic(p), desk)
  assert.deepEqual(p.rounds, {limit:2, used:1, stop:'check'})
  await assert.rejects(run(p,'apply'), /alteração/i)
  p = await save(p, 'discard')
  await assert.rejects(run(p, 'propose', await automatic(p), desk), /pausadas/i)
  assert.deepEqual(p.deck, initial)
  p = await annotate(await start())
  desk.replies.push(JSON.stringify(revise(p, 'Cerâmica para [nome do restaurante]')))
  p = await save(p, 'propose', await automatic(p), desk)
  assert.deepEqual(p.rounds, {limit:2, used:1, stop:'check'})
  assert.deepEqual(p.deck, initial)
  assert.equal(p.edition, 1)
  p = await save(p, 'discard')
  await assert.rejects(run(p, 'propose', await automatic(p), desk), /pausadas/i)
  assert.equal(desk.calls, 2)
})

test('só o campo escolhido da página 3 é aprovado e a leitura para outro chat omite dados internos',async()=>{
 const p=await annotate(await start()),next=structuredClone(p.deck!)
 const row=next.pages[2]
 row.title='Como avaliar a amostra?'
 row.body='Novo texto descartado.'
 row.points[1]='Ponto descartado.'
 const pending=await save(p,'propose',await manual(p,next))
 await assert.rejects(run(pending,'apply',{keep:[2],fields:['3/title']}))
 const result=await save(pending,'apply',{keep:[2],fields:['2/title']})
 assert.deepEqual(result.deck!.pages[2],{...p.deck!.pages[2],title:row.title})
 await assert.rejects(run(result,'readerText'))
 const response=await run(result,'readerText',{confirm:true})
 assert('visible' in response&&response.visible)
 assert.deepEqual(Object.keys(response.visible),['brand','pages'])
 assert.deepEqual(Object.keys(response.visible.pages[2]),['label','title','body','points'])
 assert.equal(response.visible.pages[2].title,row.title)
})
