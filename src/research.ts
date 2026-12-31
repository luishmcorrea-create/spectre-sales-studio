import type {Brief, Project, Research, EvidenceSource, ResearchRun} from './types.ts'
import {webId,protectQuery,selected} from './evidence.ts'
import {searchDetailed,publicUrl,readWeb,WebIssue,type WebHit} from './web-search.ts'

// Only fixed vocabulary is eligible. No text from answers or documents is
// interpolated into outbound queries, even when it looks like a public name.
const markets:[RegExp,string][]=[
 [/ceramic|louca|porcelan|tableware/,'ceramic tableware'],
 [/logistic|freight|transporte|entrega de cargas/,'logistics'],
 [/ciberseg|cybersec|seguranca da informacao/,'information security'],
 [/fintech|bancari|credito|banking|pagament|payment/,'financial services'],
 [/segurador|seguros|insurance/,'insurance'],
 [/energia|\bsolar\b|energy/,'renewable energy'],
 [/construc|constru[cç]ao|engenharia civil|construction/,'construction'],
 [/imobili|real estate/,'real estate'],
 [/automotiv|automov|vehicle/,'automotive'],
 [/saude|clinica|hospital|healthcare|salud|medical|farmaci|pharmac/,'healthcare'],
 [/educa|ensino|escola|school|learning|\bcursos?\b|training/,'education'],
 [/agric|agroneg|\bfarms?\b|\bfarming\b/,'agriculture'],
 [/fabric|industr|manufactur|maquin/,'manufacturing'],
 [/comercio eletronico|e.?commerce|loja virtual/,'ecommerce'],
 [/varej|lojas|retail/,'retail'],
 [/hotel|turis|travel/,'hospitality'],
 [/restaur|aliment|food/,'food service'],
 [/\bmoda\b|vestuar|fashion|apparel/,'fashion'],
 [/moveis|furniture|estofad/,'furniture'],
 [/cosmet|beleza|beauty/,'cosmetics'],
 [/inteligencia artificial|artificial intelligence|\bia\b|\bai\b/,'artificial intelligence'],
 [/dados|data analytics|analitica/,'data analytics'],
 [/saas|software|aplicativo|cloud|plataform/,'software'],
 [/consult|assessoria/,'consulting'],
 [/arquitet|architect/,'architecture'],
 [/design|agencia|marketing|publicidad/,'creative services'],
 [/recrut|recrui|recursos humanos/,'human resources']
]
export function planFor(b:Brief){
 const clean=(s:string)=>s.normalize('NFD').replace(/\p{M}/gu,'').toLowerCase()
 const a=b.answers.map(clean),market=clean(b.market)
 const focus=[a[1],market,a[0],a[2]].map(s=>markets.find(([re])=>re.test(s))?.[1]).find(Boolean)
 const org=/b2b|empresa|diretor|gestor|corporat|procurement|director|executiv|industr|gerente|restaur|retail|business/.test([a[2],a[0],a[1]].join(' '))
 const sector=focus||(org?'business services':'consumer products')
 const channel=/celular|whatsapp|phone|smartphone|mobile|movil/.test(a[6])?'mobile':/reuniao|meeting|vivo|live|evento/.test(a[6])?'oral':'digital'
 const region=[['brasil|brazil','Brazil'],['united states|estados unidos|eua','United States'],['mexico','Mexico'],['spain|espanha|espana','Spain'],['portugal','Portugal'],['america latina|latin america','Latin America'],['india','India'],['canada','Canada'],['europe|europa','Europe']].find(([re])=>new RegExp(re).test(market))?.[1]||''
 const outcome=/preco|cust|margem|price|cost/.test(a[3]+' '+a[4])?'cost value':/seguran|risc|riesgo|risk/.test(a[3])?'risk perception':'adoption barriers'
 const end=/reuniao|demonstr|meeting|demo|agenda/.test(a[7])?'sales meeting':/compr|assinar|order|purchase/.test(a[7])?'purchase intention':'customer engagement'
 const audience=org?'B2B':'consumer'
 const queries=[
  [sector,region,'market demand'].filter(Boolean).join(' '),
  sector+' '+(org?'supplier selection':'consumer preferences'),
  sector+' '+outcome,
  audience+' trust purchase decision',
  channel+' presentation information design comprehension',
  audience+' '+end+' sales communication'
 ]
 return {queries,sector:focus||'',region,channel,audience}
}
export const blankResearch=():Research=>({mode:'review',sources:[],runs:[],queries:[]})
type Payload=Record<string,unknown>
function lines(v:unknown,limit:number,len:number){
 if(!Array.isArray(v)||v.length>limit||v.some(x=>typeof x!=='string'||!x.trim()||x.length>len||/[\u0000-\u001f\u007f]/.test(x)))throw Error('Revise a quantidade e o tamanho das consultas.')
 return [...new Set((v as string[]).map(x=>x.trim()))]
}
const network={searchDetailed,readWeb}
type Network=typeof network
function clean(s:string,length:number){
 return (s||'').replace(/[\p{Cc}\u202a-\u202e\u2066-\u2069]+/gu,' ').replace(/\s+/g,' ').trim().slice(0,length)
}
function source(hit:WebHit,query:string,now:string):EvidenceSource{
 const url=publicUrl(hit.url),locator=clean(hit.locator,160),excerpt=clean(hit.excerpt,1200)
 if(!excerpt||!hit.title||!['abstract','metadata','page','pdf'].includes(hit.kind))throw Error('Fonte sem trecho.')
 return {id:webId({url,locator,excerpt}),title:clean(hit.title,230),author:clean(hit.author,180),date:clean(hit.date,60),url,excerpt,locator,query,
  accessed:now,kind:hit.kind,engine:clean(hit.engine,90),selected:false,publish:false}
}
// Prefer relevant excerpts from each document, while keeping at least one
// lead from different subjects. Citation counts never substitute for coverage.
function score(hit:EvidenceSource,term:string){
 const words=(s:string)=>s.toLowerCase().match(/[\p{L}\d]{4,}/gu)||[]
 const corpus=new Set(words(hit.title+' '+hit.excerpt))
 const matches=words(term).filter(w=>corpus.has(w)).length
 const year=Number(hit.date.match(/\b(19|20)\d{2}\b/)?.[0]||0)
 const age=new Date().getFullYear()-year
 return matches*3+(hit.kind==='metadata'?-10:0)+(age>=0&&age<=2?2:0)+(hit.excerpt.length>240?1:0)
}
export async function collect(brief:Brief,previous:Research|undefined,body:Payload,signal:AbortSignal,net:Network=network):Promise<Research>{
 if(body.authorized!==true)throw Error('Confira e autorize a pesquisa pública antes de continuar.')
 const queries=lines(body.queries??[],8,300),urls=lines(body.urls??[],6,2048).map(publicUrl)
 if(!queries.length&&!urls.length)throw Error('Informe uma consulta ou um link público para pesquisar.')
 const jobs=[...queries.map(term=>({term,kind:'query' as const})),...urls.map(term=>({term,kind:'url' as const}))]
 for(const {term,kind} of jobs){
  if(kind==='query'&&(term.length<2||term.includes('://')))throw Error('Separe perguntas e endereços de páginas.')
  protectQuery(brief,term)
 }
 const state:Research=structuredClone(previous||blankResearch())
 state.mode='review';delete state.approvedAt
 if(queries.length>1||!state.queries.length)state.queries=queries
 const groups:{items:EvidenceSource[],run:ResearchRun}[]=[]
 let cursor=0
 async function worker(){
  while(cursor<jobs.length){
   signal.throwIfAborted()
   const i=cursor++,{term,kind}=jobs[i]
   const at=new Date().toISOString(),gaps:string[]=[],items:EvidenceSource[]=[]
   try{
    const response=kind==='query'?await net.searchDetailed(term,signal):{hits:await net.readWeb(term,signal),gaps:[]}
    for(const hit of response.hits.slice(0,12)){
     try{items.push(source(hit,term,at))}catch{/* Invalid source or URL is never displayed or sent. */}
    }
    for(const message of response.gaps.slice(0,5))gaps.push(clean(message,160))
    if(!items.length)gaps.push('Nenhuma fonte utilizável. Tente outra expressão ou um link direto.')
   }catch(error){
    signal.throwIfAborted()
    gaps.push(error instanceof WebIssue?clean(error.message,180):kind==='url'?'Não foi possível ler esse endereço. Confira o link final, o formato e as permissões.':'A busca não respondeu. Tente de novo ou use outra consulta.')
   }
   const context=kind==='query'?term:state.queries.join(' ')
   items.sort((a,b)=>score(b,context)-score(a,context))
   groups[i]={items,run:{term,kind,at,count:items.length,gaps}}
  }
 }
 await Promise.all([worker(),worker()])
 signal.throwIfAborted()
 const existing=new Set(state.sources.map(x=>x.id))
 const added:EvidenceSource[]=[]
 for(let pos=0;pos<12;pos++)for(const g of groups){
   const s=g.items[pos]
   if(!s||existing.has(s.id))continue
   if(s.kind==='metadata'&&[...added,...state.sources].some(x=>x.url===s.url))continue
   existing.add(s.id);added.push(s)
 }
 // Keep selected items, report truncation instead of silently dropping evidence.
 const available=80-state.sources.length
 if(added.length>available)groups[0].run.gaps.push('Limite de 80 trechos atingido. Remova fontes para abrir espaço.')
 state.sources.push(...added.slice(0,available))
 // Retain the audit trail. Only a newer attempt for the same destination
 // can clear its active warning, even if another engine returned results.
 for(const past of state.runs)if(jobs.some(j=>j.kind===past.kind&&j.term===past.term))past.superseded=true
 state.runs=state.runs.concat(groups.map(g=>g.run)).slice(-60)
 return state
}
export function chooseSources(current:Research|undefined,data:Payload):Research{
 const r=structuredClone(current||blankResearch())
 const keep=lines(data.include??[],16,20),publish=lines(data.publish??[],16,20)
 if(keep.some(id=>!r.sources.some(s=>s.id===id&&s.kind!=='metadata'))||publish.some(id=>!keep.includes(id)))throw Error('Confira as referências permitidas. Metadados são apenas pistas.')
 r.sources.forEach(s=>{s.selected=keep.includes(s.id);s.publish=publish.includes(s.id)})
 if(data.mode==='review'){r.mode='review';delete r.approvedAt;return r}
 if(data.mode==='limited'){
  r.sources.forEach(s=>{s.selected=false;s.publish=false})
  r.mode='limited'
 }else{
  if(data.mode!=='ready'||data.approved!==true)throw Error('Confirme quais fontes podem entrar na prévia da IA.')
  r.mode='ready'
  if(!selected(r).length)throw Error('Selecione pelo menos uma referência com conteúdo ou faça a análise limitada.')
 }
 r.approvedAt=new Date().toISOString()
 return r
}
