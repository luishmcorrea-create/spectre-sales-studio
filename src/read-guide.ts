import {parentPort,workerData} from 'node:worker_threads'
import {getDocument} from 'pdfjs-dist/legacy/build/pdf.mjs'

// O worker lê somente o texto. Não renderiza o PDF e não abre os links do manual.
async function extract(){
 const task=getDocument({data:new Uint8Array(workerData),useSystemFonts:false,disableFontFace:true,verbosity:0})
 try{
  const doc=await task.promise
  let text=''
  for(let i=1;i<=Math.min(doc.numPages,24)&&text.length<12000;i++){
    const page=await doc.getPage(i)
    const content=await page.getTextContent()
    text+='\n'+content.items.map(t=>'str' in t?t.str:'').join(' ')
    page.cleanup()
  }
  parentPort!.postMessage({text:text.trim().slice(0,12000)})
 }finally{await task.destroy()}
}
extract().catch(()=>parentPort!.postMessage({error:true}))
