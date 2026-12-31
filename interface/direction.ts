import {tr,ui,markup,localizedError} from './i18n.js'
import type {Art,Project,RenderMedia,Deck} from '../src/types.js'
import {pagePlan,designTokens,sampleAt,samples,identities,renderMatrix,measureSample} from '../src/design.js'
import {brandConflicts} from '../src/brand.js'
import {demoFor,hasEdition} from '../src/samples.js'
import {editionMedia} from './edition.js'
import {icon} from './icons.js'
import {brandPanel,bindBrand,photoSummary} from './visual.js'

const esc=(s:string)=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const pad=(i:number)=>String(i).padStart(2,'0')
const select=(label:string,id:string,items:Record<string,string>,value:string)=>`<label>${label}<select id="${id}">${Object.entries(items).map(([k,v])=>`<option value="${k}" ${value===k?'selected':''}>${v}</option>`).join('')}</select></label>`
const styles:Record<string,string>={editorial:tr('Editorial'),technical:tr('Técnico'),poster:tr('Cartaz')}
type State={art:Art,refinement:string,exceptions:string[],page:number,small:boolean}
export function initialArt(p:Project):State {
  return {page:1,small:false,...structuredClone(p.artDraft??{art:p.art??p.study!.art,refinement:p.refinement||'',exceptions:p.media?.exceptions??[]})}
}
const choice=(label:string,key:string,attr='')=>markup(`<button type="button" data-direction="${key}" ${attr}>`)+label+'</button>'
export function directionView(p:Project,state:State) {
  const a=state.art
  return ui`<div id="direction">
  <div class="proofDesk">
    <section aria-label="Amostras de direção de arte" class="artProof">
      <div class="proofNav" role="group" aria-label="Amostras">
        ${choice(tr('Capa'),'cover')}${choice(tr('Conteúdo'),'content')}${choice(tr('Maior risco'),'risk')}
      </div>
      <div class="proofMat">
        <div id="mini" class="mini"><iframe tabindex="-1" id="proof" sandbox="allow-same-origin" title="Amostra do roteiro"></iframe></div>
      </div>
      <div class="proofTools">
        ${choice(icon('chevron-left'),'prev','aria-label="Amostra anterior"')}
        <span id="artPage" aria-live="polite"></span>
        ${choice(icon('chevron-right'),'next','aria-label="Próxima amostra"')}
        <span class="proofDivider"></span>
        ${choice(icon('monitor',17)+tr('Computador'),'desktop')}
        ${choice(markup('<span class="phoneMark" aria-hidden="true"></span>Celular'),'phone')}
        ${choice(icon('expand',16),'zoom','aria-label="Ampliar amostra"')}
      </div>
      <div class="proofNote" id="proofNote" aria-live="polite"></div>
    </section>
    <section id="directionControls" aria-label="Ajustes da direção">
      <div class="row"><span class="eyebrow" id="directionState"></span>${choice(icon('rotate-ccw',15)+tr('Restaurar'),'reset','class="quiet" title="Voltar à recomendação do estudo"')}</div>
      <p id="concept" dir="auto"></p>
      <div class="visualFields">
      <div class="colors">${a.colors.map((c,i)=>`<label>${[tr('Fundo'),tr('Texto'),tr('Destaque')][i]}<input type="color" id="color${i}" value="${esc(c)}"><span id="hex${i}"></span></label>`).join('')}</div>
      <div class="visualGrid">
        ${select(tr('Composição'),'layout',styles,a.style||'editorial')}
        ${select(p.media?.font?tr('Fonte de reserva'):tr('Títulos'),'font',{serif:tr('Com serifa'),sans:tr('Sem serifa')},a.font)}
        ${select(tr('Espaçamento'),'spacing',{normal:tr('Regular'),airy:tr('Mais respiro')},a.spacing||'normal')}
        ${select(tr('Imagens'),'images',{auto:tr('Fotos e formas'),diagram:tr('Sem fotos'),type:tr('Só tipografia')},a.images||'auto')}
      </div></div>
      <div id="contrastNotice" role="status"></div>
      <div id="proofIssue" role="alert"></div>
      <div id="mediaIntro">
        <button data-action="identity"><span id="miniBrand">${icon('swatch-book')}</span>${p.media?.logo||p.media?.font||p.media?.guides?.length?tr('Revisar marca'):tr('Adicionar marca')}</button>
        <button data-action="photos">${icon('image')}${p.media?.photos.length?tr('Revisar fotos'):tr('Escolher fotos')}</button>
      </div>
      <div id="conflicts"></div>
      <details id="refineArt" ${state.refinement?'open':''}><summary>${icon('sliders-horizontal',17)} Quero refinar</summary>
        <label>O que você mudaria na arte?<textarea id="refine" dir="auto" rows="3" maxlength="2000" placeholder="Quero mais respiro, fundo claro e sem fotos.">${esc(state.refinement)}</textarea></label>
        <div class="trio">${choice(tr('Testar na amostra'),'local')}${choice(icon('sparkles',16)+tr('Refinar com IA'),'ai')}</div>
        <p class="detailNote" id="refineMessage" role="status">O teste local reconhece ajustes simples. O texto também acompanha o pedido de criação quando você autorizar o envio.</p>
      </details>
      <details><summary>${icon('book-open',17)} Fundamento e regras visuais</summary>
        ${select(tr('Fundo das páginas'),'artBackground',{rhythm:tr('Alternar tons'),fixed:tr('Usar o mesmo fundo')},a.background||'rhythm')}
        <div id="rules"></div>${photoSummary(p)}
        ${p.study?.analysis?.creative?ui`<h3>Referências do estudo</h3><p>${esc(p.study.analysis.creative)}</p>`:''}
        <p>As fontes da pesquisa tiveram leitura textual. Confira a arte dos originais por conta própria. Uma imagem de inspiração fica fora da peça.</p>
      </details>
      <details id="identityGallery"><summary>${icon('gallery-horizontal',17)} Explorar três identidades</summary>
        <p>Teste a composição e as cores destas marcas fictícias no seu roteiro. Textos, logo, fonte anexada e fotos ficam preservados.</p>
        <div class="artLibrary">${identities.map((id,i)=>`<button data-preset="${i}"><iframe sandbox tabindex="-1" title="${esc(id.name)}"></iframe>${esc(id.name)}</button>`).join('')}</div>
      </details>
      <div class="actions"><button data-action="back" class="quiet">${icon('arrow-left',16)} Roteiro e estudo</button>
      <button data-action="art" class="primary">Aprovar direção ${icon('arrow-right',16)}</button></div>
    </section>
  </div>
  <dialog id="artZoom" aria-label="Amostra ampliada"><div class="row"><b></b>${choice(icon('x'),'close','aria-label="Fechar" autofocus')}</div><iframe sandbox title="Página ampliada"></iframe></dialog>
  </div>`
}

