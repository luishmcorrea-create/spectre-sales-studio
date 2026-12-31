import {tr,ui,markup,localizedError,lang} from './i18n.js'
import type { Project, StoryPage } from '../src/types.js'
import { pagePlan, sampleAt } from '../src/design.js'
import { labels, limits, localSuggestion, orderStory } from '../src/narrative.js'
import { analysisView, type Trace } from './research.js'
import {demoFor,hasEdition} from '../src/samples.js'
import {editionMedia} from './edition.js'
import { icon } from './icons.js'
import { photoSummary as photoAdvice } from './visual.js'

const e=(s:string)=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;')
const no=(n:number)=>String(n).padStart(2,'0')
const list=(items:string[])=>'<ul>'+items.map(x=>'<li dir="auto">'+e(x)+'</li>').join('')+'</ul>'
const button=(key:string,label:string,symbol:string,css='quiet',attrs='')=>
  `<button type="button" class="${css}" data-script="${key}" ${attrs}>${icon(symbol,16)}${e(label)}</button>`
const types={cover:tr('Abertura'),problem:tr('Problema'),process:tr('Processo'),proof:tr('Prova'),action:tr('Próximo passo'),mechanism:tr('Mecanismo'),comparison:tr('Comparação'),offers:tr('Ofertas')}
const fields=Object.keys(labels) as (keyof typeof labels)[]
const artOf=(p:Project)=>p.artDraft?.art||p.art||p.study!.art
const demoProof:Record<string,string>={
  p01:tr('Respostas 2 e 4 · A amostra ajuda a avaliar o formato e o esmalte.'),
  p02:tr('Resposta 4 · A foto deixa dúvidas sobre a cor e o tamanho na mesa.'),
  p03:tr('Ficha de amostra · A negociação do lote depende da aprovação da peça.'),
  p04:tr('Ficha de amostra · O prazo de dois dias úteis começa com os dados completos e vale para a resposta ao pedido. A entrega tem prazo próprio.'),
  p05:tr('Resposta 8 · A compradora responde à mensagem indicando qual peça quer testar.')
}
function sampleProof(p:Project,id:string){
  if(hasEdition(p)){
    const title=demoFor(p).deck.pages[Number(id.slice(1))-1]?.title
    return title?'D1 · '+title:''
  }
  if(p.brief.language==='pt-BR')return demoProof[id]
  const sample=p.study!
  return ({p01:sample.proof,p02:sample.evidence[0],p03:sample.evidence[2],p04:sample.evidence[1],p05:sample.next} as Record<string,string>)[id]
}
function demoSources(p:Project) {
  if(p.studyVia!=='demo')return ''
  if(hasEdition(p)){
    const sheet=p.brief.sources.find(s=>s.share&&s.publish)
    const parts=sheet?.text.split('\n\n## ')
    return demoFor(p).deck.pages.map((page,i)=>`<details class="nSource" id="origin-p${no(i+1)}">
      <summary dir="auto">D1 · ${e(page.title)}</summary>
      <blockquote dir="auto">${e(parts?.[i+1]||tr('Trecho indisponível. Confira os materiais.'))}</blockquote>
      ${button('return',tr('Voltar ao roteiro'),'list')}</details>`).join('')
  }
  const spec=p.brief.sources.find(s=>s.name==='ficha-de-amostra.md'&&s.share&&s.publish)
  const references=[
    [2,4].map(i=>[tr('Resposta ')+i,p.brief.answers[i-1]]),
    [[tr('Resposta 4'),p.brief.answers[3]]],
    [[tr('Ficha de amostra · Processo disponível'),spec?.text.match(/A aprovação da amostra[^.]+\./u)?.[0]]],
    [[tr('Ficha de amostra · Processo disponível'),spec?.text.replaceAll('**','').match(/Em até dois dias úteis[^.]+\./u)?.[0]],
      [tr('Ficha de amostra · Limites'),spec?.text.match(/O prazo é de resposta[^.]+\.[^.]+\./u)?.[0]]],
    [[tr('Resposta 8'),p.brief.answers[7]]]
  ]
  if(p.brief.language!=='pt-BR'){
    references[2]=[['D1/02',spec?.text]]
    references[3]=[['D1/02',spec?.text]]
  }
  return references.map((items,i)=>`<details class="nSource" id="origin-p${no(i+1)}">
    <summary>${e(sampleProof(p,'p'+no(i+1)))}</summary>
    ${items.map(([name,quote])=>`<b>${e(name!)}</b><blockquote>${e(quote||tr('Trecho indisponível. Confira os materiais.'))}</blockquote>`).join('')}
    ${button('return',tr('Voltar ao roteiro'),'list')}</details>`).join('')
}
function cover(p:Project,rows:StoryPage[]) {
  try {
    const demo=p.studyVia==='demo'&&hasEdition(p)?demoFor(p).deck:undefined
    const first=rows.slice(0,1)
    const template=demo?{...demo,pages:first.map(x=>demo.pages[Number(x.id.slice(1))-1])}:undefined
    const sample=sampleAt(p.study!,artOf(p),p.brief.name,p.brief.language,editionMedia({...p,narrative:first},{}),template,first)
    return ui`<iframe sandbox="" tabindex="-1" title="Esboço da capa" srcdoc="${e(sample)}"></iframe>`
  } catch {
    return markup('<small>Ajuste as cores na direção de arte para ver a capa.</small>')
  }
}

