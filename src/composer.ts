import { chromium } from 'playwright-core'
import { PDFDocument, PDFName, PDFDict, PDFRawStream, PDFString, PDFHexString } from 'pdf-lib'
import type { Art, Deck, RenderMedia } from './types.ts'
import { validWoff2 } from './brand.ts'
import { renderMatrix, allowsPhotos, layoutMedia } from './design.ts'
export { validatePalette } from './design.ts'

// Files are normalized by the local asset store. Keep the renderer safe even
// when called separately. No file, network, SVG, CSS or script URL is valid.
function validateRaster(src:string, where:string) {
  const invalid = () => new Error(`Imagem inválida em ${where}. Selecione uma imagem PNG, JPEG ou WebP local.`)
  if (typeof src !== 'string' || src.length > 7 * 1024 * 1024) throw invalid()
  const prefix = /^data:image\/(png|jpeg|webp);base64,/.exec(src)
  if (!prefix) throw invalid()
  const body = src.slice(prefix[0].length)
  const bytes = Buffer.from(body, 'base64')
  if (bytes.length < 20 || bytes.length > 5 * 1024 * 1024 || bytes.toString('base64') !== body) throw invalid()
  const valid = prefix[1] === 'png'
    ? bytes.subarray(0,8).toString('hex') === '89504e470d0a1a0a' && bytes.toString('latin1',12,16) === 'IHDR'
    : prefix[1] === 'jpeg'
      ? bytes.readUInt16BE(0) === 0xffd8 && bytes[2] === 0xff && bytes.readUInt16BE(bytes.length-2) === 0xffd9
      : bytes.toString('latin1',0,4) === 'RIFF' && bytes.readUInt32LE(4) === bytes.length-8
        && bytes.toString('latin1',8,12) === 'WEBP' && ['VP8 ','VP8L','VP8X'].includes(bytes.toString('latin1',12,16))
  if (!valid) throw invalid()
}

function validateMedia(media:RenderMedia, count:number) {
  if (media.logo !== undefined) validateRaster(media.logo,'logo')
  if(media.font !== undefined) {
    const invalid = () => Error('Selecione uma fonte WOFF2 local válida e autorizada.')
    if(typeof media.font !== 'string' || media.font.length > 3000000 || !media.font.startsWith('data:font/woff2;base64,')) throw invalid()
    const data = media.font.slice('data:font/woff2;base64,'.length)
    const file = Buffer.from(data, 'base64')
    if(!validWoff2(file)||file.toString('base64')!==data) throw invalid()
  }
  for (const [key, photo] of Object.entries(media.photos ?? {})) {
    if (!/^[1-9]\d*$/.test(key) || Number(key) > count) throw new Error('Confira a página escolhida para cada foto.')
    if (!photo || typeof photo.alt !== 'string') throw new Error(`Confira a descrição da foto na página ${key}.`)
    validateRaster(photo.src, 'página ' + key)
  }
}

export function renderDeck(deck:Deck, art:Art, lang:string, media:RenderMedia = {}):string {
  media=layoutMedia(media,deck,art)
  validateMedia(media, deck.pages.length)
  return renderMatrix(deck, art, lang, media)
}

async function openBrowser() {
  for (const channel of ['chrome','msedge',undefined]) {
    try { return await chromium.launch({channel, headless:true, timeout:12_000}) }
    catch { /* A second installed browser may be available. */ }
  }
  const candidates=process.platform==='linux'
    ?['/usr/bin/chromium','/usr/bin/chromium-browser','/snap/bin/chromium','/usr/bin/google-chrome-stable','/usr/bin/microsoft-edge-stable']
    :process.platform==='darwin'?['/Applications/Chromium.app/Contents/MacOS/Chromium']:[]
  for(const executablePath of candidates){
    try{return await chromium.launch({executablePath,headless:true,timeout:12_000})}
    catch{/* Try the next known location. */}
  }
  throw new Error('Para exportar, instale Chrome, Edge ou Chromium compatível. O projeto continua salvo.')
}

