import {extractDocument} from './extract.ts'
import {publicUrl} from './web-http.ts'
import {blankResearch,chooseSources,collect,planFor} from './research.ts'
import {protectOutput,traceStudy,sourceId,protectQuery} from './evidence.ts'
import { randomUUID, createHash } from 'node:crypto'
import { isDeepStrictEqual } from 'node:util'
import type { Project, Brief, Deck, Route, TaskInput, ReportPhase } from './types.ts'
import {demoFor,hasEdition,withEdition,editionOf,samplesById} from './samples.ts'
import {readFile} from 'node:fs/promises'
import {validateDepth} from './depth.ts'
import {localeOf,tag} from './languages.ts'
import { parseStudy, parseDeck, task } from './tasks.ts'
import {isChoice,isAutomatic,isChat,family,families} from './providers.ts'
import {Connections,previewUse,reserve,setBudget,budget} from './connections.ts'
import {reportFor,selectedVersion,inspectAndRelease} from './release.ts'
import {checkLink} from './quality.ts'
import {saveVersion,hasVersion,versions,restoreVersion,changeGuard,assertUnlocked} from './versions.ts'
import { renderDeck, validatePalette } from './composer.ts'
import * as db from './storage.ts'
import { readNotes, hasNotes, revisionJob, propose } from './feedback.ts'
import { asset, importAsset, mediaFor, validateMedia, visualBrief, validateSlot } from './media.ts'
import { generateVariant, imagePrompt } from './imagery.ts'
import { storyFor,alignStory } from './narrative.ts'
import { assertBrand,brandConflicts } from './brand.ts'
import { demoPages, designFor, ordered, prepareRefinement, protectGuides, readArtDraft } from './approvals.ts'

const resources=new Map<string,Promise<Record<string,string>>>()
async function productionMedia(p:Project) {
 const media={...await mediaFor(p),format:p.format??'vertical' as const,
   visuals:p.narrative?.map(row=>row.visual??'auto')}
 if(!hasEdition(p)||p.studyVia!=='demo')return media
 const key=editionOf(p.sampleEdition)
 const path=key==='casa'?'../public/ui/casa.json':'../public/ui/chave.json'
 if(!resources.has(key))resources.set(key,readFile(new URL(path,import.meta.url),'utf8').then(s=>JSON.parse(s)).catch(e=>{resources.delete(key);throw e}))
 return withEdition(p,media,await resources.get(key))
}
type Fields=Record<string,unknown>
function obj(x:unknown):Fields {
  if(x && typeof x==='object'&&!Array.isArray(x))return x as Fields
  throw Error('Confira os dados enviados.')
}
function string(x:unknown,max:number) {
  if(typeof x!=='string'||x.length>max||/[\0-\x08\x0b\x0c\x0e-\x1f\ufffd]/u.test(x))
    throw Error('Use texto UTF-8 válido, com até '+max+' caracteres.')
  return x
}
export function briefOf(input:unknown):Brief {
  const b=obj(input)
  if(!Array.isArray(b.answers)||b.answers.length!==8||!Array.isArray(b.sources)||b.sources.length>24)
    throw Error('Preencha os oito campos ou deixe respostas em aberto. Até 24 trechos por projeto.')
  const sources=b.sources.map(x=>{
    const s=obj(x)
    const name=string(s.name,128)
    const text=string(s.text,24000)
    const id=s.id===undefined?undefined:string(s.id,36)
    if(id!==undefined&&!/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(id))throw Error('Referência local inválida.')
    const locator=s.locator?string(s.locator,200):undefined
    const url=s.url?publicUrl(string(s.url,1024)):undefined
    const warning=s.warning?string(s.warning,320):undefined
    if(!text.trim()||!name.trim()||/[\\/:*?"<>|\r\n]/u.test(name)||!(
      /\.(txt|md)$/i.test(name)||id&&/\.(pdf|png|jpe?g|webp|docx|pptx|xlsx|csv)$/i.test(name)
    ))throw Error('Selecione um trecho válido, com nome e texto, antes de anexar.')
    return {name,text,share:s.share===true,publish:s.publish===true,...(id&&{id}),...(locator&&{locator}),...(url&&{url}),...(warning&&{warning})}
  })
  if(new Set(sources.map(sourceId)).size!==sources.length)throw Error('Há trechos duplicados. Confira as fontes.')
  if(sources.reduce((n,x)=>n+Buffer.byteLength(x.text),0)>96000)throw Error('Use até 96 KB somando todos os trechos.')
  return {name:string(b.name,80), language:string(b.language,50), market:string(b.market,80), answers:b.answers.map(x=>string(x,2200)), sources}
}
export async function createProject(sample=false,provider?:unknown,chat?:unknown,language?:unknown,selectedSample?:unknown) {
  const sampleEdition=editionOf(selectedSample)
  const initial:Pick<Project,'preferred'|'chat'>={}
  if(!sample){
    if(provider===undefined)provider=families[isChat(chat)?chat:'chatgpt'].cli
    if(isChoice(provider))initial.preferred=provider
    if(isChat(chat))initial.chat=chat
    if(isAutomatic(provider))initial.chat=family(provider)
  }
  const questionLocale=localeOf(language)??'pt'
  const brief=sample?samplesById[sampleEdition](questionLocale).brief:{name:'',language:tag(questionLocale),market:'',answers:Array(8).fill(''),sources:[]}
  return db.save({...initial,id:randomUUID(),rev:0,updated:'',sample,...(sample?{sampleEdition}:{}),step:sample?'sources':'brief',question:0,questionLocale,brief,route:sample?'demo':'manual',edition:0})
}

