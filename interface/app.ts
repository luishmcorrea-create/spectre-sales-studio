import {label as connectionLabel} from './link-state.js'
import {localizedError,tr,ui,markup} from './i18n.js'
import {languageTag,lang,localeOptions,setupLanguages,titleFor} from './i18n.js'
import {localeOf,tag,nativeNames,type Locale} from '../src/languages.js'
import {demoFor,hasEdition} from '../src/samples.js'
import {prepareEdition,pickExample} from './edition.js'
import {storyFor} from '../src/narrative.js'
import {bindNarrative,narrativeView} from './narrative.js'
import {initialArt,directionView,bindDirection} from './direction.js'
import {compareProposal,type Proposal} from './refine.js'
import {panel,overview,bindResearch,operation,searchHandoff,type Trace} from './research.js'
import {materialPanel,bindMaterials} from './materials.js'
import {icon} from './icons.js'
import {isAutomatic,isCli,isApi,isChoice,isChat,family,families,routeTitle} from '../src/providers.js'
import {modePicker,setup,automatic,setBadge,handoff,chatUrls,problem,type RequestInfo} from './connect.js'
import {visualPanel,photoSummary} from './visual.js'
import * as proof from './proof.js'
import {blankNotes,amount,perPage,globalNotes,noteSummary,differences} from './feedback.js'
import type { Project, Route, Step, Account, Chat, Summary, Deck, Study, StoryPage, ReportPhase } from '../src/types.js'
import {inlineProgress,phaseMessage,slowProgress,trackProgress} from './progress.js'
import { questions } from '../src/questions.js'
const el=<T extends HTMLElement=HTMLElement>(id:string)=>document.getElementById(id) as T
const root=el('root')
const statusText=el('save')
const esc=(s:unknown)=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;')
const pad=(i:number)=>String(i).padStart(2,'0')
const steps:Record<Step,string>={brief:tr('Briefing'),sources:tr('Materiais'),study:tr('Estudo'),strategy:tr('Estratégia'),art:tr('Direção de arte'),deck:tr('Criação'),review:tr('Revisão'),delivery:tr('Entrega')}
const tips:Record<Step,string>={
 brief:tr('Escreva do seu jeito. O que ainda não souber pode ficar em aberto. Cada resposta é salva localmente.'),
 sources:tr('Toda resposta entra nas instruções. Os novos trechos começam privados. Libere para a IA só o que puder compartilhar com o destino escolhido. Autorize separadamente o que pode entrar na apresentação.'),
 study:tr('A pesquisa usa somente as consultas e destinos autorizados. Revise os resultados e selecione trechos. Sem acesso, escolha Usar só meus materiais. Automático usa o terminal oficial da IA no seu computador. Você também pode copiar e colar pelo chat ou usar uma chave de API. Confira o destino e os textos liberados. Se houver erro, use Continuar pelo chat.'),
 strategy:tr('Leia a recomendação e os cuidados. Em Ver roteiro, edite título, função, argumento e transição. Confira as evidências antes de aprovar a sequência.'),
 art:tr('Compare capa, conteúdo e página de maior risco. Adicione a marca, confira o manual e teste ajustes em Quero refinar. As ilustrações são provisórias. A aprovação salva as regras sem enviar o projeto.'),
 deck:tr('No chat, use a segunda instrução completa. A aprovação do roteiro e da arte já está incluída.'),
 review:tr('Escreva uma orientação para cada trecho que deseja mudar ou peça um ajuste geral. Revise com a IA e compare as versões. Os pedidos são salvos automaticamente.'),
 delivery:tr('Abra o PDF ou a pasta de entrega. Compartilhe somente o PDF. Os arquivos de pesquisa e do projeto são privados.')
}
let listView=false
let p:Project
let trace:Trace[]=[],researchOpen=false
let inProject=false,clicking=false, qlang:keyof typeof questions=lang
type Choice=Exclude<Route,'demo'>
let homeChat:Chat='chatgpt',selectedChat:Chat=homeChat
let pref:Choice|undefined,connection='',revising=false
let job:RequestInfo,route:Route='demo', chat='', repair='',parsed:Study|Deck|undefined
let preview:proof.Preview,chosen:proof.Preview
let page=0, draft:Deck, story:StoryPage[]=[], viewHTML=''
let direction:ReturnType<typeof initialArt>
let checkSamples:ReturnType<typeof bindDirection>
let refining:Record<string,unknown>|undefined,proposal:Proposal|undefined
const artData=()=>({art:direction.art,refinement:direction.refinement,exceptions:direction.exceptions})
const reviewed=()=>Array.from(root.querySelectorAll<HTMLInputElement>('[data-reviewed]:checked')).map(x=>trace[Number(x.dataset.reviewed)].id)
let timer=0, dirty=false, queue=Promise.resolve(), toastTimer=0
let abort:AbortController|undefined
const input=(id:string)=>el<HTMLInputElement>(id)
const dialog=(id:string)=>el<HTMLDialogElement>(id)
const text=(s:string)=>'<p>'+esc(s)+'</p>'
el('exitPreview').innerHTML=icon('x')
el('leftPage').innerHTML=icon('arrow-left')
el('rightPage').innerHTML=icon('arrow-right')
document.querySelector('.helpButton')!.innerHTML=icon('circle-help',20)
document.querySelector('.linkIA span')!.innerHTML=icon('cable',18)
el('busyHint').insertAdjacentHTML('afterbegin',icon('clock',14))
const icons:Record<string,string>={photos:'image',identity:'swatch-book',remove:'trash-2',pdf:'download',folder:'folder-open',export:'download',whole:'messages-square',home:'folders',sample:'circle-play',new:'plus',paste:'copy'}
const btn=(key:string,title:string,cls='',attrs='')=>`<button type="button" data-action="${key}" class="${cls}" ${attrs}>${title.startsWith('←')?icon('arrow-left'):icons[key]?icon(icons[key]):''}${esc(title.replace(/^←\s*|\s*[→↗↓]$/g,'').trim())}${title.endsWith('→')&&!icons[key]?icon('arrow-right'):''}</button>`
const mainButton=(k:string,t:string)=>btn(k,t+'  →','primary')
const line=(a:string,b:string)=>`<div class="actions">${a}${b}</div>`
const field=(label:string,id:string,value:string,max:number,placeholder='')=>`<label>${esc(label)}<input id="${id}" value="${esc(value)}" maxlength="${max}" placeholder="${esc(placeholder)}" dir="auto"></label>`
const area=(label:string,id:string,value:string,max:number,rows=3,placeholder='')=>`<label>${esc(label)}<textarea rows="${rows}" id="${id}" maxlength="${max}" dir="auto" placeholder="${esc(placeholder)}">${esc(value)}</textarea></label>`
const detail=(t:string,body:string,open=false)=>`<details ${open?'open':''}><summary>${esc(t)}</summary><div class="detail">${body}</div></details>`
const select=(title:string,id:string,items:Record<string,string>,val:string)=>`<label>${esc(title)}<select id="${id}">${Object.entries(items).map(([k,v])=>`<option value="${k}" ${val===k?'selected':''}>${v}</option>`).join('')}</select></label>`
function notify(message:string,error=false){
 const t=el('toast'); t.hidden=false; t.textContent=message; t.className=error?'warn':''
 clearTimeout(toastTimer); toastTimer=window.setTimeout(()=>{t.hidden=true},error?8500:3600)
}
function failure(e:unknown){
 const message=e instanceof Error?e.message:tr('Algo deu errado.')
 notify(message==='Failed to fetch'?tr('O estúdio local parou. Abra novamente o Spectre e retome o projeto.'):message,true)
}
function apiError(message:string){
 return Object.assign(Error(localizedError(message)),{missingBrowser:message?.includes('instale Chrome')})
}
// Uma linha pode chegar em vários blocos de rede, inclusive no meio de um
// caractere. Só a última linha contém o resultado ou o erro da operação.
async function readWork(r:Response,report:ReportPhase,signal?:AbortSignal){
 const interrupted=()=>Error(tr('A resposta do estúdio foi interrompida. Confira o projeto antes de tentar de novo.'))
 if(!r.body)throw interrupted()
 const reader=r.body.pipeThrough(new TextDecoderStream()).getReader()
 let buffer=''
 try{
   while(true){
     const {done,value}=await reader.read()
     if(done)throw interrupted()
     buffer+=value
     if(!value.includes('\n'))continue
     let end
     while((end=buffer.indexOf('\n'))!==-1){
       const event=JSON.parse(buffer.slice(0,end))
       buffer=buffer.slice(end+1)
       if(typeof event.error==='string')throw apiError(event.error)
       if(Object.hasOwn(event,'result'))return event.result
       report(event.phase)
     }
   }
 }catch(error){
   signal?.throwIfAborted()
   if(error instanceof SyntaxError||error instanceof TypeError)throw interrupted()
   throw error
 }finally{reader.releaseLock()}
}
async function api(op:string,data:Record<string,unknown>={},signal?:AbortSignal,report?:ReportPhase) {
 const stop=report?undefined:slowProgress(op)
 try{return await request(op,data,signal,report)}
 finally{stop?.()}
}
async function request(op:string,data:Record<string,unknown>,signal?:AbortSignal,report?:ReportPhase) {
 if(op==='brief')data={...data,questionLocale:qlang}
 const r=await fetch('/api',{method:'POST',headers:{'Content-Type':'application/json','X-Prism':document.querySelector<HTMLMetaElement>('meta[name=prism]')!.content,Accept:report?'application/x-ndjson':'*/*'},
 body:JSON.stringify({op,...(inProject?{id:p.id,rev:p.rev}:{}),...data}),signal})
 if(r.ok&&(op==='pdf'||op==='proofPDF'))return r.blob()
 if(r.ok&&report&&r.headers.get('content-type')?.startsWith('application/x-ndjson'))return readWork(r,report,signal)
 const json=await r.json()
 if(!r.ok)throw apiError(json.error)
 return json
}
function download(blob:Blob,name:string){
 const url=URL.createObjectURL(blob),a=document.createElement('a')
 a.href=url;a.download=name;a.click()
 setTimeout(()=>URL.revokeObjectURL(url),30000)
}
function show(html:string) {
 root.innerHTML=html
 root.focus({preventScroll:true})
 window.scrollTo(0,0)
 document.title=(inProject?(p.brief.name||steps[p.step])+' · ':'')+'Spectre Sales Studio'
}
function markSaved() {
 statusText.textContent=inProject?tr('Salvo no computador'):tr('Estúdio local')
 statusText.classList.remove('changed')
}
// A aba guarda só os identificadores confirmados. Credenciais e consentimento
// de envio nunca fazem parte dessa preferência.
const preferenceKey='spectre.ai.selection.v1'
function rememberChoice(provider?:Choice,chat:Chat=homeChat){
 pref=provider
 homeChat=chat
 if(!inProject)setBadge(pref,homeChat)
 try{
  if(provider)sessionStorage.setItem(preferenceKey,JSON.stringify({provider,chat}))
  else sessionStorage.removeItem(preferenceKey)
 }catch{/* O estúdio também funciona com armazenamento do navegador bloqueado. */}
}
function restoreChoice(){
 try{
  const value=JSON.parse(sessionStorage.getItem(preferenceKey)||'null')
  if(isChoice(value?.provider)&&isChat(value?.chat)){
   pref=value.provider
   homeChat=family(value.provider,value.chat)
  }
 }catch{/* Sem uma opção válida, a escolha será solicitada antes do briefing. */}
}
async function startPresentation(){
 // Uma chave esquecida em outra aba não conta como conexão ativa.
 if(isApi(pref)&&!(await api('account',{provider:pref})).active)rememberChoice()
 if(!pref){
  const choice=await setup(api,families[homeChat].cli,false,homeChat,true)
  if(!choice)return
  rememberChoice(choice.provider,choice.chat)
 }
 await move('new',{sample:false,provider:pref,chat:homeChat,language:lang})
}
async function home(){
 const {items,unavailable}:{items:Summary[],unavailable:number}=await api('list')
 inProject=false
 revising=false
 setBadge(pref,homeChat)
 history.replaceState(null,'',location.pathname)
 markSaved()

 const projects=items.map(s=>{
   const title=s.name||tr('Sem título'),done=s.step==='delivery'
   const updated=new Date(s.updated)
   const time=updated.toLocaleString(languageTag,{day:'numeric',month:'short',year:'numeric',hour:'2-digit',minute:'2-digit'})
   return `<button data-action="load" data-id="${esc(s.id)}" class="project ${done?'done':''}">
    <span class="folderIcon">${icon(done?'file-check':s.sample?'presentation':'folder',25)}</span>
    <span class="projectInfo"><strong dir="auto">${esc(title)}</strong><time datetime="${esc(s.updated)}">${s.sample?tr('Exemplo')+' · ':''}${time}</time></span>
    <span class="phase">${done?tr('PDF pronto'):esc(steps[s.step])}</span>${icon('arrow-up-right')}</button>`
 }).join('')
 show(ui`<div class="desk ${items.length?'returning':''}"><section class="hero">
 <img class="glass" src="/ui/eclipse.webp" fetchpriority="high" alt="">
 <div class="heroText"><span class="eyebrow"><span class="spectrum" aria-hidden="true"></span>Apresentações comerciais</span>
 <h1>${titleFor('home','O que convence<br><i>seu cliente?</i>')}</h1>
 <p>Transforme oito respostas em uma estratégia de venda e um PDF com a IA que você já usa.</p>
 <div class="trio">${btn('new',tr('Criar apresentação'),'primary')}${btn('sample',tr('Explorar exemplo'),'secondary')}</div></div></section>
 <section class="shelf" aria-labelledby="recent"><div class="row"><h2 id="recent">${items.length?tr('Projetos recentes'):tr('Como funciona')} ${items.length?`<small>${items.length}</small>`:''}</h2>
 ${items.length?ui`<div class="tools">${items.length>3?ui`<label class="search">${icon('search',17)}<input type="search" placeholder="Buscar projetos" id="search" aria-label="Buscar projetos"></label>`:''}
 <div class="switches" role="group" aria-label="Exibição dos projetos">${['layout-grid','list'].map((k,i)=>`<button data-action="view" data-i="${i}" aria-pressed="${i===Number(listView)}" aria-label="${i?tr('Lista'):tr('Grade')}" title="${i?tr('Lista'):tr('Grade')}">${icon(k)}</button>`).join('')}</div></div>`:''}</div>
 ${items.length?ui`<div class="library ${listView?'list':''}">${projects}</div><p id="noResult" hidden role="status">Nenhum projeto encontrado. Tente outro nome.</p>`:
 ui`<details class="guide"><summary class="first"><img src="/ui/lentes.webp" alt=""><span><b>Do briefing ao PDF</b><span class="description">Você traz o contexto, aprova a estratégia e orienta os ajustes.</span></span>
 <span class="guideAction"><span>Ver as etapas</span>${icon('chevron-down')}</span></summary>
 <div class="guideSteps"><div><b>01 · Contexto</b><p>Responda às oito perguntas e escolha quais documentos a IA poderá consultar.</p></div>
 <div><b>02 · Estratégia e arte</b><p>Revise o estudo, aprove a sequência e defina as cores, o logo e as imagens.</p></div>
 <div><b>03 · Revisão e entrega</b><p>Peça mudanças com suas palavras, compare as versões e baixe o PDF.</p></div></div>
 <p>Para testar sem internet ou conta, escolha <strong>Explorar exemplo</strong>.</p></details>`}
 ${unavailable?text(tr('Alguns projetos não puderam ser abertos. Arquivos preservados.')):''}</section>
 <footer><span>${icon('hard-drive',16)}Projetos salvos neste computador</span><span>Gratuito e sem cadastro</span></footer></div>`)
}
function shell(title:string,description:string,body:string){
 const current=Object.keys(steps).indexOf(p.step)
 const symbols=['notebook-pen','files','scan-eye','workflow','palette','layers','message-square','file-check']
 const rail=Object.entries(steps).map(([k,v],i)=>`<li class="${current===i?'current':current>i?'past':''}" ${k===p.step?'aria-current="step"':''}>${icon(symbols[i],18)}${v}${i<current?icon('check',16):''}</li>`).join('')
 const name=esc(p.brief.name||tr('Novo projeto'))
 const qattr=p.step==='brief'?' lang="'+tag(qlang)+'" dir="auto"':''
 const heading=`<h1${qattr}>${title}</h1>${p.exported&&p.step!=='delivery'?markup('<p class="previous">A pasta de entrega conserva a versão anterior até você liberar o próximo PDF.</p>'):''}${description?`<p class="lead"${qattr}>${esc(description)}</p>`:''}`
 show(`<div class="studio stage-${p.step}"><aside class="rail">
 <div class="projectMark"><span class="eyebrow">${p.sample?tr('Exemplo fictício'):tr('Projeto')}</span><h3 dir="auto" id="railName">${name}</h3></div>
 <ol>${rail}</ol><img class="lenses" src="/ui/lentes.webp" alt=""></aside>
 <div class="work"><div class="row sectionTop"><span class="eyebrow">${icon(symbols[current],16)} ${steps[p.step]}</span>
 <details class="trip"><summary>${steps[p.step]} ${icon('chevron-down',16)}</summary><ol>${rail}</ol></details>
 ${btn('home',p.step==='brief'||p.step==='sources'||p.step==='review'?tr('Salvar e sair'):tr('Meus projetos'),'quiet')}</div>
 ${p.step==='brief'?body.replace('<!--question-->',()=>heading):heading+body}</div></div>`)
 markSaved()
}
function brief(){
 const i=p.question, [question,hint]=questions[qlang][i],b=p.brief
 const tabs=b.answers.map((a,j)=>btn('question',pad(j+1),i===j?'selected':a.trim()?'answered':'',`data-i="${j}" aria-label="${esc(tr('Pergunta '+(j+1)+(a.trim()?', respondida':'')))}" title="${esc(questions[qlang][j][0])}" ${i===j?'aria-current="step"':''}`)).join('')
 shell(esc(question),hint,ui`<section class="questionBox"><div class="row progressRow"><div class="progress" aria-label="Perguntas" role="group">${tabs}</div>
 <label class="language">${icon('globe',16)}<select id="qlang" aria-label="Idioma das perguntas">${localeOptions(qlang)}</select></label></div>
 <!--question-->
 ${i===0?field(tr('Nome do projeto'),'name',b.name,80,tr('Sua empresa ou oferta')):''}
 ${area(tr('Resposta '+(i+1)+' de 8'),'answer',b.answers[i],2200,4,tr('Escreva com suas palavras. Se preferir, deixe em aberto.'))}
 <div class="row footnote"><span>Você pode voltar e revisar depois.</span><span id="characters">${b.answers[i].length} / 2200</span></div>
 ${line(i?btn('prev',tr('← Anterior'),'quiet'):btn('home',tr('← Voltar ao início'),'quiet'),mainButton('next',i===7?tr('Conferir respostas'):tr('Continuar')))}</section>`)
}
function sampleNotice(){
 if(!p.sample)return ''
 const note=p.brief.sources.find(s=>!s.share&&s.name==='nota-comercial.md')
 const sheet=p.brief.sources.find(s=>s.name==='ficha-de-amostra.md')
 if(hasEdition(p)){
   const {brief,study}=demoFor(p)
   const old=note?.text.match(/^> (.+)/m)?.[1]
   if(!old||!brief.sources.every((s,i)=>s.text===p.brief.sources[i]?.text))return ''
   return ui`<section class="notice"><span class="eyebrow">Conferência local · Exemplo</span><p dir="auto"><del>${esc(old)}</del></p><p dir="auto">${esc(study.warnings[0])}</p></section>`
 }
 const demo=p.brief.language==='pt-BR'?undefined:demoFor(p)
 const outdated=demo?note?.text.match(/^> (.+)/m)?.[1]:note?.text.match(/^> +(.*chega em dois dias[.])/im)?.[1]
 const current=demo?demo.deck.pages[3].body:sheet?.text.replaceAll('**','').match(/Em até dois dias úteis [^.]+responde ao pedido[^.]+[.]/i)?.[0]
 if(!outdated||!current)return ''
 return markup('<section class="notice"><span class="eyebrow">Conferência local · Exemplo</span><h3>Até dois dias úteis para responder</h3><p><del>')+esc(outdated)+'</del></p><p>'+esc(current)+markup('</p><small>O prazo de entrega é outro. A regra de comparação deste exemplo usa a ficha vigente e a nota antiga. A nota fica fora das instruções.</small></section>')
}
function outputLanguage(b:Project['brief']){
 const supported=localeOf(b.language)
 const initial=p.sample&&supported?demoFor(p,supported).brief:null
 const canSwitch=initial&&!p.research&&b.language===initial.language&&b.name===initial.name&&b.market===initial.market&&
   b.answers.every((s,i)=>s===initial.answers[i])&&b.sources.length===initial.sources.length&&b.sources.every((s,i)=>{
    const ref=initial.sources[i]
    return s.name===ref.name&&s.text===ref.text&&s.share===ref.share&&s.publish===ref.publish
   })
 if(canSwitch)return `<label>${tr('Idioma do exemplo')}<select id="exampleLanguage">${localeOptions(supported!,true)}</select></label>`
 return `<label>${tr('Idioma da peça')}<input list="outputLanguages" id="language" value="${esc(b.language)}" maxlength="50" placeholder="${languageTag}" dir="auto"></label>
 <datalist id="outputLanguages"><option value="ar">العربية</option>${(Object.keys(nativeNames) as Locale[]).map(k=>`<option value="${tag(k)}">${nativeNames[k]}</option>`).join('')}</datalist>`
}
function sources(){
 const b=p.brief
 const summary=b.answers.map((a,i)=>`<div class="answer"><div><b lang="${tag(qlang)}" dir="auto">${i+1}. ${esc(questions[qlang][i][0])}</b><p dir="auto">${esc(a||tr('Em aberto'))}</p></div>${btn('question',tr('Editar'),'quiet','data-i="'+i+'"')}</div>`).join('')
 shell(titleFor('sources','O que a IA pode <i>usar?</i>'),tr('Confira o contexto. As respostas entram na instrução. Escolha os trechos que a IA pode ler e os que podem entrar no PDF.'),`
 <div class="fields">${field(tr('Projeto'),'name',b.name,80,tr('Nome'))}${outputLanguage(b)}${field(tr('Mercado'),'market',b.market,80,tr('Região ou segmento'))}</div>
 ${detail(tr('Conferir as oito respostas'),summary)}
 ${materialPanel(b.sources,p.sample)}
 ${sampleNotice()}${line(btn('question',tr('← Briefing'),'','data-i="0"'),mainButton('prepare',p.sample?tr('Preparar estudo'):tr('Planejar pesquisa')))}`)
 bindMaterials(root,b.sources,async(name,data)=>{await flush();return api('extract',{name,data})},scheduleSave,failure)
}
async function investigate(){
 const plan=await api('plan')
 const hasRuns=!!p.research?.runs.length
 researchOpen=true
 shell(hasRuns?titleFor('chooseSources','Quais fontes <i>usar?</i>'):titleFor('research','O que vale <i>investigar?</i>'),
  hasRuns?tr('Confira o que foi lido. Um resumo não substitui o original.'):tr('Antes de gerar o estudo, investigue a decisão de compra, o mercado e a forma de apresentar sua oferta.'),
  panel(p,plan))
 bindResearch(p,plan,changed)
}
async function runResearch(kind:string,id?:string){
 if(kind==='removeReference'&&!confirm(tr('Remover este trecho da pesquisa atual?')))return
 if(kind==='limited'&&p.research?.runs.length&&!confirm(tr('Gerar uma análise sem usar os resultados da web? Eles continuam disponíveis para nova revisão.')))return
 const payload=operation(kind,id)
 if(kind!=='collectResearch'){await move('research',payload);return}
 const result=await work(tr('Pesquisando fontes…'),payload,'research')
 await openProject(result.project)
}
function makeRoute(){
 setBadge(route==='demo'?undefined:route,selectedChat)
 const preview=detail(tr('Ver a instrução completa · ')+job.prompt.length.toLocaleString(languageTag)+tr(' caracteres'),`<pre>${esc(job.prompt)}</pre>`)
 const approved=p.brief.sources.filter(f=>f.share).map(f=>esc(f.name)).join(', ')
 const send=ui`<p class="muted">Inclui as oito respostas, o contexto${p.step==='deck'?tr(', o roteiro, a paleta aprovada e as descrições autorizadas de marca e fotos'):''}${approved?' e '+approved:tr('. Sem anexos')}. Confira as permissões para o destino escolhido.</p>${preview}`
 const tabs=modePicker(route,!!job.demo,selectedChat)
 let content=''
 if(route==='demo')content=ui`<div class="paper demoPanel"><div><span class="eyebrow">Exemplo offline</span><h2 dir="auto">${esc(p.brief.name)}</h2><p>${hasEdition(p)?esc(demoFor(p).study.decision):p.step==='study'?tr('Descubra como a oficina fictícia pode apresentar suas peças a restaurantes.'):tr('Confira como a estratégia e a direção de arte se transformam nas páginas da oficina.')} Sem chamadas à IA. O exemplo usa textos preparados e suas edições diretas. Orientações livres exigem uma IA.</p>${mainButton('accept',p.step==='study'?tr('Ver estudo pronto'):tr('Ver páginas prontas'))}</div><img class="demoArt" src="/ui/${p.step==='study'?'eclipse':'lentes'}.webp" alt=""></div>`
 if(isAutomatic(route))content=automatic(route,job,send)
 if(route==='manual')content=ui`<div class="paper"><span class="eyebrow">Troca ${p.step==='study'?1:2} de 2 · Chat</span><h2>Leve a instrução ao seu chat</h2>${send}
 ${handoff(selectedChat)}
 <h3>Traga a resposta do chat</h3>
 <button data-action="paste">Colar e conferir resposta</button>
 ${area(tr('Resposta completa'),'chat',chat,100000,6,tr('Cole o retorno do chat aqui…'))}
 <div class="trio">${btn('parse',tr('Conferir resposta'))}<label class="upload">Importar resposta<input id="import" type="file" accept=".json,.txt,.md"></label></div>
 <div id="validation" role="status"></div></div>`
 shell(p.step==='study'?titleFor('study','Como fazer o <i>estudo?</i>'):titleFor('deck','Vamos criar as <i>páginas.</i>'),p.step==='study'?(p.research?tr('Confira as fontes e o pedido antes de enviar à IA. A coleta na web e a análise são etapas separadas.'):tr('O exemplo usa informações fictícias e funciona sem internet.')):tr('A segunda tarefa usa a sequência aprovada e pede à IA que critique e corrija o texto antes de devolver as páginas.'),
 (p.step==='study'?overview(p):p.reusable?markup('<section class="notice"><h3>Manter o texto atual</h3><p>Aplique a nova arte às páginas que você já conferiu. O conteúdo permanece igual e você não usa a cota da IA.</p>')+btn('recompose',tr('Aplicar só a arte'))+'</section>':'')+tabs+content+(p.step==='deck'&&p.study?detail(tr('Roteiro aprovado · ')+p.study.story.length+tr(' páginas'),'<ol>'+p.study.story.map(x=>'<li>'+esc(x.title)+'</li>').join('')+'</ol>'):'')+line(btn('back',p.step==='study'?tr('← Materiais'):tr('← Direção de arte')),'' ))
 if(auto())void detect()
 if(route==='manual'&&(repair||parsed))validation()
}
let connected=false
function auto(){return isAutomatic(route)}
async function detect(){
 connected=false;connection=''
 const title=el('codexTitle'),detail=el('codexDetail')
 const send=input('send'),consent=input('consent')
 send.disabled=true;consent.disabled=true;consent.checked=false
 if(send.dataset.paused){title.textContent=tr('Envio pausado');detail.innerText=tr('Ajuste o limite ou escolha a troca manual.');return}
 const pending=inlineProgress(detail,routeTitle(route)+' · '+(isCli(route)?tr('Verificando a instalação local…'):tr('Consultando as opções deste computador…')))
 try{
   const current=route
   const f=families[family(current)]
   if(isCli(current)){
     const s=await api('detect',{provider:current})
     if(!title.isConnected)return
     title.textContent=s.available?f.tool+' · '+connectionLabel(s.tested?'tested':'local'):tr('Conexão indisponível')
     detail.textContent=[s.source,s.auth,s.version?'CLI '+s.version:'',s.detail,
       s.available&&!s.tested?connectionLabel(s.ready?'pending':'required'):''].filter(Boolean).map(localizedError).join(' · ')
     connected=s.ready
     connection=s.token
   }else{
     const s:Account=await api('account',{provider:current})
     if(!title.isConnected)return
     const destination=current==='openai'?f.company:f.chat
     title.textContent=s.active?destination+' · '+connectionLabel('tested'):(s.stored?tr('Reativar '):tr('Conectar '))+destination
     detail.textContent=s.model+' · '+(s.active?tr('Confira o pedido antes de autorizar o envio.'):s.stored?tr('Teste a chave protegida para começar esta sessão.'):tr('Use uma chave de ')+f.company+tr(' e teste com uma palavra fictícia.'))
     connected=s.active
     connection=s.token
   }
   consent.disabled=!connected
 }catch(e){if(title.isConnected)problem((e as Error).message)}
 finally{pending.stop()}
}
function showJob(){if(refining)refineScreen();else if(revising)revisionScreen();else makeRoute()}
async function requestAI(revision:boolean){
 const data={route,chat:selectedChat,key:job.key,confirm:auto()&&input('consent').checked,text:route==='manual'?chat:'',revision,connection}
 if(!auto())return api(revision?'propose':'accept',data)
 try{return await work(revision?tr('Revisando seus pedidos…'):p.step==='study'?tr('Analisando a venda…'):tr('Escrevendo e revisando…'),data)}
 catch(e){
   const message=e instanceof Error&&e.name!=='AbortError'?e.message:tr('Solicitação interrompida. Confira o consumo antes de repetir.')
   try{job.budget=await api('budget')}catch{}
   showJob();problem(message)
   return null
 }
}
async function validateChat(){
 const current=chat
 try{
   const r=await api('parse',{text:current})
   if(current!==chat)return
   parsed=r.result;repair=''
 }catch(e){
   if(current!==chat)return
   parsed=undefined;repair=(e as Error).message
 }
 validation()
}
function validation(){
 el('validation').innerHTML=parsed?ui`<section class="notice"><span class="eyebrow">Estrutura válida</span>
 ${'decision' in parsed?ui`<h3>${esc(parsed.decision)}</h3><p>${esc(parsed.strategy)}</p><p>${parsed.story.length} páginas · ${parsed.evidence.length} evidências · ${parsed.warnings.length} cuidados</p>${text(parsed.art.concept)}`:`<h3>${esc(parsed.brand)}</h3>${text(parsed.pages.map(x=>x.title).join(' / '))}${text(parsed.changes)}`}
 ${mainButton('accept',tr('Usar esta resposta'))}</section>`:
 ui`<section class="notice"><h3>Revise o retorno</h3>${text(repair)}${btn('fix',tr('Copiar pedido de correção'))}</section>`

el('validation').scrollIntoView({block:'nearest'})
}
function strategy(){
 shell(titleFor('strategy','O argumento de <i>venda.</i>'),'',narrativeView(p,story,trace,tr(routeTitle(p.studyVia!)),photoSummary(p),sampleNotice()))
 bindNarrative(p,story,trace,changed,beginRefine)
}
function showArt(){
 shell(titleFor('art','A direção de <i>arte.</i>'),'',directionView(p,direction))
 checkSamples=bindDirection(p,direction,{api,dirty:changed,fail:failure,ai:beginRefine})
}
function beginRefine(instruction:string,pageId?:string){
 if(clicking||refining)return
 const payload={instruction,pageId,...(p.step==='art'?artData():{narrative:story})}
 if(p.step==='strategy')p.checkedClaims=reviewed()
 clicking=true
 api('refinePrompt',payload).then(response=>{
  job=response;refining=payload;proposal=undefined
  route=p.preferred||(p.route==='demo'?'manual':p.route)
  selectedChat=family(route,p.chat||selectedChat)
  chat='';repair='';refineScreen()
 }).catch(failure).finally(()=>{clicking=false})
}
function refineScreen(){
 setBadge(route==='demo'?undefined:route,selectedChat)
 const aim=p.step==='art'?tr('a direção de arte'):tr('o roteiro')
 if(proposal){
   shell(markup('Compare a <i>proposta.</i>'),tr('Só o rascunho muda ao aplicar. A aprovação continua com você.'),compareProposal(p,story,p.step==='art'?direction.art:undefined,proposal))
   changed()
   return
 }
 const preview=markup('<p>Confira o briefing, o estudo, o roteiro e os textos autorizados antes de compartilhar. Arquivos de imagem e fontes tipográficas ficam aqui.</p>')+
   detail(tr('Ver a instrução completa'),'<pre>'+esc(job.prompt)+'</pre>')
 const action='askRefine'
 const form=isAutomatic(route)?automatic(route,job,preview,action):
   markup('<section class="paper"><h2>Leve a instrução ao seu chat</h2>')+preview+handoff(selectedChat)+
   area(tr('Resposta do chat'),'refineText',chat,100000,6,tr('Cole o JSON completo…'))+
   '<div class="trio">'+btn(action,tr('Conferir proposta'),'primary')+markup('<label class="upload">Importar resposta<input id="import" type="file" accept=".json,.txt,.md"></label></div>')+
   (repair?text(repair)+btn('fix',tr('Copiar pedido de correção')):'')+'</section>'
 shell(markup('Refinar com <i>IA.</i>'),tr('Confira o pedido para ajustar ')+aim+tr('. Nada será aplicado sem você comparar a proposta.'),
   text(String(refining!.instruction))+modePicker(route,false,selectedChat)+form+line(btn('leaveRefine',tr('← Voltar sem aplicar')),''))
 changed()
 if(auto())void detect()
}
async function askRefine(){
 const data={...refining,key:job.key,route,confirm:auto()&&input('consent').checked,connection,text:route==='manual'?chat:''}
 try{
   const result=auto()?await work(tr('Preparando uma proposta…'),data,'refine'):await api('refine',data)
   if(result.repair!==undefined){
     route='manual';repair=localizedError(result.message);chat=result.repair
   }else proposal=result.proposal
   refineScreen()
 }catch(err){
   if(auto()){
     job.budget=await api('budget');refineScreen()
     problem(err instanceof Error&&err.name!=='AbortError'?err.message:tr('Pedido interrompido. Confira o uso antes de repetir.'))
   }else throw err
 }
}
function leaveRefine(apply:boolean){
 const target=refining?.pageId
 if(apply&&proposal?.art)direction.art=proposal.art
 if(apply&&proposal?.narrative)story=proposal.narrative
 refining=undefined;proposal=undefined;chat='';repair=''
 setBadge(p.preferred,selectedChat)
 if(p.step==='art')showArt()
 else {
   strategy()
   const i=story.findIndex(item=>item.id===target)
   if(i>=0)root.querySelector<HTMLButtonElement>('#nGrid nav [data-page="'+i+'"]')?.click()
   else {el('sequence').focus();el('sequence').scrollIntoView({block:'start'})}
 }
 changed()
}
async function refreshPreview(edition?:number){
 preview=await api('preview')
 viewHTML=preview.html
 const selected=edition??p.proof?.edition
 chosen=p.step==='review'&&selected&&selected!==p.edition&&preview.history.some(x=>x.edition===selected&&x.restorable)?
   await api('preview',{edition:selected}):preview
}
function proofHooks(){
 return {api,fail:failure,save:async(project:Project,index:number,release=false)=>{
  await openProject(project,index)
  root.querySelector(release?'#release':'.pfBar')?.scrollIntoView({block:'start'})
 }}
}
async function openPDF(op:string){
 const url=URL.createObjectURL(await api(op))
 const link=document.createElement('a')
 link.href=url;link.target='_blank';link.rel='noopener';link.click()
 setTimeout(()=>URL.revokeObjectURL(url),120000)
}
function frame(html:string,i:number,target='page'){
 const rule=markup('<style>.sheet:not([data-page="')+(i+1)+markup('"]){display:none}.sheet+.sheet{margin:0}body,html{margin:0;overflow:hidden}</style>')
 el(target).classList.toggle('landscape',preview.display.format==='horizontal')
 el<HTMLIFrameElement>(target).srcdoc=html.replace('</head>',rule+'</head>')
}
function inspectPages(from:number){
 const modal=dialog('inspect')
 let i=from
 const move=(delta:number)=>{
  i=Math.max(0,Math.min(draft.pages.length-1,i+delta))
  frame(viewHTML,i,'largePage')
  el('position').textContent=tr('Página ')+(i+1)+tr(' de ')+draft.pages.length
  input('leftPage').disabled=!i
  input('rightPage').disabled=i===draft.pages.length-1
 }
 el('leftPage').onclick=()=>move(-1)
 el('rightPage').onclick=()=>move(1)
 el('exitPreview').onclick=()=>modal.close()
 modal.onkeydown=e=>{
  if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();move(e.key==='ArrowLeft'?-1:1)}
 }
 modal.onclose=()=>el<HTMLIFrameElement>('largePage').removeAttribute('srcdoc')
 move(0)
 modal.showModal()
}
function review(){
 revising=false
 if(p.proposed){
   const {changed,html}=differences(p)
   shell(markup('Compare as <i>mudanças.</i>'),changed?changed+(changed===1?tr(' trecho revisado.'):tr(' trechos revisados.'))+tr(' A versão atual continua disponível até você aprovar.'):tr('A IA não sugeriu trocar o texto. Confira a justificativa.'),(changed?proof.proposalChoices(p):'')+html+
     line(btn('discard',tr('← Rever pedidos')),changed?mainButton('apply',tr('Aprovar nova versão')):btn('clearNotes',tr('Manter versão atual'))))
   return
 }
 p.notes??=blankNotes(draft)
 const tabs=draft.pages.map((_,i)=>btn('goto',pad(i+1),i===page?'selected':'',`data-i="${i}" title="${esc(draft.pages[i].title)}" aria-label="Página ${i+1}" ${i===page?'aria-current="page"':''}`)).join('')
 shell(titleFor('review','O que você quer <i>ajustar?</i>'),tr('Escreva o que quer mudar em cada página ou no conjunto. Envie todos os pedidos de uma vez.'),
 ui`${proof.proofBar(p,preview)}<div class="row navEdit"><div class="progress">${tabs}</div>${btn('whole',tr('Orientação geral'),'quiet')}</div>
 <div class="compose"><div><iframe sandbox id="page" title="Prévia da página ${page+1}"></iframe>
 <div class="row">${btn('prevpage','←','',`aria-label="${esc(tr('Anterior'))}" ${page===0?'disabled':''}`)}<button type="button" class="quiet" data-action="inspect" title="Ampliar prévia">${icon('expand',16)} Ampliar · ${page+1}/${draft.pages.length}</button>${btn('nextpage','→','',`aria-label="${esc(tr('Próxima'))}" ${page===draft.pages.length-1?'disabled':''}`)}</div></div>

<div class="editor">${proof.pageTools(p,page)}${perPage(p.notes,page)}

<div class="trio">${btn('photos',tr('Foto desta página'))}${btn('identity',tr('Marca e imagens'),'quiet')}${p.storyRevision||p.study?.story.length===p.deck!.pages.length?btn('artOnly',tr('Alterar só a arte'),'quiet'):''}</div></div></div>
 ${globalNotes(p.notes)}${proof.rounds(p)}
 ${detail(tr('Crítica e correções da IA'),text(draft.critique)+text(draft.changes))}${p.sample?detail(tr('Conferência do exemplo'),sampleNotice()):''}
 <p class="muted">Confira as informações, o produto e a legibilidade das páginas. A conferência automática identifica apenas parte das restrições.</p>

${proof.releasePanel(p,preview,chosen)}<label class="check"><input type="checkbox" id="check">Conferi o conteúdo, as permissões e o visual. Quero liberar esta versão em PDF.</label>
 ${line(btn('back',tr('← Refazer criação')),btn('export',tr('Exportar PDF  →'),'primary','id="export" disabled'))}
 <section id="manualPrint" hidden class="notice"><h3>Salve pelo navegador</h3>

<p>O Spectre não encontrou Chrome, Edge ou Chromium para conferir o PDF. Baixe as páginas, abra o arquivo no navegador e use Imprimir → Salvar como PDF. Inclua os fundos, desative cabeçalhos e rodapés e confira os cortes. Esta cópia não passa pela validação automática.</p>
 ${btn('printCopy',tr('Baixar páginas para impressão'))}</section>`)
 frame(viewHTML,page);counts()
}
function counts(){
 const notes=p.notes!, total=amount(notes)
 const node=el('counter')
 node.textContent=total?total+' '+(total===1?tr('pedido no projeto'):tr('pedidos no projeto')):tr('Sem alterações pendentes')
 input('revise').disabled=!total;input('clearNotes').disabled=!total
 proof.syncRelease(chosen,!!total)
 document.querySelectorAll<HTMLElement>('[data-action="goto"]').forEach((e,i)=>{
   const n=notes.pages[i]
   e.classList.toggle('noted',[n.title,n.label,n.body,...n.points].some(t=>t.trim()))
 })
}
function revisionScreen(){
 setBadge(route==='demo'?undefined:route,selectedChat)
 revising=true
 const manual=route==='manual'
 const content=ui`<h2>Pedidos desta rodada</h2>${noteSummary(p.notes!)}
 ${detail(tr('Conferir o que será enviado'),'<pre>'+esc(job.prompt)+'</pre>')}
 ${modePicker(route,false,selectedChat,true)}
 ${manual?ui`${handoff(selectedChat,true)}
 <div class="trio"><button data-action="paste">Colar resposta</button><label class="upload">Importar resposta<input type="file" id="import" accept=".txt,.json,.md"></label></div>
 ${area(tr('Resposta do chat'),'revisionText',chat,100000,6,tr('Cole aqui o JSON completo da revisão.'))}
 ${repair?'<div class="notice">'+text(repair)+btn('fix',tr('Copiar pedido de correção'))+'</div>':''}`:
 isAutomatic(route)?automatic(route,job,'','propose'):''}
 ${line(btn('returnReview',tr('← Orientações')),manual?mainButton('propose',tr('Conferir revisão')):'')}`
 shell(markup('Revisar com <i>contexto.</i>'),tr('A IA recebe o estudo, os materiais liberados em texto, as páginas atuais e seus comentários. Você compara as mudanças antes de aplicá-las.'),content)
 if(!manual)void detect()
}
async function visuals(which:'identity'|'photos'){
 await visualPanel({
  project:p,which,art:p.step==='art'?direction.art:p.art,page:p.step==='review'?page+1:undefined,
  api,generateImage:data=>work(tr('Gerando a imagem…'),data,'generateImage'),
  update:(updated:Project)=>{p=updated},
  finish:async (palette?:string[])=>{
    if(p.step==='art'){
      if(palette)direction.art.colors=palette
      showArt()
      if(palette)changed();(el('brandReview')||el('direction')).scrollIntoView({block:'start'})
    }else{
      await refreshPreview()
      draft=structuredClone(p.deck!)
      review()
      root.querySelector('.progress')?.scrollIntoView({block:'start'})
    }
  }
 })
}
function delivery(){
 const checks=p.checks!,released=preview.display
 shell(titleFor('delivery','Seu PDF está <i>pronto.</i>'),tr('Abra a peça final ou acesse a pasta de entrega. A pesquisa e as notas internas ficam separadas.'),
 ui`<section class="finish"><iframe sandbox id="page" title="Capa da apresentação exportada"></iframe>
 <div><span class="eyebrow">PDF · Versão ${pad(released.edition)}</span>
 <h2 dir="auto">${esc(released.brand)}</h2>
 <p>${released.pages.length} páginas · ${proof.ratio(released.format)} · ${Math.round(Number(checks.bytes)/1024)} KB</p>
 ${mainButton('pdf',tr('Baixar PDF'))} ${btn('folder',tr('Abrir pasta ↗'),'quiet')}${proof.deliveryTools()}
 <p class="muted">Conferência de páginas e área de leitura concluída. Contraste mínimo de texto medido em ${esc(checks.minContrast)}:1.</p></div></section>
 ${detail(tr('Decisão e próximo passo'),text(p.study!.decision)+text(p.study!.next),true)}
 ${detail(tr('Por que esta estratégia?'),text(p.study!.strategy)+text(p.study!.method)+text(p.study!.alternative))}
 ${detail(tr('O que sustentou a decisão'),p.study!.evidence.map(text).join(''))}
 ${detail(tr('Direção de arte'),text(released.art.concept)+text(released.art.rules)+text(released.refinement||''))}
 ${detail(tr('Histórico desta entrega'),text(tr('Estudo via ')+routeTitle(p.studyVia!)+tr('. Criação via ')+routeTitle(p.deckVia!)+'.')+text(released.critique)+text(released.changes)+text(tr('A análise de conteúdo é textual. Confira também o resultado visual.')))}
 ${line(btn('back',tr('← Voltar à revisão')),btn('home',tr('Meus projetos')))}`)
 frame(viewHTML,0)
}

