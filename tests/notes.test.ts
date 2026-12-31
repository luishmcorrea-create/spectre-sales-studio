import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, readFile, readdir, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { basename, dirname, join, resolve } from 'node:path'
import type { Deck, Notes, Project } from '../src/types.ts'

// Carregar o armazenamento apenas depois de apontar a sessão para uma raiz exclusiva.
const originalHome = process.env.SPECTRE_HOME
const base = await mkdtemp(join(resolve(tmpdir()), 'prism-notes-'))
process.env.SPECTRE_HOME = base
const db = await import('../src/storage.ts')
const { action, createProject } = await import('../src/workflow.ts')
assert.equal(db.home, base)
test.after(async () => {
  if (originalHome === undefined) delete process.env.SPECTRE_HOME
  else process.env.SPECTRE_HOME = originalHome
  assert.equal(dirname(base), resolve(tmpdir()))
  assert.match(basename(base), /^prism-notes-[A-Za-z0-9]+$/)
  await rm(base, {recursive:true, force:true})
})

function request(p: Project, op: string, fields: Record<string, unknown> = {}) {
  return action(structuredClone(p), {op, rev: p.rev, ...fields})
}

async function save(p: Project, op: string, fields: Record<string, unknown> = {}): Promise<Project> {
  const result = await request(p, op, fields)
  assert('project' in result && result.project, 'Era esperado um projeto salvo para ' + op)
  return result.project
}

async function demo(p: Project): Promise<Project> {
  const r = await request(p, 'prompt')
  assert('demo' in r && r.demo)
  return save(p, 'accept', {route:'demo', key:r.key})
}

// Exercita as transições e a persistência reais até a primeira edição em revisão.
async function start() {
  let p = await createProject(true)
  p = await save(p, 'brief', {brief:p.brief, to:'study'})
  p = await demo(p)
  p = await save(p, 'strategy', {story:p.study!.story})
  p = await save(p, 'art', {art:p.study!.art, refinement:''})
  p = await demo(p)
  assert.equal(p.step, 'review')
  assert.equal(p.edition, 1)
  return p
}

function notesFor(p: Project): Notes {
  const notes = {
    all:'', brand:'',
    pages:p.deck!.pages.map(page => ({label:'', title:'', body:'', points:page.points.map(() => '')})),
  }
  notes.pages[0].title = 'Abra pela decisão sobre o primeiro lote.'
  return notes
}

function revised(p: Project): Deck {
  const deck = structuredClone(p.deck!)
  deck.pages[0].title = 'Que peça vale testar antes do primeiro lote?'
  deck.changes = 'Abri a primeira página com a decisão sobre o lote.'
  deck.critique = 'A pergunta ajuda a compradora a explicar o teste à direção.'
  return deck
}

async function job(p: Project) {
  const r = await request(p, 'revisionPrompt')
  assert('prompt' in r && r.key && r.prompt)
  return {key:r.key, prompt:r.prompt}
}

async function propose(p: Project) {
  const {key} = await job(p)
  return save(p, 'propose', {key, route:'manual', text:JSON.stringify(revised(p))})
}

function file(p: Project, relative: string) {
  return readFile(join(db.directory(p.id), relative), 'utf8')
}

test('orientações e proposta sobrevivem à reabertura. Só a aplicação cria a edição seguinte', async () => {
  const first = await start()
  const baseDeck = await file(first, '06-production/v001/deck.json')
  const notes = notesFor(first)
  const saved = await save(first, 'notes', {notes})
  const reopened = await db.load(saved.id)
  assert.deepEqual(reopened.notes, notes)
  assert.equal(reopened.edition, 1)
  const {prompt} = await job(reopened)
  assert(prompt.includes(notes.pages[0].title))
  assert(prompt.includes(first.deck!.pages[0].title))
  assert(prompt.includes(first.study!.decision))
  assert.doesNotMatch(prompt, /nota-comercial|Sua amostra chega em dois dias/)
  await assert.rejects(save(reopened, 'export', {confirm:true}), /orientações pendentes/)
  await propose(reopened)
  const waiting = await db.load(first.id)
  assert.deepEqual(waiting.proposed, {deck:revised(first), via:'manual'})
  assert.deepEqual(waiting.deck, first.deck)
  assert.equal(waiting.edition, 1)
  assert.deepEqual(await readdir(join(db.directory(first.id),'06-production')), ['v001'])
  assert.equal(await file(first, 'internal/handoff/revisao-v001-'+reopened.rev+'.md'), prompt)
  await assert.rejects(save(waiting, 'export', {confirm:true}), /orientações pendentes/)
  const accepted = await save(waiting, 'apply')
  assert.equal(accepted.step, 'review')
  assert.equal(accepted.edition, 2)
  assert.deepEqual(accepted.deck, revised(first))
  assert(!accepted.notes && !accepted.proposed)
  assert.deepEqual(await db.load(first.id), accepted)
  assert.equal(await file(first, '06-production/v001/deck.json'), baseDeck)
  assert.deepEqual(JSON.parse(await file(first, '06-production/v002/deck.json')), accepted.deck)
  assert.deepEqual(JSON.parse(await file(first, '06-production/v002/orientacoes.json')), {
    notes, via:'manual', previous:'v001',
  })
  const preview = await file(first, '06-production/v002/preview.html')
  assert(!preview.includes(notes.pages[0].title))
  assert(!preview.includes(accepted.deck!.critique))
  await assert.rejects(save(accepted, 'apply'))
  await assert.rejects(save(waiting, 'apply'), /atualiz/)
})

