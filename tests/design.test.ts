import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {getDocument} from 'pdfjs-dist/legacy/build/pdf.mjs'
import {chromium} from 'playwright-core'
import sharp from 'sharp'
import {exampleDeck as deck,exampleStudy as study} from '../src/example.ts'
import {parseDeck} from '../src/tasks.ts'
import {renderDeck,printDeck} from '../src/composer.ts'
import {designTokens,identities,measureSample,pagePlan,samples} from '../src/design.ts'
import type {Art,Deck,Media,StoryPage} from '../src/types.ts'

const art=study.art
const story:StoryPage[]=study.story.map((entry,i)=>({
  ...entry,id:'p0'+(i+1),argument:deck.pages[i].body,transition:'TRANSIÇÃO RESERVADA',claimIds:[]
}))
const privateMedia:Media={
  assets:[{name:'manual-local.md',role:'identity',mime:'text/plain',bytes:32,id:'local-id',text:'INSTRUÇÃO INTERNA'}],
  brandRules:'NOTA SEM DESTINO',logo:'',share:[],photos:[]
}
const compact=(text:string)=>text.replace(/\s+/gu,'').normalize()
const authFont=async()=>'data:font/woff2;base64,'+(await readFile(new URL('../public/ui/manrope.woff2',import.meta.url))).toString('base64')
const pairDeck:Deck={...deck,pages:[deck.pages[0],
  {kind:'mechanism',label:'Como funciona',title:'Veja o esmalte sob a luz do salão.',body:'A prova revela a cor da peça no mesmo ambiente onde o prato será servido.',
    points:['Sirva a receita na peça de teste.','Observe a cor ao lado dos ingredientes.']},
  {kind:'comparison',label:'Comparação',title:'Qual formato favorece a receita?',body:'Compare os dois formatos com a mesma porção.',
    points:['Prato raso para dispor os ingredientes.','Tigela para servir com caldo.']},
  {kind:'offers',label:'Ofertas',title:'Escolha o que avaliar.',body:'Cada amostra responde a uma dúvida da equipe.',
    points:['Prato para testar a apresentação da receita.','Tigela para conferir o volume servido.']},
  deck.pages[4]]}

test('Mecanismo, comparação e seleção de ofertas têm estruturas próprias e não inventam itens na amostra.',async()=>{
  const expected=['cover','mechanism','comparison','offers','action']
  const studyPair={...study,story:pairDeck.pages.map(p=>({title:p.title,goal:p.label,argument:p.body}))}
  const plan=pagePlan(studyPair,art)
  assert.deepEqual(plan.pages.map(p=>p.kind),expected)
  assert.equal(plan.risk,3)
  const previews=samples(studyPair,art,deck.brand,'pt-BR')
  const complete=renderDeck(parseDeck(JSON.stringify(pairDeck)),art,'pt-BR')
  for(const [i,page] of pairDeck.pages.entries()){
    if(!page.points.length)continue
    assert(designTokens(art).composition.components.includes(page.kind))
    assert.equal(plan.pages[i].points,2)
    assert.match(previews[i],/class="pair draft" aria-hidden="true"/)
    assert(previews[i].includes(page.body))
    for(const item of page.points){
      assert(!previews[i].includes(item))
      assert(complete.includes(item))
    }
    const invalid=structuredClone(pairDeck)
    invalid.pages[i].points.pop()
    assert.throws(()=>parseDeck(JSON.stringify(invalid)))
  }
  assert.match(complete,/<ol class="pair">/)
  assert.equal(complete.match(/<ul class="pair">/g)?.length,2)
  assert.doesNotMatch(complete,/class="pair draft"/)
  assert.equal((await printDeck(pairDeck,art,'pt-BR')).checks.overflow,false)
})

test('Maior risco considera compromisso, medição e carga de leitura. A posição acompanha o roteiro.',()=>{
  const plan=pagePlan(study,art,undefined,story)
  assert.equal(plan.risk,4)
  assert.equal(plan.content,3)
  assert.equal(plan.pages[2].points,3)
  assert.match(plan.pages[3].reasons.join(' '),/prazo de resposta do prazo de entrega/)
  const moved=structuredClone(story)
  ;[moved[1],moved[3]]=[moved[3],moved[1]]
  assert.equal(pagePlan(study,art,undefined,moved).risk,2)
  moved[2].argument='Garante 40% de economia por contrato. '+('W'.repeat(130))
  const next=pagePlan(study,art,undefined,moved)
  assert.equal(next.risk,3)
  assert.equal(next.pages[2].density,'alta')
  assert.match(next.pages[2].reasons.join(' '),/número/)
  assert.equal(story[1].title,study.story[1].title)
})