// Runs in the printing browser. Measure text nodes after font shaping, so that
// bold/italic spans, line wraps, the smaller list text and RTL are all included.
function measurePrintedSheets() {
  const rounded=(n:number)=>Number(n.toFixed(2))
  function luminance(color:string){
    const channels=color.match(/[\d.]+/g)?.map(Number)??[]
    if(channels.length<3||channels[3]===0)return undefined
    const [r,g,b]=channels.slice(0,3).map(x=>x/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4)
    return .2126*r+.7152*g+.0722*b+.05
  }
  return Array.from(document.querySelectorAll<HTMLElement>('.sheet')).map((sheet,i)=>{
    const area=sheet.getBoundingClientRect()
    const outside=(r:DOMRect)=>r.top<area.top-1||r.bottom>area.bottom+1||r.left<area.left-1||r.right>area.right+1
    let clipped=sheet.scrollHeight>sheet.clientHeight+1||sheet.scrollWidth>sheet.clientWidth+1||
      Array.from(sheet.querySelectorAll('h1,h2,p,li,header,.art,.photo,img,.caption,.name,.label,.brand,.index')).some(el=>outside(el.getBoundingClientRect()))
    let lines=0,characters=0,body=Infinity,heading=Infinity,ratio=Infinity
    for(const field of sheet.querySelectorAll('p,li,h1,h2')){
      const walker=document.createTreeWalker(field,NodeFilter.SHOW_TEXT)
      const centers:number[]=[]
      while(walker.nextNode()){
        const node=walker.currentNode,element=node.parentElement!
        if(!node.textContent?.trim()||element.closest('[aria-hidden=true],.divider'))continue
        const style=getComputedStyle(element)
        const px=parseFloat(style.fontSize)
        if(!px||style.visibility==='hidden')continue
        const line=document.createRange()
        line.selectNodeContents(node)
        const rects=Array.from(line.getClientRects()).filter(rect=>rect.width>0&&rect.height>0)
        if(!rects.length)continue
        for(const rect of rects){
          const center=(rect.top+rect.bottom)/2
          if(!centers.some(y=>Math.abs(center-y)<rect.height*.56))centers.push(center)
          if(outside(rect))clipped=true
        }
        characters+=Array.from(node.textContent).length
        if(field.matches('h1,h2'))heading=Math.min(heading,px)
        else if(!element.matches('ol>li>b'))body=Math.min(body,px)
        const ink=luminance(style.color)
        for(let el:HTMLElement|null=element;ink&&el;el=el.parentElement){
          const paper=luminance(getComputedStyle(el).backgroundColor)
          if(paper){
            ratio=Math.min(ratio,Math.max(ink,paper)/Math.min(ink,paper))
            break
          }
        }
      }
      lines+=centers.length
    }
    const size=Number.isFinite(body)?body:heading
    const links=Array.from(sheet.querySelectorAll<HTMLAnchorElement>('a[href]'),a=>a.href)
    return {page:i+1,clipped,links,lines,characters,bodyPx:rounded(size),bodyPt:rounded(size*.75),
      contrast:sheet.querySelector('.hero')?null:rounded(ratio)}
  })
}

async function publicPDF(raw:Buffer,title:string){
  const doc=await PDFDocument.load(raw,{updateMetadata:false})
  // Do not ship Chromium's host/browser signature, creation dates or an
  // internal project name. Preserve the tagged content, outline and links.
  const info=doc.context.lookupMaybe(doc.context.trailerInfo.Info,PDFDict)
  if(info)for(const key of info.keys())info.delete(key)
  doc.catalog.delete(PDFName.of('Metadata'))
  doc.setTitle(title)
  return Buffer.from(await doc.save({updateFieldAppearances:false}))
}

