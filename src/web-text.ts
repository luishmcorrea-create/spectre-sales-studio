import {Worker} from 'node:worker_threads'
import {WebIssue} from './web-http.ts'
import type {WebHit} from './web-search.ts'

const entities:Record<string,string>={
  amp:'&',quot:'"',apos:"'",lt:'<',gt:'>',nbsp:' ',ndash:'–',mdash:'—',
  lsquo:'‘',rsquo:'’',ldquo:'“',rdquo:'”',hellip:'…',bull:'•',copy:'©',reg:'®',
  ccedil:'ç',atilde:'ã',otilde:'õ',uuml:'ü',aacute:'á',eacute:'é',iacute:'í',
  oacute:'ó',uacute:'ú',agrave:'à',ecirc:'ê',acirc:'â',ocirc:'ô'
}
export function clean(source:unknown,max=1200){
  if(typeof source!=='string')return ''
  return source.slice(0,Math.max(max*10,16000))
    .replace(/&(#(?:x[0-9a-f]{1,6}|[0-9]{1,7})|[a-z]{2,14});/gi,(original:string,name:string)=>{
      if(name.startsWith('#')){
        const point=name[1].toLowerCase()==='x'?parseInt(name.slice(2),16):Number(name.slice(1))
        return point>0&&point<=0x10ffff&&(point<0xd800||point>0xdfff)?String.fromCodePoint(point):' '
      }
      const lower=name.toLowerCase()
      if(!Object.hasOwn(entities,lower))return original
      return name[0]===name[0].toUpperCase()?entities[lower].toUpperCase():entities[lower]
    })
    .replace(/[\s\u0000-\u001f\u007f-\u009f\u200b-\u200f\u202a-\u202e\u2066-\u2069]+/g,' ').trim().slice(0,max)
}
export function validDate(value:unknown):string{
  const match=typeof value==='string'?value.match(/^(\d{4})(?:-(\d{2})(?:-(\d{2}))?)?(?:[T\s]|$)/):null
  if(!match)return ''
  const [,y,m,d]=match
  const iso=y+'-'+(m||'01')+'-'+(d||'01')
  const day=new Date(iso+'T00:00:00Z')
  if(!Number.isFinite(day.valueOf())||day.toISOString().slice(0,10)!==iso||day.getTime()>Date.now()+86_400_000)return ''
  return [y,m,d].filter(Boolean).join('-')
}

function property(tag:string,key:string){
  const rx=new RegExp('\\s'+key+'\\s*=\\s*(?:"([^"]*)"|\\x27([^\\x27]*)\\x27|([^\\s>]+))','i')
  const v=tag.match(rx)
  return v?v[1]||v[2]||v[3]||'':''
}

// Leitura de texto estático, sem navegador, sub-recursos ou execução de código.
// O cursor avança sobre cada tag. Um bloco incompleto não ativa nada.
function article(source:string){
  const meta=new Map<string,string>()
  const text:string[]=[],main:string[]=[],stack:string[]=[]
  const skipped=/^(script|style|iframe|template|noscript|svg|nav|aside|footer|form|button|dialog|canvas|head)$/
  const voidTag=/^(area|base|br|col|embed|hr|img|input|link|meta|param|source|track|wbr)$/
  const block=/^(h[1-6]|address|br|p|div|li|ul|ol|blockquote|section|article|main|tr|td|th|dt|dd|pre|figcaption|summary)$/
  let title='',titleOpen=false,mainDepth=0
  const emit=(s:string)=>{
    if(titleOpen){if(title.length<1000)title+=s.slice(0,1000);return}
    if(!stack.length){text.push(s);if(mainDepth)main.push(s)}
  }
  let i=0,tokenCount=0
  while(i<source.length&&++tokenCount<=120_000){
    const lt=source.indexOf('<',i)
    if(lt<0){emit(source.slice(i));break}
    emit(source.slice(i,lt))
    if(source.startsWith('<!--',lt)){
      const end=source.indexOf('-->',lt+4)
      if(end<0)break
      i=end+3
      continue
    }
    const end=source.indexOf('>',lt+1)
    if(end<0)break
    const raw=source.slice(lt+1,end)
    i=end+1
    const tag=raw.match(/^(\/?)([a-z0-9:-]+)\b/i)
    if(!tag)continue
    const name=tag[2].toLowerCase(),closing=tag[1]==='/'
    if(!closing&&['script','style','noscript','template','iframe','svg','canvas'].includes(name)&&!raw.endsWith('/')){
      const stop=new RegExp('</'+name+'\\s*>','ig')
      stop.lastIndex=i
      if(!stop.exec(source))break
      i=stop.lastIndex
      continue
    }
    if(name==='title'){titleOpen=!closing;continue}
    if(name==='body'&&!closing&&stack.length===1&&stack[0]==='head')stack.pop()
    if(name==='meta'&&!closing&&(!stack.length||stack[0]==='head')){
      const key=(property(raw,'name')||property(raw,'property')||property(raw,'itemprop')).toLowerCase()
      const value=property(raw,'content')
      if(/^(?:robots|googlebot)$/.test(key)&&/\b(?:none|nosnippet|noai|noarchive|max-snippet:\s*0)\b/i.test(value)){
        throw new WebIssue('A fonte restringe a reutilização de trechos.')
      }
      if(key&&value&&!meta.has(key))meta.set(key,value)
    }
    if(closing&&stack.length&&stack.at(-1)===name){stack.pop();continue}
    const hidden=!closing&&(/\shidden(?:\s|=|$)/i.test(raw)||property(raw,'aria-hidden').toLowerCase()==='true'||
      /(?:display\s*:\s*none|visibility\s*:\s*hidden)/i.test(property(raw,'style')))
    if(!closing&&!voidTag.test(name)&&(skipped.test(name)||hidden||stack.at(-1)===name)&&!raw.endsWith('/')){stack.push(name);continue}
    if(stack.length)continue
    if(name==='main'||name==='article')mainDepth=Math.max(0,mainDepth+(closing?-1:1))
    if(block.test(name))emit('\n')
    if(!closing&&/^h[1-6]$/.test(name))emit('# ')
  }
  const body=main.join('').trim()
  return {
    title:clean(title||meta.get('og:title')||meta.get('citation_title'),220),
    author:clean(meta.get('author')||meta.get('citation_author')||meta.get('og:site_name'),160),
    date:validDate(meta.get('article:published_time')||meta.get('datepublished')||meta.get('date')||meta.get('citation_publication_date')?.replaceAll('/','-')),
    body:body.length>=90?body:text.join('')
  }
}

