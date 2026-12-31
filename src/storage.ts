import {traceStudy,recordStudy,sourceId,statusLabel} from './evidence.ts'
import { mkdir, readdir, readFile, lstat, writeFile, rename } from 'node:fs/promises'
import { lstatSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { homedir } from 'node:os'
import { randomUUID,createHash } from 'node:crypto'
import type { Project, Summary } from './types.ts'
import { questions } from './questions.ts'
import {preference} from './languages.ts'
import { brandAudit } from './brand.ts'

// Reutiliza instalações existentes sem mover, mesclar ou criar diretórios na consulta.
export function projectHome(documents=join(homedir(), 'Documents'), env:NodeJS.ProcessEnv=process.env) {
  const configured = env.SPECTRE_HOME || env.PRISM_HOME
  if (configured) return resolve(configured)
  const current = resolve(documents, 'Projetos Spectre')
  const legacy = resolve(documents, 'Projetos Prism')
  if (lstatSync(current, {throwIfNoEntry:false})) return current
  return lstatSync(legacy, {throwIfNoEntry:false})?.isDirectory() ? legacy : current
}
export const home = projectHome()
export const edition = (p: Project) => 'v' + String(p.edition).padStart(3, '0')
const uid = /^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/
export function directory(id: string) {
  if (!uid.test(id)) throw Error('Identificador de projeto inválido.')
  return join(home,id)
}
async function ensureDir(path: string, create: boolean) {
  const stat = await lstat(path).catch((e) => { if (e.code !== 'ENOENT') throw e })
  if (!stat && create) { await mkdir(path, {recursive:true,mode:0o700}); return }
  if (!stat || stat.isSymbolicLink() || !stat.isDirectory()) throw Error('Confira a pasta de projetos locais.')
}
// Only server-controlled relative names ever reach this function.
export async function file(id: string, relative: string, create = false) {
  const parts = relative.split('/')
  if(parts.some(x=>!/^[a-z0-9][a-z0-9._-]*$/i.test(x))) throw Error('Caminho inválido.')
  const leaf = parts.pop()!
  let dir = home
  await ensureDir(dir,create)
  directory(id)
  for (const part of [id,...parts]) {
    dir = join(dir,part)
    await ensureDir(dir,create)
  }
  const path = join(dir,leaf)
  const stat = await lstat(path).catch((e)=>{ if(e.code!=='ENOENT') throw e })
  if (stat && (!stat.isFile() || stat.isSymbolicLink() || stat.nlink!==1)) throw Error('O arquivo não é um documento local comum.')
  return path
}
export async function readUsage(id:string){
  try{return await readFile(await file(id,'internal/usage.json',true),'utf8')}
  catch(e){if((e as NodeJS.ErrnoException).code==='ENOENT')return null;throw e}
}
export async function write(id:string,name:string,data:unknown) {
  const path=await file(id,name,true)
  const tmp = path+'.'+randomUUID()+'.tmp'
  const out = Buffer.isBuffer(data) || typeof data === 'string' ? data : JSON.stringify(data,null,2)+'\n'
  await writeFile(tmp, out,{mode:0o600,flag:'wx'})
  await rename(tmp,path)
}
export async function load(id:string): Promise<Project> {
  const p=JSON.parse(await readFile(await file(id,'project.json'),'utf8'))
  if(p.id!==id || !Number.isSafeInteger(p.rev) || !Number.isSafeInteger(p.edition)) throw Error('Projeto inválido.')
  return p
}
export async function list() {
  await ensureDir(home,true)
  const entries=await readdir(home,{withFileTypes:true})
  const items:Summary[]=[]
  let unavailable=0
  for(const entry of entries) {
    if(!entry.isDirectory() || !uid.test(entry.name))continue
    try {
      const {id,step,updated,brief,sample}=await load(entry.name)
      items.push({id,step,updated,name:brief.name,sample})
    } catch { unavailable++ }
  }
  return {items:items.sort((a,b)=>b.updated.localeCompare(a.updated)),unavailable}
}
// A preferência local acompanha a biblioteca mesmo quando a porta da sessão muda.
const languageFile=join(home,'.spectre-language')
export async function readLanguage(){
  try{
    await ensureDir(home,false)
    const meta=await lstat(languageFile)
    if(!meta.isFile()||meta.nlink!==1||meta.size>16)return 'auto'
    return preference((await readFile(languageFile,'utf8')).trim())
  }catch{return 'auto'}
}
export async function saveLanguage(value:unknown){
  const code=preference(value)
  await ensureDir(home,true)
  const current=lstatSync(languageFile,{throwIfNoEntry:false})
  if(current&&(!current.isFile()||current.nlink!==1))throw Error('Confira a pasta de projetos locais.')
  const temporary=languageFile+'.'+randomUUID()+'.tmp'
  await writeFile(temporary,code,{flag:'wx',mode:0o600})
  await rename(temporary,languageFile)
  return {language:code}
}
export async function save(p:Project) {
  p.updated=new Date().toISOString()
  p.rev++
  await write(p.id,'project.json',p)
  return p
}
export async function briefFiles(p:Project) {
  const b=p.brief
  const prompts=questions[p.questionLocale||'pt']||questions.pt
  await write(p.id,'01-brief/respostas.md',['# '+b.name,b.language+' · '+b.market,...b.answers.map((a,i)=>'## '+(i+1)+'. '+prompts[i][0]+'\n\n'+(a.trim()||'Em aberto'))].join('\n\n'))
  await write(p.id,'01-brief/contexto.json',{...b,sources:undefined})
  const manifest=[]
  for(const [i,s] of b.sources.entries()) {
    const path='originals/r'+(p.rev+1)+'-'+(i+1)+'.txt'
    await write(p.id,'02-sources/'+path,s.text)
    manifest.push({id:sourceId(s),name:s.name,share:s.share,publish:s.publish,locator:s.locator,url:s.url,warning:s.warning,path})
  }
  await write(p.id,'02-sources/manifest.json',manifest)
}
export async function researchFiles(p:Project){
 const r=p.research
 await write(p.id,'03-research/fontes.json',r||{mode:'invalidated',sources:[],runs:[]})
 const ledger=['# Caderno de pesquisa',statusLabel(r),'Somente para revisão local. A seleção para a IA e a permissão de publicação são independentes.',
   ...(r?.runs||[]).flatMap(run=>['## '+run.term,run.at+' · '+run.count+' resultados',...run.gaps]),
   ...(r?.sources||[]).flatMap(x=>['### '+x.id+' · '+x.title,x.url,x.engine+' · '+x.kind+' · '+x.locator,
    (x.author||'Sem autoria identificada')+' · publicação '+(x.date||'sem data')+' · consulta '+x.accessed,
    'Incluir na análise '+(x.selected?'sim':'não')+' · permitir publicação '+(x.publish?'sim':'não'),
    '> '+x.excerpt.replace(/\n/g,'\n> ')])]
 await write(p.id,'03-research/fontes.md',ledger.join('\n\n'))
 if(!p.study){
   await write(p.id,'03-research/afirmacoes.json',[])
   await write(p.id,'03-research/recomendacao.json',{status:'pending'})
   await write(p.id,'04-story/paginas.json',[])
   await write(p.id,'04-story/roteiro.md','O roteiro aguarda a aprovação de um novo estudo.')
   await write(p.id,'internal/approvals.json',{status:'pending'})
   await write(p.id,'03-research/estudo.md','O estudo aguarda uma nova análise das fontes atuais.')
 }
}
export async function studyFiles(p:Project) {
  const s=p.study!
  const treatments={none:'Seguir sem fotos',original:'Foto original',interaction:'Em uso',editorial:'Editorial',studio:'Estúdio'}
  const photo=s.photo
  const images=photo?['## Imagens','Página '+photo.page+' · '+treatments[photo.mode],photo.reason,photo.subject,photo.interaction,
    ...Object.entries(photo.why).map(([mode,reason])=>'**'+treatments[mode as keyof typeof treatments]+'** · '+reason)]:[]
  if(p.research){
    await write(p.id,'03-research/afirmacoes.json',traceStudy(p,s).map(c=>({...c,checkedBy:p.checkedClaims?.includes(c.id)?'Responsável pelo projeto':'Pendente de revisão humana',recordedAt:new Date().toISOString()})))
  }
  await write(p.id,'03-research/recomendacao.json',s)
  await write(p.id,'03-research/estudo.md',['# '+p.brief.name,statusLabel(p.research),'## Público',s.audience,'## Decisão',s.decision,'## Prova',s.proof,'## Próximo passo',s.next,'## Estratégia',s.strategy,'## Alternativa',s.alternative,'## Método',s.method,'## Evidências',...s.evidence,'## Cuidados',...s.warnings,...recordStudy(p,s),...images].join('\n\n'))
  const pages=p.narrative??s.story
  await write(p.id,'04-story/paginas.json',pages)
  const state=p.storyRevision?'Aprovado · revisão '+p.storyRevision:'Em análise'
  await write(p.id,'04-story/roteiro.md',['# Roteiro',state,...pages.map((v,i)=>[
    '## '+(i+1)+'. '+v.title,v.goal,v.argument,'Transição · '+(v.transition||'A definir'),
    'Vínculos · '+(p.narrative?.[i].claimIds.join(', ')||'Consultar evidências do estudo')
  ].filter(Boolean).join('\n\n'))].join('\n\n'))
  await write(p.id,'internal/approvals.json',{status:'awaiting-art',storyRevision:p.storyRevision,narrative:p.narrative})
}
export async function artFiles(p:Project,design:ReturnType<typeof import('./approvals.ts').designFor>) {
  const a=p.art!
  const link={storyRevision:p.storyRevision,artRevision:p.artRevision}
  const {palette,composition,typography,images}=design.tokens
  const risk=design.pages[design.risk-1]
  await write(p.id,'05-art/direcao-de-arte.md',['# Direção aprovada','Roteiro r'+p.storyRevision+' · arte r'+p.artRevision,
    '## Conceito e recomendação de origem',a.concept,a.rules,
    '## Escolhas vigentes · prevalecem sobre a recomendação',
    'Fundo '+palette.paper+' · texto '+palette.ink+' · destaque '+palette.accent+' · contraste '+palette.contrast+' para 1',
    composition.style+' · '+composition.ratio+' · margens de '+composition.margin+'% da largura · '+composition.spacing,
    'Títulos · '+typography.heading+'\n\nImagens · '+images.policy+' · '+(images.motif||'sem ilustração'),
    '## Página de maior risco · '+risk.page,...risk.reasons,'## Orientações',p.refinement||'Sem ajustes adicionais.',
    'Exceções de marca registradas em ativos.json · '+(p.media?.exceptions?.length||0)].join('\n\n'))
  await write(p.id,'05-art/tokens.json',{...link,...design.tokens})
  await write(p.id,'05-art/ativos.json',{...link,media:p.media??null,motif:a.motif,audit:brandAudit(p.media,a)})
  await write(p.id,'05-art/mapa-visual.json',{...design,pages:design.pages.map(item=>{
    const slot=item.photo?p.media?.photos.find(x=>x.page===item.page):undefined
    return {...item,sourceId:slot?.source,photoId:slot?.candidate||slot?.source}
  })})
  await write(p.id,'internal/approvals.json',{...link,status:'approved',revision:p.rev+1,approvedAt:new Date().toISOString(),
    study:p.study,narrative:p.narrative,art:a,refinement:p.refinement})
}
export async function deliver(p:Project,pdf:Buffer) {
  // O arquivo temporário é privado mesmo se a sessão for interrompida.
  const dest=await file(p.id,'07-delivery/apresentacao.pdf',true)
  const directory=join(dest,'..')
  if((await readdir(directory)).some(name=>name!=='apresentacao.pdf'))
    throw Error('Há outros arquivos na pasta de entrega. Guarde-os em outro local antes de liberar o PDF.')
  await write(p.id,'06-production/'+edition(p)+'/apresentacao.pdf',pdf)
  const temporary='internal/release-'+randomUUID()+'.tmp'
  await write(p.id,temporary,pdf)
  await rename(await file(p.id,temporary),dest)
  p.exported=p.edition
}
export async function pdfFor(p:Project) {
  if(!p.exported||p.exported!==(p.release?.edition??p.edition)||p.step!=='delivery')throw Error('O PDF ainda não foi liberado.')
  const bytes=await readFile(await file(p.id,'06-production/'+edition({...p,edition:p.exported})+'/apresentacao.pdf'))
  if(p.release&&createHash('sha256').update(bytes).digest('hex')!==p.release.hash)throw Error('O PDF mudou após a aprovação. Confira e exporte de novo.')
  return bytes
}
export async function deliveryFolder(p:Project) {
  if(!p.exported||p.step!=='delivery')throw Error('Finalize o PDF primeiro.')
  const folder=join(directory(p.id),'07-delivery')
  const selected=await pdfFor(p)
  const copy=await readFile(await file(p.id,'07-delivery/apresentacao.pdf'))
  if(!selected.equals(copy)||(await readdir(folder)).length!==1)
    throw Error('A pasta de entrega mudou. Confira o arquivo antes de compartilhar.')
  return folder
}

// Somente artefatos do manifesto. O nome indicado no upload nunca entra no caminho.
export async function assetBytes(id:string, asset:string, variant:'view'|'thumb'|'original') {
  if(!uid.test(asset)) throw Error('Material inválido.')
  return readFile(await file(id,'05-art/assets/'+asset+'.'+variant))
}
