import {tr,lang} from './i18n.js'
import {icon} from './icons.js'
import {slowProgress} from './progress.js'
import {renderMatrix} from '../src/design.js'
import {editionOf,hasEdition,samplesById,withEdition,type Edition} from '../src/samples.js'
import type {Project,RenderMedia} from '../src/types.js'

const packs=new Map<Edition,Record<string,string>>()
async function resources(id:Edition){
  if(id==='barro'||packs.has(id))return
  const stop=slowProgress('preview')
  try{
    const response=await fetch('/ui/'+id+'.json')
    if(!response.ok)throw Error(tr('Não foi possível carregar a prévia.'))
    packs.set(id,await response.json())
  }finally{stop()}
}
export async function prepareEdition(p:Project){
  if(hasEdition(p)&&p.studyVia==='demo')await resources(editionOf(p.sampleEdition))
}
export function editionMedia(p:Project,media:RenderMedia){
  return withEdition(p,media,packs.get(editionOf(p.sampleEdition)))
}
const options: [Edition,string][]=[
  ['barro','Cerâmica para restaurantes'],
  ['casa','Hospedagem para equipes'],
  ['chave','Oficina móvel de bicicletas']
]
const pad=(i:number)=>String(i).padStart(2,'0')
function preview(id:Edition,n:number){
  const {deck,brief,study}=samplesById[id](lang)
  const media=id==='casa'?{casa:true,casaAssets:packs.get(id)}:id==='chave'?{chave:true,chaveAssets:packs.get(id)}:{}
  return renderMatrix(deck,study.art,brief.language,media,n)
}

// A leitura é descartável. Só o botão de cópia cria um projeto editável.
export async function pickExample():Promise<Edition|undefined>{
  const dlg=document.createElement('dialog')
  dlg.className='examples'
  dlg.setAttribute('aria-labelledby','chooseTitle')
  dlg.innerHTML=`<div class="exTop"><div><span class="eyebrow">${tr('Exemplo offline')}</span><h2 id="chooseTitle">${tr('Escolha um exemplo')}</h2></div>
    <button type="button" class="quiet" data-close aria-label="${tr('Fechar')}">${icon('x',22)}</button></div>
    <div class="exGrid">${options.map(([key,sector],i)=>{
      const {deck}=samplesById[key](lang)
      return `<button type="button" data-example="${key}"><span class="exCover"></span>
        <span class="exCaption"><small dir="auto">${pad(i+1)} · ${deck.pages.length}${tr(' páginas')}</small>
        <strong dir="ltr">${deck.brand}</strong><span>${tr(sector)}</span></span>${icon('arrow-right',19)}</button>`
    }).join('')}</div>
    <div class="exReader" hidden>
      <button type="button" class="quiet" data-back>${icon('arrow-left',16)}${tr('Voltar')}</button>
      <div class="exPaper"></div>
      <div class="exTurn"><button type="button" data-prev aria-label="${tr('Anterior')}">${icon('arrow-left',18)}</button>
      <span dir="ltr" aria-live="polite"></span><button type="button" data-next aria-label="${tr('Próxima')}">${icon('arrow-right',18)}</button></div>
      <button type="button" class="primary" data-copy-example>${icon('plus',17)}${tr('Criar uma cópia')}</button>
    </div>`
  const button=(attr:string)=>dlg.querySelector<HTMLButtonElement>('button['+attr+']')!
  const grid=dlg.querySelector<HTMLElement>('.exGrid')!,reader=dlg.querySelector<HTMLElement>('.exReader')!
  const heading=dlg.querySelector('h2')!
  function frame(parent:Element,src:string,title?:string){
    const iframe=document.createElement('iframe')
    iframe.setAttribute('sandbox','')
    if(title)iframe.title=title
    else {iframe.tabIndex=-1;iframe.setAttribute('aria-hidden','true')}
    iframe.srcdoc=src
    parent.replaceChildren(iframe)
  }
  let active:Edition|undefined,choice:Edition|undefined,n=0
  const paper=reader.querySelector('.exPaper')!
  function show(num:number){
    if(!active)return
    const {deck}=samplesById[active](lang)
    if(num<0||num>=deck.pages.length)return
    n=num
    heading.textContent=deck.brand
    reader.querySelector('span[aria-live]')!.textContent=pad(n+1)+' / '+pad(deck.pages.length)
    button('data-prev').disabled=n===0
    button('data-next').disabled=n===deck.pages.length-1
    frame(paper,preview(active,n),deck.pages[n].title)
  }
  const prev=()=>show(n-1),next=()=>show(n+1)
  button('data-prev').onclick=prev
  button('data-next').onclick=next
  button('data-back').onclick=()=>{
    grid.hidden=false;reader.hidden=true;paper.replaceChildren()
    heading.textContent=tr('Escolha um exemplo')
    button('data-example='+active).focus()
    active=undefined
  }
  dlg.onkeydown=e=>{
    if(!active||!['ArrowLeft','ArrowRight'].includes(e.key))return
    e.preventDefault()
    if((e.key==='ArrowRight')===(lang!=='fa'))next()
    else prev()
  }
  let start=0
  reader.ontouchstart=e=>{start=e.touches[0].clientX}
  reader.ontouchend=e=>{
    const delta=(start-e.changedTouches[0].clientX)*(lang==='fa'?-1:1)
    if(Math.abs(delta)>60)delta>0?next():prev()
  }
  button('data-close').onclick=()=>dlg.close()
  button('data-copy-example').onclick=()=>{choice=active;dlg.close()}
  dlg.onclick=e=>{
    if(e.target!==dlg)return
    const r=dlg.getBoundingClientRect()
    if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dlg.close()
  }
  document.body.append(dlg)
  const result=new Promise<Edition|undefined>(resolve=>{dlg.onclose=()=>{dlg.remove();resolve(choice)}})
  dlg.showModal()
  try{
    await Promise.all(options.map(async ([id])=>{
      const b=button('data-example='+id)
      b.disabled=true
      await resources(id)
      if(!dlg.open)return
      frame(b.querySelector('.exCover')!,preview(id,0))
      b.disabled=false
      b.onclick=()=>{
        active=id;grid.hidden=true;reader.hidden=false
        show(0);button('data-next').focus({preventScroll:true})
        dlg.scrollTop=0
      }
    }))
  }catch(error){dlg.close();throw error}
  return result
}