export function narrativeView(p:Project,rows:StoryPage[],trace:Trace[],provider:string,photoSummary:string,sampleNotice='') {
  const s=p.study!,art=artOf(p)
  const facts=[[tr('Quem lê'),s.audience],[tr('O que provar'),s.proof],[tr('Próximo passo'),s.next]]
  const reference=s.analysis?.creative || (!hasEdition(p)&&p.studyVia==='demo'
    ?tr('O manual da oficina sugere papel claro e argila. Os diagramas explicam o teste sem simular a cor do esmalte.')
    :art.rules)
  return ui`<div id="narrative">
    <section class="focus nBrief">
      <div>
        <div class="row focusTop"><span class="eyebrow">Recomendação · ${e(provider)}</span>
          <button type="button" class="quiet" data-action="sequence">Ver roteiro · <span data-count>${rows.length} páginas</span> ${icon('list',17)}</button></div>
        <h2 dir="auto">${e(s.decision)}</h2>
        ${facts.map(([name,value])=>`<div class="fact"><b>${name}</b><span dir="auto">${e(value)}</span></div>`).join('')}
      </div>
      <figure>
        <div id="nCover">${cover(p,rows)}</div>
        <figcaption>
          <span class="eyebrow">Esboço da capa</span>
          <div class="nPalette" aria-label="Paleta proposta">${art.colors.map(c=>/^#[0-9a-f]{6}$/iu.test(c)?`<span style="background:${c}" title="${c}"></span>`:'').join('')}</div>
          <small>${tr(art.font==='serif'?'4:5 · Com serifa':'4:5 · Sem serifa')}</small>
        </figcaption>
      </figure>
    </section>
    <div class="nLinks">
      ${button('study',tr('Ler estudo e evidências'),'book-open')}
      <details class="nAudience"><summary>O público mudou?</summary>
        <p>Ao voltar à pergunta 3, revise quem recebe e quem decide. O argumento, as provas, a ação final e a adequação da arte precisarão de nova conferência.</p>
        <button type="button" data-action="audience">Rever o público no briefing ${icon('arrow-right',16)}</button>
      </details>
    </div>
    <details class="nIdea">
      <summary>Por que essa direção de arte?</summary>
      <div class="detail"><p dir="auto">${e(art.concept)}</p><p dir="auto">${e(reference)}</p>
        <div id="nPhoto">${photoSummary}</div><small>O esboço mostra a composição antes dos arquivos de marca e das fotos. Confira a aplicação na direção de arte.</small></div>
    </details>
    <section aria-labelledby="sequence">
      <div class="row nHeading"><h2 id="sequence" tabindex="-1">Sequência de páginas</h2>
        ${button('refine',tr('Refinar com suas palavras'),'messages-square','')}</div>
      <div id="nRisk"></div>
      <div id="nGrid"></div>
      <section id="nRequest" hidden aria-labelledby="nRequestTitle">
        <div class="row"><h3 id="nRequestTitle">O que você quer mudar?</h3>${button('cancel',tr('Fechar'),'x')}</div>
        <label>Aplicar em<select id="nScope"></select></label>
        <label>Escreva o ajuste<textarea rows="3" id="nInstruction" maxlength="1600" dir="auto" placeholder="Ex. Troque “uma amostra” por “uma peça para teste”"></textarea></label>
        <small>Para testar aqui, troque um trecho, mova uma página ou escreva “Mude o título para…” na página escolhida. Peça à IA para interpretar orientações mais abertas.</small>
        <div class="trio">${button('predict',tr('Testar aqui'),'eye','')}${button('ai',tr('Preparar pedido para a IA'),'bot','quiet','id="nAi"')}</div>
        <div role="status" id="nProposal"></div>
      </section>
      <div class="row nUtility"><small role="status" id="nStatus">Você pode mover ou retirar páginas entre a capa e a chamada final.</small>
        ${button('undo',tr('Desfazer'),'rotate-ccw','quiet','id="nUndo" hidden')}</div>
      <div class="actions" id="nApprove">
        <button type="button" data-action="back" class="quiet">${icon('arrow-left')} Refazer estudo</button>
        <button type="button" data-action="strategy" class="primary">Aprovar sequência ${icon('arrow-right')}</button>
      </div>
    </section>
    <section id="nEvidence" aria-labelledby="nStudy">
      <div class="row nHeading"><h2 id="nStudy" tabindex="-1">Por que seguir assim?</h2>${button('return',tr('Voltar ao roteiro'),'list')}</div>
      <p dir="auto">${e(s.strategy)}</p>
      ${analysisView(p,trace)}
      <details><summary>Método e alternativa</summary><div class="detail"><p dir="auto">${e(s.method)}</p><p dir="auto">${e(s.alternative)}</p></div></details>
      <details id="nOrigins"><summary>Evidências do estudo</summary>${demoSources(p)}${list(s.evidence)}</details>
      ${s.warnings.length?ui`<details open><summary>Cuidados antes de enviar</summary>${list(s.warnings)}</details>`:''}
      ${sampleNotice?ui`<details><summary>Conferência do exemplo</summary>${sampleNotice}</details>`:''}
      ${button('return',tr('Voltar ao roteiro'),'list')}
    </section>
  </div>`
}