test('O orçamento de texto muda com a foto, o respiro, a escrita e a política de imagem.',()=>{
  const media:Media={...privateMedia,photos:[{source:'local',page:2,mode:'original',alt:'Prato',actor:'',scene:'',action:'',approved:true,candidate:''}]}
  const normal=pagePlan(study,art,undefined,story).pages[1]
  const photo=pagePlan(study,art,media,story).pages[1]
  const airy=pagePlan(study,{...art,spacing:'airy'},media,story).pages[1]
  const onlyText=pagePlan(study,{...art,images:'type'},media,story).pages[1]
  assert(photo.photo&&!onlyText.photo)
  assert(airy.bodyLimit<photo.bodyLimit&&photo.bodyLimit<normal.bodyLimit&&normal.bodyLimit<onlyText.bodyLimit)
  const script=structuredClone(story)
  script[1].title='選'.repeat(40)
  assert.equal(pagePlan(study,art,undefined,script).pages[1].density,'alta')
})

test('As regras estruturadas deixam de fora nomes, identificadores, conteúdo local e credenciais.',()=>{
  const tokens=designTokens(art,{...privateMedia,font:'font-id'})
  assert.doesNotMatch(JSON.stringify(tokens),/manual-local|local-id|font-id|INSTRUÇÃO INTERNA|NOTA SEM DESTINO/)
  assert.equal(tokens.composition.ratio,'4:5')
  assert.match(tokens.typography.heading,/LocalHeading/)
  assert(tokens.palette.contrast>=4.5&&tokens.palette.closeContrast>=4.5)
  const fixed=designTokens({...art,background:'fixed'})
  assert.equal(fixed.palette.problemPaper,art.colors[0])
  assert.equal(fixed.palette.closePaper,art.colors[0])
  assert.equal(fixed.continuity.reverse,null)
})

