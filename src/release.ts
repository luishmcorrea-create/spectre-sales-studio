import {createHash} from 'node:crypto'
import {readFile} from 'node:fs/promises'
import {isDeepStrictEqual} from 'node:util'
import type {Project, RenderMedia, ReportPhase} from './types.ts'
import * as db from './storage.ts'
import {printDeck} from './composer.ts'
import {quality} from './quality.ts'
import {inspectPDF} from './inspect-pdf.ts'
import {versionProject,versions} from './versions.ts'

const hash=(s:Buffer|string)=>createHash('sha256').update(s).digest('hex')
const dir=(p:Project)=>'06-production/'+db.edition(p)+'/'

export function reportFor(p:Project){
  const report=quality(p)
  const failed=report.links.filter(url=>p.linkResults?.[url]?.ok===false)
  return {...report,failed,reader:p.reader?.edition===p.edition?p.reader:undefined}
}

// A escolha só pode apontar para uma versão íntegra e autorizada deste projeto.
export async function selectedVersion(p:Project,edition:unknown,compare=false){
  if(edition===undefined||edition===p.edition)return p
  if(!Number.isSafeInteger(edition)||!p.deck)throw Error('Escolha uma versão da lista.')
  const row=(await versions(p)).find(r=>r.edition===edition)
  if(!row||(!compare&&!row.restorable))throw Error('Esta versão está disponível apenas para consulta.')
  const target=await versionProject(p,row.edition)
  if(!compare&&!target.narrative)throw Error('Esta versão está disponível apenas para consulta.')
  return {...target,edition:row.edition,linkResults:p.linkResults,reader:p.reader}
}

export async function proofFile(p:Project){
  if(!p.proof||p.step!=='review')throw Error('Gere uma nova prova antes de abrir o PDF.')
  const bytes=await readFile(await db.file(p.id,dir({...p,edition:p.proof.edition})+'prova.pdf'))
  if(hash(bytes)!==p.proof.hash)throw Error('A prova foi alterada. Gere outra antes de continuar.')
  return bytes
}

export async function inspectAndRelease(p:Project,target:Project,body:Record<string,unknown>,media:RenderMedia,signal?:AbortSignal,reportPhase?:ReportPhase){
  if(!target.deck||!target.art)throw Error('Confira as páginas e a direção de arte.')
  const release=body.op==='export'
  const report=reportFor(target)
  const {issues,links,failed}=report
  const critical=issues.find(i=>i.severity==='critical')
  if(release){
    if(body.confirm!==true)throw Error('Conclua a conferência primeiro.')
    if(critical)throw Error('Página '+critical.page+' · '+critical.reason+' '+critical.fix)
    if(failed.length)throw Error('O destino não existe. Corrija o link antes de liberar o PDF.')
    if(issues.some(i=>i.severity==='important')&&body.acceptRisks!==true)
      throw Error('Confira e aceite os alertas importantes antes de liberar esta versão.')
  }
  const allowed=Array.isArray(body.links)&&isDeepStrictEqual(body.links,links)?links:[]
  if(release&&allowed.length!==links.length)throw Error('Confira e autorize os links desta versão.')
  const format=target.format??'vertical'
  const signature=hash(JSON.stringify([target.edition,format,target.deck,target.art,target.media,target.brief.language,allowed]))
  const reuse=release&&p.proof?.signature===signature&&p.proof.edition===target.edition
  signal?.throwIfAborted()
  let pdf:Buffer,checks:Record<string,unknown>
  if(reuse){
    pdf=await proofFile(p)
    checks=p.checks??{}
  }else{
    reportPhase?.('rendering')
    const output=await printDeck(target.deck,target.art,target.brief.language,{...media,format,links:allowed})
    pdf=output.pdf;checks=output.checks
  }
  signal?.throwIfAborted()
  // O segundo leitor recebe os bytes da prova. A liberação de uma prova
  // aprovada usa exatamente esses bytes, sem uma segunda impressão.
  reportPhase?.('inspecting')
  const inspection=await inspectPDF(pdf,target.deck,format,allowed)
  const printed=checks.imagesPerPage,found=inspection.imagesPerPage
  if(Array.isArray(printed)&&(!Array.isArray(found)||printed.some((count,i)=>count>found[i])))
    throw Error('A inspeção encontrou uma imagem ausente. Gere uma nova prova.')
  const at=new Date().toISOString(),digest=hash(pdf)
  const result={...checks,inspection,report,manualReview:['photos','commercial terms','contact details','text over photos'],
    linkChecks:links.map(url=>({url,result:p.linkResults?.[url]??null})),edition:target.edition,hash:digest,at,
    status:release?'released':'proof',approval:release?{human:true,important:body.acceptRisks===true,links:allowed}:undefined}
  const out=dir(target)
  signal?.throwIfAborted()
  if((await db.load(p.id)).rev!==p.rev)throw Error('O projeto mudou. Reabra antes de exportar.')
  reportPhase?.('saving')
  if(release)await db.deliver({...target},pdf)
  await db.write(p.id,out+'prova.pdf',pdf)
  await db.write(p.id,out+'qualidade.json',result)
  await db.write(p.id,out+'qualidade.md',[
    '# Relatório interno · '+db.edition(target),
    at+' · '+(release?'Liberação aprovada':'Prova de leitura')+' · '+checks.format+' · '+checks.pages+' páginas · '+pdf.length+' bytes',
    'SHA-256 · '+digest,
    '## Leitura da peça',report.reading.offer,report.reading.doubt,report.reading.action,
    ...(report.reader?['## Leitura independente registrada',report.reader.offer,report.reader.doubt,report.reader.action]:[]),
    '## Conferência',...issues.map(x=>['### '+x.page+' · '+x.severity+' · '+x.reason,x.excerpt,x.impact,x.fix,x.verify].join('\n\n')),
    ...failed.map(url=>'HTTP 404 / 410 · '+url),
    'Links autorizados para o PDF · '+allowed.length+' de '+links.length,
    'A análise local não comprova a oferta. Confirme as imagens, as condições e os contatos com o responsável.',
    '## Inspeção do PDF','```json\n'+JSON.stringify(inspection,null,2)+'\n```'
  ].filter(Boolean).join('\n\n'))
  p.checks=result
  p.proof={edition:target.edition,hash:digest,signature,at,links:allowed}
  if(release){
    await db.write(p.id,out+'checks.json',result)
    p.exported=target.edition
    p.release={edition:target.edition,format,at,hash:digest}
    p.showFolder=body.showFolder===true
    p.step='delivery'
  }
}
