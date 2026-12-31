import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {chromium} from 'playwright-core'
import {PDFDocument} from 'pdf-lib'
import {casaFor} from '../src/casa.ts'
import {chaveFor} from '../src/chave.ts'
import {exampleFor} from '../src/example.ts'
import {renderMatrix} from '../src/design.ts'
import {renderDeck,printDeck} from '../src/composer.ts'
import {inspectPDF} from '../src/inspect-pdf.ts'
import {questions} from '../src/questions.ts'
import type {RenderMedia} from '../src/types.ts'

const assets=async(name:string):Promise<Record<string,string>>=>JSON.parse(
  await readFile(new URL('../public/ui/'+name+'.json',import.meta.url),'utf8'))
const casa=await assets('casa'),chave=await assets('chave')
const horizontal:RenderMedia={format:'horizontal'}
const house:RenderMedia={...horizontal,casa:true,casaAssets:casa}
const shop:RenderMedia={...horizontal,chave:true,chaveAssets:chave}
const fixtures=[
  {sample:exampleFor,media:horizontal,photos:[0,0,0,0,0]},
  {sample:casaFor,media:house,photos:[1,1,1,1,1,1,0,0,1,1]},
  {sample:chaveFor,media:shop,photos:[1,1,1,1,0,1,1,1]}
]