async function openProject(project:Project,atPage=0){
 inProject=true;p=project;qlang=p.questionLocale||localeOf(p.brief.language)||lang;dirty=false;refining=undefined;proposal=undefined;revising=false;researchOpen=false
 selectedChat=family(p.preferred||p.route,p.chat||homeChat)
 setBadge(p.preferred||(!p.sample?pref:undefined),selectedChat)
 history.replaceState(null,'','#'+p.id)
 if(p.step==='brief')brief()
 if(p.step==='sources')sources()
 if(p.step==='study'&&(!p.sample&&!p.research||p.research?.mode==='review')){
   repair='';chat='';parsed=undefined
   await investigate()
   return
 }
 if(p.step==='study'||p.step==='deck'){
   job=await api('prompt')
   route=p.preferred||(!p.sample?pref:undefined)||(p.route==='demo'&&!job.demo?'manual':p.route)
   repair='';chat='';parsed=undefined
   makeRoute()
 }
 if(p.step==='art'||p.step==='strategy')await prepareEdition(p)
 if(p.step==='strategy'){trace=p.research?await api('trace'):[];story=storyFor(p,trace);strategy()}
 if(p.step==='art'){direction=initialArt(p);showArt()}
 if(p.step==='review'||p.step==='delivery'){
   await refreshPreview()
   draft=structuredClone(p.deck!)
   page=Math.max(0,Math.min(draft.pages.length-1,atPage))
   if(p.step==='review')review();else delivery()
 }
}
function changed(){
 statusText.textContent=tr('Alterações pendentes')
 statusText.classList.add('changed')
}
function scheduleSave(){
 dirty=true; changed()
 clearTimeout(timer)
 timer=window.setTimeout(()=>flush().catch(failure),450)
}
function flush(){
 clearTimeout(timer)
 queue=queue.catch(()=>{}).then(async()=>{
   if(!dirty)return
   dirty=false
   try{
    const r=p.step==='review'?await api('notes',{notes:p.notes}):await api('brief',{brief:p.brief,question:p.question})
    p.rev=r.project.rev
    if(!dirty)markSaved()
   }catch(e){dirty=true;throw e}
 })
 return queue
}
async function work(label:string,data:Record<string,unknown>,operation?:string){
 const op=operation||(data.revision?'propose':data.route?'accept':'export')
 const source=op==='generateImage'?(data.provider==='api'?'openai':data.provider):data.route
 const provider=isAutomatic(source)?routeTitle(source):''
 const busy=dialog('busy')
 el('activity').textContent=label
 el('waitnote').textContent=op==='generateImage'?tr('Você poderá comparar a imagem antes de aplicar.')+' '+tr('Interromper o pedido não desfaz o uso da conta.'):
   op==='verifyLink'?tr('O teste acessa este endereço pela internet.'):
   op==='research'?tr('Você pode interromper e manter a pesquisa anterior.'):
   provider?tr('Interromper o pedido não desfaz o uso da conta.'):tr('O PDF é gerado neste computador.')
 busy.showModal()
 const progress=trackProgress(el('busyStatus'),el('busyElapsed'),phaseMessage('preparing'),true)
 abort=new AbortController()
 try{return await api(op,data,abort.signal,phase=>progress.update(phaseMessage(phase,provider)))}
 finally{progress.stop();abort=undefined;busy.close()}
}

