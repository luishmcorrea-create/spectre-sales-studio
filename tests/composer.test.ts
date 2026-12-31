import assert from 'node:assert/strict'
import { test } from 'node:test'
import { PDFDocument, PDFName, PDFDict, PDFRawStream } from 'pdf-lib'
import sharp from 'sharp'
import type { RenderMedia } from '../src/types.ts'
import { printDeck, renderDeck, validatePalette } from '../src/composer.ts'
import { exampleDeck, exampleStudy } from '../src/example.ts'

const art = exampleStudy.art

test('O arquivo do comprador preserva o texto público e omite a crítica interna', () => {
  const html = renderDeck(exampleDeck, art, 'pt-BR')
  assert.equal((html.match(/<article /g) ?? []).length, exampleDeck.pages.length)
  for (const page of exampleDeck.pages) {
    for (const text of [page.label, page.title, page.body, ...page.points]) assert.ok(html.includes(text))
  }
  assert.ok(!html.includes(exampleDeck.critique))
  assert.ok(!html.includes(exampleDeck.changes))
  assert.ok(!html.includes(art.rules))
  assert.match(html, /default-src 'none'/)
  assert.doesNotMatch(html, /<script|<link|<img|<iframe|@import|url\(/i)
})

test('Texto de terceiros permanece inerte, inclusive na marca, título e idioma', () => {
  const attack = '"><script>alert("x")</script>'
  const deck = structuredClone(exampleDeck)
  deck.brand = attack
  deck.pages[0]!.title = attack
  deck.pages[1]!.points = ['<img src=x>', 'A & B']
  const html = renderDeck(deck, {...art, motif:'geometry', font:'sans'}, attack)
  assert.doesNotMatch(html, /<script|<img/i)
  assert.match(html, /&lt;script&gt;/)
  assert.match(html, /A &amp; B/)
  assert.throws(() => renderDeck(deck, {...art, colors:[attack,'#ffffff','#123456']}, 'en'), /cores/)
  assert.match(renderDeck(deck, art, 'ar'), /lang="ar" dir="rtl"/)
})

test('Um destaque de pouco contraste é decorativo. Texto ilegível bloqueia a montagem', () => {
  const palette = validatePalette({...art, colors:['#eeeeee','#222222','#777777']})
  assert.ok(palette.closeRatio >= 4.5)
  assert.equal(palette.closePaper, palette.paper)
  assert.throws(() => validatePalette({...art, colors:['#eeeeee','#eeeeee','#222222']}), /contraste/)
})

test('O PDF real reabre com uma página vertical para cada componente e sem cortes', async () => {
  const {pdf, checks} = await printDeck(exampleDeck, art, 'pt-BR')
  assert.equal(checks.overflow, false)
  assert.equal(checks.visualReview, 'manual')
  assert.equal(checks.bytes, pdf.length)
  const parsed = await PDFDocument.load(pdf)
  assert.equal(parsed.getPageCount(),exampleDeck.pages.length)
  assert.ok(parsed.getTitle()?.includes(exampleDeck.brand))
  for (const page of parsed.getPages()) {
    assert.ok(Math.abs(page.getWidth()/page.getHeight() - .8) < .002)
    assert.ok(page.node.Contents())
  }
})

test('Conteúdo longo demais interrompe a exportação e identifica a página', async () => {
  const deck = structuredClone(exampleDeck)
  deck.pages[1]!.body = 'palavra '.repeat(500)
  await assert.rejects(printDeck(deck, art, 'pt-BR'), /espaço nas páginas 2\./)
})

// Tiny test swatches. These contain no user assets, photos or third-party logos.
async function swatch(width:number, height:number, format:'png'|'jpeg'|'webp') {
  const data = await sharp({create:{width, height, channels:3, background:'#b25231'}}).toFormat(format).toBuffer()
  return 'data:image/' + format + ';base64,' + data.toString('base64')
}

test('A foto ocupa só a página selecionada e a marca tem descrição textual', async () => {
  const logo = await swatch(120,32,'png')
  const src = await swatch(60,120,'jpeg')
  const html = renderDeck(exampleDeck, art, 'pt-BR',{ logo, photos:{3:{src, alt:'Matriz "A" <img src=x>'}} })
  assert.match(html, /img-src data:/)
  assert.match(html, /object-fit:\s*contain/)
  assert.ok(html.includes('alt="Matriz &quot;A&quot; &lt;img src=x&gt;"'))
  assert.equal((html.match(/class="logo"/g) ?? []).length, exampleDeck.pages.length)
  assert.equal((html.match(/class="photo"/g) ?? []).length, 1)
  const slides = html.split('<article ').slice(1).map(x=>x.split('</article>')[0]!)
  assert.ok(slides[2]!.includes(src))
  assert.match(slides[2]!, /<ol>/)
  assert.doesNotMatch(slides[2]!, /<svg/)
  assert.ok(slides[0]!.includes('<svg'))
  assert.ok(slides.every(slide=>slide.includes('alt="' + exampleDeck.brand + '"')))
})

test('O compositor aceita somente raster local e uma página válida', async () => {
  const png = await swatch(18,6,'png')
  for (const src of [
    'https://example.org/foto.png', 'file:///foto.png', 'blob:foto', 'data:image/svg+xml;base64,PHN2Zy8+',
    'data:image/png;base64,PHN2Zy8+', png.replace('image/png','image/jpeg'), png + '" onload="alert(1)'
  ]) {
    assert.throws(() => renderDeck(exampleDeck, art, 'pt-BR', { logo:src }), /Imagem inválida/)
    assert.throws(() => renderDeck(exampleDeck, art, 'pt-BR', { photos:{1:{src,alt:'Imagem'}} }), /Imagem inválida/)
  }
  assert.throws(() => renderDeck(exampleDeck, art, 'pt-BR', { photos:{0:{src:png,alt:'Imagem'}} }), /página/)
})

test('A exportação decodifica e incorpora marca e foto em todos os modelos', async () => {
  const logo = await swatch(90,20,'webp')
  const photos: NonNullable<RenderMedia['photos']> = {}
  for (const [i,page] of exampleDeck.pages.entries()) {
    const src = await swatch(60 + i * 10, 100 - i * 18, i % 2 ? 'png' : 'jpeg')
    photos[String(i+1)] = { src, alt:page.label }
  }
  const {pdf,checks} = await printDeck(exampleDeck, art, 'pt-BR', { logo, photos })
  const parsed = await PDFDocument.load(pdf)
  assert.equal(checks.imagesDecoded, 2 * exampleDeck.pages.length)
  assert.deepEqual(checks.imagesPerPage, exampleDeck.pages.map(()=>2))
  for (const page of parsed.getPages()) {
    const objects = page.node.Resources()!.lookup(PDFName.of('XObject'),PDFDict)
    const images = objects.entries().filter(([,ref]) => {
      const object = parsed.context.lookup(ref)
      return object instanceof PDFRawStream && object.dict.get(PDFName.of('Subtype')) === PDFName.of('Image')
    })
    assert.equal(images.length, 2)
  }
})

test('Uma imagem com assinatura válida mas truncada interrompe a exportação', async () => {
  const png = await swatch(18,6,'png')
  const src = png.slice(0, png.indexOf(',') + 1 + 32)
  const photos = { 2:{src,alt:'Amostra interrompida'} }
  await assert.rejects(printDeck(exampleDeck, art, 'pt-BR', { photos }), /imagens nas páginas 2\./)
})
