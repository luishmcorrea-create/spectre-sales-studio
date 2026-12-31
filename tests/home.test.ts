import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdir, mkdtemp, readdir, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { projectHome } from '../src/storage.ts'

test('SPECTRE_HOME tem prioridade e PRISM_HOME continua válido', () => {
  const current = resolve('pasta-nova')
  const legacy = resolve('pasta-antiga')
  const env = { SPECTRE_HOME:current, PRISM_HOME:legacy }
  assert.equal(projectHome(tmpdir(), env), current)
  assert.equal(projectHome(tmpdir(), { ...env, SPECTRE_HOME:'' }), legacy)
  assert.equal(projectHome(tmpdir(), { PRISM_HOME:legacy }), legacy)
})

test('a escolha entre as pastas padrão mantém os dados no lugar', async t => {
  const docs = await mkdtemp(join(tmpdir(), 'spectre-docs-'))
  t.after(() => rm(docs, { recursive:true, force:true }))
  const current = join(docs, 'Projetos Spectre')
  const legacy = join(docs, 'Projetos Prism')
  assert.equal(projectHome(docs, {}), current)
  assert.deepEqual(await readdir(docs), [])
  await mkdir(legacy)
  await writeFile(join(legacy, 'original.txt'), 'Exemplo')
  assert.equal(projectHome(docs, {}), legacy)
  assert.deepEqual(await readdir(docs), ['Projetos Prism'])
  await mkdir(current)
  assert.equal(projectHome(docs, {}), current)
  assert.deepEqual(await readdir(current), [])
  assert.equal(await readFile(join(legacy, 'original.txt'), 'utf8'), 'Exemplo')
})
