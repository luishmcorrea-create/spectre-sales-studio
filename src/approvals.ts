import {createHash} from 'node:crypto'
import type {Project,StoryPage,TaskInput,Deck} from './types.ts'
import {samplesById,editionOf} from './samples.ts'
import {traceStudy,protectOutput} from './evidence.ts'
import {storyFor,orderStory} from './narrative.ts'
import {designTokens,pagePlan,validatePalette} from './design.ts'
import {parseStudy,parseArt,refinementTask,readRefinement} from './tasks.ts'
import {visualBrief} from './media.ts'

type Fields=Record<string,unknown>
const digest=(d:unknown)=>createHash('sha256').update(JSON.stringify(d)).digest('hex')
export function designFor(p:Project) {
  const plan=pagePlan(p.study!,p.art!,p.media,p.narrative)
  return {storyRevision:p.storyRevision,artRevision:p.artRevision,tokens:designTokens(p.art!,p.media,p.brief.language),...plan,
    pages:plan.pages.map((item,i)=>({...item,id:p.narrative?.[i].id??'p'+String(item.page).padStart(2,'0')}))}
}

// Files stay in the private manifest. Check also for manual excerpts pasted into new fields.
export function protectGuides(p:Project,text:string,publishing=false) {
  if(!p.media?.assets.length)return
  const sources=p.media.assets.map(a=>({
    name:a.name,share:false,publish:false,
    text:a.role==='identity'&&(publishing||!p.media!.share.includes(a.id))
      ?(a.text??'').replace(/#[\da-f]{6}\b/gi,''):''}))
  // A name may also belong to a permitted briefing excerpt. That does not
  // release any text from the private guide with the same filename.
  const visible=p.brief.sources.filter(s=>publishing?s.publish:s.share)
  protectOutput({brief:{...p.brief,sources:[...visible,...sources]}},text,publishing)
}

export function ordered(p:Project,body:Fields) {
  if(!p.study)throw Error('Falta o estudo.')
  const trace=traceStudy(p,p.study)
  // Older clients send only title and goal. A full change of order requires IDs.
  let script=body.narrative
  if(script===undefined){
    const initial=storyFor(p,trace)
    const pages=parseStudy(JSON.stringify({...p.study,story:body.story})).story
    if(pages.length!==initial.length)throw Error('Abra o roteiro atualizado para alterar a quantidade de páginas.')
    script=initial.map((x,i)=>({...x,title:pages[i].title,goal:pages[i].goal}))
  }
  const result=orderStory(p,script,trace)
  const next={...p,...result}
  traceStudy(next,result.study)
  protectOutput(next,JSON.stringify(result.narrative),false)
  protectOutput(next,JSON.stringify(result.narrative.map(x=>[x.title,x.argument])),true)
  protectGuides(p,JSON.stringify(result.narrative))
  return result
}

export function demoPages(story?:StoryPage[],language='pt-BR',edition?:Project['sampleEdition']):Deck {
  const {deck:exampleDeck}=samplesById[editionOf(edition)](language)
  if(!story)return exampleDeck
  return {...exampleDeck,pages:story.map(item=>{
    const page=exampleDeck.pages[Number(item.id.slice(1))-1]
    if(!page)throw Error('A página não pertence ao exemplo.')
    return {...page,id:item.id,title:item.title,body:item.argument}
  })}
}

export function readArtDraft(body:Fields) {
  if(typeof body.refinement!=='string'||body.refinement.length>2000||/[\x00-\x08\x0b\x0c\x0e-\x1f]/.test(body.refinement))
    throw Error('Use até 2.000 caracteres para a orientação visual.')
  const exceptions=body.exceptions??[]
  // Um aviso de fotos pode mencionar todas as posições e seus IDs.
  if(!Array.isArray(exceptions)||exceptions.length>36*24||exceptions.some(v=>typeof v!=='string')||
    exceptions.join('').length>100_000)
    throw Error('Confira as exceções de marca.')
  return {art:parseArt(body.art),refinement:body.refinement,exceptions:exceptions as string[]}
}

export function prepareRefinement(p:Project,body:Fields) {
  if(!p.study||!['strategy','art'].includes(p.step))throw Error('Volte ao roteiro ou à direção de arte.')
  if(typeof body.instruction!=='string'||!body.instruction.trim()||body.instruction.length>2000)
    throw Error('Descreva o ajuste em até 2.000 caracteres.')
  const visual=p.step==='art'
  const input:TaskInput={brief:p.brief,questionLocale:p.questionLocale,research:p.research,study:p.study,narrative:p.narrative}
  if(visual){
    const {art,refinement}=readArtDraft(body)
    Object.assign(input,{art,refinement,visualBrief:visualBrief({...p,art})})
  }else{
    const {study,narrative}=ordered(p,body)
    Object.assign(input,{study,narrative})
  }
  const pageId=body.pageId
  if(pageId!==undefined&&(visual||typeof pageId!=='string'||!input.narrative?.some(x=>x.id===pageId)))
    throw Error('Escolha uma página do roteiro atual.')
  const revision=digest([p.id,p.rev,p.step,input.narrative,input.art,input.refinement,pageId,body.instruction]).slice(0,20)
  const job=refinementTask(input,revision,body.instruction,pageId)
  protectGuides(p,job.prompt)
  return {...job,key:digest([revision,job.prompt]),parse(raw:string) {
    const result=readRefinement(raw,revision,visual)
    protectOutput(p,JSON.stringify(result),false)
    protectGuides(p,JSON.stringify(result))
    if(visual){
      const art=parseArt(result.art)
      validatePalette(art)
      return {art,why:result.why}
    }
    const targets=input.narrative!.filter(x=>!pageId||pageId===x.id)
    if(result.pages?.length!==targets.length||targets.some((x,i)=>result.pages![i].id!==x.id))
      throw Error('Mantenha os IDs e a ordem das páginas pedidas.')
    const narrative=input.narrative!.map(before=>{
      const patch=result.pages!.find(x=>before.id===x.id)
      return patch?{...before,...patch}:before
    })
    return {narrative:ordered(p,{narrative}).narrative,why:result.why}
  }}
}
