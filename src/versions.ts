import {createHash} from 'node:crypto'
import {isDeepStrictEqual as same} from 'node:util'
import {readFile,readdir,stat,lstat} from 'node:fs/promises'
import {dirname} from 'node:path'
import type {Art,Deck,Mark,Media,PhotoSlot,Project,StoryPage} from './types.ts'
import {visualHints} from './types.ts'
import * as db from './storage.ts'
import {limits,storyFor,alignStory} from './narrative.ts'
import {protectOutput,traceStudy} from './evidence.ts'
import {protectGuides} from './approvals.ts'
import {validateMedia,emptyMedia} from './media.ts'
import {assertBrand} from './brand.ts'
import {illustrationPlan,validatePalette} from './design.ts'
import {parseArt,parseDeck} from './tasks.ts'

const controls=['page','title','body','label','points','image'] as const
type Control=typeof controls[number]
type Fields=Record<string,unknown>
const invalid='Não foi possível validar os dados desta versão.'
function check(ok:unknown,message=invalid):asserts ok {
  if(!ok)throw Error(message)
}
function plain(value:unknown,max:number,empty=false){
  check(typeof value==='string'&&[...value].length<=max&&(empty||value.trim().length>0)
    &&!/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f\u202a-\u202e\u2066-\u2069\ud800-\udfff]/u.test(value),
    'Use texto simples com até '+max+' caracteres.')
  return value
}
function pageId(id:unknown):asserts id is string {
  check(typeof id==='string'&&/^p(?:0[1-9]|[1-9]\d+)$/.test(id)&&Number.isSafeInteger(Number(id.slice(1))),
    'Identificador de página inválido.')
}
function rows(p:Project) {
  const result=p.narrative??(p.study?storyFor(p,traceStudy(p,p.study)):undefined)
  check(p.deck&&result&&p.deck.pages.length===result.length,'Confira o vínculo entre páginas e roteiro.')
  result.forEach(row=>pageId(row.id))
  check(new Set(result.map(row=>row.id)).size===result.length,'O roteiro contém páginas repetidas.')
  return result
}
function locks(input:unknown):Control[]{
  check(Array.isArray(input)&&input.length<=controls.length&&input.every(x=>controls.includes(x))
    &&new Set(input).size===input.length,'Escolha travas válidas, sem repetir campos.')
  return [...input]
}
function marks(input:unknown):Mark[]{
  check(Array.isArray(input)&&input.length<=20,'Marque até 20 regiões na página.')
  return input.map(item=>{
    check(item&&typeof item==='object'&&!Array.isArray(item)&&Object.keys(item).every(k=>['x','y','w','h','note','format'].includes(k)))
    const {x,y,w,h,note}=item
    check([x,y,w,h].every(v=>Number.isFinite(v)&&v>=0&&v<=1)&&w>0&&h>0&&x+w<=1&&y+h<=1,
      'Marque uma região com largura e altura dentro da página.')
    check(item.format===undefined||item.format==='vertical'||item.format==='horizontal')
    return {x,y,w,h,note:plain(note,500,true).trim(),...(item.format?{format:item.format}:{})}
  })
}
export function changeGuard(p:Project,body:Fields):void {
  const id=body.pageId
  pageId(id)
  check(rows(p).some(row=>row.id===id),'A página não faz parte desta versão.')
  const nextLocks=Object.hasOwn(body,'locks')?locks(body.locks):undefined
  const nextMarks=Object.hasOwn(body,'marks')?marks(body.marks):undefined
  check(nextLocks||nextMarks,'Informe as travas ou as regiões da página.')
  // Valide o conjunto antes de aplicar qualquer alteração.
  if(nextLocks){
    if(nextLocks.length)(p.locks??={})[id]=nextLocks
    else if(p.locks)delete p.locks[id]
  }
  if(nextMarks){
    if(nextMarks.length)(p.marks??={})[id]=nextMarks
    else if(p.marks)delete p.marks[id]
  }
}