test('Cada esboço contém só uma página de leitura. Dados da empresa e da IA permanecem inertes.',()=>{
  const script=structuredClone(story)
  script[2].title='</h2><script>window.open("externo")</script>'
  script[2].argument='O mesmo pedido, sem alterar a identidade.'
  const pages=samples(study,art,'A & B','ar',{},deck,script)
  assert.equal(pages.length,story.length)
  for(const [i,html] of pages.entries()){
    assert.equal((html.match(/<article /g)||[]).length,1)
    assert.match(html,/lang="ar" dir="rtl"/)
    assert(html.includes('data-page="'+(i+1)+'"'))
    assert(html.includes('A &amp; B'))
    assert.doesNotMatch(html,/TRANSIÇÃO RESERVADA|<script|<iframe|<link|@import|url\(/i)
    assert(!html.includes(script[i].goal))
    assert.equal(html.includes(script[2].argument),i===2)
  }
  assert.match(pages[2],/&lt;script&gt;/)
  assert.match(pages[2],/<ol>/)
})

test('As três identidades fictícias têm texto, tipografia, paleta e composição próprios.',()=>{
  assert(new Set(identities.map(i=>i.art.style)).size>=3)
  assert(new Set(identities.map(i=>i.art.colors.join())).size>=3)
  assert(new Set(identities.map(i=>designTokens(i.art).composition.cover)).size>=3)
  for(const {name,art,deck} of identities) {
    assert.equal(parseDeck(JSON.stringify(deck)).brand,name)
    const html=renderDeck(deck,art,'pt-BR')
    assert.doesNotMatch(html,/spectre|eclipse|manrope|instrument serif|orbita\.png|#FFCA55|#FF863E|<script|<link|@import|url\(/i)
    assert(html.includes(name))
    assert(art.colors.every(c=>html.includes(c)))
    assert.equal((html.match(/<article /g)||[]).length,deck.pages.length)
  }
})

test('Trocar a arte mantém os fatos e os textos aprovados extraíveis nos três PDFs.',async()=>{
  const before=structuredClone(deck)
  for(const {art} of identities){
    const {pdf,checks}=await printDeck(deck,art,'pt-BR')
    assert.equal(checks.overflow,false)
    const task=getDocument({data:new Uint8Array(pdf)})
    try{
      const doc=await task.promise
      assert.equal(doc.numPages,deck.pages.length)
      for(const [i,page] of deck.pages.entries()){
        const sheet=await doc.getPage(i+1)
        const text=compact((await sheet.getTextContent()).items.map(x=>'str' in x?x.str:'').join(''))
        for(const fragment of [deck.brand,page.title,page.body,...page.points])assert(text.includes(compact(fragment)))
        assert.doesNotMatch(text,/Spectre|TRANSIÇÃORESERVADA/i)
      }
    }finally{await task.destroy()}
  }
  assert.deepEqual(deck,before)
})

test('Uma foto desativada não vai para o HTML ou PDF. Tipografia pura omite até os ícones.',async()=>{
  const src='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVQIW2P4//8/AwAI/AL+KDvNkgAAAABJRU5ErkJggg=='
  const media={photos:{2:{src,alt:'RETRATO INTERNO'}}}
  for(const images of ['diagram','type'] as const){
    const html=renderDeck(deck,{...art,images},'pt-BR',media)
    assert.doesNotMatch(html,/RETRATO INTERNO|<img|data:image/)
    assert.equal(html.includes('<svg'),images==='diagram')
  }
  const {checks}=await printDeck(deck,{...art,images:'type'},'pt-BR',media)
  assert.equal(checks.imagesDecoded,0)
  assert.equal(checks.overflow,false)
})

test('O compositor aceita uma WOFF2 explicitamente fornecida. Bloqueia endereços e dados que escapariam do CSS.',async()=>{
  const font=await authFont()
  const html=renderDeck(deck,art,'pt-BR',{font})
  assert(html.includes(font))
  assert(!renderDeck(deck,art,'pt-BR').includes(font))
  assert.equal((await printDeck(deck,art,'pt-BR',{font})).checks.overflow,false)
  for(const input of ['https://example.org/fonte.woff2','data:font/woff2;base64,AA==',font+'")}<script>']){
    assert.throws(()=>renderDeck(deck,art,'pt-BR',{font:input}),/WOFF2/)
  }
  assert.throws(()=>samples(study,art,'Marca','pt-BR',{font:font+'")}<script>'}),/WOFF2/)
})

test('Amostra no navegador mede linhas, detecta excesso e aplica o papel obrigatório nas cinco páginas.',async t=>{
  const browser=await chromium.launch({channel:'chrome'}).catch(()=>chromium.launch({channel:'msedge'}))
  t.after(()=>browser.close())
  const page=await browser.newPage({offline:true,viewport:{width:320,height:400}})
  const fixed:Art={...art,background:'fixed'}
  const font=await authFont()
  const measure:()=>ReturnType<typeof measureSample>=measureSample
  for(const html of samples(study,fixed,deck.brand,'pt-BR',{font},deck,story)){
    await page.setContent(html)
    await page.evaluate(async()=>{await document.fonts.ready})
    const measured=await page.evaluate(measure)
    assert(measured.lines>1&&!measured.overflow)
    assert.equal(await page.locator('.sheet').evaluate(el=>getComputedStyle(el).backgroundColor),'rgb(246, 239, 227)')
    assert(await page.evaluate(()=>document.fonts.check('32px LocalHeading')))
    assert.equal(await page.getByRole('heading').count(),1)
    assert.equal(await page.getByRole('article').count(),1)
    assert.equal(await page.getByRole('img').count(),0)
  }
  await page.locator('p').evaluate(node=>{node.textContent='Sem espaço. '.repeat(130)})
  assert((await page.evaluate(measure)).overflow)
})

test('Contraste e encaixe de telas densas nas três composições, com foto, diagrama e só texto.',async t=>{
  const browser=await chromium.launch({channel:'chrome'}).catch(()=>chromium.launch({channel:'msedge'}))
  t.after(()=>browser.close())
  const page=await browser.newPage({offline:true,viewport:{width:320,height:400}})
  const png=await sharp({create:{width:40,height:30,channels:3,background:'#e8e8e8'}}).png().toBuffer()
  const logo='data:image/png;base64,'+png.toString('base64')
  const media={font:await authFont(),logo,photos:Object.fromEntries([2,3,4,6,7,8].map(i=>[i,{src:logo,alt:'Amostra sintética'}]))}
  for(const [lang,fixture] of [['pt-BR','Teste de espaço. '],['ar','أريد كلامًا طبيعيًا وبسيطًا. '],['ja','金曜日主要な貢']]){
    const fill=(length:number)=>Array.from(fixture.repeat(32)).slice(0,length).join('')
    const maximum={...deck,brand:fill(36),pages:[...deck.pages,...pairDeck.pages.slice(1,4)].map(p=>({
      ...p,label:fill(26),title:fill(76),body:fill(180),points:p.points.map(()=>fill(55))
    }))}
    for(const {art} of identities)for(const images of ['auto','diagram','type'] as const){
      const current={...art,images,spacing:'airy' as const}
      await page.setContent(renderDeck(maximum,current,lang,images==='auto'?media:{}))
      const results=await page.evaluate(async()=>{
        await document.fonts.ready
        const lum=(rgb:string)=>{
          const channels=rgb.match(/\d+/g)!.map(x=>Number(x)/255).map(x=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4)
          return channels[0]*.2126+channels[1]*.7152+channels[2]*.0722+.05
        }
        return [...document.querySelectorAll<HTMLElement>('.sheet')].map(el=>{
          const bg=lum(getComputedStyle(el).backgroundColor)
          const ratios=[...el.querySelectorAll('h1,h2,p,li,header span')].map(child=>{
            const fg=lum(getComputedStyle(child).color)
            return Math.max(fg,bg)/Math.min(fg,bg)
          })
          return {contrast:Math.min(...ratios),excess:Math.max(el.scrollHeight-el.clientHeight,el.scrollWidth-el.clientWidth)}
        })
      })
      results.forEach(({contrast,excess},i)=>{
        const context=[lang,art.style,images,maximum.pages[i].kind].join(' · ')
        assert(contrast>=4.5,context+' · contraste '+contrast)
        assert(excess<=1,context+' · excesso '+excess+'px')
      })
    }
  }
})