test('A reunião mantém a edição, a ordem e a arte escolhida, inclusive em páginas novas',()=>{
  const {deck,study:{art}}=casaFor('pt')
  const before=renderDeck(deck,art,'pt',house)
  assert.match(before,/class="meeting editorial house/)
  assert.match(before,/aspect-ratio:16\/9/)
  assert.doesNotMatch(before,/<script|<link|<iframe|@import|href=/i)
  const portrait=renderDeck(deck,art,'pt',{...house,format:'vertical'})
  assert.match(portrait,/aspect-ratio:4\/5/)
  assert.doesNotMatch(portrait,/class="meeting /)
  const replacement={src:chave.bomba,alt:'Cena <img src=x> do usuário'}
  const preview=renderMatrix(deck,art,'pt',{...house,logo:chave.freio,photos:{2:replacement}},1)
  assert(preview.includes(chave.bomba)&&preview.includes(chave.freio))
  assert(!preview.includes(casa.mesa)&&!preview.includes(casa.capa))
  assert.match(preview,/Cena &lt;img src=x&gt; do usuário/)
  assert.equal(preview.match(/<article /g)?.length,1)
  assert.equal(before.split('<article ')[2].includes(casa.mesa),true)
  const reordered=renderMatrix(deck,art,'pt',{...house,casaOrder:[1,3,2]},1)
  assert(reordered.includes(casa.quarto)&&!reordered.includes(casa.mesa))
  const extra=renderMatrix(deck,art,'pt',{...house,casaOrder:[1,72]},1)
  assert(!extra.includes('<img')&&extra.includes(deck.pages[1].body))
  for(const {sample,media} of fixtures){
    const {deck,study}=sample('pt')
    const text=renderDeck(deck,{...study.art,images:'type'},'pt',{...media,photos:{2:replacement}})
    assert.doesNotMatch(text,/<svg|<img/)
    const art=renderDeck(deck,{...study.art,images:'diagram'},'pt',media)
    assert(!art.includes('<img')&&art.includes('<svg'))
  }
})

test('Só o destino HTTPS autorizado por inteiro ganha uma âncora, sem alterar texto alheio',()=>{
  const {deck,study:{art}}=exampleFor('pt')
  const url='https://loja.com.br/loja?a=1&b=2'
  const malformed=['javascript:alert(1)','http://loja.com.br/loja','https://user:pass@loja.com.br/']
  deck.pages[1].body=`Acesse (${url}). ${url}4 ${malformed.join(' ')} <img src="x">`
  assert.doesNotMatch(renderDeck(deck,art,'pt',horizontal),/<a /)
  for(const format of ['horizontal','vertical'] as const){
    const html=renderDeck(deck,art,'pt',{format,links:[url,...malformed]})
    const anchors=html.match(/<a [^<]+<\/a>/gu)
    assert.equal(anchors?.length,1)
    assert(anchors![0].includes('href="https://loja.com.br/loja?a=1&amp;b=2"'))
    assert(anchors![0].endsWith('>https://loja.com.br/loja?a=1&amp;b=2</a>'))
    assert(html.includes('</a>).')&&html.includes('&lt;img src=&quot;x&quot;&gt;'))
  }
})

test('A grade 16:9 acomoda 15 idiomas nas três identidades, sem cruzar texto e imagem',async t=>{
  const browser=await chromium.launch({channel:'chrome'}).catch(()=>chromium.launch({channel:'msedge'}))
  t.after(()=>browser.close())
  const page=await browser.newPage({offline:true,viewport:{width:1280,height:720}})
  await page.emulateMedia({media:'print'})
  for(const {sample,media} of fixtures)for(const code of Object.keys(questions)){
    const {deck,study,brief}=sample(code)
    await page.setContent(renderMatrix(deck,study.art,brief.language,media))
    const issues=await page.evaluate(async()=>{
      await Promise.all([...document.images].map(image=>image.decode()))
      await document.fonts.ready
      const errors:string[]=[]
      for(const sheet of document.querySelectorAll<HTMLElement>('.sheet')){
        const n=sheet.dataset.page
        const area=sheet.getBoundingClientRect()
        if(area.width!==1280||area.height!==720)errors.push(n+' · área')
        if(sheet.scrollHeight>721||sheet.scrollWidth>1281)errors.push(n+' · excesso')
        const rows=[...sheet.querySelectorAll('header,h1,h2,p,li,.art,figure')].map(el=>el.getBoundingClientRect())
        for(const [i,a] of rows.entries()){
          if(a.top<area.top-1||a.bottom>area.bottom+1||a.left<area.left-1||a.right>area.right+1)errors.push(n+' · corte')
          for(const b of rows.slice(i+1)){
            if(Math.min(a.right,b.right)>Math.max(a.left,b.left)+2&&Math.min(a.bottom,b.bottom)>Math.max(a.top,b.top)+2)
              errors.push(n+' · sobreposição')
          }
        }
      }
      return errors
    })
    assert.deepEqual(issues,[],deck.brand+' · '+code+' · '+issues.join(', '))
    assert.equal(await page.locator('html').getAttribute('dir'),code==='fa'?'rtl':'ltr')
  }
})

test('O PDF da reunião reabre em dois leitores com a oferta, fontes, imagens e medidas de cada folha',async()=>{
  for(const {sample,media,photos} of fixtures){
    const {deck,study,brief}=sample('pt')
    const originals=structuredClone([deck,study.art,media])
    const {pdf,checks:c}=await printDeck(deck,study.art,brief.language,media)
    const report=await inspectPDF(pdf,deck,'horizontal',[])
    assert.deepEqual(originals,[deck,study.art,media])
    assert.deepEqual(c.imagesPerPage,photos)
    assert.deepEqual(report.imagesPerPage,photos)
    assert.equal(c.format,'16:9')
    assert.deepEqual([c.widthPx,c.heightPx,c.width,c.height],[1280,720,960,540])
    assert.equal(c.bytes,pdf.byteLength)
    assert.equal(c.overflow,false)
    assert.equal(c.originalsPreserved,true)
    assert(Number(c.minContrast)>=4.5)
    assert(Number(c.minBodyPx)>=24&&Number(c.minBodyPt)>=18)
    assert(Array.isArray(c.density)&&c.density.length===photos.length)
    assert(c.density.every((x,i)=>x.page===i+1&&x.lines>0&&x.characters>0&&x.bodyPx>=24))
    const parsed=await PDFDocument.load(pdf,{updateMetadata:false})
    assert.equal(parsed.getTitle(),deck.brand+' · '+deck.pages[0].title)
    assert.equal(parsed.getAuthor(),undefined)
    assert.equal(parsed.getCreator(),undefined)
    assert.equal(parsed.getProducer(),undefined)
    assert.equal(parsed.getCreationDate(),undefined)
  }
})

test('A anotação do PDF coincide com o texto aprovado nas duas saídas. Sem autorização não há ação',async()=>{
  const {deck,study:{art}}=exampleFor('pt')
  const url='https://loja.com.br/ateliê?cor=1&lote=2'
  deck.pages.at(-1)!.body='Reserve agora ('+url+').'
  for(const format of ['vertical','horizontal'] as const){
    const {pdf,checks}=await printDeck(deck,art,'pt',{format,links:[url]})
    const inspected=await inspectPDF(pdf,deck,format,[url])
    assert.deepEqual(inspected.links,[{page:5,url:new URL(url).href}])
    assert.deepEqual(checks.links,inspected.links)
  }
  const {pdf}=await printDeck(deck,art,'pt',horizontal)
  const unlinked=await inspectPDF(pdf,deck,'horizontal',[])
  assert.deepEqual(unlinked.links,[])
})
