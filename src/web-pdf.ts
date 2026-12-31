import {parentPort,workerData} from 'node:worker_threads'
import {getDocument} from 'pdfjs-dist/legacy/build/pdf.mjs'

// A leitura da web não renderiza imagens, executa scripts nem segue links internos.
async function parse(){
  const task=getDocument({
    data:workerData,useSystemFonts:false,disableFontFace:true,verbosity:0,
    maxImageSize:0,isOffscreenCanvasSupported:false,enableXfa:false,useWasm:false
  })
  try{
    const doc=await task.promise
    const {info}=await doc.getMetadata()
    const props=info as {Title?:string,Author?:string}
    const pages:{number:number,text:string}[]=[]
    for(let n=1;n<=Math.min(12,doc.numPages);n++){
      const page=await doc.getPage(n)
      try{
        const lines=await page.getTextContent()
        const text=lines.items.map(x=>'str'in x?x.str:'').join(' ').replace(/\s+/g,' ').trim().slice(0,1200)
        if(text.length>=32)pages.push({number:n,text})
      }finally{page.cleanup()}
    }
    parentPort!.postMessage({
      pages,count:doc.numPages,
      title:typeof props.Title==='string'?props.Title.slice(0,220):'',
      author:typeof props.Author==='string'?props.Author.slice(0,160):''
    })
  }finally{await task.destroy()}
}
parse().catch(()=>parentPort!.postMessage({error:true}))