const format=(p:Project)=>p.format??'vertical'
function style(p:Project){
  const a=p.art
  return {format:format(p),language:p.brief.language,brand:p.deck?.brand,logo:p.media?.logo||'',font:p.media?.font||'',
    colors:a?.colors,fontStyle:a?.font,motif:a?.motif,images:a?.images??'auto',spacing:a?.spacing??'normal',
    style:a?.style??'editorial',background:a?.background??'rhythm',sample:p.sampleEdition}
}
function picture(p:Project,i:number){
  const slot=p.media?.photos.find(s=>s.page===i+1)
  // A posição muda durante a edição. A imagem pertence ao ID da página.
  const source=slot?{...slot,page:0}:null
  return {source,policy:p.art?.images??'auto',motif:p.art?.motif,edition:p.sampleEdition}
}
function pageVisuals(p:Project,script:StoryPage[]){
  return illustrationPlan(p.deck!,p.art!,{
    format:p.format,font:p.media?.font,visuals:script.map(row=>row.visual??'auto'),
    photos:Object.fromEntries((p.media?.photos??[]).map(slot=>[slot.page,true]))
  })
}
export function assertUnlocked(before:Project,after:Project):void{
  const entries=Object.entries(before.locks??{})
  if(!entries.length)return
  const from=rows(before),to=rows(after)
  const previous=pageVisuals(before,from),next=pageVisuals(after,to)
  const positions=new Map(to.map((row,i)=>[row.id,i]))
  for(const [id,raw] of entries){
    const fields=locks(raw)
    if(!fields.length)continue
    const i=from.findIndex(row=>row.id===id),j=positions.get(id)
    const message='A página '+id+' tem uma trava ativa. Destrave o campo antes de alterar ou retirar a página.'
    check(i>=0&&j!==undefined,message)
    const a=before.deck!.pages[i],b=after.deck!.pages[j]
    for(const key of fields){
      if(key==='page')check(same(a,b)&&same(style(before),style(after))&&same(picture(before,i),picture(after,j))&&same(previous[i],next[j]),message)
      else if(key==='image')check(same(picture(before,i),picture(after,j))&&previous[i].drawing===next[j].drawing,message)
      else check(same(a[key],b[key]),message)
    }
  }
}

