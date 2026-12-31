import {createHash} from 'node:crypto'
import type {Brief, Study, Source, TaskInput, EvidenceSource, Research, Finding} from './types.ts'

// Stable across ordering and re-opening. The cleartext of a private source
// never contributes to a public identifier or a generated search term.
const hash=(s:string)=>createHash('sha256').update(s).digest('hex').slice(0,12)
const norm=(s:string)=>s.normalize('NFKD').replace(/\p{M}/gu,'').toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim()
export function sourceId(s:Source){
 return 'D'+hash(s.id||JSON.stringify([s.name,s.locator,s.text]))
}
export function webId(s:Pick<EvidenceSource,'url'|'locator'|'excerpt'>){
 return 'W'+hash(JSON.stringify([s.url,s.locator,s.excerpt]))
}
export const selected=(state?:Research)=>state?.mode==='ready'?state.sources.filter(x=>x.selected&&x.kind!=='metadata'):[]
export const evidenceMap=(input:TaskInput)=>{
 const refs=new Map<string,{text:string,title:string,locator:string,url?:string,publish:boolean}>()
 input.brief.answers.forEach((a,i)=>{if(a.trim())refs.set('R'+(i+1),{title:'Resposta '+(i+1),text:a,locator:'Briefing',publish:true})})
 for(const s of input.brief.sources)if(s.share)refs.set(sourceId(s),{title:s.name,text:s.text,locator:s.locator||'Texto informado',url:s.url,publish:s.publish})
 for(const s of selected(input.research))refs.set(s.id,{title:s.title,text:s.excerpt,locator:s.locator,url:s.url,publish:s.publish})
 return refs
}
export const kindTitle:Record<Finding['kind'],string>={
 statement:'Declaração',document:'Documento',external:'Observação externa',calculation:'Cálculo',
 hypothesis:'Hipótese',recommendation:'Recomendação'
}
export function traceStudy(input:TaskInput,s:Study){
 const refs=evidenceMap(input),web=selected(input.research)
 if(!input.research)return []
 if(!s.analysis||!s.analysis.findings.length||new Set(s.analysis.comparison.map(c=>norm(c.criterion))).size<2)
  throw Error('Complete analysis com evidências rastreáveis e pelo menos dois critérios de comparação.')
 if(web.length&&s.analysis.findings.length<3)throw Error('Inclua pelo menos três achados no estudo com pesquisa web.')
 const records=s.analysis.findings.map(f=>{
  const source=refs.get(f.source)
  if(!source)throw Error('A análise cita uma fonte ausente ou sem autorização. Use os identificadores da prévia.')
  const quote=norm(f.quote)
  if(!quote||quote.length<Math.min(8,norm(source.text).length)||!norm(source.text).includes(quote))
   throw Error('O trecho citado em '+f.source+' não foi localizado. Use uma passagem literal da fonte, sem traduzir a citação.')
  if(f.kind==='external'&&!f.source.startsWith('W'))throw Error('Use apenas referências W para uma observação externa.')
  if(f.kind==='document'&&!f.source.startsWith('D'))throw Error('Use apenas referências D para um documento fornecido.')
  if(f.kind==='statement'&&!f.source.startsWith('R'))throw Error('Use apenas referências R para uma resposta.')
  const id='C'+hash(f.source+'\n'+f.claim)
  // Só o autor pode retirar uma página de um estudo já aceito. Uma resposta
  // nova da IA continua obrigada a associar cada achado à sequência.
  const removed=input.omittedClaims?.find(x=>x.id===id)?.removedPageIds
  const detached=input.study===s && input.narrative?.length===s.story.length && removed?.length &&
    removed.every(page=>/^p(?:0[2-9]|[1-9]\d+)$/.test(page)&&Number(page.slice(1))<Number(input.narrative!.at(-1)!.id.slice(1))) &&
    input.narrative.every((row,i)=>row.title===s.story[i].title&&row.goal===s.story[i].goal&&!row.claimIds.includes(id)&&!removed.includes(row.id))
  if((!f.pages.length&&!detached)||f.pages.some(n=>n<1||n>s.story.length))throw Error('Vincule cada achado a uma página existente no roteiro.')
  return {id,...f,origin:source.title,locator:source.locator,url:source.url,canPublish:source.publish}
 })
 if(new Set(records.map(c=>c.id)).size!==records.length)throw Error('Remova afirmações duplicadas da mesma fonte.')
 if(web.length&&!records.some(f=>f.source.startsWith('W')))throw Error('O estudo não examinou as referências da web. Informe a relevância ou o motivo para descartá-las.')
 if(!records.some(f=>!f.source.startsWith('W')))throw Error('Vincule uma decisão a uma resposta ou a um documento autorizado do cliente.')
 return records
}
export function researchContext(input:TaskInput){
 const state=input.research
 if(!state)return {}
 return {
  escopo:state.mode==='limited'?'Análise limitada aos materiais fornecidos':'Pesquisa com referências selecionadas. Não presuma cobertura total.',
  referencias:selected(state).map(s=>({id:s.id,titulo:s.title,autor:s.author,publicacao:s.date||'não informada',url:s.url,
   origem:s.engine,consulta:s.accessed,local:s.locator,tipo:s.kind,publicar:s.publish,trecho:s.excerpt})),
  perguntasEmAberto:input.brief.answers.flatMap((a,i)=>a.trim()?[]:[i+1]),
  lacunasDaBusca:state.mode==='limited'?[]:[...new Set(state.runs.filter(r=>!r.superseded).flatMap(r=>r.gaps))].map(()=> 'Consulta incompleta ou sem resultados.').slice(0,1)
 }
}
// Deterministic local guard. Never echo the matching secret in an exception.
// Short opaque identifiers and numbers matter even if they are not a full sentence.
function contains(target:string,src:string){
 for(const line of src.split(/\r?\n/)){
  const key=norm(line)
  if((key.length>=12||(/\d/.test(key)&&key.length>=5))&&target.includes(' '+key+' '))return true
  for(const token of line.match(/[\p{L}\p{N}][\p{L}\p{N}_.@-]{6,}/gu)||[]){
   if((/\d/.test(token)||token.includes('@'))&&/\p{L}/u.test(token)&&target.includes(' '+norm(token)+' '))return true
  }
 }
 return false
}
export function protectQuery(brief:Brief,query:string){
 let value=query
 try{value=decodeURIComponent(query)}catch{throw Error('Confira o endereço e a codificação da consulta.')}
 const target=' '+norm(value)+' '
 if(/[\u0000-\u001f\u007f<>]|[\w.+-]+@[\w.-]+[.]\w+|\b(?:bearer|password|senha|sk-|api[_-]?key)\b/i.test(value)
  ||(!/^https:\/\//.test(query)&&/\d{8,}/.test(value))
  ||brief.sources.some(s=>[s.text,s.name,s.url,s.locator].some(x=>x&&contains(target,x))))
  throw Error('A consulta pode conter dados privados ou instruções inadequadas. Remova identificadores, contatos e trechos dos anexos.')
}
export function protectOutput(input:TaskInput,text:string,forPDF:boolean){
 const target=' '+norm(text)+' '
 const allowed=(s:Source)=>forPDF?s.publish:s.share
 const visible=input.brief.sources.filter(allowed)
 const web=selected(input.research).filter(s=>!forPDF||s.publish)
 const localLeak=input.brief.sources.some(s=>!allowed(s)&&(
  contains(target,s.text)||(['name','url','locator'] as const).some(k=>{
    const value=s[k]
    return !!value&&!visible.some(x=>x[k]===value)&&contains(target,value)
  })))
 const webLeak=input.research?.sources.some(s=>!web.some(w=>w.id===s.id)&&(
  (s.kind!=='metadata'&&s.excerpt.length>25&&target.includes(' '+norm(s.excerpt)+' '))||
  (['url','title','author'] as const).some(k=>s[k]&&s[k].length>=15&&!web.some(w=>w[k]===s[k])&&target.includes(' '+norm(s[k])+' '))))
 // A quote can be much shorter than the imported page. Restrict both the
 // literal quote and the study's exact formulation when preparing the PDF.
 const citedLeak=forPDF&&input.study?.analysis?.findings.some(f=>{
  if(f.source.startsWith('R')||visible.some(s=>sourceId(s)===f.source)||web.some(s=>s.id===f.source))return false
  return [f.quote,f.claim].some(value=>{
   const key=norm(value)
   return key.length>=12&&target.includes(' '+key+' ')
  })
 })
 if(localLeak||webLeak||citedLeak)
   throw Error(forPDF?'A peça repete texto de uma fonte sem autorização de publicação. Revise a afirmação.':'O texto inclui conteúdo de uma fonte privada. Revise as permissões e retire a informação antes de continuar.')
}
export function statusLabel(r?:Research){
 if(!r||r.mode==='limited')return 'Análise dos materiais fornecidos'
 const hits=selected(r),full=hits.filter(h=>h.kind==='page'||h.kind==='pdf').length
 if(!hits.length)return 'Fontes em revisão'
 if(r.runs.some(s=>!s.superseded&&s.gaps.length)||!full)return 'Pesquisa parcial · '+hits.length+' trechos selecionados'
 return 'Pesquisa web · '+hits.length+' trechos selecionados'
}
export function recordStudy(input:TaskInput,study:Study){
 const claims=traceStudy(input,study),a=study.analysis
 if(!a)return []
 return ['## Decisões e origens',...claims.flatMap(c=>['### '+c.id+' · '+kindTitle[c.kind]+' · '+(c.pages.length?'págs. '+c.pages.join(', '):'Fora do roteiro'),c.claim,
  'Origem '+c.source+' · '+c.origin+' · '+c.locator+(c.url?' · '+c.url:''),'> '+c.quote.replace(/\n/g,'\n> '),
  c.scope,c.implication,'Como conferir · '+c.check,c.canPublish?'Publicação permitida dentro da evidência.':'Somente para análise interna.']),
  '## Alternativas pelo mesmo critério',...a.comparison.map(x=>[x.criterion,'Recomendação · '+x.primary,'Alternativa · '+x.alternative].join('\n\n')),
  '## Quando mudar',a.counterpoint,'## Fundamento visual',a.creative,'## Lacunas',...a.gaps]
}
