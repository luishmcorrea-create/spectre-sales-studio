import {languageTag} from './i18n.js'
import {tr,ui,markup,localizedError} from './i18n.js'
import {inlineProgress} from './progress.js'
import type {Source} from '../src/types.js'
import {icon} from './icons.js'

type Section={locator:string,text:string,preview?:string,warning?:string}
type Extraction={sections:Section[],warnings:string[]}
type Extract=(name:string,base64:string)=>Promise<Extraction>
type Entry=Section & {name:string,selected:boolean}
type Permission='share'|'publish'
const MAX_TEXT=24000, MAX_TOTAL=96000, MAX_SOURCES=24, MAX_FILE=10_000_000
const allowed=['pdf','docx','pptx','xlsx','csv','md','txt','png','jpg','jpeg','webp']
const accept=allowed.map(x=>'.'+x).join(',')
const size=(text:string)=>new TextEncoder().encode(text).byteLength
const badText=/[\0-\x08\x0b\x0c\x0e-\x1f\ufffd]/u
const invalidName=/[\\/:*?"<>|\r\n]/u
const escape=(s:string)=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;')
const number=(v:number)=>v.toLocaleString(languageTag)
const amount=(n:number)=>n===1?tr('1 trecho'):n+' '+tr('trechos ·').replace(/\s*·$/,'')
const locked=(s:Source,sample:boolean)=>sample&&s.name==='nota-comercial.md'
const byteCount=(items:{text:string}[])=>items.reduce((n,s)=>n+size(s.text),0)
const capacity=(n:number,bytes:number)=>ui`${n}/${MAX_SOURCES} trechos · ${(bytes/1000).toLocaleString(languageTag,{maximumFractionDigits:1})}/96 KB`
const btn=(cmd:string,label:string,symbol='',cls='',attrs='')=>`<button type="button" class="${cls}" data-material="${cmd}" ${attrs}>${symbol?icon(symbol,17):''}${escape(label)}</button>`
const titleOf=(s:Source)=>[s.name,s.locator].filter(Boolean).join(' · ')
const labelIcon=(s:Source)=>s.url?'link-2':/\.(jpe?g|png|webp)$/i.test(s.name)?'image':'file-text'

function destinations(sources:Source[]){
 return sources.filter(s=>s.share).length+tr(' para a IA · ')+sources.filter(s=>s.publish).length+tr(' para o PDF · ')+sources.filter(s=>!s.share&&!s.publish).length+tr(' só aqui')
}

// Compare only nearly identical lines whose numbers differ. Never assert which is true.
function discrepancies(sources:Source[],sample:boolean){
 const seen=new Map<string,{i:number,line:string,numbers:string}>()
 const pairs=new Map<string,{i:number,line:string}[]>()
 for(const [i,s] of sources.entries()){
  if(locked(s,sample))continue
  for(const raw of s.text.split(/[\r\n]+|(?<=[!?\.])\s+(?=\p{Lu})/u)){
   const line=raw.trim()
   if(!line||line.length>300||!/\d/.test(line))continue
   const normalized=line.toLowerCase().replace(/[*_#>]/g,'').replace(/\s+/g,' ').trim()
   const numbers=normalized.match(/\d+(?:[.,]\d+)*/g)!.join('|')
   const key=normalized.replace(/\d+(?:[.,]\d+)*/g,'#').replace(/[.!]$/,'')
   if((key.match(/\p{L}/gu)?.length??0)<5)continue
   const prev=seen.get(key)
   if(prev&&prev.i!==i&&prev.numbers!==numbers){
    const pair=prev.i+'-'+i
    if(!pairs.has(pair))pairs.set(pair,[prev,{i,line}])
   }else if(!prev)seen.set(key,{i,line,numbers})
  }
 }
 if(!pairs.size)return ''
 const examples=Array.from(pairs.values()).slice(0,6)
 return ui`<details class="mConflict"><summary>${icon('triangle-alert',17)} Conferir números divergentes</summary>
 <p>Estes trechos têm frases parecidas com valores diferentes. Confira a data e o contexto. Você pode editar a fonte ou deixá-la só neste computador.</p>
 ${examples.map(pair=>`<div class="mPair">${pair.map(({i,line})=>`<div><strong dir="auto">${escape(titleOf(sources[i]))}</strong><p dir="auto">${escape(line)}</p>
 ${btn('edit',tr('Conferir'),'eye','quiet',`data-index="${i}"`)}
 ${sources[i].share||sources[i].publish?btn('local',tr('Tornar privado'),'lock-keyhole','quiet',`data-index="${i}"`):markup('<small>Somente local</small>')}</div>`).join('')}</div>`).join('')}
 ${pairs.size>examples.length?markup('<small>Mostrando seis pares. Confira os demais materiais antes de avançar.</small>'):''}</details>`
}

function item(s:Source,i:number,sample:boolean){
 const safe=escape(titleOf(s)),readOnly=locked(s,sample)
 const check=(key:Permission,label:string)=>`<label class="mCheck"><input type="checkbox" data-source="${i}" data-key="${key}" ${s[key]?'checked':''} aria-label="${label} · ${safe}">${label}</label>`
 return ui`<article class="mItem" aria-label="${safe}">
 <button type="button" data-material="edit" data-index="${i}" class="quiet mFile" aria-label="Conferir ${safe}">
 <span class="mGlyph">${icon(labelIcon(s),20)}</span><span><strong dir="auto">${escape(s.name)}</strong>
 <span class="mLocator" dir="auto">${escape(s.locator||number(s.text.length)+tr(' caracteres'))}${s.warning?tr(' · Revisar'):''}</span></span></button>
 <div class="mPermit">${readOnly?ui`<span class="mLocked">${icon('lock-keyhole',15)} Nota antiga · só aqui</span>`:check('share',tr('Usar na IA'))+check('publish',tr('Usar no PDF'))}</div>
 <div class="mRowTools">${btn('edit','',readOnly?'eye':'pencil','quiet',`data-index="${i}" title="${readOnly?tr('Ler conteúdo'):tr('Editar trecho')}" aria-label="${readOnly?tr('Ler conteúdo'):tr('Editar trecho')} · ${safe}"`)}
 ${readOnly?'':btn('remove','','trash-2','quiet',`data-index="${i}" title="Remover" aria-label="Remover · ${safe}"`)}</div></article>`
}

function list(sources:Source[],sample:boolean){
 if(!sources.length)return ''
 return `<div class="mOverview"><span role="status" id="destinations">${destinations(sources)}</span>
 ${sources.filter(s=>!locked(s,sample)).length>1?btn('batch',tr('Permissões em lote'),'sliders-horizontal','quiet'):''}</div>
 <div class="mItems">${sources.map((s,i)=>item(s,i,sample)).join('')}</div>
 <div class="mDifferences">${discrepancies(sources,sample)}</div>`
}

export function materialPanel(sources:Source[],sample:boolean):string{
 return ui`<section id="materials" data-sample="${sample}" aria-labelledby="mTitle">
 <div class="mTitle"><h2 id="mTitle">Materiais de apoio</h2><small id="mCapacity">${capacity(sources.length,byteCount(sources))}</small></div>
 <p>Escolha o que ajuda a entender seu negócio. Cada novo trecho começa privado.</p>
 <div class="mAdd">
 <label class="upload mDrop">${icon('cloud-upload',20)}<span>Adicionar arquivos</span>
 <input id="files" type="file" accept="${accept}" multiple aria-describedby="mFormats"></label>
 ${btn('paste',tr('Colar texto'),'notebook-pen')}${btn('link',tr('Incluir link'),'link-2')}</div>
 <small id="mFormats">PDF, DOCX, PPTX, XLSX, CSV, TXT, MD, PNG, JPG e WebP. Até 10 MB por arquivo.</small>
 <details class="mAbout"><summary>${icon('shield-check',16)} Entenda as permissões</summary>
 <p><b>Usar na IA</b> permite incluir o texto e sua origem na instrução que você vai conferir. A busca pública tem autorização própria.</p>
 <p><b>Usar no PDF</b> autoriza que o conteúdo apareça na apresentação. Essa permissão sozinha mantém o trecho fora da IA e não o insere automaticamente no PDF.</p>
 <p>Com as duas caixas desmarcadas, o trecho fica apenas neste computador. As miniaturas servem para conferência local. Você poderá escolher fotos e logotipos na direção de arte.</p>
 ${sample?markup('<p>O exemplo pronto usa os materiais originais. Se você mudar os trechos ou as permissões, poderá precisar de uma IA para continuar.</p>'):''}</details>
 <div id="mList">${list(sources,sample)}</div>
 <div id="mMessage" role="status"></div>
 <dialog id="mModal" aria-labelledby="mHeading"></dialog></section>`
}

function base64(file:File):Promise<string>{
 return new Promise((resolve,reject)=>{
  const reader=new FileReader()
  reader.onload=()=>resolve(String(reader.result).split(',')[1])
  reader.onerror=reader.onabort=()=>reject(Error(tr('Não foi possível ler este arquivo.')))
  reader.readAsDataURL(file)
 })
}
function validText(s:string){
 return s.trim().length>0&&s.length<=MAX_TEXT&&!badText.test(s)
}
function validName(s:string){
 return s.length<=128&&!badText.test(s)&&!invalidName.test(s)&&s.lastIndexOf('.')>0&&allowed.includes(s.slice(s.lastIndexOf('.')+1).toLowerCase())
}
// Feedback before saving. The server applies the authoritative URL and network checks.
function publicLink(text:string){
 const message=tr('Use uma URL HTTPS pública com até 1.024 caracteres, sem usuário, senha ou chave.')
 const invisible=/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u202a-\u202e\u2066-\u2069]/
 if(invisible.test(text)||text.includes('\\')||!/^https:\/\/[^/\s?#@]+(?:[/?#]|$)/i.test(text))throw Error(message)
 let url:URL,decoded:string
 try{url=new URL(text);decoded=decodeURIComponent(url.pathname+url.search)}catch{throw Error(message)}
 const host=url.hostname.replace(/\.$/,'')
 if(url.username||url.password||url.port||url.href.length>1024||host.length>253||!host.includes('.')||
   /(?:^|\.)(?:localhost|localdomain|local|lan|home|corp|internal|intranet|invalid|onion|test|example|arpa|alt|private|\d+)$/i.test(host)||
   !host.split('.').every(part=>/^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/.test(part)))throw Error(message)
 for(const key of url.searchParams.keys()){
  if(/(?:token|secret|credential|password|passwd|accesskey|apikey|signature|session|authorization|authcode|jwt|bearer|cookie|privatekey|^auth$|^key$|^sig$|^code$|^pass$|^pwd$|^sso$|^saml)/i.test(key.replace(/[^a-z0-9]/gi,'')))throw Error(message)
 }
 if(invisible.test(decoded)||/[\w.-]+@[\w.-]+\.\w+|(?:sk-|xox[baprs]-|gh[pousr]_)[\w-]{16,}|(?:^|[/?&])(?:token|key|session|secret|signature|auth|password)[=/]/i.test(decoded))throw Error(message)
 url.hostname=host
 url.hash=''
 return url.href
}
function title(label:string){
 return `<div class="mModalTitle"><h2 id="mHeading" tabindex="-1" autofocus>${label}</h2>${btn('close','','x','quiet','aria-label="'+escape(tr('Fechar'))+'"')}</div>`
}
function actions(action:string,label:string){
 return `<div class="mBar"><span id="mStatus" role="status"></span><div>${btn('close',tr('Cancelar'),'','quiet')}${btn(action,label,'','primary')}</div></div>`
}
const blank=()=>'<p class="mError" tabindex="-1" role="alert" hidden></p>'
function sourceField(label:string,key:string,value:string,max:number,hint=''){
 return `<label>${escape(label)}<input id="${key}" type="text" dir="auto" maxlength="${max}" placeholder="${escape(hint)}" value="${escape(value)}"></label>`
}
function textArea(value:string,locked=false,empty=false){
 return ui`<label class="mEditor">${empty?tr('Transcreva ou descreva o que importa'):tr('Texto do trecho')}
 <textarea id="mText" rows="6" maxlength="${MAX_TEXT}" dir="auto" ${locked?'readonly':''} placeholder="Escreva ou cole o trecho aqui.">${escape(value)}</textarea></label>`
}

export function bindMaterials(root:HTMLElement,sources:Source[],extract:Extract,changed:()=>void,error:(e:unknown)=>void):void {
 const panel=root.id==='materials'?root:root.querySelector<HTMLElement>('#materials')!
 const q=<T extends HTMLElement=HTMLElement>(selector:string)=>panel.querySelector<T>(selector)!
 const input=(id:string)=>q<HTMLInputElement>('#'+id)
 const modal=q<HTMLDialogElement>('#mModal')
 const sample=panel.dataset.sample==='true'
 const available=()=>sources.filter(s=>!locked(s,sample))
 let session=0
 let reading:ReturnType<typeof inlineProgress>|undefined
 let handler:(key:string,n:number)=>void=()=>{}
 let update:(target:HTMLInputElement)=>void=()=>{}
 function report(msg:string){
  const node=q('.mError')
  if(node&&modal.open){node.hidden=false;node.textContent=msg;node.focus()}
  else error(Error(msg))
 }
 function stopReading(){
  reading?.stop()
  reading=undefined
 }
 function open(content:string){
  stopReading()
  modal.innerHTML=content
  if(!modal.open)modal.showModal()
  modal.scrollTop=0
  q('#mHeading').focus({preventScroll:true})
 }
 function close(){
  session++
  stopReading()
  modal.close()
  modal.classList.remove('mWide')
  modal.replaceChildren()
  handler=()=>{}
  update=()=>{}
 }
 function commit(message:string,index=0){
  close()
  q('#mCapacity').textContent=capacity(sources.length,byteCount(sources))
  q('#mList').innerHTML=list(sources,sample)
  q('#mMessage').textContent=message
  changed()
  const next=panel.querySelector<HTMLElement>('.mFile[data-index="'+Math.min(index,sources.length-1)+'"]')||input('files')
  next.focus()
 }
 function refreshPermissions(){
  q('#destinations').textContent=destinations(sources)
  const group=q('.mDifferences'),wasOpen=group.querySelector('details')?.open
  group.innerHTML=discrepancies(sources,sample)
  if(wasOpen)group.querySelector('details')?.setAttribute('open','')
  q('#mMessage').textContent=''
  changed()
 }
 function editor(i:number,link=false){
  const s=sources[i],readonly=s&&locked(s,sample),remaining=byteCount(sources)-(s?size(s.text):0)
  const originalName=s?.name??''
  const defaultName=link?'site-'+(sources.length+1):'texto-'+(sources.length+1)
  const suffix=link||s?.url
  const info=s?tr('Ao alterar o conteúdo, o trecho volta a ser privado. Confira as permissões depois de salvar.'):tr('O trecho ficará só neste computador até você escolher as permissões.')
  open(title(readonly?tr('Consultar trecho'):s?tr('Editar trecho'):link?tr('Incluir link'):tr('Colar texto'))+
    `<div class="mBody">${blank()}<p>${readonly?tr('Esta nota fica apenas no exemplo local.'):info}</p>
    ${s?`<strong dir="auto">${escape(originalName)}</strong>`:sourceField(tr('Nome da fonte'),'mName','',124,defaultName)}
    ${suffix?sourceField(tr('URL pública'),'mURL',s?.url||'',1024,'https://…')+markup('<small>O Spectre não abre este endereço. Cole abaixo o texto que deseja consultar. Remova dados de acesso do link.</small>'):''}
    ${readonly?'':sourceField(tr('Localização na fonte'),'mLocator',s?.locator??'',200,tr('Ex. Página 3 ou seção de serviços'))}
    ${s?.warning?`<p class="mCaution">${escape(s.warning)}</p>`:''}
    ${textArea(s?.text||'',!!readonly)}</div>`+
    (readonly?'':actions('save',s?tr('Salvar alterações'):tr('Adicionar trecho'))))
  update=()=>{
   const text=input('mText').value
   q('#mStatus').textContent=number(text.length)+tr(' de 24.000 caracteres')
   q<HTMLButtonElement>('[data-material=save]').disabled=!text.trim()
  }
  if(!readonly)update(input('mText'))
  handler=key=>{
   if(key!=='save'||readonly)return
   const text=input('mText').value,locator=input('mLocator').value.trim()
   const raw=s?originalName:input('mName').value.trim()||defaultName
   const name=s||raw.toLowerCase().endsWith('.txt')?raw:raw+'.txt'
   if(!validName(name))throw Error(tr('Use um nome curto sem barras ou caracteres de caminho.'))
   if(!validText(text)||badText.test(locator))throw Error(tr('Confira o texto e a localização. Use até 24 mil caracteres válidos por trecho.'))
   if(remaining+size(text)>MAX_TOTAL)throw Error(tr('O texto ultrapassa os 96 KB disponíveis para os anexos. Reduza o trecho.'))
   const url=suffix?publicLink(input('mURL').value.trim()):undefined
   const modified=!s||s.text.replace(/\r\n?/g,'\n')!==text||locator!==(s.locator||'')||url!==s.url
   if(!modified){close();return}
   const next:Source={...s,id:s?.id||crypto.randomUUID(),name,text,share:false,publish:false,locator:locator||undefined,url}
   const pos=s?i:sources.length
   sources[pos]=next
   commit(tr('Trecho salvo. Por enquanto, só neste computador.'),pos)
  }
 }
 function batch(){
  const items=available()
  const select=(key:Permission,label:string)=>ui`<label>${label}<select id="mBatch-${key}"><option value="">Manter como está</option><option value="yes">Permitir</option><option value="no">Restringir</option></select></label>`
  open(title(tr('Permissões em lote'))+ui`<div class="mBody">
   <p>Marque os trechos que receberão a mesma permissão. Você pode conferir e mudar cada escolha antes de preparar o estudo.</p>
   <div class="mSelectBar">${btn('all',tr('Marcar todos'),'','quiet')}${btn('none',tr('Limpar seleção'),'','quiet')}</div>
   <div class="mScrollSet">${items.map((s,i)=>`<label class="mCheck"><input type="checkbox" data-batch="${i}"><span dir="auto">${escape(titleOf(s))}</span></label>`).join('')}</div>
   <div class="mOptions">${select('share',tr('Usar na IA'))}${select('publish',tr('Usar no PDF'))}</div>
   </div>`+actions('apply',tr('Aplicar permissões')))
  const checks=Array.from(modal.querySelectorAll<HTMLInputElement>('[data-batch]'))
  const marked=()=>items.filter((_,i)=>checks[i].checked)
  const decisions=()=>[input('mBatch-share').value,input('mBatch-publish').value]
  update=()=>{
   const count=marked().length
   q('#mStatus').textContent=amount(count)
   q<HTMLButtonElement>('[data-material=apply]').disabled=!count||!decisions().some(Boolean)
  }
  update(checks[0])
  handler=key=>{
   if(key==='all'||key==='none'){checks.forEach(x=>x.checked=key==='all');update(checks[0]);return}
   if(key!=='apply')return
   const selected=marked(),[share,publish]=decisions()
   for(const s of selected){
    if(share)s.share=share==='yes'
    if(publish)s.publish=publish==='yes'
   }
   commit(tr('Permissões atualizadas em ')+amount(selected.length)+'.',sources.indexOf(selected[0]))
  }
 }
 function remove(i:number){
  const source=sources[i]
  if(locked(source,sample))return
  open(title(tr('Remover este trecho?'))+ui`<div class="mBody"><strong dir="auto">${escape(titleOf(source))}</strong>
   <p>O trecho sairá dos materiais deste projeto. O arquivo original continuará no seu computador.</p></div>`+actions('confirm',tr('Remover trecho')))
  handler=key=>{
   if(key!=='confirm')return
   sources.splice(i,1)
   commit(tr('Trecho removido.'),i)
  }
 }
 async function review(files:File[]){
  if(!files.length)return
  if(files.length>24)throw Error(tr('Selecione até 24 arquivos por vez.'))
  const request=++session
  const out:Entry[]=[],warnings:string[]=[]
  open(title(tr('Lendo no computador'))+ui`<div class="mBody"><div id="mLoading"></div>
    <small>Seus arquivos ficam nesta máquina. Confira os trechos antes de guardá-los no projeto.</small></div>`)
  const currentFile=(i:number)=>ui`${i+1} de ${files.length} · ${files[i].name}`
  reading=inlineProgress(q('#mLoading'),currentFile(0))
  const active=()=>{
   if(request!==session)return false
   if(modal.open&&panel.isConnected)return true
   stopReading()
   return false
  }
  for(const [i,file] of files.entries()){
   if(!active())return
   if(i)reading.update(currentFile(i))
   try{
    if(sample&&file.name==='nota-comercial.md')throw Error(tr('O exemplo reserva este nome para uma nota privada. Renomeie seu arquivo.'))
    if(!validName(file.name))throw Error(tr('Confira o formato e use um nome de arquivo de até 128 caracteres.'))
    if(file.size>MAX_FILE)throw Error(tr('Este arquivo ultrapassa 10 MB.'))
    if(!file.size)throw Error(tr('O arquivo está vazio.'))
    const data=await base64(file)
    if(!active())return
    const parsed=await extract(file.name,data)
    if(!active())return
    if(!parsed.sections.length)throw Error(tr('Nenhum trecho disponível. Tente colar o texto.'))
    for(const w of new Set(parsed.warnings))warnings.push(file.name+' · '+w)
    for(const s of parsed.sections){
     const text=s.text.replace(/\r\n?/g,'\n')
     out.push({...s,name:file.name,text,selected:validText(text)})
    }
   }catch(e){
    warnings.push(file.name+' · '+(e instanceof Error?localizedError(e.message):tr('Não foi possível ler este arquivo.')))
   }
  }
  if(!active())return
  const attention=warnings.length?`<div class="mCaution" role="status">${warnings.map(w=>`<p>${escape(w)}</p>`).join('')}</div>`:''
  if(!out.length){
   open(title(tr('Confira os arquivos'))+ui`<div class="mBody">${attention}<p>Você também pode colar o texto que importa.</p></div>
    <div class="mBar"><span></span>${btn('close',tr('Voltar aos materiais'))}</div>`)
   return
  }
  const limit=MAX_TOTAL-byteCount(sources)
  const chosen=()=>out.filter(s=>s.selected)
  const fits=(a:Entry[])=>sources.length+a.length<=MAX_SOURCES&&byteCount(a)<=limit
  const chooseSome=!fits(chosen())
  if(chooseSome)out.forEach(s=>s.selected=false)
  let current=0
  const row=(s:Entry,j:number)=>ui`<div class="mFragment">
   <input type="checkbox" data-keep="${j}" aria-label="Incluir ${escape(s.name+' · '+s.locator)}" ${s.selected?'checked':''} ${validText(s.text)?'':'disabled'}>
   <button type="button" data-material="fragment" class="quiet" data-index="${j}"><span dir="auto">${escape(s.name)}</span><small dir="auto">${escape(s.locator||tr('Trecho ')+(j+1))}</small>
   <small class="mPending" ${s.text.trim()?'hidden':''}>Sem texto</small></button></div>`
  const pending=out.filter(s=>!s.text.trim()).length
  open(title(tr('Confira os trechos'))+ui`<div class="mBody">
   ${blank()}<p>${amount(out.length)} · ${pending?pending+tr(' sem texto. Você pode fazer a transcrição ou deixar de fora.'):tr('Revise o conteúdo e marque o que deseja guardar.')} Só o texto selecionado e sua origem serão salvos.</p>
   ${attention}
   ${chooseSome?markup('<p class="mCaution">O material excede o espaço disponível. Marque apenas o que for útil.</p>'):''}
   <div class="mReview"><div class="mCollection">
    <div class="mSelectBar">${btn('all',tr('Marcar todos'),'','quiet')}${btn('none',tr('Limpar'),'','quiet')}</div>
    <div class="mScrollSet">${out.map(row).join('')}</div>
   </div><div class="mReader"></div></div></div>`+actions('store',tr('Adicionar')))
  modal.classList.add('mWide')
  const checks=Array.from(modal.querySelectorAll<HTMLInputElement>('[data-keep]'))
  const currentButton=(j:number)=>q<HTMLButtonElement>('[data-material="fragment"][data-index="'+j+'"]')
  const show=(j:number)=>{
   currentButton(current).removeAttribute('aria-current')
   current=j
   currentButton(j).setAttribute('aria-current','true')
   const s=out[j]
   const image=s.preview&&/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(s.preview)?
    ui`<img class="mPreview" alt="Miniatura local do trecho" src="${s.preview}">`:''
   q('.mReader').innerHTML=ui`<span class="eyebrow">Trecho ${j+1} de ${out.length}</span>
   <b dir="auto">${escape(s.name)} · ${escape(s.locator)}</b>
   ${s.warning?`<p class="mCaution">${escape(s.warning)}</p>`:''}
   ${image}${textArea(s.text,false,!s.text.trim())}
   <small>Até 24 mil caracteres por trecho. Confira tabelas, datas e condições.</small>`
  }
  const stats=()=>{
   const keep=chosen(),n=keep.length,ok=fits(keep)
   const summary=q('#mStatus')
   summary.textContent=ok?capacity(sources.length+n,MAX_TOTAL-limit+byteCount(keep)):tr('Excede o limite de 24 trechos ou 96 KB. Reduza a seleção.')
   summary.classList.toggle('mOver',!ok)
   const save=q<HTMLButtonElement>('[data-material=store]')
   save.textContent=n?tr('Adicionar ')+amount(n):tr('Adicionar')
   save.disabled=!n||!ok
  }
  const set=(j:number,checked:boolean)=>{
   const s=out[j]
   checks[j].disabled=!validText(s.text)
   s.selected=checks[j].checked=checked&&!checks[j].disabled
  }
  update=x=>{
   const s=out[current]
   if(x.id==='mText'){
    const wasEmpty=!s.text.trim()
    s.text=x.value
    currentButton(current).querySelector<HTMLElement>('.mPending')!.hidden=!!s.text.trim()
    set(current,s.selected||wasEmpty)
   }else if(x.dataset.keep!==undefined)set(Number(x.dataset.keep),x.checked)
   stats()
  }
  handler=(key,j)=>{
   if(key==='fragment'){show(j);return}
   if(key==='all'||key==='none'){
    out.forEach((_,i)=>set(i,key==='all'))
    stats()
    return
   }
   if(key!=='store')return
   const keep=chosen()
   if(!keep.length||!fits(keep)||keep.some(s=>!validText(s.text)))throw Error(tr('Confira sua seleção.'))
   const add=keep.map(s=>({
    id:crypto.randomUUID(),name:s.name,share:false,publish:false,text:s.text,locator:s.locator.slice(0,200),
    warning:s.warning?.slice(0,320)||undefined
   }))
   const first=sources.length
   sources.push(...add)
   commit(tr('Adicionado ao projeto · ')+amount(add.length)+tr('. As permissões começam desmarcadas.'),first)
  }
  show(0)
  stats()
 }
 function enter(files:File[]){
  if(sources.length>=MAX_SOURCES){error(Error(tr('Remova um trecho antes de incluir outro. O limite é 24.')));return}
  void review(files).catch(e=>{close();error(e)})
 }
 panel.addEventListener('click',event=>{
  const button=(event.target as HTMLElement).closest<HTMLElement>('[data-material]')
  if(!button)return
  const key=button.dataset.material!,i=Number(button.dataset.index)
  try{
   if(key==='close'){close();return}
   if(modal.open){handler(key,i);return}
   if(key==='edit'){editor(i);return}
   if(key==='remove'){remove(i);return}
   if(key==='local'){
    const s=sources[i]
    s.share=s.publish=false
    commit(tr('Trecho restrito ao computador.'),i)
    return
   }
   if(key==='batch'){batch();return}
   if(key==='paste'||key==='link'){
    if(sources.length>=MAX_SOURCES)throw Error(tr('Remova um trecho antes de incluir outro. O limite é 24.'))
    editor(-1,key==='link')
   }
  }catch(e){report(e instanceof Error?localizedError(e.message):tr('Confira os dados do trecho.'))}
 })
 panel.addEventListener('input',event=>{
  event.stopPropagation()
  const x=event.target as HTMLInputElement
  if(modal.open){
   const alert=modal.querySelector<HTMLElement>('.mError')
   if(alert)alert.hidden=true
   update(x)
  }else if(x.dataset.key==='share'||x.dataset.key==='publish'){
   const s=sources[Number(x.dataset.source)]
   if(!locked(s,sample)){s[x.dataset.key]=x.checked;refreshPermissions()}
  }
 })
 const picker=input('files')
 panel.addEventListener('change',event=>{
  event.stopPropagation()
  if(event.target===picker){
   const files=Array.from(picker.files||[])
   picker.value=''
   enter(files)
  }
 })
 const drop=q('.mDrop')
 drop.addEventListener('dragover',event=>{event.preventDefault();drop.classList.add('mOver')})
 drop.addEventListener('dragleave',()=>drop.classList.remove('mOver'))
 drop.addEventListener('drop',event=>{
  event.preventDefault()
  drop.classList.remove('mOver')
  enter(Array.from(event.dataTransfer?.files||[]))
 })
 modal.addEventListener('cancel',event=>{event.preventDefault();close()})
}