function describeChanges(current:StoryPage[],next:StoryPage[]) {
  return current.map((before,i)=>{
    const j=next.findIndex(x=>x.id===before.id)
    const after=next[j]
    if (!after) return ui`<p>Retirar a página ${no(i+1)} · ${e(before.title)}</p>`
    const changes=fields.filter(k=>before[k]!==after[k]).map(k=>ui`<p><b>Página ${no(i+1)} · ${tr(labels[k])}</b>
      <del dir="auto">${e(before[k])}</del><ins dir="auto">${e(after[k])}</ins></p>`).join('')
    if (i===j) return changes
    return `<p>${no(i+1)} → ${no(j+1)} · ${e(before.title)}</p>${changes}`
  }).join('')
}

function evidence(p:Project,row:StoryPage,trace:Trace[]) {
  const related=trace.flatMap((claim,i)=>row.claimIds.includes(claim.id)?[`<div>
    <span dir="auto">${e(claim.claim)}</span>
    <small>${claim.canPublish?tr('Confira o alcance na fonte.'):tr('Somente para análise. Não publicar.')}</small>
    ${button('citation',claim.origin,'book-open-check','quiet',`data-source="${i}"`)}</div>`]:[])
  if (related.length) return related.join('')
  const note=p.studyVia==='demo'?sampleProof(p,row.id):undefined
  return `<p>${e(note||tr('Sem evidência vinculada a esta página. Confira a origem de qualquer afirmação antes de aprovar.'))}</p>
    ${button('origins',tr('Conferir evidências'),'book-open-check','quiet',note?`data-origin="${e(row.id)}"`:'')}`
}