function exampleOK(p:Project){
  if(!p.sample)return false
  const {brief:exampleBrief,study:exampleStudy}=demoFor(p)
  if(p.narrative?.some(x=>Number(x.id.slice(1))>exampleStudy.story.length))return false
  return p.sample&&isDeepStrictEqual(exampleBrief,p.brief)&&(!p.study||p.studyVia==='demo'||
    isDeepStrictEqual(exampleStudy,{photo:exampleStudy.photo,...p.study}))
}
function inputFor(p:Project): TaskInput {
  const context={brief:p.brief,research:p.research,questionLocale:p.questionLocale}
  return p.step==='study'?context:{...context,study:p.study,art:p.art,refinement:p.refinement,visualBrief:visualBrief(p),
    narrative:p.narrative,storyRevision:p.storyRevision,design:p.art&&p.study?designFor(p):undefined}
}
function resetStudy(p:Project) {
  // Keep the visual choices as a draft only. They need review for a new audience.
  if(p.art&&!p.artDraft)p.artDraft={art:p.art,refinement:p.refinement??'',exceptions:[]}
  delete p.study;delete p.studyVia;delete p.art;delete p.refinement
  delete p.storyRevision;delete p.artRevision;delete p.reusable;delete p.checkedClaims;delete p.narrative
  delete p.omittedClaims
}
function assert(ok:unknown,msg='A etapa mudou. Reabra o projeto para continuar.'):asserts ok {
  if(!ok)throw Error(msg)
}
function generateTask(p:Project) {
  assert(p.step==='study'||p.step==='deck')
  assert((p.step!=='study'||p.sample||p.research)&&p.research?.mode!=='review','Confira as fontes antes de preparar o estudo.')
  const job=task(p.step,inputFor(p))
  protectGuides(p,job.prompt)
  const key=createHash('sha256').update(p.id+'|'+p.rev+'|'+job.prompt).digest('hex')
  return {...job,key}
}
export function parse(p:Project,text:string,prepared=false) {
  assert(p.step==='study'||p.step==='deck')
  if(p.step==='study'){
    assert(p.sample||p.research&&p.research.mode!=='review','Confira as fontes antes de preparar o estudo.')
    const s=parseStudy(text)
    if(!prepared)validateDepth(s,inputFor(p))
    if(p.research){
      traceStudy(p,s)
      protectOutput(p,JSON.stringify(s),false)
      protectOutput({...p,study:s},JSON.stringify(s.story.map(x=>[x.title,x.argument])),true)
    }
    return s
  }
  const deck=parseDeck(text,p.narrative)
  checkPages(p,deck)
  if(p.study&&deck.pages.length!==p.study.story.length)throw Error('Preserve o número de páginas do roteiro aprovado.')
  return deck
}
function imageKey(p:Project,slot:ReturnType<typeof validateSlot>){
  return createHash('sha256').update(JSON.stringify([p.id,p.rev,slot])).digest('hex')
}
function normalize(text:string){return text.toLowerCase().normalize('NFD').replace(/\p{M}/gu,'').replace(/[^\p{L}\d]+/gu,' ').trim()}
export function checkPages(p:Project,deck:Deck) {
  const text=normalize([deck.brand,...deck.pages.flatMap(x=>[x.title,x.label,x.body,...x.points])].join(' '))
  protectOutput(p,JSON.stringify(deck),false)
  protectOutput(p,text,true)
  protectGuides(p,text,true)
  const restrictedGuides=(p.media?.assets??[]).filter(a=>a.role==='identity'&&a.text).map(a=>({text:a.text!,publish:false}))
  for(const source of [...p.brief.sources,...restrictedGuides]) {
    if (source.publish)continue
    for (const line of source.text.split(/\r?\n/)) {
      const chunk=normalize(line)
      if(chunk.length>=18 && text.includes(chunk))throw Error('A peça repete texto de uma fonte sem autorização de publicação. Revise o texto antes de prosseguir.')
    }
  }
  if(p.sample&&!hasEdition(p)) {
    for(const page of deck.pages) {
      const words=normalize([page.label,page.title,page.body,...page.points].join(' '))
      if(/\b(dois|2) dias\b/.test(words)&&(!/\b(respon|respost|retorn|inform|confirm)/.test(words)||!/\buteis\b/.test(words)||!/\b(complet|todas as informa|todos os dados)/.test(words)||/\b(entreg\w*|cheg\w*|receb\w* a (sua )?(peca|amostra)) (em |ate |em ate )?(dois|2) dias/.test(words)))
        throw Error('Na ficha, o prazo é para responder em até dois dias úteis com os dados completos. Confira as condições na mesma página e desvincule a entrega.')
    }
  }
}
// A revisão só aponta para posições da última versão. Identidade, fontes,
// permissões e fotos continuam sob controle local. Uma página nova nasce sem prova vinculada.
export function realign(p:Project,deck:Deck,origins:number[]){
  assert(p.study&&p.deck&&p.art)
  const trace=traceStudy(p,p.study)
  const original=storyFor(p,trace)
  assert(original.length===p.deck.pages.length,'Confira a correspondência entre o roteiro e a versão atual.')
  let largest=Math.max(p.sample?demoFor(p).deck.pages.length:0,p.lastPageId??0,...original.map(row=>Number(row.id.slice(1))))
  const narrative=deck.pages.map((page,i)=>{
    const from=original[origins[i]-1]
    const id=from?.id??'p'+String(++largest).padStart(2,'0')
    return {id,claimIds:from?.claimIds??[],...(from?.visual&&{visual:from.visual}),title:page.title,argument:page.body,
      goal:from?.goal??page.label,transition:deck.pages[i+1]?.title??from?.transition??page.title}
  })
  const result=alignStory(p,original,narrative,trace)
  const {study,media,omittedClaims}=result
  if(media){
    // Só as mesmas fotos, sobre as mesmas páginas, podem conservar uma exceção.
    const before=brandConflicts(p.media,p.art).filter(c=>p.media?.exceptions?.includes(c.key))
    const allowed=brandConflicts(media,p.art).filter(c=>before.some(prev=>
      prev.key===c.key||prev.label==='Fotografia'&&c.label===prev.label&&prev.key.split(':').slice(0,3).join(':')===c.key.split(':').slice(0,3).join(':')))
    media.exceptions=assertBrand(media,p.art,allowed.map(c=>c.key))
    p.media=media
  }
  p.lastPageId=largest
  p.study=study
  p.narrative=narrative
  if(omittedClaims.length)p.omittedClaims=omittedClaims
  else delete p.omittedClaims
  traceStudy(p,study)
  p.storyRevision=p.rev+1
  delete p.reusable
}
function updateStory(p:Project,deck:Deck){
 if(!p.narrative||!p.study||!p.deck)return
 assert(p.narrative.length===deck.pages.length,'Confira a sequência antes de editar.')
 for(const [i,row] of p.narrative.entries()){
   const page=deck.pages[i],old=p.deck.pages[i]
   if(old.title!==page.title){
     row.title=page.title
     p.study.story[i].title=page.title
     if(i>0&&p.narrative[i-1].transition===old.title)p.narrative[i-1].transition=page.title
   }
   if(old.body!==page.body)row.argument=page.body
 }
 p.storyRevision=p.rev+1
 delete p.reusable
}
function changedEdition(p:Project,deck:Deck,origins?:number[]){
 const next=structuredClone(p)
 if(origins)realign(next,deck,origins)
 else updateStory(next,deck)
 next.deck=deck
 assertUnlocked(p,next)
 return next
}
async function stageDeck(p:Project,deck:Deck,reason='creation',report?:ReportPhase) {
  const previous=await db.load(p.id)
  if(previous.deck)assertUnlocked(previous,{...p,deck})
  if(previous.deck&&p.edition===previous.edition&&!await hasVersion(previous))
    await saveVersion(previous,'legacy')
  checkPages(p,deck)
  const html=renderDeck(deck,p.art!,p.brief.language,await productionMedia({...p,deck}))
  p.edition++
  p.deck=deck
  p.step='review'
  delete p.checks
  delete p.proof
  delete p.reader
  if(reason==='creation')p.rounds={limit:p.rounds?.limit??2,used:0}
  const dir='06-production/'+db.edition(p)+'/'
  report?.('saving')
  await db.write(p.id,dir+'deck.json',deck)
  await db.write(p.id,dir+'preview.html',html)
  if(p.media)await db.write(p.id,dir+'materiais.json',p.media)
  await saveVersion(p,reason)
  await db.write(p.id,dir+'revisao.md',['# Revisão do conteúdo',deck.critique,deck.changes,'Revisão visual humana necessária. A IA recebeu apenas texto.'].join('\n\n'))
}
const locks=new Set<string>()
export async function action(p:Project,body:Fields,signal?:AbortSignal,desk=new Connections(),report?:ReportPhase) {
  const op=body.op
  assert(p.rev===body.rev,'O projeto foi atualizado em outra janela. Reabra para carregar as mudanças.')
  if(op==='validateQueries'){
    assert(p.step==='study')
    assert(Array.isArray(body.queries)&&body.queries.length<=8,'Use até oito buscas públicas.')
    for(const q of body.queries)protectQuery(p.brief,string(q,300))
    return {ok:true}
  }
  if(op==='trace'){
    assert(p.study)
    return traceStudy(p,p.study)
  }
  if(op==='plan'){
    assert(p.step==='study')
    return planFor(p.brief)
  }
  if(op==='extract'){
    assert(p.step==='sources')
    assert(typeof body.data==='string'&&body.data.length<=13333336&&/^[A-Za-z0-9+/]+=*$/.test(body.data),'Confira o arquivo selecionado.')
    return await extractDocument(string(body.name,128),Buffer.from(body.data,'base64'))
  }
  if(op==='budget')return budget(p)
  if(op==='asset'){
    const a=asset(p,body.asset)
    if(a.role==='font')return {url:'data:font/woff2;base64,'+(await db.assetBytes(p.id,a.id,'original')).toString('base64')}
    if(!a.mime.startsWith('image/'))throw Error('Este arquivo não é uma imagem.')
    return {url:'data:image/webp;base64,'+(await db.assetBytes(p.id,a.id,body.large?'view':'thumb')).toString('base64')}
  }
  if(op==='imagePrompt'){
    assert(p.step==='art'||p.step==='review')
    const slot=validateSlot(p,body.slot,false)
    const instruction=imagePrompt(slot)
    protectGuides(p,instruction)
    protectOutput(p,instruction,false)
    return {instruction,key:imageKey(p,slot)}
  }
  if(op==='revisionPrompt'){
    const job=revisionJob(p,inputFor(p))
    protectGuides(p,job.prompt)
    return {key:job.key,prompt:job.prompt,...await previewUse(p,job)}
  }
  if(op==='refinePrompt'){
    const job=prepareRefinement(p,body)
    return {key:job.key,prompt:job.prompt,...await previewUse(p,job)}
  }
  if(op==='prompt'){
    const job=generateTask(p)
    return {prompt:job.prompt,key:job.key,demo:exampleOK(p),...await previewUse(p,job)}
  }
  if(op==='parse')return {result:parse(p,string(body.text,100000))}
  if(op==='readerText'){
    assert(p.step==='review'&&p.deck&&body.confirm===true,'Autorize a preparação do texto para outra leitura.')
    checkPages(p,p.deck)
    const visible={brand:p.deck.brand,pages:p.deck.pages.map(({title,body,label,points})=>({label,title,body,points}))}
    protectGuides(p,JSON.stringify(visible))
    assert(!reportFor(p).issues.some(x=>x.code==='private'),'Confira os dados restritos antes de compartilhar o texto.')
    return {visible}
  }
  if(op==='preview'||op==='compare'){
    assert(p.deck&&p.art)
    const target=await selectedVersion(p,p.step==='delivery'?p.exported:body.edition,op==='compare')
    assert(target.deck&&target.art)
    const deck=body.deck?parseDeck(JSON.stringify(body.deck)):target.deck
    const active={...target,deck}
    const media=await productionMedia(active)
    const html=renderDeck(deck,target.art,target.brief.language,{...media,links:p.step==='delivery'?p.proof?.links:undefined})
    return {html,report:reportFor(active),history:op==='preview'&&p.step==='review'?await versions(p):[],
       display:{edition:target.edition,format:target.format??'vertical',brand:deck.brand,pages:deck.pages,critique:deck.critique,changes:deck.changes,refinement:target.refinement,
         ids:target.narrative?.map(row=>row.id),photos:target.media?.photos.map(x=>[x.page,x.candidate||x.source]),art:target.art,
         logo:target.media?.logo,font:target.media?.font}}
  }
  if(locks.has(p.id))throw Error('Uma operação já está em andamento. Aguarde ou cancele.')
  locks.add(p.id)
  try {
    // Recheck after asynchronous request handling, before writing anything.
    assert((await db.load(p.id)).rev===p.rev,'Outra janela atualizou este projeto. Reabra para continuar.')
    if(op==='setBudget')return await setBudget(p,body)
    if(op==='refine'){
      const job=prepareRefinement(p,body)
      assert(job.key===body.key,'O pedido mudou. Confira a instrução atual.')
      assert(isChoice(body.route),'Selecione uma conexão ou use o chat.')
      const raw=body.route==='manual'?string(body.text,100000):await desk.generate(p,body,job,signal,report)
      signal?.throwIfAborted()
      report?.('checking')
      assert((await db.load(p.id)).rev===p.rev,'O projeto mudou. Reabra antes de refinar.')
      let proposal
      try{proposal=job.parse(raw)}
      catch(err){
        if(body.route!=='manual')return {repair:raw.slice(0,100000),message:(err as Error).message}
        throw err
      }
      await db.write(p.id,'internal/handoff/ajuste-'+p.step+'-'+job.key.slice(0,20)+'.md',job.prompt)
      return {proposal}
    }
    if(op==='guard'){
      assert(p.step==='review'&&p.deck&&!p.proposed)
      changeGuard(p,body)
    }else if(op==='rounds'){
      assert(p.step==='review'&&!p.proposed&&[0,1,2].includes(body.limit as number))
      p.rounds={...p.rounds,limit:body.limit as number,used:p.rounds?.used??0}
    }else if(op==='readBack'){
      assert(p.step==='review'&&p.deck)
      const offer=string(body.offer,800).trim(),action=string(body.action,800).trim(),doubt=string(body.doubt,800).trim()
      assert(offer&&action,'Registre o que entendeu e qual seria o próximo passo.')
      p.reader={edition:p.edition,offer,action,doubt}
      await db.write(p.id,'06-production/'+db.edition(p)+'/leitura.json',p.reader)
    }else if(op==='verifyLink'){
      assert(p.step==='review'&&p.deck&&body.confirm===true)
      const target=await selectedVersion(p,body.edition)
      const url=string(body.url,2048)
      assert(reportFor(target).links.includes(url),'Autorize um link presente nesta versão.')
      report?.('link')
      const {ok}=await checkLink(url,signal)
      signal?.throwIfAborted()
      p.linkResults={...p.linkResults,[url]:{ok,at:new Date().toISOString(),edition:target.edition}}
      delete p.proof
    }else if(op==='format'||op==='restore'||op==='editPage'){
      assert(p.step==='review'&&p.deck&&p.art)
      assert(!hasNotes(p.notes)&&!p.proposed,'Aplique ou descarte as orientações pendentes antes de continuar.')
      let next:Project=structuredClone(p)
      if(op==='format'){
        assert(body.format==='horizontal'||body.format==='vertical')
        assert((p.format??'vertical')!==body.format)
        next.format=body.format
      }else if(op==='restore'){
        assert(Number.isSafeInteger(body.edition)&&body.edition!==p.edition)
        assert(body.pageId===undefined||typeof body.pageId==='string')
        next=await restoreVersion(p,body.edition as number,body.pageId as string|undefined)
        next.linkResults=p.linkResults
        assert(next.deck&&next.art)
        checkPages(next,next.deck)
        if(next.study)traceStudy(next,next.study)
        if(next.media)next.media.exceptions=assertBrand(next.media,next.art,next.media.exceptions)
      }else{
        if(!p.narrative&&p.study&&p.deck.pages.length===p.study.story.length){
          p.narrative=storyFor(p,traceStudy(p,p.study),p.deck)
          p.storyRevision=p.rev+1
          next.narrative=p.narrative
        }
        const index=p.narrative?.findIndex(row=>row.id===body.pageId)??-1
        assert(index>=0,'Confira a página escolhida.')
        const current=p.deck.pages[index]
        const fields=obj(body.content)
        const deck=structuredClone(p.deck)
        assert(Object.keys(fields).every(k=>['label','title','body','points'].includes(k))&&
          Array.isArray(fields.points)&&fields.points.length===current.points.length,'Preserve os itens da página.')
        deck.pages[index]={...current,...fields}
        const validated=parseDeck(JSON.stringify(deck))
        assert(!isDeepStrictEqual(current,validated.pages[index]),'O texto foi preservado.')
        // O leitor valida o conjunto, mas só a página editada recebe texto normalizado.
        deck.pages[index]=validated.pages[index]
        next=changedEdition(p,deck)
      }
      assertUnlocked(p,next)
      await stageDeck(next,next.deck!,op==='restore'?(body.pageId?'restorePage':'restore'):op)
      if(next.study&&next.narrative&&op!=='format'){
        await db.studyFiles(next)
        await db.artFiles(next,designFor(next))
      }
      return {project:await db.save(next)}
    }else if(op==='research'){
      assert(p.step==='study'||p.step==='strategy'&&body.kind==='reopen')
      const r=p.research||blankResearch()
      if(body.kind==='collect'){
        const prev=body.include===undefined?r:chooseSources(r,{...body,mode:'review'})
        report?.('research')
        p.research=await collect(p.brief,prev,body,signal||new AbortController().signal)
        signal?.throwIfAborted()
        assert((await db.load(p.id)).rev===p.rev,'O projeto mudou. Reabra a pesquisa.')
      }else if(body.kind==='select'){
        p.research=chooseSources(r,body)
      }else if(body.kind==='remove'){
        const index=r.sources.findIndex(s=>s.id===body.source)
        assert(index>=0,'Esta fonte já saiu da pesquisa.')
        r.sources.splice(index,1)
        p.research=chooseSources(r,{...body,mode:'review'})
      }else if(body.kind==='reopen'){
        if(p.step==='strategy'){
          p.step='study'
          resetStudy(p)
        }
        if(body.source!==undefined){
          const original=r.sources.find(x=>x.id===body.source)
          assert(original)
          r.sources=r.sources.filter(x=>x.url!==original.url)
        }
        delete p.checkedClaims
        r.mode='review';delete r.approvedAt;p.research=r
      }else throw Error('Escolha uma ação de pesquisa.')
      if(p.research.mode!=='review')generateTask(p)
      report?.('saving')
      await db.researchFiles(p)
    }else if(op==='prefer'){
      assert(isChoice(body.provider))
      p.preferred=body.provider
      p.chat=family(body.provider,isChat(body.chat)?body.chat:p.chat)
    }else if(op==='notes'){
      assert(p.step==='review'&&p.deck)
      const notes=readNotes(p.deck,body.notes)
      if(!isDeepStrictEqual(notes,p.notes))delete p.proposed
      p.notes=notes
    } else if(op==='propose'){
      assert(p.step==='review'&&p.deck&&p.notes)
      protectGuides(p,revisionJob(p,inputFor(p)).prompt)
      const automatic=body.route!=='manual'
      const rounds=p.rounds??{limit:2,used:0}
      if(automatic)assert(!rounds.stop&&rounds.used<rounds.limit,'As correções automáticas foram pausadas. Revise o texto localmente ou use o chat.')
      const failure=await propose(p,inputFor(p),body,(original,deck,origins)=>{
        const candidate=changedEdition(original,deck,origins)
        checkPages(candidate,deck)
      },signal,desk,report)
      if(automatic){
        p.rounds={...rounds,used:rounds.used+1}
        if(failure||!p.proposed){
          p.rounds.stop='repair'
          report?.('saving')
          return {message:failure?.message??'Confira a resposta da revisão.',repair:failure?.repair??'',project:await db.save(p)}
        }
        const problems=reportFor(p).issues.filter(x=>x.severity==='critical')
        const remaining=reportFor({...p,deck:p.proposed.deck}).issues.filter(x=>x.severity==='critical')
        if((p.deck.brand===p.proposed.deck.brand&&isDeepStrictEqual(p.deck.pages,p.proposed.deck.pages))||
           remaining.some(x=>!problems.some(a=>a.code===x.code&&a.page===x.page))||remaining.length&&remaining.length>=problems.length)
          p.rounds.stop='check'
      }
      if(failure)return failure
      if(isChoice(body.route)){
        p.preferred=body.route
        p.chat=family(body.route,isChat(body.chat)?body.chat:p.chat)
      }
    } else if(op==='apply'){
      assert(p.step==='review'&&p.deck&&p.notes&&p.proposed)
      const {origins,via}=p.proposed
      const deck=structuredClone(p.proposed.deck)
      if(body.keep!==undefined){
        assert(!origins&&Array.isArray(body.keep)&&body.keep.every(n=>Number.isInteger(n)&&n>=0&&n<deck.pages.length))
        const keep=new Set(body.keep)
        assert(keep.size===body.keep.length)
        const fields=body.fields
        if(fields!==undefined){
          const choices=new Set(deck.pages.flatMap((x,i)=>keep.has(i)?['label','title','body',...x.points.map((_,j)=>'point'+j)].map(k=>i+'/'+k):[]))
          assert(Array.isArray(fields)&&new Set(fields).size===fields.length&&fields.every(k=>choices.has(k)))
        }
        deck.pages=deck.pages.map((x,i)=>{
          const old=p.deck!.pages[i]
          if(!keep.has(i))return old
          if(!Array.isArray(fields))return x
          const selected=(key:string)=>fields.includes(i+'/'+key)
          return {...old,label:selected('label')?x.label:old.label,title:selected('title')?x.title:old.title,
            body:selected('body')?x.body:old.body,points:x.points.map((v,j)=>selected('point'+j)?v:old.points[j])}
        })
        if(body.brand!==true)deck.brand=p.deck.brand
      }else assert(body.fields===undefined)
      assert(!isDeepStrictEqual(deck.pages,p.deck.pages)||deck.brand!==p.deck.brand,'Selecione uma alteração para aprovar.')
      const history={notes:p.notes,via,previous:db.edition(p),origins,keep:body.keep,brand:body.brand,fields:body.fields}
      if(origins)realign(p,deck,origins)
      else updateStory(p,deck)
      await stageDeck(p,deck,'revision')
      if(p.narrative){
        await db.studyFiles(p)
        await db.artFiles(p,designFor(p))
      }
      await db.write(p.id,'06-production/'+db.edition(p)+'/orientacoes.json',history)
      delete p.notes;delete p.proposed
    } else if(op==='discard'){
      assert(p.step==='review')
      delete p.proposed
      if(body.clear===true)delete p.notes
    } else if(op==='upload'||op==='generateImage'){
      assert(p.step==='art'||p.step==='review')
      if(op==='generateImage'){
        const slot=validateSlot(p,body.slot,false)
        assert(body.requestKey===imageKey(p,slot),'A referência ou o projeto mudou. Prepare o pedido novamente.')
        protectGuides(p,imagePrompt(slot))
        protectOutput(p,imagePrompt(slot),false)
      }
      const uploaded=op==='upload'?await importAsset(p,body):await generateVariant(p,body,signal,()=>reserve(p),report)
      assert((await db.load(p.id)).rev===p.rev,'O projeto mudou em outra janela. Reabra antes de continuar.')
      return {project:await db.save(p),uploaded}
    } else if(op==='media'){
      assert(p.step==='art'||p.step==='review')
      const chosen=validateMedia(p,body.media)
      if(!isDeepStrictEqual(chosen,p.media)){
        if(p.step==='review')chosen.exceptions=assertBrand(chosen,p.art!,chosen.exceptions)
        const artworkChanged=(p.media?.logo??'')!==chosen.logo||(p.media?.font??'')!==(chosen.font??'')||!isDeepStrictEqual(p.media?.photos??[],chosen.photos)
        p.media=chosen
        delete p.proposed
        if(artworkChanged&&p.step==='review'&&p.deck)await stageDeck(p,p.deck,'media')
        if(p.step==='review'){
          p.artRevision=p.rev+1
          await db.artFiles(p,designFor(p))
        }else await db.write(p.id,'05-art/ativos.json',{media:p.media,motif:p.art?.motif??p.study?.art.motif,status:'draft'})
      }
    } else if(op==='sampleLanguage'){
      assert(p.sample&&p.step==='sources'&&!p.study&&!p.research&&exampleOK(p),'O exemplo mudou. Crie outro exemplo para preservar suas alterações.')
      const locale=localeOf(body.language)
      assert(locale,'Escolha um idioma disponível.')
      p.brief=demoFor(p,locale).brief
      p.questionLocale=locale
    } else if(op==='brief'){
      assert(p.step==='brief'||p.step==='sources')
      const b=briefOf(body.brief)
      if(p.sample&&b.sources.some(s=>s.name==='nota-comercial.md'&&(s.share||s.publish)))
        throw Error('A nota antiga da demonstração é exclusiva da revisão local.')
      if(!isDeepStrictEqual(b,p.brief)&&p.research){
        delete p.research
        await db.researchFiles(p)
      }
      p.brief=b
      if(body.questionLocale!==undefined){
        const code=localeOf(body.questionLocale)
        assert(code,'Escolha um idioma disponível.')
        p.questionLocale=code
      }
      if(typeof body.question==='number'&&Number.isInteger(body.question)&&body.question>=0&&body.question<=7) p.question=body.question
      if(body.to==='sources'||body.to==='brief')p.step=body.to
      if(body.to==='study'){
        assert(b.name.trim()&&b.language.trim()&&b.answers.some(a=>a.trim()),'Informe o nome, o idioma e ao menos uma resposta para preparar o estudo.')
        if(!p.sample&&!p.research)p.research=blankResearch()
        await db.briefFiles(p)
        p.step='study'
      }
    } else if(op==='audience'){
      assert(p.step==='strategy')
      resetStudy(p)
      delete p.research
      p.question=2;p.step='brief'
      await db.researchFiles(p)
    } else if(op==='back'){
      if(p.step==='study'){
        p.step='sources'
        if(p.research){p.research.mode='review';delete p.research.approvedAt}
      }
      else if(p.step==='strategy'){p.step='study';resetStudy(p)}
      else if(p.step==='art'){
        if(body.art)p.artDraft=readArtDraft(body)
        p.step='strategy'
      }
      else if(p.step==='deck')p.step='art'
      else if(p.step==='review'){
        assert(!Object.values(p.locks??{}).some(fields=>fields.length),'Desbloqueie as áreas protegidas antes de refazer a criação ou a arte.')
        if(body.to==='art')assert(!hasNotes(p.notes)&&!p.proposed,'Conclua os pedidos de texto antes de alterar a arte.')
        // Projetos da etapa 3 podem ter texto revisado, mas ainda não têm IDs.
        // Não deduza novos vínculos se o número de páginas já tiver mudado.
        if(!p.storyRevision&&p.study&&p.deck&&p.study.story.length===p.deck.pages.length){
          const current=p.deck.pages
          p.narrative=storyFor(p,traceStudy(p,p.study)).map((row,i)=>({
            ...row,title:current[i].title,argument:current[i].body,
            transition:current[i+1]?.title||row.transition,
          }))
          p.study.story=p.narrative.map(({title,goal})=>({title,goal}))
          p.storyRevision=p.rev+1
          await db.studyFiles(p)
        }
        if(body.to==='art')assert(p.storyRevision,'Confira a quantidade de páginas e o roteiro antes de trocar a arte.')
        if(p.deck&&p.storyRevision)p.reusable={deck:p.deck,via:p.deckVia,storyRevision:p.storyRevision}
        p.step=body.to==='art'?'art':'deck';delete p.deck;delete p.deckVia;delete p.notes;delete p.proposed
      }
      else if(p.step==='delivery')p.step='review'
      else throw Error('Use os controles do briefing para voltar.')
      if(!p.study&&(p.research||p.step==='study')){delete p.checkedClaims;await db.researchFiles(p)}
    } else if(op==='recompose'){
      assert(p.step==='deck'&&p.art&&p.reusable&&p.reusable.storyRevision===p.storyRevision)
      p.deckVia=p.reusable.via
      await stageDeck(p,p.reusable.deck,'art')
      delete p.reusable
    } else if(op==='accept'){
      assert(p.step==='study'||p.step==='deck')
      const phase=p.step
      const {prompt,schema,key}=generateTask(p)
      assert(key===body.key,'Confira a prévia atual antes de enviar.')
      const route=body.route as Route
      assert(route==='demo'||isChoice(route))
      if(route==='demo')assert(exampleOK(p),'O exemplo mudou. Escolha o chat ou uma conexão automática.')
      if(route==='codex')assert(body.confirm===true,'Confira a prévia e autorize o envio ao Codex.')
      const automatic=isAutomatic(route)
      const raw=automatic?await desk.generate(p,body,{prompt,schema},signal,report):
        route==='demo'?JSON.stringify(phase==='study'?demoFor(p).study:demoPages(p.narrative,p.brief.language,p.sampleEdition)):string(body.text,100000)
      signal?.throwIfAborted()
      report?.('checking')
      assert((await db.load(p.id)).rev===p.rev,'O projeto foi alterado durante o estudo. Reabra para continuar.')
      let result
      try {result=parse(p,raw,route==='demo')}
      catch(e) {
        if(automatic)return {repair:raw.slice(0,100000),message:(e as Error).message}
        throw e
      }
      await db.write(p.id,'internal/handoff/'+phase+'-'+p.rev+'.md',prompt)
      p.route=route
      if(route!=='demo')p.preferred=route
      if(route!=='demo')p.chat=family(route,isChat(body.chat)?body.chat:p.chat)
      if(phase==='study'&&'audience' in result) {
        delete p.checkedClaims
        p.study=result
        delete p.omittedClaims
        p.narrative=storyFor(p,traceStudy(p,result),route==='demo'?demoFor(p).deck:undefined)
        if(p.media){p.media.photos=[];p.media.share=[];p.media.brandRules=''}
        p.studyVia=route
        p.step='strategy'
        delete p.art
        delete p.refinement
        report?.('saving')
        await db.studyFiles(p)
      } else if('pages' in result){
        delete p.reusable
        p.deckVia=route
        report?.('rendering')
        await stageDeck(p,result,'creation',report)
      } else throw Error('Resposta incompatível com a etapa.')
    } else if(op==='strategy'){
      assert(p.step==='strategy'&&p.study)
      const result=ordered(p,body)
      if(!p.storyRevision||!isDeepStrictEqual(p.narrative,result.narrative)){
        p.storyRevision=p.rev+1
        delete p.reusable
        delete p.artRevision
      }
      p.study=result.study
      p.narrative=result.narrative
      if(result.omittedClaims.length)p.omittedClaims=result.omittedClaims
      else delete p.omittedClaims
      if(result.media)p.media=result.media
      if(p.research){
        const reviewed=body.reviewed
        p.checkedClaims=traceStudy(p,p.study).filter(c=>Array.isArray(reviewed)&&reviewed.includes(c.id)).map(c=>c.id)
        protectOutput(p,JSON.stringify(p.study.story),false)
        protectOutput(p,JSON.stringify(p.study.story.map(x=>x.title)),true)
      }
      await db.studyFiles(p)
      p.step='art'
    } else if(op==='art'){
      assert(p.step==='art'&&p.study)
      const draft=readArtDraft(body)
      p.art=draft.art
      p.refinement=draft.refinement
      protectOutput(p,JSON.stringify([p.art,p.refinement]),false)
      validatePalette(p.art)
      if(p.media)p.media.exceptions=assertBrand(p.media,p.art,draft.exceptions)
      p.artRevision=p.rev+1
      if(!p.storyRevision){
        p.narrative=storyFor(p,traceStudy(p,p.study),p.studyVia==='demo'?demoFor(p).deck:undefined)
        p.storyRevision=p.rev
        await db.studyFiles(p)
      }
      delete p.artDraft
      p.step='deck'
      generateTask(p)
      await db.artFiles(p,designFor(p))
    } else if(op==='edit'){
      assert(p.step==='review'&&p.deck)
      const deck=parseDeck(JSON.stringify(body.deck))
      assert(deck.pages.length===p.deck.pages.length&&deck.pages.every((x,i)=>x.kind===p.deck!.pages[i].kind),'Use a orientação geral para alterar a estrutura.')
      if(!isDeepStrictEqual(deck,p.deck)){updateStory(p,deck);await stageDeck(p,deck,'editPage');delete p.notes;delete p.proposed}
    } else if(op==='export'||op==='proof'){
      assert(p.step==='review'&&p.deck&&p.art&&(op==='proof'||body.confirm===true))
      assert(!hasNotes(p.notes)&&!p.proposed,'Aplique ou descarte as orientações pendentes antes de liberar o PDF.')
      const target=await selectedVersion(p,body.edition)
      checkPages(target,target.deck!)
      await inspectAndRelease(p,target,body,await productionMedia(target),signal,report)
    } else throw Error('Ação desconhecida.')
    if(op==='propose'||op==='verifyLink')report?.('saving')
    return {project:await db.save(p)}
  } finally {locks.delete(p.id)}
}
