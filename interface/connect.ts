import {linkState,label} from './link-state.js'
import {languageTag,localizedError} from './i18n.js'
import {tr,ui,markup} from './i18n.js'
import {inlineProgress,phaseMessage} from './progress.js'
import type {Account,Budget,Quote,Route,Chat,ApiProvider,CliProvider,ReportPhase} from '../src/types.js'

import {icon} from './icons.js'
import {chats,families,family,isApi,isCli,isChat,routeTitle} from '../src/providers.js'

type Choice=Exclude<Route,'demo'>
type Api=(op:string,data?:Record<string,unknown>,signal?:AbortSignal,report?:ReportPhase)=>Promise<any>
type LocalCheck={ready:boolean,token:string,available:boolean,detail:string,version:string,source?:string,auth?:string}
export type RequestInfo={prompt:string,key:string,demo?:boolean,quotes:Record<ApiProvider,Quote>,budget:Budget}
const esc=(v:unknown)=>String(v??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const link=(url:string,t:string)=>ui`<a href="${url}" rel="noreferrer" target="_blank">${t}&nbsp;${icon('arrow-up-right',14)}</a>`
const usd=(v:number)=>'US$ '+v.toLocaleString(languageTag,{minimumFractionDigits:2,maximumFractionDigits:5})
const smallCost=(q:Quote)=>q.usd===null?tr('Sem estimativa de custo'):usd(q.usd)
export const chatNames={chatgpt:'ChatGPT',claude:'Claude',grok:'Grok',gemini:'Gemini'}
export const chatUrls={chatgpt:'https://chatgpt.com/',claude:'https://claude.ai/',grok:'https://grok.com/',gemini:'https://gemini.google.com/'}
const modeIcons={demo:'circle-play',cli:'terminal',manual:'messages-square',api:'key-round'}
const selection=`<span class="connectionTick" aria-hidden="true">${icon('check',12)}</span>`
const modeContent=(k:keyof typeof modeIcons,title:string,hint:string)=>
 `${icon(modeIcons[k],20)}<strong>${title}</strong><small>${hint}</small>${selection}`

export function chatPicker(selected:Chat){
 return ui`<div class="chatPick" role="group" aria-label="Escolher chat">${(Object.keys(chatNames) as Chat[]).map(id=>`<button type="button" data-chat="${id}" aria-pressed="${selected===id}"><strong>${chatNames[id]}</strong>${selection}</button>`).join('')}</div>`
}
export function handoff(selected:Chat,revision=false){
 return ui`<div class="handoff">${chatPicker(selected)}
 <p>${esc(tr(`Use sua conta do ${chatNames[selected]}. Envie o pedido em uma conversa nova. O Spectre não acessa sua conta nem envia o texto automaticamente.`))}</p>
 <div class="trio"><button class="primary" data-action="copyOpen">${esc(tr(`Copiar e abrir ${chatNames[selected]}`))} ${icon('arrow-up-right',16)}</button>
 <button class="quiet" data-action="copy">Só copiar</button>
 <button class="quiet" data-action="${revision?'revDownload':'markdown'}">${icon('download',15)} Baixar .md</button></div>
 <small class="openHint" hidden>Se o chat não abriu, ${link(chatUrls[selected],tr('abra aqui'))} e cole a instrução.</small></div>`
}
const guides={
 chatgpt:{install:'https://learn.chatgpt.com/docs/codex/cli',key:'https://platform.openai.com/api-keys',prices:'https://openai.com/api/pricing/',login:tr('Entre no Codex com sua conta do ChatGPT.')},
 claude:{install:'https://code.claude.com/docs/en/setup',key:'https://platform.claude.com/settings/keys',prices:'https://platform.claude.com/docs/en/about-claude/pricing',login:tr('Entre no Claude Code oficial e confira os termos da Anthropic.')},
 grok:{install:'https://docs.grok.com/build/overview',key:'https://console.x.ai/',prices:'https://docs.grok.com/developers/pricing',login:tr('Entre no Grok Build. O aplicativo pode guardar o histórico da sessão.')},
 gemini:{install:'https://antigravity.google/docs/getting-started/?tab=cli',key:'https://aistudio.google.com/apikey',prices:'https://ai.google.dev/gemini-api/docs/pricing',login:tr('Entre no Antigravity CLI com a conta do Google que dá acesso ao Gemini.')},
}
const button=(key:string,t:string,style='',extra='')=>`<button type="button" data-link="${key}" class="${style}" ${extra}>${t}</button>`
function providerPicker(route:ApiProvider|CliProvider,dialog:boolean){
 const cli=isCli(route)
 const buttons=chats.map(id=>{
   const f=families[id],target=cli?f.cli:f.api
   const attr=dialog?'data-link="provider" data-family="'+id+'"':'data-action="route" data-to="'+target+'"'
   return `<button type="button" ${attr} aria-pressed="${target===route}"><strong>${f.chat}</strong><small>${cli?f.tool:f.company}</small>${selection}</button>`
 })
 return `<div class="chatPick providers" role="group" aria-label="${cli?tr('Escolher terminal'):tr('Escolher API')}">${buttons.join('')}</div>`
}
export function setBadge(v?:Choice,chat?:Chat){
 const b=document.getElementById('linkLabel')!
 b.textContent=v==='manual'&&chat?chatNames[chat]:v?routeTitle(v):tr('Usar minha IA')
 b.parentElement!.classList.toggle('picked',!!v)
 b.parentElement!.title=(v?routeTitle(v)+' · ':'')+tr('Configurar IA')
}
export function modePicker(route:Route,demo:boolean,chat:Chat,revision=false){
 const choice=(to:Route,title:string,secondary:string,group:keyof typeof modeIcons)=>{
   const selected=group==='cli'?isCli(route):group==='api'?isApi(route):route===to
   return `<button type="button" class="choice ${selected?'selected':''}" data-action="${revision&&to==='manual'?'revManual':'route'}" data-mode="${group}" data-to="${to}" aria-pressed="${selected}">${modeContent(group,title,secondary)}</button>`
 }
 const f=families[family(route,chat)]
 return ui`<div class="choices${demo?' withExample':''}" role="group" aria-label="Forma de uso">${demo?choice('demo',tr('Exemplo pronto'),'Offline','demo'):''}${choice(f.cli,tr('Automático'),tr('Pelo terminal'),'cli')}${choice('manual',tr('Pelo chat'),tr('Copiar e colar'),'manual')}${choice(f.api,tr('Chave de API'),tr('Por uso'),'api')}</div>`
}

export function spending(b:Budget){
 return ui`<details class="expenses"><summary>Limites do projeto <span>${b.used} de ${b.limit} solicitações</span></summary>
 <p>Contamos as tentativas de texto e imagem iniciadas pelo Spectre, inclusive se a conexão cair. O teste de configuração é separado. O exemplo e a troca manual não usam este limite.</p>
 <div class="fields"><label>Máximo de solicitações<input id="maxCalls" inputmode="numeric" type="number" min="0" max="50" step="1" value="${b.limit}"></label>
 <label>Previsão máxima das APIs de texto em US$<input id="maxSpend" type="number" step="0.00001" min="0" max="500" value="${b.cap??''}" placeholder="Opcional"></label></div>
 <small>Previsão acumulada das APIs de texto · ${usd(b.estimated)}. O limite em dólares usa uma estimativa. A cobrança efetiva depende da conta e do uso. Terminais e imagens contam apenas em solicitações.</small>
 <div class="trio"><button data-action="limit">Atualizar limites</button></div></details>`
}
export function automatic(route:ApiProvider|CliProvider,job:RequestInfo,preview:string,action='accept'){
 const b=job.budget,q=isApi(route)?job.quotes[route]:undefined
 const f=families[family(route)],name=routeTitle(route),guide=guides[family(route)]
 const paused=b.used>=b.limit||(q&&b.cap!==null&&(q.usd===null||q.usd+b.estimated>b.cap+1e-9))
 const cost=q?ui`<b>${smallCost(q)}${q.usd===null?'':tr(' estimados')}</b> · uma solicitação. Cerca de ${q.inputTokens.toLocaleString(languageTag)} tokens de entrada e até ${q.maxOutputTokens.toLocaleString(languageTag)} de saída.`:
  ui`<b>Uma solicitação ao terminal.</b> Confira a cota e a cobrança no ${f.tool}.`
 return ui`<div class="paper automaticBox">${providerPicker(route,false)}<span class="eyebrow">${icon(q?'key-round':'terminal',14)} ${f.company} · ${q?'API':tr('Terminal')}</span>
 <h2 id="codexTitle">Verificando a conexão…</h2>
 <p id="codexDetail" role="status"></p>
 <div class="trio"><button data-action="connect" id="configure">${icon('settings-2',16)}Configurar ${q?f.chat:f.tool}</button>
 <button type="button" class="quiet" data-action="useChat">Continuar pelo chat${icon('arrow-right',15)}</button></div>
 <div class="useInfo">${cost}
 ${q?ui`<details><summary>Como estimamos o valor</summary><p>O Spectre estima o tamanho da instrução com o formato de resposta, soma a saída máxima e usa as tarifas de referência do modelo. O fornecedor pode cobrar valores diferentes conforme a conta e o uso. ${link(guide.prices,tr('Consultar os preços'))}</p></details>`:''}</div>
 ${spending(b)}
 ${paused?markup('<p class="alertBox">O próximo envio ultrapassaria o limite deste projeto. Ajuste acima ou continue pelo chat.</p>'):''}
 ${preview}
 <label class="check"><input type="checkbox" id="consent" disabled>${esc(tr(`Autorizo o envio desta instrução para ${f.company} via ${q?'API':f.tool} e o possível uso de créditos.`))}</label>
 <button type="button" class="primary" id="send" ${paused?'data-paused="1"':''} disabled data-action="${action}">Enviar para ${name}${icon('send',16)}</button>
 <div id="connectFailure" role="alert" hidden></div></div>`
}
export function problem(message:string){
 const box=document.getElementById('connectFailure')
 if(!box)return
 box.hidden=false
 box.innerHTML=ui`<div class="alertBox"><b>O projeto continua salvo.</b><p>${esc(message)}</p>
 <div class="trio"><button data-action="useChat" class="primary">Continuar pelo chat</button><button data-action="connect">Rever conexão</button></div></div>`
 box.scrollIntoView({block:'center'})
}

export async function setup(api:Api,first:Choice,project:boolean,chat:Chat,creating=false):Promise<{provider:Choice,chat:Chat}|undefined>{
 const dlg=document.createElement('dialog')
 dlg.className='setup'
 dlg.setAttribute('aria-label',tr('Configurar IA'))
 document.body.appendChild(dlg)
 chat=family(first,chat)
 let choice=first,account:Account|undefined,local:LocalCheck|undefined
 let result:Choice|undefined,operation:AbortController|undefined
 let busy=false,notice='',error=false
 let progressView:ReturnType<typeof inlineProgress>|undefined,accountDelay=0
 const node=(id:string)=>dlg.querySelector<HTMLInputElement>('#'+id)
 const pick=(k:'manual'|'cli'|'api',title:string,explain:string)=>{
   const selected=k==='manual'?choice==='manual':k==='cli'?isCli(choice):isApi(choice)
   return `<button type="button" class="connection ${selected?'on':''}" data-link="${k}" aria-pressed="${selected}">${modeContent(k,title,explain)}</button>`
 }
 const use=()=>button('use',(creating?tr('Ir para o briefing'):project?tr('Usar nesta apresentação'):tr('Usar nos próximos projetos'))+icon('arrow-right',17),'primary')
 function check(provider:string,money:string){
   return ui`<div class="probe"><b>Teste de conexão</b><p>${esc(tr(`Vamos pedir a palavra “cerâmica” ao ${provider}, sem enviar o projeto.`))} ${money}</p>
   <div class="testRun"><label class="check"><input type="checkbox" id="probeConsent">Autorizo o teste e o uso de créditos.</label>
   ${button('probe',tr('Testar conexão')+icon('arrow-right',16),'primary','id="probeNow" disabled')}</div></div>`
 }
 function body(){
   if(choice==='manual')return ui`<h3>Qual chat você usa?</h3>
   ${chatPicker(chat)}
   <ol class="quick"><li>${esc(tr(`Copie o pedido do Spectre e envie no ${chatNames[chat]}.`))}</li>
   <li>Cole a resposta aqui e aprove a direção.</li>
   <li>Repita para criar as páginas. O Spectre monta o PDF no seu computador.</li></ol>
   <div class="trio">${use()}${button('cli',esc(tr('Automatizar com '+families[chat].tool)),'quiet')}</div>`
   const f=families[chat],guide=guides[chat]
   const picker=`<h3>${isCli(choice)?tr('Qual IA você usa?'):tr('Qual API quer usar?')}</h3>${providerPicker(choice,true)}`
   if(isCli(choice)){
     const found=local?.available
     const details=local?[local.auth,local.version?'CLI '+local.version:'',local.source,local.detail].filter(Boolean).map(t=>{
       const text=localizedError(t!)
       return esc(found&&t===local?.detail?text.replace(/^Codex (?:detectado|detected)\. /,''):text)
     }).join(' · '):''
     return picker+`<div class="providerText">
      ${local?`<div class="${found?'okText':'alertBox'}" tabindex="-1" role="status" id="localStatus">
      ${icon(found?'circle-check':'triangle-alert',18)}<div><b>${found?esc(tr(f.tool+' detectado')):tr('Conexão indisponível')}</b><p>${details}</p></div></div>`:
      ui`<p>${guide.login} O Spectre verifica o acesso sem enviar seu projeto.</p>`}
      <div class="trio">${button('detect',local?tr('Verificar de novo'):icon('scan',17)+esc(tr('Detectar '+f.tool)),local?'quiet':'primary')}${found?'':link(guide.install,tr('Instalação e acesso'))}</div>
      ${found?(account?.tested?ui`<p class="okText">${icon('circle-check',18)}Teste concluído nesta sessão.</p>${use()}`:
        (local?.ready?'':'<p>'+label('required')+'</p>')+check(f.tool,tr('O terminal pode consumir cota ou créditos.'))+
        (creating||local?.ready?button('skip',creating?tr('Ir para o briefing sem testar a resposta'):tr('Usar sem o teste de resposta'),'quiet'):'')):''}</div>`
   }
   if(!account)return picker
   if(account.active)return picker+ui`<p class="okText" role="status">${icon('circle-check',18)}${choice==='openai'?f.company:f.chat} conectado · ${esc(account.model)}</p>
    <p>${account.persistent?tr('Chave salva com a proteção da sua conta do Windows.'):tr('Chave na memória até desconectar ou encerrar o servidor.')}</p>
    <div class="trio">${use()}${button('forget',tr('Esquecer chave'),'quiet')}</div>`
   return picker+ui`<div class="modelInfo"><b>${f.company} · ${esc(account.model)}</b>
    <div>Cobrança separada do chat. ${link(guide.prices,tr('Preços e limites'))}</div></div>
    ${account.stored?ui`<p>Existe uma chave de ${f.company} protegida neste perfil do Windows. Teste para reativar.</p>${button('forget',tr('Esquecer chave'),'quiet')}`:
     ui`<div class="secretRow"><label for="secret">${esc(tr(`Chave de API · ${f.company}`))}</label>${link(guide.key,tr('Obter chave'))}</div>
     <input type="password" autocomplete="off" spellcheck="false" id="secret" maxlength="512" placeholder="${esc(tr(`Cole sua chave aqui · ${f.company}`))}" aria-describedby="keyInfo">
     <small id="keyInfo">Por padrão, a chave fica na memória até desconectar ou encerrar o servidor.</small>
     ${account.vault?markup('<label class="check"><input type="checkbox" id="keep">Lembrar com a proteção da minha conta do Windows</label>'):''}`}
    ${check(choice==='openai'?f.company:f.chat,account.test.usd===null?tr('O custo depende da sua conta.'):tr('Estimativa de ')+smallCost(account.test)+'.')}`
 }
 function paint(){
   stopProgress()
   dlg.innerHTML=ui`<div class="row connectHead">
   <h2 tabindex="-1" autofocus>Conecte <i>sua IA.</i></h2>
   ${button('close',icon('x',19),'connectDismiss',`aria-label="${esc(tr('Fechar ×'))}" title="${esc(tr('Fechar'))}"`)}</div>
   <div id="linkWait" hidden><div id="linkProgress"></div>${button('cancel',tr('Interromper'),'quiet','id="linkCancel" hidden')}</div>
   <p class="community">${creating?tr('Escolha a IA para esta apresentação. Você pode mudar depois.'):tr('O Spectre é gratuito e roda neste computador. A IA segue os limites da sua conta.')}</p>
   <div class="ways" role="group" aria-label="Forma de uso">${pick('cli',tr('Automático'),tr('Pelo terminal'))}${pick('manual',tr('Pelo chat'),tr('Copiar e colar'))}${pick('api',tr('Chave de API'),tr('Por uso'))}</div>
   <div id="linkMessage" tabindex="-1" role="${error?'alert':'status'}" class="${error?'alertBox':'okText'}" ${notice?'':'hidden'}>${notice?icon(error?'triangle-alert':'circle-check',18):''}${esc(notice)}</div>
   <div class="connectBody">${body()}</div>
   ${linkState(choice,chat,!!local?.available,!!account?.tested)}
   <div class="row connectFoot">${button('close',creating?tr('Voltar ao início'):tr('Decidir depois'),'quiet')}${choice!=='manual'?button('chat',(creating?tr('Escolher um chat'):tr('Continuar pelo chat'))+icon('arrow-right',16),'quiet'):''}</div>`
   dlg.scrollTop=0
 }
 function stopProgress(){
   window.clearTimeout(accountDelay)
   accountDelay=0
   progressView?.stop()
   progressView=undefined
   const wait=node('linkWait')
   if(wait)wait.hidden=true
 }
 function progress(text:string,stream=false,started?:number){
   if(!dlg.open||operation?.signal.aborted)return
   const name=routeTitle(choice)
   const message=text.includes(name)?text:name+' · '+text
   if(progressView){progressView.update(message);return}
   node('linkMessage')!.hidden=true
   node('linkWait')!.hidden=false
   progressView=inlineProgress(node('linkProgress')!,message,stream,started)
   dlg.querySelector<HTMLElement>('.connectBody')!.inert=true
   dlg.querySelector<HTMLElement>('.ways')!.inert=true
   if(operation){
     node('linkCancel')!.hidden=false
     node('linkCancel')!.focus({preventScroll:true})
   }
   dlg.scrollTop=0
 }
 function finish(v?:Choice){stopProgress();result=v;dlg.close()}
 async function handle(key:string,next?:string){
   if(key==='cancel'){operation?.abort();stopProgress();return}
   if(key==='close'){operation?.abort();finish();return}
   if(key==='chat'){
     if(creating)key='manual'
     else{operation?.abort();finish('manual');return}
   }
   if(busy)return
   // Clicking a selected option should preserve any unsent key and checkbox.
   if(!error&&key==='provider'&&next===chat)return
   if(!error&&((key==='manual'&&choice==='manual')||(key==='cli'&&isCli(choice))||(key==='api'&&isApi(choice)&&account)))return
   busy=true;notice='';error=false
   try{
     if(key==='use'||key==='skip'){finish(choice);return}
     if(key==='provider'||key==='manual'||key==='cli'||key==='api'){
       if(key==='provider'){
          if(!isChat(next))return
          chat=next
          key=isApi(choice)?'api':'cli'
       }
       choice=key==='manual'?'manual':key==='api'?families[chat].api:families[chat].cli
       account=undefined;local=undefined
       if(isApi(choice)){
         paint()
         const started=performance.now()
         accountDelay=window.setTimeout(()=>progress(tr('Consultando as opções deste computador…'),false,started),200)
         account=await api('account',{provider:choice})
       }
     }
     if(key==='detect'&&isCli(choice)){
       operation=new AbortController()
       account=undefined;local=undefined
       progress(tr('Verificando a instalação local…'))
       local=await api('detect',{provider:choice},operation.signal)
       operation.signal.throwIfAborted()
       progress(tr('Consultando as opções deste computador…'))
       account=await api('account',{provider:choice},operation.signal)
     }
     if(key==='forget'&&isApi(choice)){
       if(!confirm(tr('Esquecer a chave de ')+families[chat].company+tr(' neste computador e desconectar esta API em todas as abas do Spectre?')))return
       progress(tr('Desconectando…'))
       account=await api('forget',{provider:choice})
       notice=tr('Chave removida desta instalação. Seus projetos continuam salvos.')
       if(document.getElementById('linkLabel')?.textContent===routeTitle(choice))setBadge()
     }
     if(key==='probe'){
       if(!node('probeConsent')?.checked)return
       operation=new AbortController()
       const data:Record<string,unknown>={provider:choice,confirm:true,...(isCli(choice)?{connection:local?.token}:{})}
       if(isApi(choice)){
         data.source=account?.stored?'stored':'typed'
         data.remember=node('keep')?.checked
         if(node('secret')){data.secret=node('secret')!.value;node('secret')!.value=''}
       }
       if(isCli(choice))account=undefined
       progress(tr('Testando apenas com texto fictício…'),true)
       const current=operation
       account=await api('probe',data,operation.signal,phase=>{
         if(operation===current)progress(phaseMessage(phase,routeTitle(choice)))
       })
     }
     if(dlg.open){
       paint()
       if(next)dlg.querySelector<HTMLButtonElement>('[data-family="'+next+'"]')?.focus({preventScroll:true})
       else if(['cli','api','manual'].includes(key))dlg.querySelector<HTMLButtonElement>('[data-link="'+key+'"]')?.focus({preventScroll:true})
       else if(key==='probe')dlg.querySelector<HTMLButtonElement>('[data-link="use"]')?.focus()
       else if(key==='detect')node('localStatus')?.focus()
       else if(key==='forget')node('secret')?.focus()
     }
   }catch(e){
     notice=e instanceof Error&&e.name!=='AbortError'?localizedError(e.message):tr('Teste interrompido. Confira o uso no provedor antes de repetir.')
     error=true
     if(dlg.open){paint();node('linkMessage')?.focus()}
   }finally{stopProgress();busy=false;operation=undefined}
 }
 dlg.oninput=()=>{if(node('probeNow'))node('probeNow')!.disabled=!node('probeConsent')!.checked||(!!node('secret')&&!node('secret')!.value.trim())}
 dlg.onclick=e=>{
   const v=(e.target as HTMLElement).closest<HTMLButtonElement>('[data-chat]')?.dataset.chat as Chat|undefined
   if(v&&!busy){chat=v;paint();dlg.querySelector<HTMLButtonElement>('[data-chat="'+chat+'"]')?.focus();return}
   const target=(e.target as HTMLElement).closest<HTMLButtonElement>('[data-link]')
   if(target?.dataset.link)void handle(target.dataset.link,target.dataset.family)
 }
 dlg.oncancel=()=>{operation?.abort();stopProgress()}
 const done=new Promise<{provider:Choice,chat:Chat}|undefined>(ok=>{dlg.onclose=()=>{stopProgress();dlg.remove();ok(result?{provider:result,chat}:undefined)}})
 paint();dlg.showModal()
 if(isApi(choice))void handle('api')
 return done
}
