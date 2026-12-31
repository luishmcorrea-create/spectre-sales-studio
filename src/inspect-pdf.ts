import {PDFDocument,PDFName,PDFDict,PDFArray,PDFStream,PDFNumber,PDFString,PDFHexString} from 'pdf-lib'
import {getDocument} from 'pdfjs-dist/legacy/build/pdf.mjs'
import type {Deck} from './types.ts'
import {addresses,destination} from './quality.ts'

const key=PDFName.of
const fail=(message:string):never=>{throw Error(message)}
const normalized=(s:string)=>s.normalize('NFKC').toLowerCase().replace(/ı/g,'i').replace(/ß/g,'ss')
  // O mapa ToUnicode de algumas fontes reaproveita os glifos mediais de heh e yeh.
  .replace(/ھ/g,'ه').replace(/ی/g,'ي').replace(/[٠-٩]/g,c=>String('٠١٢٣٤٥٦٧٨٩'.indexOf(c)))
  .replace(/[۰-۹]/g,c=>String('۰۱۲۳۴۵۶۷۸۹'.indexOf(c)))
  .replace(/[^\p{L}\p{N}]/gu,'')
const textFields=(p:Deck['pages'][number])=>[p.title,p.body,...p.points]

// Em escrita da direita para a esquerda o Chromium pode gravar o conteúdo
// em ordem visual, com letras de uma palavra em vários objetos de texto.
function intact(extracted:string,fields:string[],decoration:string){
  const text=normalized(extracted)
  const expected=fields.map(normalized)
  if(!text||!expected.some(Boolean)||extracted.includes('\uFFFD'))return false
  if(!expected.every(part=>text.includes(part))&&!/[\p{Script=Arabic}\p{Script=Hebrew}]/u.test(text))return false
  const available=new Map<string,number>()
  for(const letter of text)available.set(letter,(available.get(letter)??0)+1)
  for(const letter of expected.join('')){
    const count=available.get(letter)??0
    if(!count)return false
    available.set(letter,count-1)
  }
  // A legenda, a marca e a numeração dependem do modelo. Conteúdo que não
  // pertence a nenhum desses campos também não pode entrar na entrega.
  for(const letter of normalized(decoration))available.set(letter,(available.get(letter)??0)-1)
  return [...available.values()].every(n=>n<=0)
}

const number=(item:PDFDict,k:string)=>item.lookupMaybe(key(k),PDFNumber)?.asNumber()??0
const stream=(item:PDFDict,k:string)=>item.lookupMaybe(key(k),PDFStream)?.getContentsSize()??0
const blocked=(d:PDFDict,...names:string[])=>names.some(name=>d.has(key(name)))
function resources(root:PDFDict|undefined,n:number){
  let fonts=0,images=0
  const visited=new Set<PDFDict>()
  function visit(r:PDFDict|undefined){
    if(!r||visited.has(r))return
    visited.add(r)
    const includes=r.lookupMaybe(key('Font'),PDFDict)
    for(const id of includes?.keys()??[]){
      const font=includes!.lookup(id,PDFDict)
      const subtype=font.get(key('Subtype'))?.toString()
      const base=font.lookupMaybe(key('DescendantFonts'),PDFArray)?.lookup(0,PDFDict)??font
      const desc=base.lookupMaybe(key('FontDescriptor'),PDFDict)
      const embedded=desc&&['FontFile','FontFile2','FontFile3'].some(k=>stream(desc,k)>0)
      const glyphs=subtype==='/Type3'&&font.lookupMaybe(key('CharProcs'),PDFDict)?.keys().length
      if(!embedded&&!glyphs)fail('Fonte não incorporada na página '+n+'.')
      fonts++
    }
    const objects=r.lookupMaybe(key('XObject'),PDFDict)
    for(const id of objects?.keys()??[]){
      const object=objects!.lookup(id,PDFStream)
      const d=object.dict
      if(d.get(key('Subtype'))?.toString()==='/Form')visit(d.lookupMaybe(key('Resources'),PDFDict))
      if(d.get(key('Subtype'))?.toString()!=='/Image')continue
      if(number(d,'Width')<=0||number(d,'Height')<=0||!object.getContentsSize()||blocked(d,'F','OPI'))
        fail('Imagem incompleta na página '+n+'.')
      images++
    }
  }
  visit(root)
  if(!fonts)fail('Não encontrei fontes incorporadas na página '+n+'.')
  return {fonts,images}
}

function annotationURL(annotation:PDFDict,n:number,width:number,height:number){
  const invalid=()=>fail('Link inválido ou não autorizado na página '+n+'.')
  const action=annotation.lookupMaybe(key('A'),PDFDict)
  if(annotation.get(key('Subtype'))?.toString()!=='/Link'||!action||action.get(key('S'))?.toString()!=='/URI'||
     blocked(annotation,'AA','Dest','FS')||blocked(action,'Next','JS'))return invalid()
  const uri=action.lookup(key('URI'))
  if(!(uri instanceof PDFString||uri instanceof PDFHexString))return invalid()
  const rect=annotation.lookupMaybe(key('Rect'),PDFArray)
  if(!rect||rect.size()!==4)return invalid()
  const [x,y,x2,y2]=rect.asArray().map((_,i)=>rect.lookup(i,PDFNumber).asNumber())
  if(x>=x2||y>=y2||x<-1||y<-1||x2>width+1||y2>height+1)return invalid()
  try{return destination(uri.decodeText())}catch{return invalid()}
}