async function copy(s:string){
 try{await navigator.clipboard.writeText(s);notify(tr('Texto copiado.'))}
 catch{el('helpBody').innerHTML=area(tr('Selecione e copie o texto'),'manualCopy',s,250000,7);dialog('help').showModal();input('manualCopy').select()}
}
async function move(op:string,data:Record<string,unknown>={}){
 const r=await api(op,data)
 await openProject(r.project)
}
async function handle(b:HTMLElement) {
 const a=b.dataset.action!, n=Number(b.dataset.i)
 if(a==='help'){
  el('helpBody').innerHTML=text(inProject?tips[p.step]:tr('Ao criar uma apresentação, escolha a IA e como quer usá-la. Se você já fez essa escolha nesta aba, o briefing abre direto. Para mudar de IA, use o botão no topo da tela. Para testar sem conta, escolha Explorar exemplo.'))
  dialog('help').showModal();return
 }
 if(a==='close'){dialog('help').close();return}
 if(a==='shutdown'){
    dialog('help').close()
    if(!confirm(tr('Encerrar o servidor local para todas as abas? Apenas as etapas já gravadas poderão ser retomadas.')))return
    await flush()
    
    await api('shutdown')
    inProject=false
    document.querySelector('header')!.hidden=true
    markSaved()
    show(markup('<section class="shelf"><span class="eyebrow">Spectre Sales Studio</span><h2>Estúdio encerrado.</h2><p>Pode fechar esta aba. Para continuar depois, abra o Spectre e selecione o projeto.</p></section>'))
    return
 }
 if(inProject)await flush()
 switch(a){
  case 'history':proof.history(p,preview,page,proofHooks());break
  case 'quality':proof.qualityDesk(p,preview,page,proofHooks());break
  case 'editPage':proof.directEdit(p,preview,page,proofHooks());break
  case 'guard':case 'mark':proof.protectPage(p,preview,page,proofHooks(),a==='mark');break
  case 'format':
    if((p.format??'vertical')!==b.dataset.format)await proofHooks().save((await api('format',{format:b.dataset.format})).project,page)
    break
  case 'proof':await proofHooks().save((await work(tr('Preparando seu PDF…'),proof.releaseData(chosen),'proof')).project,page,true);break
  case 'verifyLink':{
    const url=chosen.report.links[n],edition=chosen.display.edition
    if(!url||!confirm(tr('O teste acessa este endereço pela internet.')+'\n\n'+url))return
    const r=await work(tr('Qualidade'),{edition,url,confirm:true},'verifyLink')
    p=r.project
    await refreshPreview(edition)
    review();el('release').scrollIntoView()
    break
  }
  case 'openPDF':case 'proofPDF':await openPDF(a==='openPDF'?'pdf':a);break
  case 'html':download(new Blob([viewHTML],{type:'text/html;charset=utf-8'}),'Spectre-v'+pad(preview.display.edition)+'.html');break
  case 'report':download(new Blob([JSON.stringify(p.checks,null,2)],{type:'application/json'}),'Spectre-interno-v'+pad(preview.display.edition)+'.json');break
  case 'home':
   if(researchOpen&&statusText.classList.contains('changed')){
     await move('research',operation('savePicks'))
   }
   
   if(inProject&&(((p.step==='art'||p.step==='strategy')&&statusText.classList.contains('changed'))||
     ((p.step==='study'||p.step==='deck')&&chat.trim()))&&!confirm(tr('Sair sem gravar o que ainda não foi aprovado? A última etapa salva será mantida.')))return
   await home();break
  case 'view':{
   listView=!!n
   root.querySelector('.library')!.classList.toggle('list',listView)
   root.querySelectorAll('[data-action=view]').forEach(x=>x.setAttribute('aria-pressed',String(x===b)))
   break
  }
  case 'load':await move('load',{id:b.dataset.id});break
  case 'new':await startPresentation();break
  case 'sample':{
   const sampleEdition=await pickExample()
   if(sampleEdition)await move('new',{sample:true,language:lang,sampleEdition})
   break
  }
  case 'question':case 'prev':case 'next':
   {const j=a==='question'?n:p.question+(a==='prev'?-1:1)
    await move('brief',{to:j===8?'sources':'brief',brief:p.brief,question:Math.min(j,7)})}
   break
  case 'collectResearch':case 'removeReference':case 'limited':case 'savePicks':case 'useResearch':
   await runResearch(a,b.dataset.id)
   if(a==='savePicks')notify(tr('Seleção salva no computador.'))
   break
  case 'copySearch':{
    const {queries}=operation('collectResearch') as {queries:string[]}
    const request=searchHandoff()
    await api('validateQueries',{queries})
    await copy(request);break
  }
  case 'withdrawReference':case 'reopenResearch':{
   if(p.step==='strategy'&&!confirm((b.dataset.id?tr('Retirar todos os trechos desse endereço e refazer o estudo?'):tr('Reabrir a pesquisa e substituir o estudo atual?'))+tr(' Alterações ainda não aprovadas no roteiro serão descartadas.')))return
   if(chat.trim()&&!confirm(tr('Sair sem gravar a resposta colada?')))return
   await move('research',{kind:'reopen',source:b.dataset.id});break
  }
  case 'prepare':await move('brief',{brief:p.brief,to:'study'});break
  case 'audience':
   if(confirm(tr('Mudar o público exige conferir as fontes, refazer o estudo e aprovar novamente o roteiro. As escolhas visuais ficam como rascunho. Voltar à pergunta 3?')))await move('audience')
   break
  case 'back':
   if(researchOpen&&statusText.classList.contains('changed')&&!confirm(tr('Voltar sem salvar a seleção de referências?')))return
   if(['strategy','review'].includes(p.step)&&!confirm(tr('Refazer esta etapa? Será preciso aprovar outro resultado. Versões anteriores continuam na pasta local.')))return
   await move('back',p.step==='art'?artData():{});break
  case 'route':{
    const mode=b.dataset.mode
    const f=families[selectedChat]
    route=mode==='cli'?f.cli:mode==='api'?f.api:b.dataset.to as Route
    selectedChat=family(route,selectedChat)
    showJob()
    break
  }
  case 'connect':{
    const here=inProject&&!researchOpen&&(p.step==='deck'||p.step==='study'||revising||!!refining)
    const initial=here&&route!=='demo'?route:inProject?p.preferred||(p.route!=='demo'?p.route:pref||families[selectedChat].cli):pref||families[homeChat].cli
    const config=await setup(api,initial,inProject,inProject?selectedChat:homeChat)
    if(config){
      const {provider,chat:current}=config
      if(inProject){
        const r=await api('prefer',{provider,chat:current})
        p.rev=r.project.rev;p.preferred=provider;p.chat=current
        selectedChat=current
        if(here){job=refining?await api('refinePrompt',refining):await api(revising?'revisionPrompt':'prompt');route=provider}
      }else rememberChoice(provider,current)
      setBadge(provider,current)
      notify(tr('Escolha salva. Nenhum conteúdo do projeto foi enviado.'))
    }
    if(here)showJob()
    break
  }
  case 'useChat':route='manual';showJob();break
  case 'limit':{
    const cap=input('maxSpend'),calls=input('maxCalls')
    if(!calls.value||!calls.reportValidity()||!cap.reportValidity())throw Error(tr('Confira os limites.'))
    job.budget=await api('setBudget',{limit:calls.valueAsNumber,cap:cap.value===''?null:cap.valueAsNumber})
    showJob();notify(tr('Limites atualizados.'));break
  }
  case 'detect':await detect();break
  case 'copyOpen':{
    try{
      await navigator.clipboard.writeText(job.prompt)
      window.open(chatUrls[selectedChat],'_blank','noopener,noreferrer')
      root.querySelector<HTMLElement>('.openHint')!.hidden=false
      notify(tr('Instrução copiada. Cole no chat e traga a resposta completa.'))
    }catch{await copy(job.prompt);root.querySelector<HTMLElement>('.openHint')!.hidden=false}
    break
  }
  case 'paste':{
    const target=input(refining?'refineText':revising?'revisionText':'chat')
    if(target.value.trim()&&!confirm(tr('Substituir a resposta atual pelo texto copiado?')))return
    let value=''
    try{value=await navigator.clipboard.readText()}catch{}
    if(!value||value.length>100000){target.focus();throw Error(value?tr('A resposta ultrapassa 100 mil caracteres.'):tr('Cole a resposta no campo usando o teclado.'))}
    target.value=value;target.dispatchEvent(new Event('input',{bubbles:true}))
    if(!revising)await validateChat()
    break
  }
  case 'copy':await copy(job.prompt);break
  case 'markdown':download(new Blob([job.prompt],{type:'text/markdown;charset=utf-8'}),refining?'ajuste.md':p.step==='study'?'01-estudo.md':'02-apresentacao.md');break
  case 'parse':await validateChat();break
  case 'fix':await copy(tr('Corrija a sua resposta completa e mantenha o restante do conteúdo. ')+repair+tr(' Responda apenas com o JSON completo seguindo o esquema da tarefa.'));break
  case 'accept':{
    const r=await requestAI(false)
    if(!r)return
    if(r.repair){chat=r.repair;repair=localizedError(r.message);route='manual';parsed=undefined;makeRoute();return}
    await openProject(r.project);break
  }
  case 'askRefine':await askRefine();break
  case 'leaveRefine':case 'useRefine':leaveRefine(a==='useRefine');break
  case 'strategy':await move('strategy',{narrative:story,reviewed:reviewed()});break
  case 'art':{
    const stop=slowProgress('preview')
    try{await checkSamples()}finally{stop()}
    await move('art',artData());break
  }
  case 'recompose':await move('recompose');break
  case 'artOnly':
   if(p.notes&&amount(p.notes))throw Error(tr('Conclua ou limpe os pedidos de texto antes de alterar a arte.'))
   await move('back',{to:'art'});break
  case 'prevpage':case 'nextpage':case 'goto':
   
   page=a==='goto'?n:page+(a==='prevpage'?-1:1);review();root.querySelector<HTMLButtonElement>('.progress .selected')?.focus({preventScroll:true});root.querySelector('.progress')?.scrollIntoView({block:'start'});break
  case 'sequence':el('sequence').focus();el('sequence').scrollIntoView({block:'start'});break
  case 'inspect':inspectPages(page);break
  case 'whole':el('note-all').focus();break
  case 'identity':case 'photos':await visuals(a);break
  case 'clearNotes':
   if(confirm(tr('Limpar todos os pedidos e manter a versão atual?')))await move('discard',{clear:true})
   break
  case 'revise':
    job=await api('revisionPrompt');route=p.rounds&&(p.rounds.stop||p.rounds.used>=p.rounds.limit)?'manual':p.preferred||(p.route==='demo'?'manual':p.route)
    selectedChat=family(route,selectedChat);chat='';repair='';revisionScreen();break
  case 'returnReview':review();break
  case 'revManual':route='manual';revisionScreen();break
  case 'revDownload':download(new Blob([job.prompt],{type:'text/markdown;charset=utf-8'}),'03-revisao.md');break
  case 'propose':{
    const r=await requestAI(true)
    if(!r)return
    if(r.message){if(r.project)p=r.project;chat=r.repair;repair=localizedError(r.message);route='manual';revisionScreen();el('revisionText').scrollIntoView();return}
    await openProject(r.project);break
  }
  case 'apply':await move('apply',proof.proposalFields());notify(tr('Nova versão salva. Confira as páginas antes de liberar o PDF.'));break
  case 'discard':await move('discard');break
  case 'export':
   
   try{await openProject((await work(tr('Preparando seu PDF…'),{...proof.releaseData(chosen),confirm:input('check').checked})).project);if(p.showFolder)await api('folder')}
   catch(e){
     if(!(e instanceof Error)||!('missingBrowser' in e&&e.missingBrowser))throw e
     el('manualPrint').hidden=false;el('manualPrint').scrollIntoView({block:'center'})
   }
   break
  case 'printCopy':

if(!input('check').checked||amount(p.notes!))throw Error(tr('Conclua a conferência primeiro.'))

download(new Blob([chosen.html],{type:'text/html;charset=utf-8'}),'Spectre-imprimir.html');break
  case 'pdf':download(await api('pdf'),preview.display.brand.replace(/[^\p{L}0-9.-]+/gu,'-')+'-v'+pad(preview.display.edition)+'.pdf');break
  case 'folder':await api('folder');break
 }
}
document.addEventListener('click',e=>{
 const pick=(e.target as HTMLElement).closest<HTMLButtonElement>('.handoff [data-chat]')
 if(pick){
   selectedChat=pick.dataset.chat as Chat
   setBadge('manual',selectedChat)
   const modes=root.querySelector('.choices')
   if(modes)modes.outerHTML=modePicker('manual',!revising&&!!job.demo,selectedChat,revising)
   pick.closest('.handoff')!.outerHTML=handoff(selectedChat,revising)
   root.querySelector<HTMLButtonElement>('[data-chat="'+selectedChat+'"]')?.focus()
   return
 }
 const b=(e.target as HTMLElement).closest<HTMLElement>('[data-action]')
 if(!b)return
 if(b.dataset.action==='cancel'){abort?.abort();return}
 if(clicking)return
 clicking=true
 el('toast').hidden=true
 handle(b).catch(e=>{if(e.name==='AbortError')notify(tr('Interrompido. O último resultado salvo continua disponível.'));else failure(e)}).finally(()=>{clicking=false})
})
dialog('busy').addEventListener('cancel',()=>abort?.abort())
root.addEventListener('input',e=>{
 const x=e.target as HTMLInputElement
 const id=x.id,v=x.value
 if(!inProject){
  if(id==='search'){
   const clean=(s:string)=>s.toLocaleLowerCase().normalize('NFD').replace(/\p{M}/gu,'')
   const rows=root.querySelectorAll<HTMLElement>('.library .project')
   rows.forEach(row=>row.hidden=!clean(row.textContent||'').includes(clean(v.trim())))
   el('noResult').hidden=Array.from(rows).some(row=>!row.hidden)
  }
  return
 }
 if(id==='answer')el('characters').textContent=v.length+' / 2200'

if(id==='name')el('railName').textContent=v.trim()||tr('Novo projeto')
 if(p.step==='brief'||p.step==='sources'){
  if(id==='answer')p.brief.answers[p.question]=v
  else if(id==='name'||id==='language'||id==='market')p.brief[id]=v
  else return
  scheduleSave()
 }else if(id==='consent')input('send').disabled=!x.checked||!connected||!!input('send').dataset.paused
 else if(id==='chat'){chat=v;changed();parsed=undefined;repair='';el('validation').innerHTML=''}
 else if(p.step==='review'&&x.dataset.revisionField)root.querySelector<HTMLButtonElement>('[data-action=apply]')!.disabled=!root.querySelector('[data-revision-field]:checked')
 else if(id==='check'||x.dataset.flag)proof.syncRelease(chosen,!!amount(p.notes!))
 else if(id==='refineText'){chat=v}
 else if(p.step==='review'){
   if(id==='revisionText'){chat=v;return}
   const key=x.dataset.note
   if(!key||!p.notes)return
   const n=p.notes.pages[page]
   if(key==='brand'||key==='all')p.notes[key]=v
   else if(key.startsWith('point'))n.points[Number(key.slice(-1))]=v
   else if(key==='title'||key==='label'||key==='body')n[key]=v
   counts()
   scheduleSave()
 }
})