test('descartar a proposta conserva as orientações até um descarte explícito de ambas', async () => {
  const initial = await start()
  const withNotes = await save(initial, 'notes', {notes:notesFor(initial)})
  const pending = await propose(withNotes)
  const kept = await save(pending, 'discard')
  assert.deepEqual(kept.notes, withNotes.notes)
  assert(!kept.proposed)
  await assert.rejects(save(kept, 'apply'))
  const renewed = await propose(kept)
  const cleared = await save(renewed, 'discard', {clear:true})
  assert(!cleared.proposed && !cleared.notes)
  assert.deepEqual(cleared.deck, initial.deck)
  assert.equal(cleared.edition, 1)
  await assert.rejects(job(cleared), /Informe/)
  assert.deepEqual(await db.load(initial.id), cleared)
})

test('sem consentimento, com chave alheia ou em janela antiga, o pedido termina antes da execução', async () => {
  const a = await start()
  const b = await start()
  const n = notesFor(a)
  const p = await save(a, 'notes', {notes:n})
  const other = await save(b, 'notes', {notes:n})
  const {key} = await job(p)
  const foreign = await job(other)
  assert.notEqual(foreign.key, key)
  await assert.rejects(request(p, 'propose', {key, route:'codex', confirm:false}), /Autorize/)
  await assert.rejects(request(p, 'propose', {key, route:'codex'}), /Autorize/)
  await assert.rejects(request(p, 'propose', {key, route:'demo'}), /Escolha/)
  await assert.rejects(request(p, 'propose', {key:foreign.key, route:'manual'}), /mudou/)
  assert.deepEqual(await db.load(a.id), p)
  n.pages[0].title = 'Faça uma pergunta sobre a primeira peça.'
  const updated = await save(p, 'notes', {notes:n})
  await assert.rejects(request(updated, 'propose', {key, route:'manual'}), /mudou/)
  await assert.rejects(request(p, 'propose', {key, route:'manual'}), /atualiz/)
  assert.deepEqual(await db.load(b.id), other)
  assert.deepEqual(await db.load(a.id), updated)
  for (const version of [a,b]) {
    const entries = await readdir(join(db.directory(version.id),'internal/handoff'))
    assert(!entries.some(name => name.startsWith('revisao-')))
  }
})

test('o retorno de reparo não altera a edição, as notas nem o disco', async () => {
  const base = await start()
  const p = await save(base, 'notes', {notes:notesFor(base)})
  const {key} = await job(p)
  const wrongField = revised(p)
  wrongField.pages[1].label = 'Outra legenda'
  const unsupported = revised(p)
  unsupported.pages[0].title = 'Sua amostra chega em dois dias.'
  for (const [text, reason] of [
    ['{', /JSON/],
    [JSON.stringify(wrongField), /sem comentário/],
    [JSON.stringify(unsupported), /fonte|ficha/],
  ] as const) {
    const result = await request(p, 'propose', {key, route:'manual', text})
    assert('repair' in result && result.message)
    assert.equal(result.repair, text)
    assert.match(result.message, reason)
    assert.deepEqual(await db.load(p.id), p)
  }
  const files = await readdir(join(db.directory(p.id),'internal/handoff'))
  assert(!files.some(name => name.startsWith('revisao-')))
  const corrected = await propose(p)
  assert.deepEqual(corrected.proposed!.deck, revised(p))
})

test('uma correção local ou mudança de orientação invalida a proposta anterior', async () => {
  const initial = await start()
  const first = await save(initial, 'notes', {notes:notesFor(initial)})
  const pending = await propose(first)
  const changed = {...notesFor(initial), all:'Priorize frases breves.'}
  const updated = await save(pending, 'notes', {notes:changed})
  assert(!updated.proposed)
  await assert.rejects(save(updated,'apply'))
  const next = await propose(updated)
  const manual = structuredClone(initial.deck!)
  manual.pages[2].points[0] = 'Indique uma peça para testar.'
  const edited = await save(next, 'edit', {deck:manual})
  assert(!edited.proposed && !edited.notes)
  assert.equal(edited.edition, 2)
  assert.deepEqual(edited.deck, manual)
  await assert.rejects(save(edited, 'apply'))
})

