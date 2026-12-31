import type {Project,Deck,Art,Mark} from '../src/types.js'
import {icon} from './icons.js'
import {tr,localizedError} from './i18n.js'

type Issue={page:number,code:string,severity:string,excerpt:string,reason:string,impact:string,fix:string,verify:string}
type Reading={offer:string,doubt:string,action:string}
type Entry={edition:number,created:string,reason:string,format:string,pages:number,restorable:boolean}
type Report={reading:Reading,reader?:Reading,issues:Issue[],links:string[],failed:string[]}
export type Preview={
  html:string,report:Report,history:Entry[],
  display:{edition:number,format:string,brand:string,pages:Deck['pages'],critique:string,changes:string,refinement?:string,ids?:string[],photos?:[number,string][],art:Art,logo?:string,font?:string}
}
type Hooks={
 api:(op:string,args?:Record<string,unknown>)=>Promise<any>,
 save:(project:Project,index:number,release?:boolean)=>Promise<void>,
 fail:(err:unknown)=>void
}
const esc=(v:unknown)=>String(v??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;')
const t=(s:string)=>esc(tr(s))
const num=(n:number)=>String(n).padStart(2,'0')
const version=(n:number)=>'v'+num(n)
export const ratio=(format?:string)=>format==='horizontal'?'16:9':'4:5'
const sheetId=(p:Project,i:number)=>p.narrative?.[i]?.id??'p'+num(i+1)
const stamp=(format?:string)=>format==='horizontal'?t('Reunião')+' · 16:9':t('Mensagem')+' · 4:5'
const action=(key:string,label:string,pic:string,extra='',css='')=>`<button type="button" class="${css}" data-action="${key}" ${extra}>${icon(pic,16)}${t(label)}</button>`
const local=(key:string,label:string,pic:string,extra='',css='')=>`<button type="button" data-local="${key}" class="${css}" ${extra}>${icon(pic,16)}${t(label)}</button>`
const ck=(name:string,label:string,checked=false)=>`<label class="pfCheck"><input type="checkbox" data-flag="${name}" ${checked?'checked':''}>${t(label)}</label>`
const hits=(r:Report)=>r.issues.filter(i=>i.severity==='critical').length+r.failed.length
const important=(r:Report)=>r.issues.filter(i=>i.severity==='important').length
export function proofBar(p:Project,v:Preview){
  const count=hits(v.report)+important(v.report)
  return `<nav class="pfBar" aria-label="${t('Versões')}">
    <button type="button" data-action="history">${icon('layers',18)}${t('Versões')} <b>${version(p.edition)}</b></button>
    <div class="pfFormat" role="group" aria-label="${t('Formato')}">${['vertical','horizontal'].map((f,i)=>action('format',i?'Reunião':'Mensagem',i?'monitor':'file-text',`data-format="${f}" title="${stamp(f)}" aria-pressed="${(p.format??'vertical')===f}"`)).join('')}</div>
    <button type="button" data-action="quality" class="${count?'pending':''}">${icon(count?'triangle-alert':'shield-check',17)}${t('Qualidade')}${count?' · '+count:''}</button>
  </nav>`
}
export function pageTools(p:Project,i:number){
  const id=sheetId(p,i),count=p.locks?.[id]?.length,areas=p.marks?.[id]?.filter(m=>(m.format??'vertical')===(p.format??'vertical')).length
  return `<div class="pfTools">${action('editPage','Editar texto','pencil')}
    ${action('guard',count?'Protegida':'Proteger','lock-keyhole',`aria-pressed="${!!count}"`)}
    <button type="button" data-action="mark" aria-label="${t('Marcar região')}" title="${t('Marcar região')}">${icon('focus',18)}${areas||''}</button></div>`
}
export function proposalChoices(p:Project){
  if(p.proposed!.origins)return `<p>${t('A nova sequência precisa ser aprovada em conjunto.')}</p>`
 return `<p>${t('Escolha quais alterações aplicar.')}</p>`
}
export function proposalFields(){
  const rows=document.querySelectorAll<HTMLInputElement>('[data-revision-field]')
  if(!rows.length)return {}
  const keys=[...rows].filter(c=>c.checked).map(c=>c.dataset.revisionField!)
  const fields=keys.filter(k=>k!=='brand')
  return {keep:[...new Set(fields.map(k=>Number(k.split('/')[0])))],fields,brand:keys.includes('brand')}
}
const checked=(name:string)=>!!document.querySelector<HTMLInputElement>('[data-flag="'+name+'"]')?.checked
export function releaseData(chosen:Preview){
  return {edition:chosen.display.edition,acceptRisks:checked('risk'),showFolder:checked('open'),
    links:checked('links')?chosen.report.links:[]}
}
const field=(name:string,label:string,value:string,limit:number,rows=2,disabled=false)=>`<label>${t(label)}
  <textarea rows="${rows}" maxlength="${limit}" data-edit="${name}" dir="auto" ${disabled?'disabled':''}>${esc(value)}</textarea></label>`
export function rounds(p:Project){
 const {limit,used,stop}=p.rounds??{limit:2,used:0}
 return `<div class="pfRounds"><label>${t('Rodadas automáticas')} · ${used}/${limit}
   <select id="roundLimit">${[0,1,2].map(x=>`<option value="${x}" ${limit===x?'selected':''}>${x}</option>`).join('')}</select></label>
   ${stop||used>=limit?' <small>'+t('A correção automática está pausada. Você pode editar ou usar o chat.')+'</small>':''}</div>`
}
const issueArea=(r:Report)=>`<div class="pfFindings">${r.issues.map(i=>`<article class="issue ${i.severity}">
 <small>${t('Página ')}${num(i.page)} · ${t(i.severity==='critical'?'Problemas críticos':i.severity==='important'?'Pontos de atenção':'Sugestões')}</small>
 <h3>${t(i.reason)}</h3>${i.excerpt?' <blockquote dir="auto">'+esc(i.excerpt)+'</blockquote>':''}
 <p>${t(i.impact)} ${t(i.fix)} ${t(i.verify)}</p></article>`).join('')}
 ${r.failed.map(link=>'<p class="critical">'+esc(link)+' · HTTP 404 / 410</p>').join('')}</div>`
export function releasePanel(p:Project,v:Preview,chosen:Preview){
 const d=chosen.display,r=chosen.report,other=d.edition!==p.edition
 const tested=p.proof?.edition===d.edition?p.checks:undefined
 const inspected=tested?.inspection as {textPerPage:number[]}|undefined
 const savedLinks=tested&&JSON.stringify(p.proof?.links)===JSON.stringify(r.links)
 return `<section class="pfRelease" id="release">
 <div class="pfRow"><div><span class="eyebrow">${t('Conferência')}</span><h2>${t('Liberar o PDF')}</h2></div>
 <label>${t('Versão para entrega')}<select id="releaseVersion">${v.history.filter(item=>item.restorable||item.edition===p.edition).map(item=>`<option value="${item.edition}" ${item.edition===d.edition?'selected':''}>${version(item.edition)} · ${item.pages}${t(' páginas')} · ${ratio(item.format)}${item.edition===p.edition?' · '+t('Versão atual'):''}</option>`).join('')}</select></label></div>
 <div class="pfStatus ${hits(r)?'critical':''}">${icon(hits(r)?'triangle-alert':'shield-check',19)}
 <strong>${hits(r)?hits(r)+' · '+t('Problemas críticos'):t('Sem alertas críticos')}</strong>
 ${important(r)?' · '+important(r)+' '+t('Pontos de atenção'):''}</div>
 ${other?`<p><b>${version(d.edition)} · ${esc(d.brand)}</b> · ${stamp(d.format)}</p>`:''}
 ${r.issues.length||r.failed.length?`<details ${hits(r)||important(r)?'open':''}><summary>${t('Confira os alertas antes de liberar.')}</summary>${issueArea(r)}</details>`:''}
 ${important(r)?ck('risk','Conferi os pontos de atenção e aceito esta versão.'):''}
 ${r.links.length?`<div class="pfLinks">${ck('links','Autorizo os links abaixo no PDF e conferi os destinos.',!!savedLinks)}
   ${r.links.map((url,i)=>`<div class="pfRow"><bdi>${esc(url)}</bdi>${p.linkResults?.[url]?.ok&&p.linkResults[url].edition===d.edition?'✓':''}${action('verifyLink','Testar link','link-2','data-i="'+i+'"')}</div>`).join('')}
   <small>${t('O teste acessa este endereço pela internet.')}</small></div>`:''}
 <div class="pfRow">
 ${action('proof','Gerar prova','scan-eye')} ${tested?`<span>${t('Prova conferida')} · ${Math.round(Number(tested.bytes)/1024)} KB · ${esc(tested.format)} · ${esc(tested.minBodyPt)} pt</span>${action('proofPDF','Abrir prova','eye')}`:''}
 </div>
 ${tested&&inspected?`<p class="muted">${t('Texto extraído')} · ${inspected.textPerPage.length}${t(' páginas')} · ${t('Contraste')} ${tested.minContrast?esc(tested.minContrast)+':1':'—'}</p>`:''}
 <small>${t('Apenas o PDF escolhido fica na pasta de entrega.')}</small>
 ${ck('open','Abrir a pasta ao concluir',p.showFolder)}
 </section>`
}
export function syncRelease(chosen:Preview,hasNotes:boolean){
 const box=document.querySelector<HTMLInputElement>('#check')
 const send=document.querySelector<HTMLButtonElement>('#export')
 if(!box||!send)return
 const r=chosen.report
 box.disabled=hasNotes||!!hits(r)||!!important(r)&&!checked('risk')||!!r.links.length&&!checked('links')
 if(box.disabled)box.checked=false
 send.disabled=!box.checked
 const proof=document.querySelector<HTMLButtonElement>('[data-action=proof]')
 if(proof)proof.disabled=hasNotes
}
export function deliveryTools(){
 return `<div class="pfDownloads">${action('openPDF','Abrir PDF','eye')}${action('html','Baixar HTML','file-text')}${action('report','Relatório interno','list-checks')}</div>`
}
function modal(title:string,body:string,wide=false){
 const dlg=document.createElement('dialog')
 dlg.className='pfModal'+(wide?' wide':'')
 dlg.setAttribute('aria-labelledby','pfTitle')
 dlg.innerHTML=`<div class="pfRow"><h2 id="pfTitle">${t(title)}</h2><button type="button" class="quiet" data-close aria-label="${t('Fechar')}">${icon('x',22)}</button></div>
 ${body}<p role="alert" class="pfError" hidden></p>`
 document.body.append(dlg)
 const get=<T extends HTMLElement=HTMLElement>(s:string)=>dlg.querySelector<T>(s)!
 const on=(k:string,fn:()=>void|Promise<void>)=>{
   const b=get<HTMLButtonElement>('[data-local="'+k+'"]')
   if(!b)return
   b.onclick=async()=>{
     b.disabled=true
     const err=get('.pfError');err.hidden=true
     try{await fn()}catch(e){err.textContent=localizedError(String((e as Error).message));err.hidden=false;err.scrollIntoView({block:'nearest'})}
     finally{b.disabled=false}
   }
 }
 const value=(name:string)=>get<HTMLTextAreaElement>('[data-edit="'+name+'"]').value
 get('[data-close]').onclick=()=>dlg.close()
 dlg.onclose=()=>dlg.remove()
 dlg.showModal()
 return {dlg,get,on,value}
}
function pageFrame(iframe:HTMLIFrameElement,view:Preview,index:number){
 iframe.classList.toggle('landscape',view.display.format==='horizontal')
 const rule=`<style>.sheet:not([data-page="${index+1}"]){display:none!important}.sheet+.sheet{margin:0}body,html{margin:0;overflow:hidden}main{max-width:none}</style>`
 iframe.srcdoc=view.html.replace('</head>',()=>rule+'</head>')
}
const frameLabels={before:'Editar texto',mark:'Marcar região',prev:'Versão anterior',current:'Versão atual',read:'Leitura independente'}
const frame=(key:keyof typeof frameLabels)=>`<iframe sandbox="" title="${t('Prévia')} · ${t(frameLabels[key])}" data-frame="${key}"></iframe>`

export function directEdit(p:Project,v:Preview,i:number,h:Hooks){
 const pg=p.deck!.pages[i],pageId=sheetId(p,i)
 const locked=p.locks?.[pageId]??[]
 const off=(k:string)=>locked.includes('page')||locked.includes(k)
 const {dlg,get,on,value}=modal('Editar texto',`<div class="pfSplit">
 <div class="pfSticky">${frame('before')}<small>${t('Versão atual')} · ${version(p.edition)} · ${num(i+1)}</small></div>
 <div class="pfFields">${field('label','Nome da seção',pg.label,26,1,off('label'))}
 ${field('title','Título',pg.title,76,2,off('title'))}${field('body','Texto de apoio',pg.body,180,4,off('body'))}
 ${pg.points.map((x,j)=>field('pt'+j,tr('Item ')+(j+1),x,55,2,off('points'))).join('')}
 <div class="pfRow">${local('save','Salvar nova versão','save',off('page')?'disabled':'','primary')}</div></div></div>`,true)
 pageFrame(get('iframe'),v,i)
 on('save',async()=>{
   const content={title:value('title'),body:value('body'),label:value('label'),points:pg.points.map((_,j)=>value('pt'+j))}
   const r=await h.api('editPage',{pageId,content})
   dlg.close()
   await h.save(r.project,i)
 })
}
export function protectPage(p:Project,v:Preview,i:number,h:Hooks,mark:boolean){
 const pageId=sheetId(p,i),locked=p.locks?.[pageId]??[],all=structuredClone(p.marks?.[pageId]??[])
 const here=(m:Mark)=>(m.format??'vertical')===(p.format??'vertical')
 const marks=all.filter(here)
 const fields:Record<string,string>={page:'Página inteira',label:'Nome da seção',title:'Título',body:'Texto de apoio',points:'Itens',image:'Imagem'}
 const {dlg,get,on,value}=modal(mark?'Marcar região':'Proteger página',`<div class="pfSplit">
   <div class="pfSticky"><div class="pfCanvas">${frame('mark')}<div class="pfRects"></div><div class="pfDraw" tabindex="0" aria-label="${t('Marcar região')}"></div></div>
   <small>${t('Arraste na página para marcar a região.')}</small></div><div class="pfFields">
   <div class="pfLocks">${Object.entries(fields).map(([k,label])=>ck(k,label,locked.includes(k))).join('')}</div>
   <small>${t('Anotações locais')} · ${stamp(p.format)}</small><div class="pfMarkList"></div>
   ${field('note','Observação','',500,2)}
   <div class="pfRow">${local('add','Marcar região','plus')}${local('save','Salvar proteções','lock-keyhole','','primary')}</div>
   </div></div>`,true)
 pageFrame(get('iframe'),v,i)
 const draw=get('.pfDraw'),list=get('.pfMarkList')
 let start:number[]|undefined,rect:Mark|undefined
 function paint(){
   get('.pfRects').innerHTML=[...marks,...(rect?[rect]:[])].map(({x,y,w,h},j)=>`<b style="inset:${y*100}% auto auto ${x*100}%;width:${w*100}%;height:${h*100}%">${j+1}</b>`).join('')
 }
 function show(){
   paint()
   list.innerHTML=marks.map((m,j)=>`<div class="pfRow"><span>${j+1} · ${esc(m.note)}</span><button type="button" class="quiet" aria-label="${t('Retirar')} ${j+1}" data-del="${j}">${icon('trash-2',16)}</button></div>`).join('')
   for(const b of list.querySelectorAll<HTMLButtonElement>('button'))b.onclick=()=>{marks.splice(Number(b.dataset.del),1);show()}
 }
 function position(e:PointerEvent){
   const a=draw.getBoundingClientRect()
   const bound=(n:number)=>Math.max(0,Math.min(1,n))
   return [bound((e.clientX-a.left)/a.width),bound((e.clientY-a.top)/a.height)]
 }
 draw.onpointerdown=e=>{draw.setPointerCapture(e.pointerId);start=position(e)}
 draw.onpointermove=e=>{
   if(!start)return
   const [x,y]=position(e)
   rect={x:Math.min(x,start[0]),y:Math.min(y,start[1]),w:Math.abs(x-start[0]),h:Math.abs(y-start[1]),note:''}
   paint()
 }
 draw.onpointerup=draw.onpointercancel=()=>{start=undefined;if(rect&&(rect.w<.01||rect.h<.01))rect=undefined;paint()}
 draw.onkeydown=e=>{
   if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Enter'].includes(e.key))return
   e.preventDefault()
   rect??={x:.35,y:.35,w:.3,h:.3,note:''}
   const axis=e.key==='ArrowLeft'||e.key==='ArrowRight'?'x':'y'
   const delta=e.key==='ArrowLeft'||e.key==='ArrowUp'?-.025:.025
   if(e.key==='Enter')get('[data-edit=note]').focus()
   else if(e.shiftKey){const size=axis==='x'?'w':'h';rect[size]=Math.min(1-rect[axis],Math.max(.05,rect[size]+delta))}
   else rect[axis]=Math.min(1-rect[axis==='x'?'w':'h'],Math.max(0,rect[axis]+delta))
   paint()
 }
 function add(){
   if(!rect)throw Error(tr('Arraste na página para marcar a região.'))
   marks.push({...rect,note:value('note'),format:p.format??'vertical'})
   rect=undefined;get<HTMLTextAreaElement>('[data-edit=note]').value=''
   show()
 }
 on('add',add)
 on('save',async()=>{
   if(rect||value('note').trim())add()
   const locks=Object.keys(fields).filter(k=>get<HTMLInputElement>('[data-flag='+k+']').checked)
   const r=await h.api('guard',{pageId,locks,marks:[...all.filter(x=>!here(x)),...marks]})
   dlg.close()
   await h.save(r.project,i)
 })
 show()
}
function comparison(left:string,right:string,a:string,b:string){
 return `<div class="pfCompareText"><div><small>${t(left)}</small><p dir="auto">${esc(a||'—')}</p></div><div><small>${t(right)}</small><p dir="auto">${esc(b||'—')}</p></div></div>`
}
export function history(p:Project,v:Preview,i:number,h:Hooks){
 const previous=v.history.filter(x=>x.edition!==p.edition)
 const {dlg,get,on}=modal('Comparar versões',previous.length?`<div class="pfRow pfHistory"><label>${t('Versão anterior')}
 <select data-version>${previous.map(x=>`<option value="${x.edition}">${version(x.edition)} · ${x.pages}${t(' páginas')} · ${ratio(x.format)}${x.restorable?'':' · '+t('Somente texto')}</option>`).join('')}</select></label>
 <label>${t('Página ')}<select data-pick></select></label>
 <b>${t('Versão atual')} · ${version(p.edition)}</b></div>
 <div class="pfSplit pfPair"><div>${frame('prev')}<small data-left></small></div><div>${frame('current')}<small data-right></small></div></div>
 <div data-deltas></div>
 <p class="muted">${t('A restauração cria uma nova versão e preserva a atual.')}</p>
 <div class="pfRow">${local('restorePage','Restaurar página','rotate-ccw','disabled')}${local('restore','Restaurar versão','layers','disabled','primary')}</div>`:
 `<p>${t('Versão atual')} · ${version(p.edition)} · ${stamp(p.format)}</p><p>${t('Salvar nova versão')} → ${t('Comparar versões')}</p>`,true)
 if(!previous.length)return
 const versionSelect=get<HTMLSelectElement>('[data-version]'),pick=get<HTMLSelectElement>('[data-pick]')
 const prev=get<HTMLIFrameElement>('[data-frame=prev]'),current=get<HTMLIFrameElement>('[data-frame=current]')
 let old:Preview|undefined,active=sheetId(p,i)
 const now=v.display
 const show=()=>{
   if(!old)return
   const before=old.display
   const a=before.ids?.indexOf(active)??(now.ids?.indexOf(active)??i),b=now.ids?.indexOf(active)??i
   const first=before.pages[a],second=now.pages[b]
   const allowed=!!previous.find(row=>row.edition===before.edition)?.restorable
   prev.hidden=!first;current.hidden=!second
   if(first)pageFrame(prev,old,a)
   if(second)pageFrame(current,v,b)
   get('[data-left]').textContent=first?version(before.edition)+' · '+num(a+1):tr('Página ausente nesta versão')
   get('[data-right]').textContent=second?version(p.edition)+' · '+num(b+1):tr('Página ausente nesta versão')
   get<HTMLButtonElement>('[data-local=restore]').disabled=!allowed
   get<HTMLButtonElement>('[data-local=restorePage]').disabled=!first||!second||!allowed
   const visual=(view:Preview['display'],idx:number)=>JSON.stringify([view.art,view.logo,view.font,view.brand,view.format,view.photos?.find(([n])=>n===idx+1)?.[1]])
   const changes=visual(before,a)!==visual(now,b)?['<p>'+t('A arte ou as imagens mudaram.')+'</p>']:[]
   for(const k of ['label','title','body','points'] as const){
     const text=(x:typeof first)=>k==='points'?x?.points.join(' · '):x?.[k]
     if(text(first)!==text(second))changes.push(comparison('Antes','Versão atual',text(first),text(second)))
   }
   get('[data-deltas]').innerHTML=changes.join('')||'<p>'+t('Não houve mudanças nesta página.')+'</p>'
 }
 async function load(){
   versionSelect.disabled=true
   get<HTMLButtonElement>('[data-local=restore]').disabled=true
   get<HTMLButtonElement>('[data-local=restorePage]').disabled=true
   try{
     old=await h.api('compare',{edition:Number(versionSelect.value)})
     const ids=[...new Set([...(now.ids??now.pages.map((_,j)=>sheetId(p,j))),...old!.display.ids??[]])]
     pick.innerHTML=ids.map((id,j)=>`<option value="${esc(id)}" ${active===id?'selected':''}>${num(j+1)} · ${esc((now.pages[j]?.title??id).slice(0,38))}</option>`).join('')
     show()
   }finally{versionSelect.disabled=false}
 }
 const restore=async(single:boolean)=>{
   if(!old||versionSelect.disabled)return
   const r=await h.api('restore',{edition:old.display.edition,...(single?{pageId:active}:{})})
   dlg.close()
   await h.save(r.project,r.project.narrative?.findIndex((x:{id:string})=>x.id===active)??0)
 }
 on('restore',()=>restore(false));on('restorePage',()=>restore(true))
 pick.onchange=()=>{active=pick.value;show()}
 const reload=()=>load().catch(e=>{const message=get('.pfError');message.hidden=false;message.textContent=localizedError(e.message)})
 versionSelect.onchange=reload
 void reload()
}

export function qualityDesk(p:Project,v:Preview,i:number,h:Hooks){
 const r=v.report,reading=r.reader??r.reading,s=p.study!
 const {dlg,on}=modal('Qualidade',`<div class="pfRow"><strong>${t('Leitura independente')} · ${version(p.edition)}</strong>
 ${local('readBlind','Ler sem o briefing','book-open','','primary')}</div>
 ${r.reader?'<h3>'+t('Comparar com o estudo')+'</h3>':'<details><summary>'+t('Comparar com o estudo')+'</summary>'}
 ${comparison('O que a empresa oferece?','Intenção do briefing',reading.offer,s.decision)}
 ${comparison('O que ficou em dúvida?','O que sustentou a decisão',reading.doubt,s.evidence.join(' · '))}
 ${comparison('O que você faria agora?','Decisão e próximo passo',reading.action,s.next)}
 ${r.reader?'':'</details>'}
 <h3>${t('Conferência')}</h3>${!hits(r)?'<p>'+t('Sem alertas críticos')+'</p>':''}
 ${issueArea(r)}
 <div class="pfRow">${[...new Set(r.issues.map(x=>x.page))].filter(n=>n>0).map(n=>`<button type="button" data-local="visit${n}">${icon('arrow-right',16)}${t('Ir para a página')} ${num(n)}</button>`).join('')}</div>
 <p class="muted">${t('As imagens e os dados comerciais precisam de conferência humana.')}</p>`,true)
 for(const issue of r.issues)on('visit'+issue.page,async()=>{dlg.close();await h.save(p,issue.page-1)})
 on('readBlind',()=>{
   dlg.close()
   const panel=modal('Leitura independente',`<div class="pfSplit">
   <div class="pfSticky">${frame('read')}<div class="pfRow">
   ${local('prev','Anterior','chevron-left')}<b data-position></b>${local('next','Próxima','chevron-right')}</div></div>
   <div class="pfFields">${field('offer','O que a empresa oferece?','',800,4)}
   ${field('doubt','O que ficou em dúvida?','',800,3)}
   ${field('action','O que você faria agora?','',800,3)}
   <div class="pfRow">${local('readerText','Baixar pedido para outro chat','download')}${local('readSave','Salvar leitura','save','','primary')}</div></div></div>`,true)
   const prev=panel.get<HTMLButtonElement>('[data-local=prev]'),next=panel.get<HTMLButtonElement>('[data-local=next]')
   let j=0
   function show(delta:number){
     j=Math.min(v.display.pages.length-1,Math.max(0,j+delta))
     panel.get('[data-position]').textContent=num(j+1)+' / '+num(v.display.pages.length)
     pageFrame(panel.get('iframe'),v,j)
     prev.disabled=!j;next.disabled=j===v.display.pages.length-1
   }
   prev.onclick=()=>show(-1);next.onclick=()=>show(1)
   show(0)
   panel.on('readerText',async()=>{
     if(!confirm(tr('Preparar só o texto das páginas? Você decide se quer enviá-lo a outro chat.')))return
     const {visible}=await h.api('readerText',{confirm:true})
     const questions=['O que a empresa oferece?','O que ficou em dúvida?','O que você faria agora?'].map(tr)
     const file=new Blob([questions.join('\n')+'\n\n'+JSON.stringify(visible,null,2)],{type:'text/plain;charset=utf-8'})
     const a=document.createElement('a')
     a.href=URL.createObjectURL(file);a.download='Spectre-'+version(p.edition)+'-review.txt';a.click()
     setTimeout(()=>URL.revokeObjectURL(a.href),30000)
   })
   panel.on('readSave',async()=>{
     const reader={offer:panel.value('offer'),doubt:panel.value('doubt'),action:panel.value('action')}
     const response=await h.api('readBack',reader)
     panel.dlg.close()
     await h.save(response.project,i)
     qualityDesk(response.project,{...v,report:{...r,reader}},i,h)
   })
 })
}