// Commands only change the preview. Unrecognized instructions stay editable.
export function tryDirection(base:Art,raw:string) {
  const a=structuredClone(base)
  const suggestion='Quero mais respiro, fundo claro e sem fotos.'
  if(raw.trim()===tr(suggestion))raw=suggestion
  const t=raw.normalize('NFD').replace(/\p{M}/gu,'').toLowerCase()
  const notes:string[]=[]
  const use=(re:RegExp,label:string,patch:Partial<Art>)=>{
    if(!re.test(t))return
    Object.assign(a,patch)
    notes.push(label)
  }
  use(/mais (respiro|espaco)|espac[oa]mento amplo|more space|mas espacio/,tr('mais respiro'),{spacing:'airy'})
  use(/mesmo fundo|fundo (fixo|unico)|fundo[^.]{0,40}todas as paginas|preto e branco|fixed background|same background|mismo fondo|fondo fijo/,tr('fundo fixo'),{background:'fixed'})
  use(/menos (respiro|espaco)|compact[ao]|mais dens[ao]/,tr('espaçamento regular'),{spacing:'normal'})
  use(/sem (foto|imagem)|sin fotos?|no photos|sem fotografia/,tr('sem fotos'),{images:'diagram'})
  use(/(so|solo|apenas|somente) (texto|tipografia)|sem (imagem|figura|ilustrac)|(?:type|text) only|no images|sin imagenes/,tr('só tipografia'),{images:'type'})
  use(/\bcom fotos|usar fotografias|\bwith photos|\bcon fotos/,tr('fotos autorizadas'),{images:'auto'})
  use(/sem serifa|sans.serif|sin serifa/,tr('sem serifa'),{font:'sans'})
  use(/com serifa|serifada|con serifa|\bwith serif\b/,tr('com serifa'),{font:'serif'})
  use(/\b(tecnic[ao]|technical|industrial)\b/,tr('técnico'),{style:'technical',motif:'geometry'})
  use(/\b(cartaz|poster|cartel)\b/,tr('Cartaz'),{style:'poster'})
  use(/\beditorial\b/,'editorial',{style:'editorial'})
  use(/geometri|geometry/,tr('Geometria'),{motif:'geometry'})
  use(/ceramica/,tr('cerâmica'),{motif:'ceramic'})
  use(/fundo (claro|branco)|light background|fondo claro/,tr('fundo claro'),{colors:['#FFFFFF','#222222',a.colors[2]]})
  use(/fundo (escuro|preto)|dark background|fondo oscuro/,tr('fundo escuro'),{colors:['#171A20','#FFFFFF',a.colors[2]]})
  use(/preto e branco|monocroma|black and white|blanco y negro|tons de cinza/,tr('paleta em preto e branco'),{colors:['#FFFFFF','#111111','#555555']})
  for(const m of t.matchAll(/(fundo|fondo|texto|destaque|acento|background|text|accent)[\s:=]*(#[0-9a-f]{6})\b/g)){
    a.colors[/^(fundo|fondo|background)$/.test(m[1])?0:/^text/.test(m[1])?1:2]=m[2].toUpperCase()
    notes.push(m[1]+' '+m[2].toUpperCase())
  }
  return {art:a,notes}
}

export function sampleDeck(p:Project):Deck|undefined {
  if(p.reusable&&p.storyRevision===p.reusable.storyRevision)return p.reusable.deck
  if(p.studyVia!=='demo')return
  const {deck:exampleDeck}=demoFor(p)
  if(p.narrative?.some(row=>Number(row.id.slice(1))>exampleDeck.pages.length))return
  return {...exampleDeck,pages:p.narrative?.map(x=>exampleDeck.pages[Number(x.id.slice(1))-1])??exampleDeck.pages}
}
type Hooks={api:(op:string,data:Record<string,unknown>)=>Promise<any>,dirty:()=>void,fail:(e:unknown)=>void,ai:(instruction:string)=>void}
export function bindDirection(p:Project,state:State,h:Hooks) {
  const root=document.getElementById('direction')!
  const get=<T extends HTMLElement=HTMLElement>(id:string)=>root.querySelector<T>('#'+id)!
  const button=(key:string)=>root.querySelector<HTMLButtonElement>('[data-direction="'+key+'"]')!
  const study=p.study!, a=state.art
  const media:RenderMedia=editionMedia(p,{photos:{}})
  const template=sampleDeck(p)
  let html='',plan=pagePlan(study,a,p.media,p.narrative)
  const approve=root.querySelector<HTMLButtonElement>('[data-action="art"]')!
  const clipped=new Set<number>()
  let assetsReady=!p.media?.logo&&!p.media?.font&&!p.media?.photos.length
  function stateOfProof(){
    const issue=get('proofIssue')
    issue.textContent=!assetsReady?tr('Carregando os arquivos selecionados…'):clipped.size?
      tr('Confira o conteúdo fora da página ')+[...clipped].join(', ')+tr('. Reduza o texto ou reveja a composição.'):''
    approve.disabled=!assetsReady||!!clipped.size||!html||brandConflicts(p.media,a).some(c=>!state.exceptions.includes(c.key))
  }
  async function measure(){
    const frame=get<HTMLIFrameElement>('proof')
    const doc=frame.contentDocument
    if(!doc||!root.isConnected)return
    await doc.fonts.ready
    if(doc!==frame.contentDocument||!root.isConnected)return
    const {lines,overflow}=measureSample(doc)
    if(!lines)return
    const field=get('proofNote').querySelector('small')!
    field.textContent=field.textContent!.split(tr(' · Linhas'))[0]+tr(' · Linhas na amostra ')+lines
    if(overflow)clipped.add(state.page)
    else clipped.delete(state.page)
    stateOfProof()
  }
  get('proof').addEventListener('load',()=>void measure())
  function sample(){
    plan=pagePlan(study,a,p.media,p.narrative)
    const n=state.page
    const item=plan.pages[n-1]
    for(const [k,v] of Object.entries({cover:1,content:plan.content,risk:plan.risk})) {
      const b=button(k)
      b.setAttribute('aria-pressed',String(v===n))
      b.title=tr('Página ')+v
    }
    button('prev').disabled=n===1;button('next').disabled=n===plan.pages.length
    button('desktop').setAttribute('aria-pressed',String(!state.small))
    button('phone').setAttribute('aria-pressed',String(state.small))
    get('mini').classList.toggle('phone',state.small)
    get('mini').style.backgroundColor=a.colors[0]
    get('artPage').textContent=pad(n)+' / '+pad(plan.pages.length)
    const observer=get<HTMLIFrameElement>('proof')
    observer.title=tr('Amostra ')+n+' · '+study.story[n-1].title
    const info=item.photo?tr('Foto selecionada'):a.images==='type'?tr('Tipografia'):hasEdition(p)&&p.studyVia==='demo'?tr('Exemplo fictício'):tr('Ilustração provisória')
    const reason=!hasEdition(p)&&p.studyVia==='demo'&&p.narrative?.[n-1].id==='p04'
      ?(p.brief.language==='pt-BR'?tr('Os dois dias úteis valem para a resposta ao pedido completo. A entrega tem prazo próprio.'):demoFor(p).deck.pages[3].body):item.reasons.map(tr).join(' ')
    get('proofNote').innerHTML=ui`<span>${info} · 4:5</span>${n===plan.risk?ui`<strong>${icon('triangle-alert',16)} Maior risco · página ${pad(n)}</strong><p>${esc(reason)}</p>`:''}
    <small>Densidade ${tr(item.density)} · Sugestão de até ${item.titleLimit} caracteres no título e ${item.bodyLimit} no texto</small>`
    const prior=get('contrastNotice')
    prior.textContent=''
    try{
      const {palette,composition,images}=designTokens(a,p.media,p.brief.language)
      if(images.policy!=='auto'&&p.media?.photos.length)prior.textContent=tr('As fotos selecionadas estão guardadas, fora da composição.')
      get('rules').innerHTML=ui`<p>${esc(a.rules)}</p><b>Regras aplicadas</b><p>${styles[composition.style]} · margens de ${composition.margin}% · contraste ${palette.contrast} para 1 · destaque para ${tr(palette.accentUse)}. ${images.policy==='auto'?tr('Somente fotos escolhidas.'):images.policy==='type'?tr('Somente texto.'):tr('Ilustrações sem fotos.')}</p>${select(tr('Formas'),'motifs',{ceramic:tr('Cerâmica'),geometry:tr('Geometria')},a.motif)}`
      const data=p.reusable&&template?renderMatrix(template,a,p.brief.language,media,n-1):sampleAt(study,a,p.brief.name,p.brief.language,media,template,p.narrative,n-1)
      if(data!==html)observer.srcdoc=data
      else void measure()
      html=data
      button('zoom').disabled=false
    }catch(err){
      html=''
      observer.removeAttribute('srcdoc')
      prior.textContent=localizedError((err as Error).message)
      button('zoom').disabled=true
    }
    stateOfProof()
  }
  function draw(){
    const edited=JSON.stringify(a)!==JSON.stringify(study.art)
    const use=a.images==='type'?tr('A tipografia conduz a leitura sem ilustrações.'):a.style==='technical'?
      tr('A grade técnica organiza as etapas e destaca o que o comprador precisa conferir.'):a.style==='poster'?
      tr('Formas botânicas e títulos centralizados dão mais peso à abertura e ao convite final.'):
      tr('O ritmo editorial alterna a mensagem principal com espaço para observar a ilustração.')
    get('concept').textContent=edited&&a.concept===study.art.concept?use:a.concept
    get('directionState').textContent=edited?tr('Sua direção'):tr('Recomendação do estudo')
    button('reset').disabled=!edited&&!state.refinement
    a.colors.forEach((v,i)=>{
      get<HTMLInputElement>('color'+i).value=v
      get('hex'+i).textContent=v.toUpperCase()
    })
    for(const [k,v] of Object.entries({layout:a.style||'editorial',font:a.font,spacing:a.spacing||'normal',images:a.images||'auto',artBackground:a.background||'rhythm'}))get<HTMLSelectElement>(k).value=v
    sample()
    const section=get('conflicts')
    section.innerHTML=brandPanel(p.media,a,state.exceptions)
    bindBrand(section,p.media,a,state.exceptions,refresh)
  }
  function refresh(){
    clipped.clear()
    const keys=new Set(brandConflicts(p.media,a).map(c=>c.key))
    state.exceptions=state.exceptions.filter(k=>keys.has(k))
    draw();h.dirty()
  }
  function replace(next:Art){
    for(const k of ['style','images','spacing','background'] as const)delete a[k]
    Object.assign(a,structuredClone(next));refresh()
  }
  function changePage(n:number){
    state.page=Math.max(1,Math.min(n,plan.pages.length));sample()
  }
  get('identityGallery').addEventListener('toggle',()=>{
    if(!get<HTMLDetailsElement>('identityGallery').open)return
    root.querySelectorAll<HTMLIFrameElement>('.artLibrary iframe').forEach((frame,i)=>{
      const {deck,art}=identities[i]
      if(!frame.srcdoc)frame.srcdoc=renderMatrix(deck,art,'pt-BR',{},0)
    })
  })
  root.addEventListener('input',e=>{
    const x=e.target as HTMLInputElement
    if(x.id==='refine'){
      state.refinement=x.value;button('reset').disabled=false;h.dirty();return
    }
    if(/^color[0-2]$/.test(x.id))a.colors[Number(x.id.at(-1))]=x.value.toUpperCase()
    else if(x.id==='layout')a.style=x.value as Art['style']
    else if(x.id==='font')a.font=x.value as Art['font']
    else if(x.id==='motifs')a.motif=x.value as Art['motif']
    else if(x.id==='spacing')a.spacing=x.value as Art['spacing']
    else if(x.id==='images')a.images=x.value as Art['images']
    else if(x.id==='artBackground')a.background=x.value as Art['background']
    else return
    refresh()
    if(x.id==='motifs')get('motifs').focus({preventScroll:true})
  })
  root.addEventListener('click',e=>{
    const b=(e.target as HTMLElement).closest<HTMLButtonElement>('button')
    if(!b)return
    if(b.dataset.preset!==undefined){
      const {art}=identities[Number(b.dataset.preset)]
      replace({...art,images:a.images||'auto',concept:a.concept,rules:a.rules})
      get<HTMLDetailsElement>('identityGallery').open=false
      button('cover').focus({preventScroll:true});root.scrollIntoView({block:'start'})
      return
    }
    const key=b.dataset.direction
    if(key==='reset'){
      state.refinement='';get<HTMLTextAreaElement>('refine').value=''
      get('refineMessage').textContent=tr('Recomendação restaurada. Os arquivos da marca foram preservados.')
      state.exceptions=[];replace(study.art)
    }
    if(key==='zoom'){
      const d=get<HTMLDialogElement>('artZoom')
      d.querySelector('iframe')!.srcdoc=html
      d.querySelector('b')!.textContent=tr('Amostra · ')+pad(state.page)
      d.showModal()
    }
    if(key==='close')get<HTMLDialogElement>('artZoom').close()
    if(key==='phone'||key==='desktop'){state.small=key==='phone';sample()}
    if(key==='cover')changePage(1)
    if(key==='risk')changePage(plan.risk)
    if(key==='content')changePage(plan.content)
    if(key==='prev'||key==='next')changePage(state.page+(key==='prev'?-1:1))
    if(key==='local'){
      const update=tryDirection(a,state.refinement)
      if(update.notes.length)replace(update.art)
      get('refineMessage').textContent=update.notes.length?tr('Teste local aplicado · ')+update.notes.join(', ')+tr('. Para outros ajustes, use a IA.'):tr('Não reconheci um ajuste local. Tente “mais respiro” ou leve o pedido à IA.')
    }
    if(key==='ai')h.ai(state.refinement)
  })
  draw()
  async function loadMedia(){
    const url=async(asset:string)=>(await h.api('asset',{asset})).url
    const m=p.media
    if(!m)return
    if(m.logo){
      media.logo=await url(m.logo)
      const img=new Image();img.src=media.logo!;img.alt=tr('Logo escolhido')
      get('miniBrand').replaceChildren(img)
    }
    if(m.font)media.font=await url(m.font)
    await Promise.all(m.photos.map(async slot=>{
      media.photos![String(slot.page)]={src:await url(slot.candidate||slot.source),alt:slot.alt}
    }))
    assetsReady=true
    if(root.isConnected){clipped.clear();sample()}
  }
  void loadMedia().catch(e=>{
    if(root.isConnected)get('proofIssue').textContent=tr('Não consegui abrir um arquivo escolhido. Revise a marca e as fotos antes de aprovar.')
    h.fail(e)
  })
  // Confirm the layout of the whole script, including pages the author didn't open.
  // The isolated frame has no script capability. It measures only our own markup.
  return async()=>{
    const frames=p.reusable&&template?template.pages.map((_,i)=>renderMatrix(template,a,p.brief.language,media,i))
      :samples(study,a,p.brief.name,p.brief.language,media,template,p.narrative)
    const test=document.createElement('iframe')
    test.setAttribute('sandbox','allow-same-origin')
    test.setAttribute('aria-hidden','true')
    test.style.cssText=tr('position:fixed;top:0;left:0;visibility:hidden;width:320px;height:400px;pointer-events:none')
    test.tabIndex=-1
    root.append(test)
    root.inert=true
    try {
      for(const [i,markup] of frames.entries()){
        await new Promise<void>((resolve,reject)=>{
          const timer=setTimeout(()=>reject(Error(tr('Não consegui medir a amostra. Tente novamente.'))),6000)
          test.onload=()=>{if(test.contentDocument?.querySelector('.sheet')){clearTimeout(timer);resolve()}}
          test.srcdoc=markup
        })
        const doc=test.contentDocument!
        await doc.fonts.ready
        if(media.font&&!doc.fonts.check('16px LocalHeading'))throw Error(tr('A fonte escolhida não carregou. Confira o arquivo WOFF2.'))
        const check=measureSample(doc)
        if(check.overflow||!check.lines){
          clipped.add(i+1)
          changePage(i+1)
          root.scrollIntoView()
          throw Error(tr('A página ')+(i+1)+tr(' não coube na amostra. Revise o texto ou a composição.'))
        }
      }
    } finally {test.remove();root.inert=false}
  }
}