type Snapshot={
  schema:1,project:string,edition:number,created:string,reason:string,format:NonNullable<Project['format']>,
  context:string,art:Art,deck:Deck,narrative:StoryPage[],storyRevision?:number,artRevision?:number,
  lastPageId?:number,omittedClaims?:Project['omittedClaims'],refinement?:string,
  visual:{logo:string,font:string,photos:PhotoSlot[],files:Record<string,string>}
}
type Entry={edition:number,created:string,reason:string,format:string,pages:number,restorable:boolean}
const digest=(value:unknown)=>createHash('sha256').update(JSON.stringify(value)).digest('hex')
// Reordenar páginas só altera os vínculos numéricos. A base factual, as fontes e
// as respectivas permissões devem continuar atuais para reutilizar uma aprovação.
function context(p:Project){
  const {story,photo,analysis,...study}=p.study??{}
  const basis=analysis&&{...analysis,findings:analysis.findings.map(({pages,...finding})=>finding)}
  return digest([p.brief,p.research,study,basis,p.sample,p.sampleEdition,p.studyVia])
}
function selected(media:Pick<Media,'logo'|'font'|'photos'>){
  return new Set([media.logo,media.font,...media.photos.flatMap(x=>[x.source,x.candidate,...(x.references??[])])].filter((v):v is string=>!!v))
}
type Cache=Map<string,Promise<string>>
function fingerprint(p:Project,id:string,cache:Cache){
  const file=p.media?.assets.find(a=>a.id===id)
  check(file,'Uma imagem ou fonte desta versão não está mais no projeto.')
  const prior=cache.get(id)
  if(prior)return prior
  const result=(async()=>{
    const hash=createHash('sha256').update(JSON.stringify([file.id,file.role,file.parent]))
    hash.update(await db.assetBytes(p.id,id,'original'))
    if(file.role!=='font')hash.update(await db.assetBytes(p.id,id,'view'))
    return hash.digest('hex')
  })()
  cache.set(id,result)
  return result
}
const path=(edition:number)=>'06-production/v'+String(edition).padStart(3,'0')+'/'
function validEdition(p:Project,edition:number){
  check(Number.isSafeInteger(edition)&&edition>=1&&edition<=p.edition,'Escolha uma versão existente.')
}
export async function hasVersion(p:Project):Promise<boolean>{
  if(!p.edition)return false
  validEdition(p,p.edition)
  const filename=await db.file(p.id,path(p.edition)+'version.json',true)
  return lstat(filename).then(()=>true,error=>{
    if(error.code==='ENOENT')return false
    throw error
  })
}
export async function saveVersion(p:Project,reason:string):Promise<void>{
  validEdition(p,p.edition)
  check(p.deck&&p.art&&p.study,'A versão precisa de páginas e direção de arte aprovadas.')
  const media=p.media?validateMedia(p,p.media):emptyMedia()
  const files:Record<string,string>={},cache:Cache=new Map()
  for(const id of selected(media))files[id]=await fingerprint(p,id,cache)
  const data:Snapshot={
    schema:1,project:p.id,edition:p.edition,created:new Date().toISOString(),reason:plain(reason,500),
    format:format(p),context:context(p),art:p.art,deck:p.deck,narrative:rows(p),
    storyRevision:p.storyRevision,artRevision:p.artRevision,lastPageId:p.lastPageId,refinement:p.refinement,
    omittedClaims:p.omittedClaims,visual:{logo:media.logo,font:media.font??'',photos:media.photos,files}
  }
  await db.write(p.id,path(p.edition)+'version.json',{data,digest:digest(data)})
}
// O limite de uma resposta colada não é um limite para a coleção de páginas
// feita em várias rodadas. Cada trecho usa o mesmo validador da produção.
function localDeck(value:Deck){
  if(!Array.isArray(value?.pages)||value.pages.length<80)return parseDeck(JSON.stringify(value))
  const [first,...inside]=value.pages,last=inside.pop()!
  let result:Deck|undefined
  for(let n=0;n<inside.length;n+=60){
    const part=parseDeck(JSON.stringify({...value,pages:[first,...inside.slice(n,n+60),last]}))
    if(!result)result=part
    else result.pages.splice(-1,0,...part.pages.slice(1,-1))
  }
  return result!
}
function validateRows(data:Snapshot){
  check(Array.isArray(data.narrative)&&data.narrative.length===data.deck.pages.length)
  const ids=new Set<string>()
  for(const row of data.narrative){
    pageId(row.id)
    check(row.visual===undefined||visualHints.includes(row.visual))
    check(!ids.has(row.id))
    ids.add(row.id)
    for(const key of Object.keys(limits) as (keyof typeof limits)[])plain(row[key],limits[key])
    check(Array.isArray(row.claimIds)&&row.claimIds.every(id=>typeof id==='string')&&
      new Set(row.claimIds).size===row.claimIds.length)
  }
}
async function readVersion(p:Project,edition:number):Promise<Snapshot|undefined>{
  validEdition(p,edition)
  const filename=await db.file(p.id,path(edition)+'version.json')
  const raw=await readFile(filename,'utf8').catch(error=>{
    if(error.code!=='ENOENT')throw error
    return undefined
  })
  if(raw===undefined)return
  const stored=JSON.parse(raw)
  const data:Snapshot=stored.data
  check(data?.schema===1&&data.project===p.id&&data.edition===edition&&digest(data)===stored.digest)
  check(typeof data.created==='string'&&Number.isFinite(Date.parse(data.created)))
  check(data.format==='vertical'||data.format==='horizontal')
  plain(data.reason,500)
  for(const value of [data.storyRevision,data.artRevision,data.lastPageId])if(value!==undefined)check(Number.isSafeInteger(value)&&value>=0)
  if(data.refinement!==undefined)plain(data.refinement,2000,true)
  data.deck=localDeck(data.deck)
  data.art=parseArt(data.art)
  validatePalette(data.art)
  validateRows(data)
  return data
}
async function legacy(p:Project,edition:number){
  const file=await db.file(p.id,path(edition)+'deck.json')
  const deck=localDeck(JSON.parse(await readFile(file,'utf8')))
  return {deck,created:(await stat(file)).mtime.toISOString()}
}
function safeText(p:Project,deck:Deck){
  const text=[deck.brand,...deck.pages.flatMap(x=>[x.label,x.title,x.body,...x.points])].join(' ')
  protectOutput(p,text,false)
  protectOutput(p,text,true)
  protectGuides(p,text,true)
}
function compatible(p:Project,data:Snapshot){
  check(data.context===context(p),'O estudo, as fontes ou as permissões mudaram. Esta versão serve apenas para comparação.')
  safeText(p,data.deck)
  const internal=JSON.stringify([data.art,data.refinement,data.narrative])
  protectOutput(p,internal,false)
  protectGuides(p,internal)
}
function resetDraft(p:Project){
  p.step='review'
  delete p.artDraft
  delete p.proposed
  delete p.notes
  delete p.reusable
  delete p.reader
  delete p.linkResults
  delete p.proof
  delete p.checks
}
function legacyView(p:Project,deck:Deck,edition:number):Project{
  // Nunca carregar o HTML antigo ou interpretar a lista histórica de arquivos
  // como uma nova autorização. Esta visualização reconstrói só o texto.
  safeText(p,deck)
  const view=structuredClone(p)
  resetDraft(view)
  view.edition=edition
  view.deck=deck
  view.format='vertical'
  view.art={font:'sans',motif:'geometry',concept:'Comparação de texto',rules:'Sem materiais da marca.',
    colors:['#FFFFFF','#111111','#505050'],images:'type',background:'fixed'}
  delete view.narrative
  delete view.studyVia
  delete view.artRevision
  delete view.storyRevision
  delete view.media
  delete view.exported
  delete view.release
  return view
}

