import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdir, mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { chromium, type Browser } from 'playwright-core'
import { exampleDeck, exampleStudy } from '../src/example.ts'

test('biblioteca, busca sem acento e prévia ampliada por teclado sem alterar os projetos', async t => {
  const base = await mkdtemp(join(tmpdir(), 'spectre-studio-'))
  const root = process.env.SPECTRE_HOME = join(base, 'projetos')
  process.env.LOCALAPPDATA = join(base, 'perfil')
  await mkdir(process.env.LOCALAPPDATA)
  const db = await import('../src/storage.ts')
  assert.equal(db.home, root)
  const { createProject } = await import('../src/workflow.ts')
  const { serve } = await import('../src/server.ts')
  const { server, origin } = await serve()
  let browser: Browser | undefined
  t.after(async () => {
    await browser?.close()
    await new Promise<void>(resolve => server.close(() => resolve()))
    await rm(base, { recursive:true, force:true, maxRetries:3 })
  })

  const names = ['Café & Ação <Sul> "24"', "D'Água • 東京", 'Fábrica São Luís']
  for (const name of names) {
    const draft = await createProject()
    draft.brief.name = name
    await db.save(draft)
  }
  const sample = await createProject(true)
  await db.save({ ...sample, step:'review', edition:1, study:exampleStudy, art:exampleStudy.art, deck:exampleDeck })
  const before = await db.list()
  const titles = [...names, sample.brief.name].sort()
  browser = await chromium.launch({ channel:'chrome', headless:true })
    .catch(() => chromium.launch({ channel:'msedge', headless:true }))
  const page = await browser.newPage({locale:'pt-BR', viewport:{ width:1360, height:860 } })
  page.setDefaultTimeout(6000)
  const errors:string[] = []
  page.on('pageerror', error => errors.push(error.message))
  page.on('request', r => { if (r.url().startsWith('http') && !r.url().startsWith(origin+'/')) errors.push('Rede externa') })
  await page.goto(origin)
  const search = page.locator('#search')
  const visible = async () => (await page.locator('.library .project:visible strong').allTextContents()).sort()
  const grid = page.getByRole('button', { name:'Grade', exact:true })
  const list = page.getByRole('button', { name:'Lista', exact:true })
  await search.waitFor()
  assert.deepEqual(await visible(), titles)
  assert.equal(await grid.getAttribute('aria-pressed'), 'true')
  await search.fill('   CAFE & ACAO   ')
  assert.deepEqual(await visible(), [names[0]])
  await list.click()
  assert.equal(await list.getAttribute('aria-pressed'), 'true')
  assert.equal(await grid.getAttribute('aria-pressed'), 'false')
  assert.ok(await page.locator('.library.list').isVisible())
  assert.deepEqual(await visible(), [names[0]])
  await search.fill('東京')
  assert.deepEqual(await visible(), [names[1]])
  await search.fill('projeto inexistente')
  assert.deepEqual(await visible(), [])
  assert.ok(await page.locator('#noResult').isVisible())
  await search.fill('sao luis')
  assert.deepEqual(await visible(), [names[2]])
  assert.ok(await page.locator('#noResult').isHidden())
  await search.clear()
  await grid.click()
  assert.equal(await grid.getAttribute('aria-pressed'), 'true')
  assert.equal(await list.getAttribute('aria-pressed'), 'false')
  assert.equal(await page.locator('.library.list').count(), 0)
  assert.deepEqual(await visible(), titles)

  await page.setViewportSize({ width:390, height:840 })
  await page.locator('[data-action=load][data-id="'+sample.id+'"]').click()
  await page.locator('[data-action=goto][data-i="1"]').click()
  const trigger = page.locator('[data-action=inspect]')
  const modal = page.locator('#inspect')
  const size = exampleDeck.pages.length
  const verify = async (n:number) => {
    await page.frameLocator('#largePage').locator('article[data-page="'+n+'"]').waitFor({ state:'visible' })
    assert.equal(await modal.locator('#position').textContent(), 'Página '+n+' de '+size)
    assert.equal(await modal.locator('#leftPage').isDisabled(), n === 1)
    assert.equal(await modal.locator('#rightPage').isDisabled(), n === size)
  }
  await trigger.press('Enter')
  await verify(2)
  assert.ok(await modal.locator('#exitPreview:focus').isVisible())
  await page.keyboard.press('ArrowLeft')
  await verify(1)
  await page.keyboard.press('ArrowLeft')
  await verify(1)
  for (let n=2; n<=size; n++) {
    await page.keyboard.press('ArrowRight')
    await verify(n)
  }
  await page.keyboard.press('ArrowRight')
  await verify(size)
  await page.keyboard.press('Escape')
  await modal.waitFor({ state:'hidden' })
  assert.ok(await trigger.evaluate(node => document.activeElement === node))
  assert.equal(await page.locator('[data-action=goto][aria-current=page]').getAttribute('data-i'), '1')
  await trigger.click()
  await verify(2)
  await modal.locator('#exitPreview').click()
  await modal.waitFor({ state:'hidden' })
  assert.ok(await trigger.evaluate(node => document.activeElement === node))
  assert.deepEqual(await db.list(), before)
  assert.deepEqual(errors, [])
})
