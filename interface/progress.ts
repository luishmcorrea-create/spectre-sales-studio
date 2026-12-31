import {languageTag,lang,tr} from './i18n.js'
import {icon} from './icons.js'
import {routeTitle} from '../src/providers.js'
import type {WorkPhase} from '../src/types.js'

export function phaseMessage(phase:WorkPhase,provider=''){
 const feminine=lang==='pt'&&provider===routeTitle('openai')
 switch(phase){
  case 'preparing':return tr('Preparando o pedido…')
  case 'connecting':
   if(!provider)return tr('Verificando a conexão…')
   return (feminine?'Verificando a conexão com a {provider}…':tr('Verificando a conexão com o {provider}…')).replace('{provider}',provider)
  case 'provider':
   if(provider)return (feminine?'Aguardando a resposta da {provider}…':tr('Aguardando a resposta do {provider}…')).replace('{provider}',provider)
   break
  case 'processing':
   if(provider)return (feminine?'A {provider} está processando seu pedido…':tr('O {provider} está processando seu pedido…')).replace('{provider}',provider)
   break
  case 'receiving':return tr('Recebendo a resposta…')
  case 'checking':return tr('Conferindo a resposta…')
  case 'research':return tr('Consultando as fontes autorizadas…')
  case 'rendering':return tr('Montando as páginas…')
  case 'inspecting':return tr('Conferindo o PDF…')
  case 'saving':return tr('Salvando o resultado…')
  case 'link':return tr('Verificando o link…')
  case 'image':return tr('Preparando a imagem…')
 }
 return tr('O pedido continua em andamento.')
}

// O relógio fica fora da região de leitura automática. Só uma mudança de
// texto gera anúncio, mesmo se o servidor confirmar várias vezes a mesma etapa.
export function trackProgress(status:HTMLElement,elapsed:HTMLElement,initial:string,stream=false,started=performance.now()){
 const digits=new Intl.NumberFormat(languageTag,{minimumIntegerDigits:2,useGrouping:false})
 let lastUpdate:number|undefined
 const announce=(message:string)=>{
   if(status.textContent!==message)status.textContent=message
 }
 function tick(){
   const now=performance.now(),seconds=Math.floor((now-started)/1000)
   elapsed.textContent=digits.format(Math.floor(seconds/60))+':'+digits.format(seconds%60)
   if(!stream)return
   // O estúdio confirma a etapa a cada 8 s. Um sinal antigo não comprova que
   // ela continua ativa. Nunca reenviar o pedido para consultar o andamento.
   if(now-(lastUpdate??started)>20000)announce(tr('Ainda aguardando uma atualização do estúdio…'))
   else if(lastUpdate===undefined&&seconds>=3)announce(tr('O pedido continua em andamento.'))
 }
 announce(initial)
 tick()
 const interval=window.setInterval(tick,1000)
 return {
   update(message:string){lastUpdate=performance.now();announce(message)},
   stop(){window.clearInterval(interval)}
 }
}

export function inlineProgress(host:HTMLElement,initial:string,stream=false,started=performance.now()){
 const area=document.createElement('span')
 area.className='inlineProgress'
 area.innerHTML='<small class="busyHint">'+icon('clock',14)+'<span></span></small>'+
  '<span class="busyProgress"><span class="busyStatus" role="status" aria-live="polite" aria-atomic="true"></span>'+
  '<span class="busyElapsed" dir="ltr" aria-hidden="true"></span></span>'
 area.querySelector('.busyHint span')!.textContent=tr('Pode levar alguns minutos.')
 host.replaceChildren(area)
 const progress=trackProgress(area.querySelector<HTMLElement>('.busyStatus')!,area.querySelector<HTMLElement>('.busyElapsed')!,initial,stream,started)
 return {update:progress.update,stop(){progress.stop();area.remove()}}
}

function localMessage(op:string){
 switch(op){
  case 'load':return tr('Abrindo o projeto…')
  case 'list':return tr('Abrindo o estúdio…')
  case 'preview':return tr('Preparando a prévia…')
  case 'compare':return tr('Carregando a apresentação…')
  case 'proofPDF':case 'pdf':return tr('Abrindo o PDF…')
  case 'accept':case 'refine':case 'propose':return tr('Conferindo a resposta…')
  case 'parse':return tr('Lendo a resposta do chat…')
  case 'format':case 'apply':case 'recompose':case 'restore':return tr('Montando as páginas…')
  case 'upload':case 'asset':return tr('Lendo o material no computador…')
  case 'media':case 'notes':case 'brief':case 'editPage':return tr('Salvando o resultado…')
  case 'account':case 'detect':return tr('Verificando a conexão…')
  default:return tr('O pedido continua em andamento.')
 }
}

// Uma tarefa local rápida não abre outra janela. Em esperas mais longas, mantenha
// o teclado, o foco e os controles disponíveis na área que iniciou a operação.
export function slowProgress(op:string){
 const started=performance.now()
 const scope=document.activeElement?.closest('dialog[open]')||Array.from(document.querySelectorAll('dialog[open]')).at(-1)||document.querySelector('main')
 let host:HTMLElement|undefined,progress:ReturnType<typeof inlineProgress>|undefined
 function show(){
   if(!scope?.isConnected||scope.id==='busy'||scope.matches('dialog:not([open])'))return
   // Imagens e prévias podem carregar em paralelo. Mantenha um único aviso
   // até a última resposta, mesmo que a primeira termine antes das demais.
   if(scope.querySelector('.inlineProgress')){
     timer=window.setTimeout(show,300)
     return
   }
   host=document.createElement('div')
   host.className='slowProgress'
   const title=scope.querySelector('h1,h2')
   if(title)title.after(host)
   else scope.prepend(host)
   progress=inlineProgress(host,localMessage(op),false,started)
 }
 let timer=window.setTimeout(show,1000)
 return ()=>{window.clearTimeout(timer);progress?.stop();host?.remove()}
}
