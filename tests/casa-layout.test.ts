import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {chromium} from 'playwright-core'
import {getDocument} from 'pdfjs-dist/legacy/build/pdf.mjs'
import {casaFor} from '../src/casa.ts'
import {chaveFor} from '../src/chave.ts'
import {renderMatrix,measureSample,samples} from '../src/design.ts'
import {renderDeck,printDeck} from '../src/composer.ts'
import {nativeNames} from '../src/languages.ts'
import type {RenderMedia} from '../src/types.ts'

const assets=async(name:string):Promise<Record<string,string>>=>JSON.parse(
  await readFile(new URL('../public/ui/'+name+'.json',import.meta.url),'utf8'))
const casa=await assets('casa'),chave=await assets('chave')
const house:RenderMedia={casa:true,casaAssets:casa}
const shop:RenderMedia={chave:true,chaveAssets:chave}
const fixtures=[
  {sample:casaFor,media:house,photos:[1,1,1,1,1,1,0,0,1,1],cover:casa.capa,other:casa.mesa},
  {sample:chaveFor,media:shop,photos:[1,1,1,1,0,1,1,1],cover:chave.mascote,other:chave.caixa}
]
const compact=(s:string)=>s.normalize('NFKC').toLocaleLowerCase('pt-BR').replace(/[^\p{L}\p{N}]/gu,'')

test('A edição é explícita. Cada amostra inclui somente a imagem da página e usa o mesmo HTML da impressão.',()=>{
  for(const {sample,media,cover,other} of fixtures){
    const {deck,study,brief}=sample('pt')
    const plain=renderMatrix(deck,study.art,brief.language)
    assert(!plain.includes(cover)&&!plain.includes('data:font/ttf'))
    const pages=samples(study,study.art,deck.brand,brief.language,media,deck)
    const html=renderDeck(deck,study.art,brief.language,media)
    assert(pages[0].includes(cover)&&!pages[0].includes(other))
    assert.equal(html.match(/data:font\/ttf/g)?.length,4)
    for(const [i,src] of pages.entries()){
      assert.equal(src,renderMatrix(deck,study.art,brief.language,media,i))
      assert.equal(src.match(/<article /g)?.length,1)
      assert(html.includes(src.split('<main>')[1].split('</main>')[0].trim()))
    }
    for(const images of ['type','diagram'] as const){
      const hidden=renderDeck(deck,{...study.art,images},brief.language,media)
      assert(!hidden.includes(cover)&&!hidden.includes('<img'))
      assert.equal(hidden.includes('<svg'),images==='diagram')
    }
  }
})

test('A cena acompanha a página realocada. Uma foto escolhida pelo usuário substitui a ilustração do exemplo.',()=>{
  const {deck,study}=casaFor('pt')
  const order=[1,3,2,10]
  deck.pages=order.map(n=>deck.pages[n-1])
  const media={...house,casaOrder:order}
  const view=(n:number)=>renderMatrix(deck,study.art,'pt-BR',media,n)
  assert(view(1).includes(casa.quarto)&&view(2).includes(casa.mesa)&&view(3).includes(casa.varanda))
  const src=chave.bomba
  const edited=renderDeck(deck,{...study.art,colors:['#fafafa','#201e1e','#424242']},'pt-BR',
    {...media,photos:{2:{src,alt:'Troca local <1>'}},logo:chave.agenda})
  assert(!edited.includes(casa.quarto)&&edited.includes(src))
  assert(edited.includes('Troca local &lt;1&gt;')&&edited.includes('#201e1e')&&edited.includes(chave.agenda))
  const standard=renderDeck(deck,{...study.art,style:'technical'},'pt-BR',media)
  assert(standard.includes(casa.quarto)&&!standard.includes('Casa-titulo'))
})

test('Recusa mídia remota, injeção em CSS e ordem inválida. Texto digitado continua inerte.',()=>{
  for(const {sample,media} of fixtures){
    const {deck,study}=sample('pt')
    const view=(m:RenderMedia)=>renderMatrix(deck,study.art,'pt-BR',m)
    for(const url of ['https://example.invalid/', 'data:image/jpeg;base64,/9j/123"><script>', 'data:font/ttf;base64,AAE");url(x)']){
      assert.throws(()=>view(media.casa?{...media,casaAssets:{...casa,capa:url}}:{...media,chaveAssets:{...chave,mascote:url}}))
      assert.throws(()=>view(media.casa?{...media,casaAssets:{...casa,texto:url}}:{...media,chaveAssets:{...chave,cartaz:url}}))
    }
    assert.throws(()=>view({...media,casaOrder:[-1],chaveOrder:[NaN]}))
    deck.pages[0].title='Próxima viagem <script>'
    deck.pages[0].body='Revisão do texto & condições'
    const html=view(media)
    assert(html.includes('&lt;script&gt;')&&html.includes('Revisão do texto &amp; condições'))
    assert.doesNotMatch(html,/<script|<link|@import/i)
  }
})

