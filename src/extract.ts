import { Worker } from 'node:worker_threads'

export type DocumentSection = {
  locator:string
  text:string
  preview?:string
  warning?:string
}
export type DocumentExtraction = {sections:DocumentSection[], warnings:string[]}

const formats = new Set(['txt','md','csv','pdf','png','jpeg','jpg','webp','docx','pptx','xlsx'])
let running = 0

/** Lê uma cópia em memória. Nunca grava o original nem o encaminha para uma IA. */
export async function extractDocument(name:string, bytes:Buffer):Promise<DocumentExtraction> {
  const ext = name?.split('.').pop()?.toLowerCase()
  if (!name || name.length>160 || !name.includes('.') || /[\\/:*?"<>|\x00-\x1f]/.test(name) || !ext || !formats.has(ext)) {
    throw Error('Use um nome simples e um arquivo TXT, MD, CSV, PDF, DOCX, PPTX, XLSX, PNG, JPG ou WebP.')
  }
  if (!Buffer.isBuffer(bytes) || !bytes.length || bytes.length>10_000_000) {
    throw Error('Confira se o arquivo tem conteúdo e até 10 MB.')
  }
  if (running>=2) throw Error('Há dois arquivos em leitura. Espere uma das prévias terminar e tente novamente.')
  running++
  try {
    return await new Promise<DocumentExtraction>((resolve,reject)=>{
      const data = Uint8Array.from(bytes)
      const worker = new Worker(new URL('./extract-parser.ts',import.meta.url), {
        workerData:{ext,data}, transferList:[data.buffer], resourceLimits:{maxOldGenerationSizeMb:224},
        stdout:true, stderr:true,
      })
      // Diagnósticos de bibliotecas podem conter trechos do documento.
      worker.stdout.resume()
      worker.stderr.resume()
      const limit=setTimeout(()=>failure('O arquivo levou muito tempo para abrir. Separe as páginas ou cole os trechos que quer usar.'),25_000)
      const close=()=>{ clearTimeout(limit); void worker.terminate() }
      function failure(message='Não consegui abrir esse arquivo. Confira o formato e use uma cópia sem senha ou cole o texto.') {
        close()
        reject(Error(message))
      }
      worker.once('error',()=>failure())
      worker.once('exit',()=>{clearTimeout(limit);reject(Error('A leitura local foi interrompida. Tente um arquivo menor.'))})
      worker.once('message',(message:{result?:DocumentExtraction,reason?:string})=>{
        if (!message.result) return failure(message.reason)
        close()
        resolve(message.result)
      })
    })
  } finally { running-- }
}
