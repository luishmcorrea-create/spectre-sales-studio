import {setTimeout as pause} from 'node:timers/promises'
import {download,publicUrl,WebIssue,type WebTransport} from './web-http.ts'
import {clean,validDate,pdfHits,textHits} from './web-text.ts'
export {publicUrl,WebIssue} from './web-http.ts'

export type WebHit={
  url:string,title:string,author:string,date:string,excerpt:string,locator:string,engine:string,
  kind:'page'|'pdf'|'abstract'|'metadata'
}
export type SearchResults={hits:WebHit[],gaps:string[]}
type Index='OpenAlex'|'Crossref'|'Banco Mundial'
type RecordData=Record<string,unknown>
type Candidate={id:string,hit:WebHit}
const object=(data:unknown):RecordData=>data&&typeof data==='object'&&!Array.isArray(data)?data as RecordData:{}
const entries=(data:unknown):unknown[]=>Array.isArray(data)?data:[]
const first=(data:unknown):unknown=>entries(data)[0]
const keyOf=(s:string)=>s.toLowerCase().normalize('NFKD').replace(/\p{M}/gu,'').replace(/[^\p{L}\p{N}]+/gu,'')
const strip=(s:unknown,max=1200)=>typeof s==='string'?clean(s.slice(0,15000).replace(/<[^>]{1,500}>/g,' '),max):''