test('a revisão só recebe texto de identidade expressamente liberado no projeto', async () => {
  const initial = await start()
  const p = await save(initial, 'upload', {
    role:'identity', name:'manual-interno.md', data:Buffer.from('Preserve a textura de argila fosca.').toString('base64'),
  })
  const withNotes = await save(p, 'notes', {notes:notesFor(p)})
  const local = await job(withNotes)
  assert.doesNotMatch(local.prompt, /manual-interno|argila fosca/)
  const asset = withNotes.media!.assets[0]
  const enabled = await save(withNotes, 'media', {media:{...withNotes.media, share:[asset.id]}})
  const shared = await job(enabled)
  assert.match(shared.prompt, /argila fosca/)
  assert.doesNotMatch(shared.prompt, /manual-interno/)
  const pending = await propose(enabled)
  const revoked = await save(pending, 'media', {media:{...pending.media, share:[]}})
  assert(!revoked.proposed)
  assert.doesNotMatch((await job(revoked)).prompt, /argila fosca/)
  await assert.rejects(save(revoked,'apply'))
  await assert.rejects(request(revoked,'propose',{key:shared.key,route:'manual'}), /mudou/)
})

test('revisão geral aceita 14 páginas, rejeição conserva a versão, aplicação e redução atualizam o roteiro',async()=>{
  const first=await start()
  const notes=notesFor(first)
  notes.all='Aprofunde o teste das peças no salão.'
  const initial=await save(first,'notes',{notes})
  const {prompt,key}=await job(initial)
  assert.match(prompt,/sourcePage/)
  assert.doesNotMatch(prompt,/exatamente 5 páginas|Não junte, divida/)
  const old=first.deck!.pages.map((page,i)=>({...page,sourcePage:i+1}))
  const extras=Array.from({length:9},(_,i)=>({...old[1],sourcePage:0,title:'Teste '+(i+1),body:'Experimente com a receita '+(i+1)+'.'}))
  const pages=[old[0],...extras,...old.slice(1)]
  const text=JSON.stringify({...first.deck,pages})
  const field=await save(initial,'propose',{route:'manual',key,text})
  assert.equal(field.proposed!.deck.pages.length,14)
  assert.deepEqual(field.deck,first.deck)
  const reverted=await save(field,'discard')
  assert.deepEqual(reverted.narrative,first.narrative)
  const ready=await save(reverted,'propose',{route:'manual',key:(await job(reverted)).key,text})
  const extended=await save(ready,'apply')
  assert.equal(extended.deck!.pages.length,14)
  assert.equal(extended.study!.story.length,14)
  assert.equal(extended.narrative!.at(-1)!.id,'p05')
  assert.equal(extended.narrative![9].id,'p14')
  assert.deepEqual(extended.narrative!.map(x=>x.title),extended.deck!.pages.map(x=>x.title))
  assert.deepEqual(JSON.parse(await file(first,'06-production/v001/deck.json')),first.deck)
  assert.ok(!(await file(extended,'06-production/v002/deck.json')).includes('sourcePage'))
  const shorter=await save(extended,'notes',{notes:{...notesFor(extended),all:'Resuma os testes do salão.'}})
  const small=JSON.stringify({...extended.deck,pages:[1,11,12,13,14].map(n=>({...extended.deck!.pages[n-1],sourcePage:n}))})
  const selection=await save(shorter,'propose',{route:'manual',key:(await job(shorter)).key,text:small})
  const result=await save(selection,'apply')
  assert.equal(result.edition,3)
  assert.deepEqual(result.deck!.pages,first.deck!.pages)
  assert.deepEqual(result.narrative!.map(r=>r.id),first.narrative!.map(r=>r.id))
  const changed=await save(result,'back',{to:'art'})
  const done=await save(changed,'art',{art:changed.art,refinement:''})
  const rebuilt=await save(done,'recompose')
  assert.deepEqual(rebuilt.deck,result.deck)
})

test('o idioma troca dentro de cada exemplo e uma edição local impede a substituição',async()=>{
  for(const [edition,brand,pages] of [['casa','Casa de Junho',10],['chave','Chave 15',8]] as const){
    const p=await createProject(true,undefined,undefined,'en',edition)
    const next=await save(p,'sampleLanguage',{language:'fa'})
    assert.equal(next.sampleEdition,edition)
    assert.equal(next.brief.name,brand)
    assert.equal(next.brief.language,'fa')
    assert.notEqual(next.brief.answers[0],p.brief.answers[0])
    const prepared=await demo(await save(next,'brief',{brief:next.brief,to:'study'}))
    assert.equal(prepared.narrative!.length,pages)
    assert.equal(prepared.narrative!.at(-1)!.id,'p'+String(pages).padStart(2,'0'))
    const fresh=await createProject(true,undefined,undefined,'pt',edition)
    const edited=await save(fresh,'brief',{brief:{...fresh.brief,name:'Projeto editado'}})
    await assert.rejects(save(edited,'sampleLanguage',{language:'de'}),/mudou/)
  }
  await assert.rejects(createProject(true,undefined,undefined,'pt','outro'),/exemplos/)
})