export async function printDeck(deck:Deck, art:Art, lang:string, media:RenderMedia = {}):Promise<{pdf:Buffer,checks:Record<string,unknown>}> {
  const horizontal=media.format==='horizontal'
  const widthPx=horizontal?1280:800,heightPx=horizontal?720:1000
  if (!allowsPhotos(art)) media={...media, photos:{}}
  media=layoutMedia(media,deck,art,undefined,true)
  const html = renderDeck(deck,art,lang,media)
  const browser = await openBrowser()
  try {
    const page = await browser.newPage({ offline:true, viewport:{width:widthPx,height:heightPx}, serviceWorkers:'block' })
    await page.emulateMedia({media:'print'})
    await page.setContent(html)
    if((media.casa===true||media.chave===true) && !await page.evaluate(async()=>{
      await document.fonts.ready
      return [...document.fonts].every(face=>face.status!=='error')
    })) throw Error('Não foi possível abrir a tipografia do exemplo.')
    if(media.font && !await page.evaluate(async () => {
      try {
        const faces=await document.fonts.load('32px "LocalHeading"')
        return faces.length>0 && faces.every(f=>f.status==='loaded')
      } catch {return false}
    })) throw Error('Não foi possível abrir a fonte de títulos. Selecione outra fonte ou use a tipografia do sistema.')
    const mediaCheck = await page.evaluate(async () => {
      const images = Array.from(document.images)
      const pages = await Promise.all(images.map(async image => {
        const index = image.closest<HTMLElement>('.sheet')?.dataset.page
        try { await image.decode() } catch { return index }
        if (!(image.complete && image.naturalWidth && image.naturalHeight && image.width && image.height)) return index
        return null
      }))
      return { count: images.length, failed: [...new Set(pages.filter(Boolean))] }
    })
    const expected = (media.logo ? deck.pages.length : 0) + Object.keys(media.photos ?? {}).length
    if (mediaCheck.failed.length || mediaCheck.count !== expected) {
      throw new Error(`Falha ao abrir imagens nas páginas ${mediaCheck.failed.join(', ')}. Confira os arquivos e tente de novo.`)
    }
    await page.evaluate(async()=>{await document.fonts.ready})
    const metrics=await page.evaluate(measurePrintedSheets)
    const clipped=metrics.filter(row=>row.clipped).map(row=>row.page)
    if (clipped.length) throw new Error(`Texto sem espaço nas páginas ${clipped.join(', ')}. Encurte os trechos e exporte novamente.`)

    const raw = await page.pdf({preferCSSPageSize:true, printBackground:true, tagged:true, outline:true})
    const pdf=await publicPDF(raw,deck.brand+' · '+deck.pages[0].title)
    const parsed = await PDFDocument.load(pdf, {updateMetadata:false})
    const pages = parsed.getPageCount()
    if (pages !== deck.pages.length || !parsed.getPages().every(p => Math.abs(p.getWidth()-widthPx*.75) < 1 && Math.abs(p.getHeight()-heightPx*.75) < 1)) {
      throw new Error('O PDF saiu com tamanho ou quantidade de páginas incorreta. Confira a prévia antes de exportar.')
    }
    const {width,height}=parsed.getPage(0).getSize()
    const links=parsed.getPages().flatMap((sheet,i)=>{
      const actual=new Set<string>(),expected=new Set(metrics[i].links)
      for(const ref of sheet.node.Annots()?.asArray()??[]){
        const annotation=parsed.context.lookup(ref,PDFDict)
        const action=annotation.lookupMaybe(PDFName.of('A'),PDFDict)
        const uri=action?.lookupMaybe(PDFName.of('URI'),PDFString,PDFHexString)?.decodeText()
        if(uri)actual.add(new URL(uri).href)
      }
      if(actual.size!==expected.size||[...actual].some(url=>!expected.has(url)))
        throw Error(`Confira o link na página ${i+1}. O destino impresso diverge da prévia.`)
      return [...actual].map(url=>({page:i+1,url}))
    })
    // Logos are often reused by the PDF writer. Count references per page,
    // independently of the number of slots decoded before printing.
    const embedded = parsed.getPages().map((sheet, i) => {
      const objects = sheet.node.Resources()?.lookupMaybe(PDFName.of('XObject'), PDFDict)
      const found = objects?.entries().filter(([,ref]) => {
        const stream = parsed.context.lookup(ref)
        return stream instanceof PDFRawStream && stream.dict.get(PDFName.of('Subtype')) === PDFName.of('Image')
      }).length ?? 0
      if (!found && (media.logo || media.photos?.[String(i+1)])) {
        throw new Error(`O PDF não incorporou a imagem da página ${i+1}. Confira o arquivo e exporte de novo.`)
      }
      return found
    })
    const density=metrics.map(({clipped,links,...data})=>data)
    const contrasts=density.flatMap(row=>row.contrast===null?[]:[row.contrast])
    return {pdf,checks:{
      pages, bytes:pdf.byteLength, imagesDecoded:mediaCheck.count, imagesPerPage:embedded, overflow:false,
      format:horizontal?'16:9':'4:5',width,height,widthPx,heightPx,metadata:{title:parsed.getTitle()},links,
      minBodyPx:Math.min(...density.map(row=>row.bodyPx)),minBodyPt:Math.min(...density.map(row=>row.bodyPt)),
      minContrast:contrasts.length?Math.min(...contrasts):null,density,visualReview:'manual',
      // Raster inputs and fonts are immutable data URLs. Only the PDF copy is encoded by Chromium.
      originalsPreserved:true
    }}
  } finally { await browser.close() }
}