function validateQuery(input:string){
  if(typeof input!=='string'||input.trim().length<2||input.length>300||
    /[\x00-\x1f\x7f-\x9f\u200b-\u200f\u202a-\u202e\u2066-\u2069]|:\/\/|@|(?:\b(?:api[_-]?key|token|password|senha|secret)\s*[:=])|(?:sk-|xox[baprs]-|gh[pousr]_)[\w-]{16,}/i.test(input)){
    throw new WebIssue('Use uma consulta pública de 2 a 300 caracteres, sem links, dados pessoais ou credenciais.')
  }
  return input.trim()
}
function openAlexSummary(data:unknown){
  const words:string[]=[]
  for(const [term,positions] of Object.entries(object(data))){
    for(const index of entries(positions)){
      if(typeof index==='number'&&Number.isInteger(index)&&index>=0&&index<450)words[index]=term.slice(0,100)
    }
  }
  return strip(words.join(' '))
}
function calendarDate(data:unknown){
  const parts=entries(first(object(data)['date-parts']))
  return validDate(parts.slice(0,3).map(value=>String(value).padStart(2,'0')).join('-'))
}
function publication(engine:Index,record:RecordData):Candidate|undefined{
  let title='',author='',date='',excerpt='',doi=''
  let links:unknown[]=[]
  if(engine==='OpenAlex'){
    const best=object(record.best_oa_location),landing=object(record.primary_location)
    title=strip(record.title,220)
    author=entries(record.authorships).slice(0,3).map(a=>clean(object(object(a).author).display_name,120)).filter(Boolean).join(', ')
    author||=clean(object(landing.source).display_name,160)
    date=validDate(record.publication_date)
    excerpt=openAlexSummary(record.abstract_inverted_index)
    doi=clean(record.doi,200).replace(/^https?:\/\/doi\.org\//i,'')
    links=[best.pdf_url,best.landing_page_url,landing.landing_page_url,record.doi,record.id]
  }else if(engine==='Crossref'){
    title=strip(first(record.title),220)
    author=entries(record.author).slice(0,3).map(a=>{
      const info=object(a)
      return clean(info.name,120)||[clean(info.given,70),clean(info.family,70)].filter(Boolean).join(' ')
    }).filter(Boolean).join(', ')
    author||=clean(record.publisher,160)
    date=calendarDate(record.published)
    excerpt=strip(record.abstract)
    doi=clean(record.DOI,200)
    links=[object(object(record.resource).primary).URL,record.URL]
  }else{
    title=strip(record.display_title,220)
    author='Banco Mundial'
    date=validDate(record.docdt)
    excerpt=strip(object(record.abstracts)['cdata!']||record.abstracts)
    links=[record.pdfurl,record.url].map(x=>typeof x==='string'?x.replace(/^http:\/\/documents\.worldbank\.org\//,'https://documents.worldbank.org/'):x)
  }
  if(!title)return
  let url=''
  for(const raw of links){
    if(typeof raw!=='string'||!raw)continue
    try{url=publicUrl(raw);break}catch{/* ignore an unusable link and try the DOI */}
  }
  if(!url)return
  const abstract=excerpt.length>=55
  const hit:WebHit={
    url,title,author:author.slice(0,160),date,engine,
    excerpt:abstract?excerpt:title,kind:abstract?'abstract':'metadata',
    locator:abstract?'Resumo do índice · original não conferido':'Somente metadados · título no índice'
  }
  return {id:doi?'doi:'+doi.toLowerCase():'url:'+url,hit}
}

function records(engine:Index,data:unknown){
  const root=object(data)
  if(engine==='Banco Mundial'){
    if(!root.documents||typeof root.documents!=='object')throw new WebIssue('Índice sem a lista de documentos.')
    return Object.entries(object(root.documents)).filter(([key])=>key!=='facets').map(([,v])=>object(v))
  }
  const r=engine==='OpenAlex'?root.results:object(root.message).items
  if(!Array.isArray(r))throw new WebIssue('Resposta do índice em formato inesperado.')
  return r.map(object)
}

const engines:Index[]=['OpenAlex','Crossref','Banco Mundial']
function endpoint(engine:Index,query:string){
  // Um índice concentra-se nos últimos dois anos. Os outros preservam fundamentos anteriores.
  if(engine==='Crossref'){
    const date=new Date()
    date.setUTCFullYear(date.getUTCFullYear()-2)
    return 'https://api.crossref.org/works?'+new URLSearchParams({
      'query.bibliographic':query,rows:'5',select:'DOI,title,URL,published,author,publisher,abstract,resource',
      filter:'from-pub-date:'+date.toISOString().slice(0,10)+',until-pub-date:'+new Date().toISOString().slice(0,10)
    })
  }
  if(engine==='OpenAlex'){
    return 'https://api.openalex.org/works?'+new URLSearchParams({
      search:query,'per-page':'5',select:'id,title,doi,publication_date,authorships,primary_location,abstract_inverted_index,best_oa_location'
    })
  }
  return 'https://search.worldbank.org/api/v3/wds?'+new URLSearchParams({
    qterm:query,rows:'4',format:'json',fl:'display_title,abstracts,pdfurl,url,docdt'
  })
}

// Um pedido por vez em cada índice. Respeitar o limite de uma consulta/s do
// conjunto público da Crossref, inclusive com várias abas usando o mesmo servidor.
export function networkResearch(transport?:WebTransport){
  const queues=new Map<Index,Promise<unknown>>()
  const next=new Map<Index,number>()
  function search(engine:Index,query:string,signal:AbortSignal){
    const work=async()=>{
      signal.throwIfAborted()
      const wait=(next.get(engine)||0)-Date.now()
      if(wait>0)await pause(wait,undefined,{signal})
      signal.throwIfAborted()
      next.set(engine,Date.now()+(engine==='Crossref'?1100:300))
      const response=await download(endpoint(engine,query),signal,true,transport)
      const data=JSON.parse(response.bytes.toString('utf8'))
      return records(engine,data).slice(0,8).map(r=>publication(engine,r)).filter((v):v is Candidate=>!!v)
    }
    const task=(queues.get(engine)||Promise.resolve()).then(work,work)
    queues.set(engine,task.then(()=>{},()=>{}))
    return task
  }
  async function searchDetailed(query:string,signal:AbortSignal):Promise<SearchResults>{
    signal.throwIfAborted()
    const term=validateQuery(query)
    const response=await Promise.allSettled(engines.map(engine=>search(engine,term,signal)))
    signal.throwIfAborted()
    const hits:WebHit[]=[],gaps:string[]=[]
    const seen=new Set<string>()
    const groups=response.map((result,i)=>{
      if(result.status==='rejected'){
        const detail=result.reason instanceof WebIssue?result.reason.message:'Não foi possível consultar o índice.'
        gaps.push(engines[i]+'. '+detail)
        return []
      }
      return result.value
    })
    for(const kind of ['abstract','metadata']){
      for(let i=0;i<8;i++)for(const group of groups){
        const candidate=group.filter(x=>x.hit.kind===kind)[i]
        if(!candidate||hits.length>=8)continue
        const {id,hit}=candidate,key=keyOf(hit.title)
        if(seen.has(id)||seen.has(hit.url)||seen.has(key))continue
        seen.add(id);seen.add(key);seen.add(hit.url)
        hits.push(hit)
      }
    }
    if(!hits.length)gaps.push('Nenhum resultado legível nos índices públicos para esta consulta.')
    else if(hits.every(h=>h.kind==='metadata'))gaps.push('Há apenas títulos. Abra uma fonte original antes de usar qualquer conclusão.')
    return {hits,gaps}
  }
  async function readWeb(url:string,signal:AbortSignal):Promise<WebHit[]>{
    const doc=await download(url,signal,false,transport)
    signal.throwIfAborted()
    if(doc.type==='application/pdf')return pdfHits(doc.url,doc.bytes,signal)
    const hinted=doc.type==='text/html'?doc.bytes.subarray(0,1024).toString('ascii').match(/<meta\s[^>]*?charset\s*=\s*["']?([\w.-]{1,40})/i)?.[1]:undefined
    let content=''
    try{
      content=new TextDecoder(doc.charset||hinted||'utf-8',{fatal:true}).decode(doc.bytes)
    }catch{throw new WebIssue('Não consegui decodificar a página sem perder caracteres. Confira o original e cole o texto autorizado.')}
    if(content.includes('\0'))throw new WebIssue('A fonte não forneceu texto legível.')
    return textHits(doc.url,content,doc.type==='text/plain')
  }
  return {searchDetailed,readWeb}
}
export const {searchDetailed,readWeb}=networkResearch()
export async function searchWeb(query:string,signal:AbortSignal):Promise<WebHit[]>{
  return (await searchDetailed(query,signal)).hits
}