export function textHits(url:string,source:string,plain=false):WebHit[]{
  const hostname=new URL(url).hostname
  const info=plain?{title:'',author:'',date:'',body:source}:article(source)
  const hits:WebHit[]=[]
  let heading='',part=''
  function send(){
    const excerpt=clean(part)
    if(excerpt.length>=42&&hits.length<12&&!hits.some(hit=>hit.excerpt===excerpt)){
      hits.push({
        url,title:info.title||heading||hostname,author:info.author||hostname,date:info.date,
        locator:clean((heading?heading+' · ':'')+'Trecho '+(hits.length+1),140),
        engine:'Leitura direta',kind:'page',excerpt
      })
    }
    part=''
  }
  for(const line of info.body.split(/\n+/)){
    if(hits.length>=12)break
    if(line.trim().startsWith('# ')){
      send()
      heading=clean(line.trim().slice(2),100)
      continue
    }
    const paragraph=clean(line,4800)
    if(!paragraph)continue
    if(part.length>600&&part.length+paragraph.length>1150)send()
    part+=(part?' ':'')+paragraph
    while(part.length>1200&&hits.length<12){
      const boundary=part.lastIndexOf(' ',1200)
      const offset=boundary>=600?boundary:1200
      const rest=part.slice(offset)
      part=part.slice(0,offset)
      send()
      part=rest.trim()
    }
  }
  send()
  if(!hits.length)throw new WebIssue('A página não ofereceu texto suficiente. Confira o original ou forneça um trecho.')
  return hits
}

type PdfInfo={pages:{number:number,text:string}[],title:string,author:string,count:number,error?:boolean}
export async function pdfHits(url:string,bytes:Buffer,signal:AbortSignal):Promise<WebHit[]>{
  signal.throwIfAborted()
  const data=Uint8Array.from(bytes)
  const hostname=new URL(url).hostname
  const info=await new Promise<PdfInfo>((resolve,reject)=>{
    const worker=new Worker(new URL('./web-pdf.ts',import.meta.url),{
      workerData:data,transferList:[data.buffer],execArgv:[],stdout:true,stderr:true,resourceLimits:{maxOldGenerationSizeMb:192}
    })
    worker.stdout.resume()
    worker.stderr.resume()
    const timeout=setTimeout(fail,14_000)
    function close(){
      clearTimeout(timeout)
      signal.removeEventListener('abort',cancel)
      void worker.terminate()
    }
    function cancel(){reject(signal.reason);close()}
    function fail(){reject(new WebIssue('Não consegui ler o PDF. Verifique se é público, legível e sem senha.'));close()}
    signal.addEventListener('abort',cancel,{once:true})
    worker.once('error',fail)
    worker.once('exit',()=>{clearTimeout(timeout);signal.removeEventListener('abort',cancel);reject(new WebIssue('A leitura foi interrompida.'))})
    worker.once('message',(v:PdfInfo)=>{if(v.error)fail();else{resolve(v);close()}})
  })
  if(!info.pages.length)throw new WebIssue('Não há texto legível nas primeiras 12 páginas deste PDF. Confira o original ou use uma cópia transcrita.')
  return info.pages.map(({number,text})=>({
    url,title:clean(info.title,220)||hostname,author:clean(info.author,160)||hostname,date:'',
    locator:'Página '+number+' de '+info.count+' · trecho',excerpt:clean(text),kind:'pdf',engine:'Leitura direta'
  }))
}