async function handleFile(x:HTMLInputElement) {
 const files=Array.from(x.files||[])
 if(!files.length)return
 const read=async (f:File,max:number)=>{

if(f.size>max||!f.size)throw Error(tr('Confira o tamanho de ')+f.name+'.')
   try{return new TextDecoder('utf-8',{fatal:true}).decode(await f.arrayBuffer())}
   catch{throw Error(tr('Salve o arquivo como texto em UTF-8.'))}
 }
 if(x.id==='import'){
  chat=await read(files[0],300000)
  if(chat.length>100000)throw Error(tr('A resposta excede o limite de 100 mil caracteres.'))
  const target=input(refining?'refineText':revising?'revisionText':'chat')
  target.value=chat
  target.dispatchEvent(new Event('input',{bubbles:true}))
  return
 }

}
root.addEventListener('change',e=>{
 const x=e.target as HTMLInputElement
 if(x.id==='qlang'){qlang=x.value as Locale;brief();scheduleSave()}
 else if(x.id==='exampleLanguage'){
   x.disabled=true
   flush().then(()=>move('sampleLanguage',{language:x.value})).catch(e=>{x.disabled=false;x.value=p.brief.language;failure(e)})
 }
 else if(x.id==='releaseVersion'||x.id==='roundLimit'){
   x.disabled=true
   const release=x.id==='releaseVersion'
   if(release){input('check').checked=false;input('check').disabled=true;input('export').disabled=true}
   flush().then(async()=>{
     if(!release){
       await openProject((await api('rounds',{limit:Number(x.value)})).project,page)
       input('roundLimit').focus()
       return
     }
     const edition=Number(x.value),next=edition===p.edition?preview:await api('preview',{edition})
     if(!x.isConnected)return
     chosen=next
     el('release').outerHTML=proof.releasePanel(p,preview,chosen)
     counts();input('releaseVersion').focus({preventScroll:true})
   }).catch(e=>{
     x.disabled=false
     x.value=String(release?chosen.display.edition:p.rounds?.limit??2)
     if(release)counts()
     failure(e)
   })
 }
 else if(x.type==='file')handleFile(x).catch(failure).finally(()=>{x.value=''})
})
window.addEventListener('beforeunload',e=>{if(dirty||statusText.classList.contains('changed')){e.preventDefault();e.returnValue=true}})
document.addEventListener('visibilitychange',()=>{if(document.hidden&&dirty)flush().catch(failure)})
async function start(){
 setupLanguages(icon('globe',17),async value=>{
  try{
    if(clicking||abort)return
    await flush()
    if(inProject&&(statusText.classList.contains('changed')||((p.step==='study'||p.step==='deck'||revising)&&chat.trim())||refining)){
      notify(tr('Conclua a conferência primeiro.'),true)
      return
    }
    await api('language',{language:value})
    location.reload()
  }catch(e){failure(e)}
 })
 restoreChoice()
 history.scrollRestoration='manual'
 const id=location.hash.slice(1)
 if(id)try{await move('load',{id});return}catch(e){failure(e)}
 await home()
}
start().catch(failure)

