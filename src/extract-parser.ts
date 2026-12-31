import { parentPort, workerData } from 'node:worker_threads'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { MAX_PARTS, MAX_SECTION, ReadIssue, Sections, csv, decodeText, guard, plain } from './extract-sections.ts'

const noOCR='Sem texto extraível. Confira a imagem e transcreva ou descreva o que interessa. Não houve OCR.'

async function raster(data:Buffer,ext:string,out:Sections) {
  const match=ext==='png'?data.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10])):
    ext==='webp'?data.toString('ascii',0,4)==='RIFF'&&data.toString('ascii',8,12)==='WEBP':
    data[0]===255&&data[1]===216&&data[2]===255
  guard(match,'O conteúdo da imagem não corresponde à extensão.')
  const {default:sharp}=await import('sharp')
  const img=sharp(data,{limitInputPixels:32_000_000,failOn:'warning'})
  const {format,width,height,pages,orientation}=await img.metadata()
  guard(width&&height&&format===(ext==='jpg'?'jpeg':ext)&&(pages??1)===1,'Use uma imagem estática válida em PNG, JPEG ou WebP.')
  const rotated=orientation&&orientation>=5
  const size=(rotated?height:width)+' × '+(rotated?width:height)+' px'
  const thumb=await img.rotate().resize(420,420,{fit:'inside',withoutEnlargement:true}).toColourspace('srgb').webp({quality:82}).toBuffer()
  out.add('Imagem · '+size,'',noOCR,'data:image/webp;base64,'+thumb.toString('base64'))
}

type Surface={canvas:HTMLCanvasElement & {toBuffer(type:'image/jpeg',quality:number):Buffer}}
type CanvasProvider={create(w:number,h:number):Surface,destroy(s:Surface):void}

async function pdf(data:Buffer,out:Sections){
  guard(data.subarray(0,1024).includes('%PDF-'),'O conteúdo não corresponde a um PDF.')
  const {getDocument,AnnotationMode}=await import('pdfjs-dist/legacy/build/pdf.mjs')
  const assets=dirname(fileURLToPath(import.meta.resolve('pdfjs-dist/package.json')))
  const task=getDocument({
    data:Uint8Array.from(data), useSystemFonts:false, disableFontFace:true, verbosity:0,
    useWorkerFetch:false, enableXfa:false, useWasm:false, disableAutoFetch:true,
    maxImageSize:16_000_000,canvasMaxAreaInBytes:16_000_000,
    cMapUrl:join(assets,'cmaps')+'/', standardFontDataUrl:join(assets,'standard_fonts')+'/',
  })
  try{
    const doc=await task.promise
    const factory=doc.canvasFactory as CanvasProvider
    if(doc.numPages>MAX_PARTS)out.overflow()
    for(let i=1;i<=Math.min(doc.numPages,MAX_PARTS);i++){
      if(out.full){out.overflow();break}
      const label='Página '+i+' de '+doc.numPages
      const page=await doc.getPage(i).catch(()=>undefined)
      if(!page){out.add(label,'','Página ilegível. Confira o arquivo original.');continue}
      const issues:string[]=[]
      let text='',preview:string|undefined
      try{
        const stream=page.streamTextContent().getReader()
        try{
          while(text.length<=MAX_SECTION){
            const {done,value}=await stream.read()
            if(done)break
            for(const item of value.items){
              if(!('str' in item))continue
              text+=item.str+(item.hasEOL?'\n':' ')
              if(text.length>MAX_SECTION)break
            }
          }
        }finally{await stream.cancel().catch(()=>{})}
        if(!text.trim())issues.push(noOCR)
        else if(!/[\p{L}\p{N}]/u.test(text)||text.includes('\uFFFD')||text.trim().length<12)
          issues.push('Pouco texto legível. Confira o original antes de usar.')
      }catch{issues.push('Texto incompleto ou ilegível nesta página. Confira o original.')}
      if(out.canPreview){
        try{
          const base=page.getViewport({scale:1})
          const scale=256/Math.max(base.width,base.height)
          const viewport=page.getViewport({scale})
          guard(viewport.width>0&&viewport.height>0&&viewport.width<=257&&viewport.height<=257,'Página sem dimensões legíveis.')
          const surface=factory.create(Math.ceil(viewport.width),Math.ceil(viewport.height))
          try{
            await page.render({canvas:surface.canvas,viewport,annotationMode:AnnotationMode.DISABLE}).promise
            preview='data:image/jpeg;base64,'+surface.canvas.toBuffer('image/jpeg',72).toString('base64')
          }finally{factory.destroy(surface)}
        }catch{issues.push('Miniatura indisponível. Confira o original.')}
      }else out.warnings.add('O arquivo atingiu o limite de miniaturas locais.')
      page.cleanup()
      out.add(label,text.replace(/[ \t]+\n/g,'\n'),issues.join(' '),preview)
    }
    out.warnings.add('Confira a ordem de leitura e a relação entre colunas. Imagens e gráficos não foram interpretados.')
  }finally{await task.destroy()}
}

async function parse(ext:string,data:Buffer){
  const out=new Sections()
  if(ext==='txt'||ext==='md')plain(decodeText(data),ext==='md',out)
  else if(ext==='csv')csv(decodeText(data),out)
  else if(ext==='pdf')await pdf(data,out)
  else if(['png','jpeg','jpg','webp'].includes(ext))await raster(data,ext,out)
  else{
    const {office}=await import('./extract-office.ts')
    await office(ext,data,out)
  }
  return out.finish()
}
if(parentPort&&workerData?.data instanceof Uint8Array){
  parse(workerData.ext,Buffer.from(workerData.data.buffer)).then(
    result=>parentPort!.postMessage({result}),
    error=>parentPort!.postMessage({reason:error instanceof ReadIssue?error.message:undefined})
  )
}