async function restoreMedia(p:Project,next:Project,data:Snapshot,cache:Cache,index?:{from:number,to:number}){
  const saved=data.visual
  const media=next.media??emptyMedia()
  const photos=index?[
    ...media.photos.filter(x=>x.page!==index.to+1),
    ...saved.photos.filter(x=>x.page===index.from+1).map(x=>({...x,page:index.to+1}))
  ].sort((a,b)=>a.page-b.page):saved.photos
  const font=index?media.font:saved.font
  check(!font||font===p.media?.font,'A fonte desta versão precisa de nova autorização. Selecione-a na direção de arte.')
  const chosen={...media,logo:index?media.logo:saved.logo,font,photos}
  const needed=index?{logo:'',photos:photos.filter(x=>x.page===index.to+1)}:chosen
  for(const id of selected(needed)){
    check(saved.files[id]===await fingerprint(p,id,cache),'Uma imagem ou fonte desta versão mudou. Confira os materiais.')
  }
  for(const photo of needed.photos){
    check(photo.approved&&!p.media?.photos.some(x=>!x.approved&&x.source===photo.source&&
      (x.candidate===photo.candidate||!x.candidate)),'A aprovação desta imagem foi retirada. Confira a foto antes de restaurar.')
  }
  if(!next.media&&!chosen.logo&&!chosen.font&&!photos.length)return
  // As seleções são históricas. O acervo, os manuais, as exceções de marca e
  // o compartilhamento são exclusivamente os do projeto atual.
  next.media=validateMedia(next,chosen)
  assertBrand(next.media,next.art!,next.media.exceptions)
}

function storyAtVersion(p:Project,next:Project,data:Snapshot){
  check(p.study)
  const trace=traceStudy(p,p.study)
  const original=rows(p)
  const script=structuredClone(data.narrative)
  check(script[0].id===original[0].id&&script.at(-1)!.id===original.at(-1)!.id,'Esta versão pertence a outro roteiro.')
  const {study}=alignStory(p,original,script,trace)
  // Ao recuperar uma página já excluída, recupere somente seus vínculos com
  // achados do estudo que ainda existe. O texto e as fontes vêm desse estudo.
  const valid=new Set(trace.map(x=>x.id))
  check(script.every(row=>row.claimIds.every(id=>valid.has(id))),'O vínculo com o estudo mudou.')
  for(const [i,finding] of (study.analysis?.findings??[]).entries()){
    const id=trace[i]?.id
    if(id)finding.pages=script.flatMap((row,j)=>row.claimIds.includes(id)?[j+1]:[])
  }
  next.study=study
  next.narrative=script
  if(data.omittedClaims?.length)next.omittedClaims=structuredClone(data.omittedClaims)
  else delete next.omittedClaims
  traceStudy(next,study)
  next.lastPageId=Math.max(p.lastPageId??0,data.lastPageId??0,...original.map(x=>Number(x.id.slice(1))),...script.map(x=>Number(x.id.slice(1))))
}