// Os botões usam operações internas estáveis. O editor reconhece também as
// formas sugeridas em inglês e espanhol sem traduzir o texto a substituir.
export function outlineCommand(value:string,language:string){
  if(language!=='en'&&language!=='es')return value
  const raw=value.trim()
  const move=raw.match(/^(?:move|mueve|mover) (?:la )?(?:page|página) (\d+) (?:to|a) (?:(?:la )?(?:page|página|posición|position) )?(\d+)[.!]?$/iu)
  if(move)return 'Mova a página '+move[1]+' para '+move[2]
  const remove=raw.match(/^(?:remove|delete|elimina|quita|retira) (?:la )?(?:page|página) (\d+)[.!]?$/iu)
  if(remove)return 'Retire a página '+remove[1]
  const edit=raw.match(/^(?:(?:set|change|cambia|cambiar|modifica) (?:the |el |la )?)?(title|título|argument|argumento|message|mensaje|goal|purpose|objetivo|función|transition|transición)(?: to | a | por |: )(.+)$/iu)
  if(edit){
    const key=/^t[ií]/iu.test(edit[1])?'título':/^trans/iu.test(edit[1])?'transição':
      /^(goal|purpose|objetivo|función)$/iu.test(edit[1])?'objetivo':'argumento'
    return 'Mude o '+key+' para '+edit[2]
  }
  const swap=raw.match(/^(?:replace|cambia|sustituye|reemplaza) (.+?) (?:with|por) (.+)$/iu)
  return swap?'Troque '+swap[1]+' por '+swap[2]:value
}
function editFields(row:StoryPage,i:number,last:boolean) {
  return fields.map(key=>{
    const label=last&&key==='transition'?tr('Ação esperada'):tr(labels[key])
    return `<label>${label}
      <textarea dir="auto" id="${key}${i}" rows="${key==='title'?2:3}" data-field="${key}" required>${e(row[key])}</textarea>
      <small data-size="${key}">${[...row[key]].length} / ${limits[key]}</small></label>`
  }).join('')
}