// Segunda leitura somente dos bytes que serão liberados. O relatório não
// guarda o texto das páginas, anexos, conteúdo de fontes ou dados de navegação.
export async function inspectPDF(pdf:Buffer,deck:Deck,format:'vertical'|'horizontal',links:string[]):Promise<Record<string,unknown>>{
  if(!Buffer.isBuffer(pdf)||pdf.subarray(0,5).toString('latin1')!=='%PDF-'||
    !pdf.subarray(-128).toString('latin1').trimEnd().endsWith('%%EOF'))
    fail('O PDF está incompleto. Gere uma nova prova.')
  const dimensions=format==='horizontal'?[960,540]:[600,750]
  const parsed=await PDFDocument.load(pdf,{updateMetadata:false,throwOnInvalidObject:true})
  const pages=parsed.getPageCount()
  if(!pages||pages!==deck.pages.length)fail('A quantidade de páginas difere da apresentação.')
  const title=parsed.getTitle()
  const expected=deck.brand+' · '+deck.pages[0].title
  const info=parsed.context.lookupMaybe(parsed.context.trailerInfo.Info,PDFDict)
  if(title?.trim().replace(/\s+/g,' ')!==expected.trim().replace(/\s+/g,' ')||
     info?.keys().some(k=>k!==key('Title'))||parsed.catalog.has(key('Metadata')))
    fail('Os metadados do PDF diferem da apresentação.')
  const catalog=parsed.catalog
  const names=catalog.lookupMaybe(key('Names'),PDFDict)
  if(blocked(catalog,'OpenAction','AA','AcroForm','AF')||names&&blocked(names,'EmbeddedFiles','JavaScript'))
    fail('O PDF contém anexos ou ações inesperadas.')
  const authorized=[...new Set(links)].map(raw=>({raw,url:destination(raw)}))
  const found:{page:number,url:string}[]=[],textPerPage:number[]=[],fontsPerPage:number[]=[],imagesPerPage:number[]=[]
  const job=getDocument({data:new Uint8Array(pdf),useSystemFonts:false,disableFontFace:true,
    disableAutoFetch:true,stopAtErrors:true,verbosity:0})
  try{
    const doc=await job.promise
    if(doc.numPages!==pages)fail('Os leitores encontraram quantidades diferentes de páginas.')
    for(const [i,sheet] of parsed.getPages().entries()){
      const n=i+1
      const {width,height}=sheet.getSize()
      const crop=sheet.getCropBox()
      if(Math.abs(width-dimensions[0])>1||Math.abs(height-dimensions[1])>1||
         Math.abs(crop.width-width)>1||Math.abs(crop.height-height)>1||sheet.getRotation().angle!==0||
         !sheet.node.Contents()||blocked(sheet.node,'AA','AF'))
        fail('Confira o formato e a área visível da página '+n+'.')
      const {fonts,images}=resources(sheet.node.Resources(),n)
      fontsPerPage.push(fonts)
      imagesPerPage.push(images)
      const expected=textFields(deck.pages[i])
      const row=deck.pages[i]
      const visible=new Set([...expected,row.label,deck.brand].flatMap(addresses))
      const target=authorized.filter(l=>visible.has(l.raw))
      const actual=new Set<string>()
      const annotations=sheet.node.Annots()
      if(annotations)for(let j=0;j<annotations.size();j++){
        const url=annotationURL(annotations.lookup(j,PDFDict),n,width,height)
        if(!target.some(l=>l.url===url))fail('Link não autorizado na página '+n+'.')
        actual.add(url)
      }
      if(target.some(l=>!actual.has(l.url)))fail('Falta um link autorizado na página '+n+'.')
      for(const url of actual)found.push({page:n,url})
      const page=await doc.getPage(n)
      try{
        const content=await page.getTextContent()
        const extracted=content.items.map(item=>'str'in item?item.str:'').join('')
        const markers=row.kind==='comparison'?'ABАБ甲乙الفبأ':''
        const decoration=[deck.brand,row.label,markers,...[n,pages,...row.points.map((_,j)=>j+1)].map(k=>String(k).padStart(2,'0'))].join(' ')
        if(!intact(extracted,expected,decoration))fail('O texto selecionável da página '+n+' difere da matriz. Confira a fonte e o conteúdo.')
        textPerPage.push([...extracted].length)
      }finally{page.cleanup()}
    }
  }finally{await job.destroy()}
  if(authorized.some(l=>!found.some(f=>f.url===l.url)))fail('Há um destino autorizado ausente no PDF.')
  return {pages,bytes:pdf.byteLength,format,title,textPerPage,fontsPerPage,imagesPerPage,links:found}
}