async function assemble(p:Project,data:Snapshot,cache:Cache,id?:string){
  compatible(p,data)
  const next=structuredClone(p)
  resetDraft(next)
  if(id!==undefined){
    pageId(id)
    const current=rows(next)
    const from=data.narrative.findIndex(row=>row.id===id),to=current.findIndex(row=>row.id===id)
    check(from>=0&&to>=0,'A página precisa existir nas duas versões. Para recuperar páginas excluídas, restaure a versão inteira.')
    const source={...next,art:data.art,deck:data.deck,format:data.format,
      media:{...emptyMedia(),logo:data.visual.logo,font:data.visual.font}}
    check(same(style(next),style(source)),'O formato, a marca ou a direção de arte mudou. Restaure a versão inteira para recuperar essa aparência.')
    check(same(current[to].claimIds,data.narrative[from].claimIds),'As evidências desta página mudaram. Confira a versão inteira.')
    next.deck!.pages[to]=structuredClone(data.deck.pages[from])
    next.narrative=current
    current[to]=structuredClone(data.narrative[from])
    if(next.study){
      const {title,goal}=current[to]
      next.study.story[to]={title,goal}
    }
    await restoreMedia(p,next,data,cache,{from,to})
  }else{
    next.deck=structuredClone(data.deck)
    next.art=structuredClone(data.art)
    next.format=data.format
    next.refinement=data.refinement
    next.storyRevision=data.storyRevision
    next.artRevision=data.artRevision
    storyAtVersion(p,next,data)
    await restoreMedia(p,next,data,cache)
  }
  return next
}
export async function versionProject(p:Project,edition:number):Promise<Project>{
  const data=await readVersion(p,edition)
  if(!data)return legacyView(p,(await legacy(p,edition)).deck,edition)
  try{
    const view=await assemble(p,data,new Map())
    view.edition=edition
    delete view.exported
    delete view.release
    return view
  }catch{
    return legacyView(p,data.deck,edition)
  }
}

export async function restoreVersion(p:Project,edition:number,pageId?:string):Promise<Project>{
  const data=await readVersion(p,edition)
  check(data,'Esta versão antiga não tem um registro de aprovações. Use somente a comparação de texto.')
  const next=await assemble(p,data,new Map(),pageId)
  assertUnlocked(p,next)
  // A versão anterior nunca é sobrescrita. stageDeck incrementa a edição atual.
  next.storyRevision=p.rev+1
  next.artRevision=p.rev+1
  return next
}

export async function versions(p:Project):Promise<Entry[]>{
  if(!p.edition)return []
  const directory=dirname(await db.file(p.id,'06-production/version.json',true))
  const entries=await readdir(directory,{withFileTypes:true})
  const numbers=entries.filter(d=>d.isDirectory()&&/^v\d{3,}$/.test(d.name)&&
    d.name===db.edition({edition:Number(d.name.slice(1))} as Project))
    .map(d=>Number(d.name.slice(1))).filter(n=>Number.isSafeInteger(n)&&n>=1&&n<=p.edition).sort((a,b)=>b-a)
  const result:Entry[]=[],cache:Cache=new Map()
  for(const edition of numbers){
    try{
      const data=await readVersion(p,edition)
      if(data){
        let restorable=false
        try{await assemble(p,data,cache);restorable=true}catch{/* O texto pode permanecer disponível. */}
        result.push({edition,created:data.created,reason:data.reason,format:data.format,pages:data.deck.pages.length,restorable})
      }else{
        const old=await legacy(p,edition)
        result.push({edition,created:old.created,reason:'Histórico anterior · somente texto',format:'vertical',pages:old.deck.pages.length,restorable:false})
      }
    }catch{
      // Uma gravação incompleta não deve ocultar outras versões válidas.
      result.push({edition,created:'',reason:'Versão incompleta ou inválida',format:'',pages:0,restorable:false})
    }
  }
  return result
}
