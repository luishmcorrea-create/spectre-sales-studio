import { randomUUID } from 'node:crypto'
import { Worker } from 'node:worker_threads'
import sharp from 'sharp'
import {assetBytes,write} from './storage.ts'
import {brandConflicts,validWoff2} from './brand.ts'
import {allowsPhotos} from './design.ts'
import type { Asset,Media,PhotoSlot,Project,RenderMedia } from './types.ts'

type Data=Record<string,unknown>
export function emptyMedia():Media {
  return {assets:[],photos:[],logo:'',brandRules:'',share:[]}
}
function requireValue(ok:unknown,message='Material visual inválido.'):asserts ok {
  if(!ok)throw Error(message)
}
function clean(s:unknown,n:number) {
  requireValue(typeof s==='string'&&s.length<=n&&!/[\x00-\x08\x0b\x0c\x0e-\x1f]/u.test(s),'Confira os campos visuais e seus limites de texto.')
  return s.trim()
}
function guide(bytes:Buffer):Promise<string>{
  const worker=new Worker(new URL('./read-guide.ts',import.meta.url),{workerData:bytes,resourceLimits:{maxOldGenerationSizeMb:192}})
  return new Promise((resolve,reject)=>{
    const timer=setTimeout(fail,14000)
    function fail(){clearTimeout(timer);void worker.terminate();reject(Error('Não consegui ler o PDF. Use um manual sem senha ou envie o texto.'))}
    worker.once('error',fail)
    worker.once('message',data=>{
      if(data.error)return fail()
      clearTimeout(timer);void worker.terminate();resolve(data.text)
    })
  })
}
async function raster(data:Buffer,role:Asset['role'],ext:string) {
  const opt={limitInputPixels:32000000,failOn:'warning' as const}
  const svg=ext==='svg'
  if(svg) {
    const xml=new TextDecoder('utf-8',{fatal:true}).decode(data)
    requireValue(role!=='source'&&role!=='candidate'&&data.length<=1500000&&/<svg[\s>]/i.test(xml)&&
      !/<!DOCTYPE|<!ENTITY|<\s*(script|image|use|iframe|foreignObject|style|animate|set|audio|video)\b|\bon\w+\s*=|href\s*=|url\s*\(\s*[^#\s]|@import|\\|\x00/i.test(xml),
      'Use um SVG estático com contornos simples ou exporte a marca em PNG transparente.')
  }
  const source=sharp(data,{...opt,...(svg?{density:144}:{})})
  const {format,width,height,pages}=await source.metadata()
  requireValue(format===(ext==='jpg'?'jpeg':ext)&&width&&height&&(pages??1)===1,'O tipo da imagem não confere com a extensão ou há várias páginas.')
  const side=role==='logo'?1200:2200
  const normalized=await source.rotate().resize(side,side,{fit:'inside',withoutEnlargement:true}).toColourspace('srgb').ensureAlpha().png().toBuffer()
  const pixels=await sharp(normalized).resize(72,72,{fit:'inside'}).raw().toBuffer()
  let sum=0,count=0,transparent=false
  const histogram=new Map<number,number[]>()
  for(let i=0;i<pixels.length;i+=4){
    if(pixels[i+3]<200){transparent=true;continue}
    const r=pixels[i],g=pixels[i+1],b=pixels[i+2]
    sum+=r*.2126+g*.7152+b*.0722;count++
    const key=(r>>5)*64+(g>>5)*8+(b>>5)
    const bin=histogram.get(key)??[0,0,0,0]
    bin[0]++;bin[1]+=r;bin[2]+=g;bin[3]+=b;histogram.set(key,bin)
  }
  const palette=[...histogram.values()].sort((a,b)=>b[0]-a[0]).slice(0,5).map(bin=>
    '#'+bin.slice(1).map(v=>Math.round(v/bin[0]).toString(16).padStart(2,'0')).join('').toUpperCase())
  const backing=sum/Math.max(count,1)>156?'#252321':'#FFFFFF'
  const target=sharp(normalized)
  if(role==='logo'&&transparent)target.flatten({background:backing})
  const view=await target.webp({lossless:true}).toBuffer()
  const compact=view.length>5000000?await sharp(view).webp({quality:93}).toBuffer():view
  requireValue(compact.length<=5000000,'Use uma imagem menor para compor o PDF.')
  const thumb=await sharp(compact).resize(560,420,{fit:'inside',withoutEnlargement:true}).webp({quality:86}).toBuffer()
  return {view:compact,thumb,palette,width,height}
}
export function asset(p:Project,id:unknown){
  const a=p.media?.assets.find(v=>v.id===id)
  requireValue(a,'Selecione um arquivo deste projeto.')
  return a
}
export async function importAsset(p:Project,b:Data,bytes?:Buffer) {
  p.media??=emptyMedia()
  requireValue(p.media.assets.length<36,'Limite de 36 arquivos visuais nesta versão.')
  const role=b.role as Asset['role']
  requireValue(['logo','source','identity','candidate','font'].includes(role))
  const name=clean(b.name,160)
  requireValue(!/[\\/:*?"<>|\r\n]/.test(name)&&name.includes('.'),'Nome de arquivo inválido.')
  const ext=name.split('.').pop()!.toLowerCase()
  if(!bytes) {
    requireValue(typeof b.data==='string'&&/^[a-zA-Z0-9+/]+={0,2}$/.test(b.data))
    bytes=Buffer.from(b.data,'base64')
  }
  requireValue(bytes.length>0&&bytes.length<=10000000,'Cada material deve ter até 10 MB.')
  const id=randomUUID(),path='05-art/assets/'+id
  const a:Asset={id,role,name,mime:'',bytes:bytes.length}
  if(role==='candidate'){
    const parent=asset(p,b.parent)
    requireValue(parent.role==='source')
    a.parent=parent.id
  }
  if(role==='font'){
    requireValue(ext==='woff2'&&validWoff2(bytes),
      'Escolha uma fonte WOFF2 válida de até 2 MB.')
    a.mime='font/woff2'
  }else if(role==='identity'&&['pdf','md','txt','json'].includes(ext)){
    if(ext==='pdf'){
      requireValue(bytes.subarray(0,5).toString()==='%PDF-','Arquivo PDF inválido.')
      a.mime='application/pdf';a.text=await guide(bytes)
    }else{
      requireValue(bytes.length<=150000,'Envie um manual de texto menor que 150 KB.')
      try{a.text=new TextDecoder('utf-8',{fatal:true}).decode(bytes).slice(0,12000)}
      catch{throw Error('Use texto UTF-8.')}
      a.mime='text/plain'
    }
    a.text=a.text.replace(/[\x00-\x08\x0b\x0c\x0e-\x1f]/g,' ').trim()
    a.palette=[...new Set(a.text.match(/#[0-9a-f]{6}\b/ig)??[])].slice(0,10)
  }else{
    requireValue(['png','jpg','jpeg','webp','svg'].includes(ext),'Use PNG, JPEG ou WebP. Para a marca, também é possível usar SVG simples.')
    let parts
    try{parts=await raster(bytes,role,ext)}
    catch(e){if(e instanceof Error&&/^(Use um SVG|O tipo|Use uma imagem)/.test(e.message))throw e
      throw Error('Não consegui ler esta imagem. Use um arquivo estático válido de até 32 megapixels.')}
    a.mime=ext==='svg'?'image/svg+xml':'image/'+(ext==='jpg'?'jpeg':ext)
    a.width=parts.width;a.height=parts.height;a.palette=parts.palette
    await write(p.id,path+'.view',parts.view)
    await write(p.id,path+'.thumb',parts.thumb)
  }
  await write(p.id,path+'.original',bytes)
  p.media.assets.push(a)
  return a
}
export function validateSlot(p:Project,item:unknown,final=true):PhotoSlot{
  requireValue(item&&typeof item==='object')
  const x=item as Data
  const count=p.deck?.pages.length??p.study!.story.length
  requireValue(typeof x.page==='number'&&Number.isInteger(x.page)&&x.page>=1&&x.page<=count,'Confira o número da página da foto.')
  const src=asset(p,x.source)
  requireValue(src.role==='source','Escolha uma referência original.')
  const mode=x.mode as PhotoSlot['mode']
  requireValue(['original','interaction','editorial','studio'].includes(mode))
  const slot:PhotoSlot={page:x.page,source:src.id,mode,alt:clean(x.alt,200),actor:clean(x.actor,150),action:clean(x.action,360),
    scene:clean(x.scene,800),candidate:clean(x.candidate,60),approved:x.approved===true}
  requireValue(slot.alt,'Descreva o produto ou serviço para identificar a imagem.')
  if(mode!=='original'&&x.references!==undefined){
    requireValue(Array.isArray(x.references)&&x.references.length<=3,'Escolha até três ângulos adicionais.')
    const ids=x.references.map((v:unknown)=>asset(p,v))
    requireValue(ids.every(a=>a.role==='source'&&a.id!==slot.source)&&new Set(ids.map(a=>a.id)).size===ids.length,'Use fotos diferentes do mesmo item.')
    if(ids.length)slot.references=ids.map(a=>a.id)
  }
  if(mode==='interaction')requireValue(slot.actor&&slot.action,'Indique quem ou o que interage com o produto e qual é a ação.')
  if(mode==='original'){slot.candidate='';slot.approved=true}
  else if(final){
    requireValue(slot.candidate&&slot.approved,'Compare a nova imagem com a original e confirme a fidelidade antes de usá-la.')
    const generated=asset(p,slot.candidate)
    requireValue(generated.role==='candidate'&&generated.parent===slot.source,'A variação não pertence à referência selecionada.')
  }
  return slot
}
export function validateMedia(p:Project,value:unknown):Media {
  requireValue(value&&typeof value==='object')
  const x=value as Data
  const logo=clean(x.logo,50)
  if(logo)requireValue(asset(p,logo).role==='logo')
  const font=clean(x.font??'',50)
  if(font)requireValue(asset(p,font).role==='font','Selecione uma fonte autorizada.')
  requireValue(x.guides===undefined||Array.isArray(x.guides)&&x.guides.length<=36)
  const guides:string[]=[...new Set<string>(x.guides)]
  for(const id of guides){
    const manual=asset(p,id)
    requireValue(manual.role==='identity'&&manual.text,'Escolha um manual de marca com texto para a conferência local.')
  }
  const pages=p.deck?.pages.length??p.study?.story.length??0
  requireValue(Array.isArray(x.share)&&x.share.length<=12&&Array.isArray(x.photos)&&x.photos.length<=pages)
  const share:string[]=[...new Set<string>(x.share)]
  let length=0
  for(const id of share){
    const a=asset(p,id)
    requireValue(a.role==='identity'&&a.text,'Este manual não tem texto legível para a IA.')
    length+=a.text.length
  }
  requireValue(length<=24000,'Libere no máximo 24 mil caracteres de manuais para a IA.')
  const photos=x.photos.map((v:unknown)=>validateSlot(p,v))
  requireValue(new Set(photos.map(s=>s.page)).size===photos.length,'Escolha uma imagem por página.')
  const chosen:Media={logo,photos,assets:p.media?.assets??[],brandRules:clean(x.brandRules,2200),share}
  if(guides.length)chosen.guides=guides
  if(font)chosen.font=font
  // A media submission in the art editor cannot create an approval. The
  // separate art operation verifies exceptions against the final palette.
  if(p.art){
    const previous=new Set(p.media?.exceptions)
    const exceptions=brandConflicts(chosen,p.art).map(c=>c.key).filter(k=>previous.has(k))
    if(exceptions.length)chosen.exceptions=exceptions
  }
  return chosen
}
export function visualBrief(p:Project){
  const m=p.media
  if(!m)return ''
  return [
    m.logo?'O compositor local aplica o logo oficial no cabeçalho. Preserve o nome da marca.':'',
    m.brandRules,
    ...m.share.map(id=>'Manual de identidade. Somente referência de design.\n'+asset(p,id).text),
    ...visiblePhotos(m,p).map(s=>'Página '+s.page+' com foto de '+s.alt+'. Tratamento '+s.mode+'. '+(s.mode==='interaction'?s.actor+' — '+s.action:'')+' A foto não comprova resultados nem características.')
  ].filter(Boolean).join('\n')
}
function visiblePhotos(media:Media,p:Project){
  return !p.art||allowsPhotos(p.art)?media.photos:[]
}
export async function mediaFor(p:Project):Promise<RenderMedia>{
  if(!p.media)return {}
  const m=validateMedia(p,p.media)
  const uri=async(id:string)=>'data:image/webp;base64,'+(await assetBytes(p.id,id,'view')).toString('base64')
  const out:RenderMedia={photos:{}}
  if(m.logo)out.logo=await uri(m.logo)
  if(m.font)out.font='data:font/woff2;base64,'+(await assetBytes(p.id,m.font,'original')).toString('base64')
  for(const slot of visiblePhotos(m,p))out.photos![String(slot.page)]={src:await uri(slot.candidate||slot.source),alt:slot.alt}
  return out
}