export function bindNarrative(p:Project,rows:StoryPage[],trace:Trace[],dirty:()=>void,requestAI?:(instruction:string,pageId?:string)=>void) {
  const root=document.getElementById('narrative')!
  const el=<T extends HTMLElement=HTMLElement>(id:string)=>root.querySelector<T>('#'+id)!
  const jump=(node:HTMLElement)=>{
    node.focus({preventScroll:true})
    node.scrollIntoView({block:'start'})
  }
  const showPage=()=>{
    const heading=el('nCurrent')
    heading.focus({preventScroll:true})
    const target=root.clientWidth>670?el('sequence'):heading
    target.scrollIntoView({block:'start'})
  }
  let index=0,editing=false
  const history:{rows:StoryPage[],index:number}[]=[]
  const request=el('nRequest'),scope=el<HTMLSelectElement>('nScope'),instruction=el<HTMLTextAreaElement>('nInstruction')
  let candidate:StoryPage[]|undefined
  const clearProposal=()=>{
    candidate=undefined
    el('nProposal').replaceChildren()
    el('nApprove').hidden=false
  }
  const status=(text:string)=>{el('nStatus').textContent=text}
  const remember=()=>{
    history.push({rows:structuredClone(rows),index})
    if(history.length>20)history.shift()
    el('nUndo').hidden=false
  }
  const plan=()=>{
    const model=orderStory(p,rows,trace)
    el('nPhoto').innerHTML=photoAdvice({...p,...model})
    return pagePlan(model.study,artOf(p),model.media,rows)
  }
  const refresh=()=>{
    clearProposal()
    const {pages,risk}=plan(),row=rows[index],page=pages[index]
    const last=index===rows.length-1,central=index>0&&!last
    const ending=last?tr('Ação esperada'):tr('Transição')
    const length=(s:string)=>[...s].length
    const isHigh=page.density==='alta'
    root.querySelector<HTMLElement>('[data-count]')!.textContent=rows.length+tr(' páginas')
    root.querySelectorAll('.finding summary .eyebrow').forEach((node,i)=>{
      const linked=rows.flatMap((r,j)=>r.claimIds.includes(trace[i].id)?[j+1]:[])
      node.textContent=node.textContent!.split(' · ')[0]+' · '+(linked.length?tr('pág. ')+linked.join(', '):tr('Fora do roteiro'))
    })
    const concern=!hasEdition(p)&&p.studyVia==='demo'&&rows[risk-1].id==='p04'
      ? (p.brief.language==='pt-BR'?tr('O prazo vale para a resposta ao pedido completo. A entrega tem prazo próprio.'):sampleProof(p,'p04'))
      : tr(pages[risk-1].reasons[0]||'')
    el('nRisk').innerHTML=ui`<button type="button" class="quiet" data-script="select" data-page="${risk-1}">
      ${icon('triangle-alert',17)} <b>Maior risco · pág. ${no(risk)}</b><span>${e(concern)}</span>${icon('arrow-right',16)}</button>`
    el('nGrid').innerHTML=ui`<nav aria-label="Páginas do roteiro">${rows.map((entry,i)=>`<button type="button"
       data-script="select" data-page="${i}" ${index===i?'aria-current="page"':''}><span>${no(i+1)}</span>
       <b dir="auto">${e(entry.title)}</b>${index===i?icon('chevron-right',16):''}</button>`).join('')}</nav>
      <article aria-labelledby="nCurrent">
        <div class="row nCurrentTop">
          <span tabindex="-1" id="nCurrent" class="eyebrow">${no(index+1)} / ${no(rows.length)} · ${types[page.kind]}</span>
          ${editing?button('done',tr('Concluir edição'),'check',''):button('edit',tr('Editar'),'pencil')}
        </div>
        ${editing?editFields(row,index,last)+button('finish',tr('Ver página editada'),'check',''):ui`<h3 dir="auto">${e(row.title)}</h3>
          ${row.title!==row.argument?`<p dir="auto">${e(row.argument)}</p>`:''}
          <dl>
            <dt>Função comercial</dt><dd dir="auto">${e(row.goal)}</dd>
            <dt>Prova ou ressalva</dt><dd>${evidence(p,row,trace)}</dd>
            <dt>${ending}</dt><dd dir="auto">${e(row.transition)}</dd>
          </dl>`}
        <details class="nDensity" ${isHigh?'open':''}>
          <summary>Densidade ${tr(page.density)} · limites sugeridos</summary>
          <p>Título ${length(row.title)} / ${page.titleLimit} · Argumento ${length(row.argument)} / ${page.bodyLimit} caracteres${page.points?' · '+page.points+tr(' itens de até ')+page.pointLimit+tr(' caracteres'):''}.</p>
          <small>Estimativa pelo espaço e pelo peso das letras na arte atual.${isHigh?tr(' Encurte o texto sem retirar condições da oferta.'):''}</small>
          ${list(page.reasons.map(tr))}
        </details>
        ${central?`<div class="nArrange">${button('up',tr('Subir'),'chevron-down','quiet',index===1?'disabled':'')}
          ${button('down',tr('Descer'),'chevron-down','quiet',index===rows.length-2?'disabled':'')}
          ${button('remove',tr('Retirar'),'trash-2','quiet',rows.length===3?'disabled':'')}</div>`:''}
        <div class="row nPager">${button('prev',tr('Anterior'),'arrow-left','quiet',index===0?'disabled':'')}
          ${button('next',tr('Próxima'),'arrow-right','quiet',last?'disabled':'')}</div>
      </article>`
    if(!request.hidden){
      const all=scope.value===''
      scope.innerHTML=ui`<option value="">Roteiro inteiro</option>${rows.map((r,i)=>ui`<option value="${e(r.id)}">Página ${no(i+1)} · ${e(r.title)}</option>`).join('')}`
      scope.value=all?'':row.id
    }
  }
  const showError=(message:string)=>{
    if (!request.hidden) el('nProposal').textContent=message
    else {
      status(message)
      const target=root.querySelector<HTMLTextAreaElement>('[data-field]')
      if (target) target.focus()
      else el('nStatus').scrollIntoView({block:'center'})
    }
  }
  const commit=(next:StoryPage[],message:string)=>{
    orderStory(p,next,trace)
    remember()
    const old=rows[index].id
    rows.splice(0,rows.length,...next)
    const current=rows.findIndex(r=>r.id===old)
    index=current<0?Math.min(index,rows.length-1):current
    request.hidden=true
    instruction.value=''
    editing=false
    dirty();refresh()
    el('nCover').innerHTML=cover(p,rows)
    status(message)
    showPage()
  }
  const checkField=(input:HTMLTextAreaElement)=>{
    const key=input.dataset.field as keyof typeof limits
    const length=[...input.value].length
    const message=!input.value.trim()?tr('Preencha este campo.'):length>limits[key]
      ? tr('Encurte o texto para até ')+limits[key]+tr(' caracteres, mantendo as condições da oferta.'):''
    input.setCustomValidity(message)
    input.setAttribute('aria-invalid',message?'true':'false')
    root.querySelector<HTMLElement>('[data-size="'+key+'"]')!.textContent=length+' / '+limits[key]+(message?' · '+message:'')
  }
  const validate=()=>{
    for (const input of root.querySelectorAll<HTMLTextAreaElement>('[data-field]')) {
      checkField(input)
      if (!input.reportValidity()) return false
    }
    return true
  }
  el('nAi').hidden=!requestAI
  root.addEventListener('input',event=>{
    const input=event.target as HTMLTextAreaElement
    const key=input.dataset.field as keyof typeof labels
    clearProposal()
    if (input.dataset.reviewed!==undefined || input.id==='nInstruction') dirty()
    if (!key) return
    checkField(input)
    rows[index][key]=input.value
    if(key==='title')root.querySelector<HTMLElement>('nav [aria-current] b')!.textContent=input.value
    dirty()
  })
  root.addEventListener('click',event=>{
    const b=(event.target as HTMLElement).closest<HTMLButtonElement>('[data-script],[data-action="strategy"]')
    if (!b) return
    const op=b.dataset.script
    if (b.dataset.action==='strategy') {
      if (!validate() || (!request.hidden && instruction.value.trim() && !confirm(tr('Há um pedido de ajuste em aberto. Aprovar a sequência sem aplicá-lo?')))) event.stopPropagation()
      return
    }
    try {
      if (op==='undo') {
        const last=history.pop()
        if (!last) return
        index=last.index;editing=false;request.hidden=true
        rows.splice(0,rows.length,...last.rows)
        el('nUndo').hidden=!history.length
        status(tr('Alteração desfeita.'))
        dirty();refresh();el('nCover').innerHTML=cover(p,rows);showPage()
        return
      }
      if (op==='return') {showPage();return}
      if (op==='study') {jump(el('nStudy'));return}
      if (op==='citation'||op==='origins') {
        const detail=op==='origins'?el<HTMLDetailsElement>('nOrigins'):root.querySelectorAll<HTMLDetailsElement>('.finding')[Number(b.dataset.source)]
        detail.open=true
        const source=b.dataset.origin?el<HTMLDetailsElement>('origin-'+b.dataset.origin):detail
        source.open=true
        jump(source.querySelector('summary')!)
        return
      }
      if (!validate()) return
      if (op==='edit') {
        remember();editing=true;request.hidden=true
        refresh();jump(el('title'+index));return
      }
      if (op==='done'||op==='finish'||op==='select'||op==='prev'||op==='next') {
        if (editing) {
          orderStory(p,rows,trace)
          el('nCover').innerHTML=cover(p,rows)
          status(tr('Confira se as evidências ainda sustentam os argumentos editados.'))
        }
        editing=false
        if (op==='select') index=Number(b.dataset.page)
        if (op==='prev'||op==='next') index+=op==='prev'?-1:1
        refresh()
        showPage();return
      }
      if (op==='up'||op==='down'||op==='remove') {
        const n=index+1
        if (op==='remove'&&!confirm(tr('Retirar a página ')+no(n)+tr(' e a aplicação de fotos nela? Os arquivos e as evidências continuam no projeto.'))) return
        const action=op==='remove'?'Retire a página '+n:'Mova a página '+n+' para '+(op==='up'?n-1:n+1)
        commit(localSuggestion(rows,action),tr('Confira as transições entre as páginas. As provas e as fotos acompanham cada página mantida.'))
        return
      }
      if (op==='refine') {
        editing=false;request.hidden=false;refresh()
        scope.value=rows[index].id
        instruction.focus({preventScroll:true})
        request.scrollIntoView({block:'start'});return
      }
      if (op==='cancel') {
        request.hidden=true;clearProposal();instruction.value=''
        root.querySelector<HTMLElement>('[data-script="refine"]')!.focus();return
      }
      if (op==='predict') {
        const next=localSuggestion(rows,outlineCommand(instruction.value,lang),scope.value||undefined)
        orderStory(p,next,trace)
        candidate=next
        el('nApprove').hidden=true
        el('nProposal').innerHTML=ui`<h3>Proposta local</h3>${describeChanges(rows,next)}
          <small>Confira também as provas, as fotos e a ligação entre as páginas.</small>
          <div class="trio">${button('apply',tr('Aplicar ao roteiro'),'check','primary')}${button('discard',tr('Descartar'),'x')}</div>`
        el('nProposal').scrollIntoView({block:'nearest'})
        return
      }
      if (op==='apply'&&candidate) commit(candidate,tr('Proposta aplicada ao roteiro. Revise a sequência antes de aprovar.'))
      if (op==='discard') {clearProposal();instruction.value='';instruction.focus()}
      if (op==='ai'&&requestAI) {
        if(!instruction.value.trim()) throw Error(tr('Escreva o que deseja mudar antes de preparar o pedido.'))
        clearProposal()
        requestAI(instruction.value.trim(),scope.value||undefined)
      }
    } catch (error) {showError(localizedError((error as Error).message))}
  })
  refresh()
}