test('A verificação e o encaixe incluem as páginas 10 a 12, inclusive fora da edição de exemplo.',()=>{
  const {deck,study}=casaFor('pt')
  deck.pages.splice(9,0,structuredClone(deck.pages[1]),structuredClone(deck.pages[2]))
  const media={photos:{12:{src:chave.bomba,alt:'Página doze'}}}
  const html=renderDeck(deck,study.art,'pt-BR',media)
  assert.equal(html.match(/<article /g)?.length,12)
  assert(html.includes('12 / 12')&&html.includes('Página doze'))
  assert.throws(()=>renderDeck(deck,study.art,'pt-BR',{photos:{13:media.photos[12]}}))
})

test('Novas folhas ficam na identidade da empresa, sem reutilizar uma cena ou limitar a quantidade de páginas.',()=>{
  for(const {sample,media} of fixtures){
    const {deck,study}=sample('pt')
    const order=deck.pages.map((_,i)=>i+1)
    while(deck.pages.length<13){
      order.push(deck.pages.length===12?19:deck.pages.length+3)
      deck.pages.push({kind:'proof',label:'Condições',title:'Dados da página '+(deck.pages.length+1),
        body:'Assunto acrescentado pelo editor.',points:['Primeiro item','Segundo item']})
    }
    const extra=media.casa?{...media,casaOrder:order}:{...media,chaveOrder:order}
    const page=renderMatrix(deck,study.art,'pt-BR',extra,12)
    assert.match(page,/data-page="13"[^>]+class="sheet extra /)
    assert.doesNotMatch(page,/<img/)
    for(const text of ['Condições','Dados da página 13','Assunto acrescentado pelo editor.','Primeiro item','Segundo item'])
      assert(page.includes(text))
    const html=renderDeck(deck,study.art,'pt-BR',extra)
    assert.equal(html.match(/<article /g)?.length,13)
    assert(html.includes(page.split('<main>')[1].split('</main>')[0].trim()))
  }
})

test('Os PDFs ilustrados mantêm os textos comerciais selecionáveis e todas as imagens em suas páginas.',async()=>{
  for(const {sample,media,photos} of fixtures){
    const {deck,study}=sample('pt')
    const {pdf,checks}=await printDeck(deck,study.art,'pt-BR',media)
    assert.deepEqual(checks.imagesPerPage,photos)
    assert.equal(checks.overflow,false)
    const job=getDocument({data:new Uint8Array(pdf)})
    try{
      const doc=await job.promise
      assert.equal(doc.numPages,photos.length)
      for(const [i,page] of deck.pages.entries()){
        const sheet=await doc.getPage(i+1)
        const text=compact((await sheet.getTextContent()).items.map(x=>'str' in x?x.str:'').join(' '))
        for(const phrase of [page.title,page.body,...page.points])assert(text.includes(compact(phrase)),phrase)
      }
    }finally{await job.destroy()}
  }
})

test('Casa e oficina em 15 idiomas cabem no celular, sem sobreposição entre textos e ilustrações.',async t=>{
  const browser=await chromium.launch({channel:'chrome'}).catch(()=>chromium.launch({channel:'msedge'}))
  t.after(()=>browser.close())
  const page=await browser.newPage({offline:true,viewport:{width:320,height:400}})
  const measure:()=>ReturnType<typeof measureSample>=measureSample
  for(const {sample,media} of fixtures)for(const code of Object.keys(nativeNames)){
    const {deck,study,brief}=sample(code)
    await page.setContent(renderMatrix(deck,study.art,brief.language,media))
    const errors=await page.evaluate(async()=>{
      await Promise.all([...document.images].map(img=>img.decode()))
      await document.fonts.ready
      const issues:string[]=[]
      for(const sheet of document.querySelectorAll<HTMLElement>('.sheet')){
        const n=sheet.dataset.page
        if(sheet.scrollHeight>sheet.clientHeight+1||sheet.scrollWidth>sheet.clientWidth+1)issues.push(n+' · excesso')
        const targets=[...sheet.querySelectorAll('h1,h2,p,li,figure:not(.hero),.caption,.logo,.name')]
        const bounds=targets.map(node=>node.getBoundingClientRect())
        for(const [i,a] of bounds.entries())for(const b of bounds.slice(i+1)){
          if(Math.min(a.right,b.right)>Math.max(a.left,b.left)+2&&Math.min(a.bottom,b.bottom)>Math.max(a.top,b.top)+2)
            issues.push(n+' · sobreposição')
        }
      }
      return issues
    })
    assert.deepEqual(errors,[],deck.brand+' · '+code+' · '+errors.join(', '))
    assert.equal(await page.locator('html').getAttribute('dir'),code==='fa'?'rtl':'ltr')
    if(code==='pt'){
      await page.setContent(renderMatrix(deck,study.art,brief.language,media,7))
      await page.evaluate(async()=>{await document.fonts.ready})
      const stats=await page.evaluate(measure)
      assert(stats.lines>1&&!stats.overflow)
    }
  }
})
