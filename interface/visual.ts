import {tr,ui,markup,localizedError,languageTag} from './i18n.js'
import {icon} from './icons.js'
import {inlineProgress} from './progress.js'
import {chatNames,chatUrls} from './connect.js'
import {activeGuides,brandConflicts,guideRules,validWoff2} from '../src/brand.js'
import type { Art, Budget, Project, Media, PhotoSlot, PhotoMode, PhotoAdvice, Asset } from '../src/types.js'

type Tab='identity'|'photos'
type Studio={
 project:Project, which:Tab, page?:number, art?:Art,
 api:(op:string,data?:Record<string,unknown>,signal?:AbortSignal)=>Promise<any>,
 generateImage:(data:Record<string,unknown>)=>Promise<any>,
 update:(p:Project)=>void,finish:(palette?:string[])=>Promise<void>
}
const esc=(s:unknown)=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const pad=(i:number)=>String(i).padStart(2,'0')
function compareValue(value:string){
 const color=/^#[0-9a-f]{6}$/i.test(value)
 const family=value==='Com serifa'?'Georgia,serif':value==='Sem serifa'?'Arial,sans-serif':''
 const sample=color?`<span class="brandChip" style="background:${value}"></span>`:family?ui`<span style="font:23px ${family}">Aa</span>`:''
 return `<b>${sample}${esc(value)}</b>`
}
export function brandPanel(media:Media|undefined,art:Art,exceptions:string[]){
 const guides=activeGuides(media)
 if(!guides.length)return ''
 const conflicts=brandConflicts(media,art)
 const pending=conflicts.filter(x=>!exceptions.includes(x.key)).length
 const count=guides.reduce((n,a)=>n+guideRules(a.text!).length,0)
 const checkFont=conflicts.some(c=>c.checkFont)
 const state=pending?(checkFont?pending===1?tr('Confira a regra de marca'):pending+tr(' decisões de marca pendentes'):
   pending===1?tr('1 divergência para decidir'):pending+tr(' divergências para decidir')):
   conflicts.length?tr('Escolhas de marca confirmadas'):count?tr('Sem divergências nas regras reconhecidas'):tr('Confira o manual da marca')
 return ui`<section id="brandReview" aria-labelledby="brandHeading" tabindex="-1">
   <h3 id="brandHeading" aria-live="polite">${icon('book-open',18)}${state}</h3>
   <small>${count===1?tr('1 regra reconhecida'):count+tr(' regras reconhecidas')} em ${guides.length===1?tr('1 manual'):guides.length+tr(' manuais')}. Confira as outras orientações no original.</small>
   ${conflicts.map((c,i)=>{
     const accepted=exceptions.includes(c.key)
     const caption=c.checkFont?tr('Conferi e quero manter a fonte'):tr('Manter como exceção')
     // A fonte anexada pode ter um nome igual a um rótulo do estúdio.
     const current=c.checkFont?c.current:c.label==='Fotografia'?c.current.replace(/^Páginas /,tr('Páginas ')):tr(c.current)
     return ui`<article class="brandDifference"><span>${esc(c.source)}</span><strong>${esc(tr(c.label))}</strong>
       <div class="brandPair"><div>Na amostra${compareValue(current)}</div><div>Manual${compareValue(tr(c.expected))}</div></div>
       ${c.advice?`<small>${esc(tr(c.advice))}</small>`:''}
       <div class="trio">${c.change?ui`<button type="button" data-resolve="${i}" aria-label="Aplicar ${esc(tr(c.label))} do manual">Aplicar à amostra</button>`:''}
         <button type="button" data-except="${i}" aria-pressed="${accepted}">${accepted?icon('check',15)+tr('Desfazer escolha'):caption}</button>
       </div></article>`
   }).join('')}
 </section>`
}
export function bindBrand(container:HTMLElement,media:Media|undefined,art:Art,exceptions:string[],refresh:()=>void){
 const panel=container.matches('#brandReview')?container:container.querySelector<HTMLElement>('#brandReview')
 if(!panel)return
 const list=brandConflicts(media,art)
 panel.onclick=e=>{
   const control=(e.target as HTMLElement).closest<HTMLButtonElement>('button[data-except],button[data-resolve]')
   if(!control)return
   const index=Number(control.dataset.resolve??control.dataset.except)
   const c=list[index]
   if(!c)return
   if(control.hasAttribute('data-resolve')&&c.change)Object.assign(art,c.change)
   else if(control.hasAttribute('data-except')){
     const i=exceptions.indexOf(c.key)
     if(i<0)exceptions.push(c.key)
     else exceptions.splice(i,1)
   }
   const current=new Set(brandConflicts(media,art).map(row=>row.key))
   exceptions.splice(0,exceptions.length,...exceptions.filter(key=>current.has(key)))
   refresh()
   const next=document.getElementById('brandReview')
   const match=next?.querySelector<HTMLElement>(`[data-except="${index}"]`)
   ;(match||next)?.focus({preventScroll:true})
 }
}
const modes={original:tr('Foto original'),interaction:tr('Em uso · com interação'),editorial:tr('Editorial · sem interação'),studio:tr('Estúdio · luz e fundo')}
const fallback:PhotoAdvice={
 mode:'none',page:1,
 reason:tr('Este estudo não pediu fotografias. Se a aparência real for decisiva para o comprador, você pode incluir fotos mesmo assim.'),
 subject:'',interaction:'',
 why:{
  original:tr('Mostra o que existe sem reinterpretar o produto. Prefira quando cor, acabamento, forma ou documentação do serviço forem decisivos.'),
  interaction:tr('Ajuda a entender escala, ergonomia ou operação. Escolha se ver alguém ou algo usando o produto esclarecer uma dúvida.'),
  editorial:tr('Mostra onde o produto se encaixa, sem mostrar o uso. É útil quando contexto e estilo influenciam a escolha.'),
  studio:tr('Isola o item e dá destaque ao contorno e ao acabamento. É útil para ler detalhes em uma imagem limpa.')
 }}
function advice(p:Project):PhotoAdvice{
 if(p.study?.photo)return p.study.photo
 return p.sample?{...fallback,reason:tr('A ficha explica o processo, mas a foto citada não foi fornecida. O esmalte precisa de uma prova física. Use diagramas ou inclua uma foto real autorizada para mostrar o formato.'),page:2}:fallback
}
export function photoSummary(p:Project){
 const a=advice(p),count=p.media?.photos.length||0
 return `<p><strong>${a.mode==='none'?tr('Sugestão · Seguir sem fotos'):tr('Página ')+pad(a.page)+' · '+modes[a.mode]}</strong></p><p>${esc(a.reason)}</p>${count?'<small>'+count+(count===1?tr(' página com foto selecionada.'):tr(' páginas com foto selecionada.'))+'</small>':''}`
}
const pictos:Record<string,string>={identity:'swatch-book',photos:'image',selectLogo:'check',preparePhoto:'wand-sparkles',copyPhoto:'copy',generate:'sparkles',apply:'check',exit:'x'}
const button=(k:string,label:string,cls='',extra='')=>`<button type="button" data-visual="${k}" class="${cls}" ${extra} ${k==='exit'?'aria-label="'+esc(tr('Fechar'))+'"':''}>${pictos[k]?icon(pictos[k],17):''}${k==='exit'?'':esc(label)}</button>`
const image=(id:string,alt:string,large=false)=>ui`<button type="button" data-visual="zoom" data-id="${id}" class="pic" title="Ampliar"><img data-preview="${id}" ${large?'data-large':''} alt="${esc(alt)}">${icon('zoom-in',16)}</button>`
const field=(id:string,k:string,v:string,hint:string,max=800)=>`<label>${esc(k)}<textarea id="${id}" rows="${max<=200?1:3}" maxlength="${max}" placeholder="${esc(hint)}">${esc(v)}</textarea></label>`
const upload=(role:Asset['role'],label:string)=>{
 const accept=role==='font'?'.woff2':'.png,.jpg,.jpeg,.webp'+(role==='logo'||role==='identity'?',.svg':'')+(role==='identity'?',.pdf,.txt,.md,.json':'')
 return `<label class="upload">${icon('upload',16)}${label}<input type="file" data-role="${role}" accept="${accept}" ${role==='identity'||role==='logo'?'multiple':''}></label>`
}
const empty=():Media=>({assets:[],logo:'',photos:[],brandRules:'',share:[]})
const sign=(m:Media)=>JSON.stringify({...m,assets:undefined})

// Só a imagem escolhida para a página importa. A referência de uma variação
// pode ser a mesma sem que as duas propostas mostrem a mesma cena.
export async function photoReuse(slot:PhotoSlot,photos:readonly PhotoSlot[],view:(id:string,large:boolean)=>Promise<string>){
 const pages:number[]=[]
 const id=slot.candidate
 if(slot.mode==='original'||!id)return {pages,incomplete:false}
 const matches=new Map([[id,true]])
 let incomplete=false
 for(const other of photos){
   const key=other.mode==='original'?other.source:other.candidate
   if(!key||other.page===slot.page)continue
   if(!matches.has(key)){
     try{
       // A miniatura é só um filtro. Confirme a igualdade pela versão local
       // completa que entra no PDF, mesmo que o arquivo tenha outro nome.
       const same=await view(id,false)===await view(key,false)&&await view(id,true)===await view(key,true)
       matches.set(key,same)
     }catch{
       incomplete=true
       matches.set(key,false)
     }
   }
   if(matches.get(key))pages.push(other.page)
 }
 return {pages:pages.sort((a,b)=>a-b),incomplete}
}

export async function visualPanel(env:Studio){
 let p=env.project,tab=env.which
 const recommendation=advice(p), cards=p.deck?.pages||p.study!.story
 const m:Media=structuredClone(p.media||empty())
 const localArt=env.art||p.art||p.study!.art
 const faces=new Map<string,FontFace>()
 const slotAt=(page:number)=>m.photos.find(s=>s.page===page)
 let selected=Math.min(cards.length,env.page||recommendation.page),palette:string[]|undefined
 const views=new Map<string,Promise<string>>()

 const dlg=document.createElement('dialog')
 dlg.className='visual'
 dlg.setAttribute('aria-label',tr('Marca e imagens'))
 document.body.appendChild(dlg)
 let busy=false
 let prepared:{instruction:string,key:string}|undefined
 let provider=p.preferred==='codex'?'codex':'manual'
 let budget:Budget|undefined
 const chat=p.chat||'chatgpt'
 const node=<T extends HTMLElement=HTMLElement>(id:string)=>dlg.querySelector<T>('#'+id)!
 const input=(id:string)=>node<HTMLInputElement>(id)
 const chosen=()=>slotAt(selected)
 function message(t:string){
   if(!node('alertVisual'))return
   node('alertVisual').textContent=t
   node('alertVisual').hidden=!t
 }
 function url(id:string,large:boolean){
   const k=id+large
   if(!views.has(k))views.set(k,env.api('asset',{asset:id,large}).then(a=>a.url).catch(e=>{views.delete(k);throw e}))
   return views.get(k)!
 }
 async function checkReuse(){
   const approval=input('approved'),notice=node('photoReuse'),slot=chosen()
   if(!approval||!notice||!slot)return
   const {pages,incomplete}=await photoReuse(slot,m.photos,url)
   if(!notice.isConnected)return
   const notes:string[]=[]
   if(pages.length){
     const other=pages.length===1?tr('Esta foto já foi escolhida na página {n}.'):tr('Esta foto já foi escolhida nas páginas {n}.')
     notes.push(other.replace('{n}',new Intl.ListFormat(languageTag).format(pages.map(pad))),tr('Aprove só se quiser repetir a foto.'))
   }
   if(incomplete)notes.push(tr('Não consegui comparar todas as fotos. Confira as outras páginas antes de aprovar.'))
   notice.textContent=notes.join(' ')
   notice.hidden=!notes.length
   approval.disabled=false
 }
 async function previews(){
   for(const img of dlg.querySelectorAll<HTMLImageElement>('img[data-preview]')){
     if(!img.isConnected)continue
     img.src=await url(img.dataset.preview!,img.hasAttribute('data-large'))
   }
   for(const sample of dlg.querySelectorAll<HTMLElement>('[data-font-preview]')){
     if(!sample.isConnected)continue
     const id=sample.dataset.fontPreview!
     if(!faces.has(id)){
       const uri=await url(id,true)
       const face=await new FontFace('Amostra-'+id,'url('+uri+')').load()
       if(!sample.isConnected)continue
       document.fonts.add(face)
       faces.set(id,face)
     }
     sample.style.fontFamily=faces.get(id)!.family
   }
 }
 function colors(a:Asset){
   if(!a.palette?.length||p.step!=='art')return ''
   return ui`<p class="muted">Aplicar uma cor ao elemento escolhido</p><div class="trio">${a.palette.map(c=>ui`<button class="colorDot" type="button" style="--chip:${c}" aria-label="Aplicar ${c}" title="${c}" data-visual="color" data-hex="${c}">${c}</button>`).join('')}</div>`
 }
 let tone='2'
 function manual(a:Asset){
   const text=a.text
   const imageOnly=a.mime.startsWith('image/')
   const count=text?guideRules(text).length:0
   const tag=text?tr('Manual de marca'):imageOnly?tr('Inspiração visual'):tr('Manual sem texto')
   return ui`<article class="visualFile">${imageOnly?image(a.id,a.name):'<span class="typeMark">'+esc(a.name.split('.').pop()?.toUpperCase())+'</span>'}
    <div><span class="brandRole">${tag} · Fora do PDF</span><b>${esc(a.name)}</b>
      ${text?ui`<details><summary>Conferir o texto extraído</summary><pre>${esc(text)}</pre></details>
       <label class="check"><input type="checkbox" data-guide="${a.id}" ${m.guides?.includes(a.id)?'checked':''}>Comparar com a direção de arte neste computador</label>
       <small>${count===0?tr('Nenhuma regra reconhecida. Confira o original.'):count===1?tr('1 regra reconhecida.'):count+tr(' regras reconhecidas.')} Confira cores, títulos, fotos e logo.</small>
       <label class="check"><input type="checkbox" data-share="${a.id}" ${m.share.includes(a.id)?'checked':''}>Incluir o texto extraído nas próximas instruções à IA, só como diretriz de marca</label>`:
       `<p>${imageOnly?tr('A imagem fica aqui. Escolha uma cor para testar ou descreva o que deseja aproveitar.'):tr('Não foi possível extrair texto. Confira as páginas e transcreva as regras que quiser compartilhar.')}</p>`}
      ${colors(a)}</div></article>`
 }
 function identity(){
   const logos=m.assets.filter(a=>a.role==='logo'), manuals=m.assets.filter(a=>a.role==='identity'),fonts=m.assets.filter(a=>a.role==='font')
   return ui`<h2>Identidade <i>da marca</i></h2>
     <div class="assetSlots">
       <section>
         <h3>${icon('swatch-book',20)}Logotipo</h3>
         <p>O logo selecionado entra em todas as páginas. Importe variações para escolher uma.</p>
         <div class="trio">${upload('logo',tr('Adicionar logotipo'))}${m.logo?button('noLogo',tr('Usar o nome em texto'),'quiet'):''}</div>
         <small>PNG, JPEG, WebP ou SVG simples. Até 10 MB por arquivo.</small>
       </section>
       <section>
         <h3>${icon('book-open',20)}Manuais e inspiração</h3>
         <p>Compare as regras da marca ou consulte imagens de referência. Estes arquivos ficam fora do PDF.</p>
         <div class="trio">${upload('identity',tr('Adicionar materiais'))}</div>
         <small>PDF, TXT, MD, JSON ou imagens. Leitura de até 24 páginas e 12 mil caracteres por arquivo, sem OCR.</small>
       </section>
     </div>
     ${p.step==='art'&&(logos.length||manuals.length)?ui`<p class="muted">As cores extraídas das imagens são aproximadas. Ao pedir um refinamento ou criar as páginas, confira a paleta aplicada na prévia da instrução para a IA.</p><div class="tone"><label>Aplicar as cores selecionadas em<select id="tone">${[tr('Fundo'),tr('Texto'),tr('Destaque')].map((s,i)=>`<option value="${i}" ${tone===String(i)?'selected':''}>${s} · ${esc((palette||localArt.colors)[i])}</option>`).join('')}</select></label></div>`:''}
     ${logos.map(a=>`<article class="visualFile ${m.logo===a.id?'chosen':''}">${image(a.id,a.name)}<div><b>${esc(a.name)}</b>
       <div>${button('selectLogo',m.logo===a.id?tr('Logo selecionado'):tr('Usar este logo'),m.logo===a.id?'quiet':'','data-id="'+a.id+'"')}</div>${colors(a)}</div></article>`).join('')}
     ${manuals.map(manual).join('')}
     <section class="brandTypography"><h3>Fonte dos títulos</h3>
       <small>Use uma fonte WOFF2 de até 2 MB. A fonte fica no computador e só entra na apresentação com a sua autorização.</small>
       ${upload('font',tr('Adicionar fonte'))}
       ${fonts.map(a=>ui`<div class="visualFile ${m.font===a.id?'chosen':''}"><span data-font-preview="${a.id}">Aa</span><div><b>${esc(a.name)}</b>
          <label class="check"><input type="checkbox" data-font="${a.id}" ${m.font===a.id?'checked':''}>Tenho autorização para usar esta fonte nos títulos e incorporá-la ao HTML e ao PDF</label></div></div>`).join('')}
     </section>
     ${field('brandRules',tr('Regras de marca para a IA'),m.brandRules,tr('Ex. Prefiro frases curtas. Escreva o nome da linha sempre por extenso.'),2200)}
     <p class="muted">A IA de texto recebe as orientações que você escrever, os trechos liberados e as descrições das fotos em uso. O Spectre aplica as imagens e a fonte no computador. ${p.step==='review'?tr('Para resolver divergências com o manual, volte à direção de arte.'):''}</p>`
 }
 function variants(s:PhotoSlot){
   const angles=m.assets.filter(a=>a.role==='source'&&a.id!==s.source)
   const candidates=m.assets.filter(a=>a.role==='candidate'&&a.parent===s.source)
   return ui`<section class="photoPlan"><h3>Como é a nova cena?</h3>
   <details ${s.references?.length?'open':''}><summary>Outros ângulos do mesmo item · opcional</summary>
   <p>Use até três fotos adicionais para orientar a IA. A primeira continua sendo a referência principal.</p>
   <label class="upload">${icon('upload',16)} Adicionar ângulo<input type="file" data-role="angle" accept=".png,.jpeg,.jpg,.webp"></label>
   ${angles.map(a=>`<label class="check"><input type="checkbox" data-angle="${a.id}" ${s.references?.includes(a.id)?'checked':''}><img class="angle" data-preview="${a.id}" alt="">${esc(a.name)}</label>`).join('')}</details>
   ${s.mode==='interaction'?field('actor',tr('Quem ou o que interage com o item?'),s.actor,tr('Uma pessoa, um animal, uma máquina, outro objeto…'),150)+field('action',tr('Qual é a interação?'),s.action,tr('Ex. O chef finaliza uma porção no prato com uma pinça.'),360):''}
   ${field('scene',s.mode==='studio'?tr('Fundo, cores e iluminação'):tr('Ambiente e direção da foto'),s.scene,s.mode==='studio'?tr('Fundo marfim, luz lateral suave e sombra curta.'):tr('Descreva a cena, a luz e os detalhes que precisam ser preservados.'))}
   <p class="muted">A IA pode alterar um detalhe do item. Confira a proposta junto do original. Se a reprodução precisa ser exata, mantenha a foto original.</p>
   ${button('preparePhoto',tr('Preparar pedido de imagem'),'secondary')}
   ${prepared?ui`<div class="makeImage"><h3>Confira antes de enviar</h3>
    <div class="film">${[s.source,...s.references||[]].map((id,i)=>image(id,tr('Referência ')+(i+1))).join('')}</div><p>Somente as referências acima e o texto abaixo serão enviados. Os originais ficam salvos.</p>
    <pre>${esc(prepared.instruction)}</pre>
    <label>Como criar<select id="provider">${[['manual',tr('Meu plano · pelo chat')],['codex',tr('Codex conectado · experimental')],['api',tr('OpenAI · chave de API')]].map(([k,v])=>`<option value="${k}" ${k===provider?'selected':''}>${v}</option>`).join('')}</select></label>
    ${provider==='manual'?ui`<p>Se o seu plano permitir edição de imagens, anexe as referências na ordem acima e importe a proposta abaixo.</p><div class="trio">${button('copyPhoto',tr('Copiar pedido'))}<a target="_blank" rel="noreferrer" href="${chatUrls[chat]}">Abrir ${chatNames[chat]} ↗</a>${[s.source,...s.references||[]].map((id,i)=>button('saveSource',tr('Baixar referência ')+(i+1),'quiet','data-id="'+id+'"')).join('')}</div>`:
    ui`${provider==='api'?markup('<label>Chave OpenAI apenas para este pedido<input type="password" autocomplete="off" id="keyImage"></label>'):markup('<p>Requer uma versão do Codex com geração de imagens. Em caso de indisponibilidade, escolha o chat.</p>')}
     <p>Uma solicitação de imagem. O preço depende do provedor. Projeto com ${budget?.used} de ${budget?.limit} solicitações usadas.</p>
     <details><summary>Ajustar limite de solicitações</summary><label>Limite do projeto, incluindo texto e imagem<input type="number" min="0" max="50" id="imageLimit" value="${budget?.limit}"></label>${button('limit',tr('Atualizar limite'))}</details>
     <label class="check"><input id="allowImage" ${(budget&&budget.used>=budget.limit)?'disabled':''} type="checkbox">Tenho autorização para enviar a referência e o texto à OpenAI. A geração pode consumir cota ou gerar cobrança.</label>
     ${button('generate',tr('Gerar uma imagem'),'primary','disabled id="generate"')}`}
   </div>`:''}
   ${upload('candidate',tr('Importar resultado do chat'))}
   ${candidates.length?ui`<label>Proposta para comparar<select id="candidate"><option value="">Selecione uma variação</option>${candidates.map((a,i)=>ui`<option value="${a.id}" ${s.candidate===a.id?'selected':''}>Versão ${i+1} · ${esc(a.name)}</option>`).join('')}</select></label>`:''}
   ${s.candidate?ui`<div class="pair compare"><div><b>Original</b>${image(s.source,tr('Original'),true)}</div><div><b>Proposta</b>${image(s.candidate,tr('Proposta'),true)}</div></div><small>Clique para ampliar. Confira forma, cor, proporções, marca, texto e detalhes de fabricação.</small>
   <div id="photoReuse" class="notice" role="status" hidden></div>
   <label class="check"><input id="approved" type="checkbox" aria-describedby="photoReuse" disabled ${s.approved?'checked':''}>Comparei com o original e aprovo esta representação para a página.</label>`:''}
   </section>`
 }
 function photos(){
   const s=chosen(),originals=m.assets.filter(a=>a.role==='source'),a=recommendation
   const mode=a.mode==='none'?'original':a.mode
   const marks={original:'image',interaction:'mouse-pointer-2',editorial:'panels-top-left',studio:'aperture'}
   const pick=(k:PhotoMode)=>`<button data-visual="mode" data-mode="${k}" aria-pressed="${(s?.mode||defaultMode)===k}" class="treatment ${(s?.mode||defaultMode)===k?'selected':''}"><span>${icon(marks[k],19)}${modes[k]}${(s?.mode||defaultMode)===k?icon('circle-check',17):''}</span>
    ${mode===k?'<small class="eyebrow">'+(a.mode==='none'?tr('Recomendada se usar foto'):tr('Recomendada para a página ')+pad(a.page))+'</small>':''}<p>${esc(a.why[k])}</p></button>`
   return ui`<h2>Fotos <i>das páginas</i></h2>
    ${localArt.images&&localArt.images!=='auto'?markup('<p class="notice">A direção atual está sem fotos. Para exibi-las, selecione o modo de imagem automático na direção de arte.</p>'):''}
    <section class="notice">${icon('lightbulb',19)}<div>${photoSummary(p)}${a.mode!=='none'?'<p>'+esc(a.subject)+'</p>':''}
    ${a.mode!=='none'?'<p><b>'+(a.mode==='interaction'?tr('Interação sugerida'):tr('Enquadramento sugerido'))+'</b> · '+esc(a.interaction)+'</p>':''}</div></section>
    <label>Página de destino<select id="photoPage">${cards.map((c,i)=>`<option value="${i+1}" ${i+1===selected?'selected':''}>${pad(i+1)} · ${slotAt(i+1)?'✓ ':''}${esc(c.title)}</option>`).join('')}</select></label>
    <p class="muted">Use uma foto por página ou mantenha a ilustração. Você pode repetir uma referência em outras páginas.</p>
    <div class="trio">${upload('source',tr('Foto do produto ou serviço'))}${s?button('removePhoto',tr('Voltar à ilustração'),'quiet'):''}</div>
    <small>Use fotos autorizadas em PNG, JPEG ou WebP de até 10 MB.</small>
    ${originals.length?`<div class="film">${originals.map(a=>`<button data-visual="choose" data-id="${a.id}" aria-pressed="${s?.source===a.id}" class="${s?.source===a.id?'chosen':''}"><img data-preview="${a.id}" alt=""><span>${esc(a.name)}</span>${s?.source===a.id?icon('circle-check',17):''}</button>`).join('')}</div>`:''}
    ${s?field('alt',tr('O que a foto mostra?'),s.alt,tr('Ex. Tigela de cerâmica branca com borda azul.'),200):''}
    <h3>Como apresentar o item?</h3>
    ${!s?markup('<small>Escolha o tratamento e adicione a referência.</small>'):''}
    <div class="treatments" role="group" aria-label="Tratamento da foto">${(['original','interaction','editorial','studio'] as const).map(pick).join('')}</div>
    ${s?.mode==='original'?markup('<p>A foto entra inteira, sem recriação, corte ou distorção. O arquivo da apresentação é otimizado para leitura.</p>'):s?variants(s):''}
    ${m.photos.length?markup('<h3>Fotos da apresentação</h3>')+m.photos.map(row=>button('selectPage',pad(row.page)+' · '+modes[row.mode]+(row.mode!=='original'&&!row.approved?tr(' · Aguardando aprovação'):''),'quiet','data-page="'+row.page+'"')).join(''):''}`
 }

 let defaultMode:PhotoMode='original'
 function draw(focus=''){
   const top=dlg.scrollTop
   const previous=dlg.querySelector<HTMLButtonElement>('button:focus')
   const address=previous?['visual','id','hex','mode'].map(k=>previous.dataset[k]):null
   const active=(v:Tab)=>`aria-pressed="${tab===v}"`
   dlg.innerHTML=ui`<div class="visualHead"><div class="row"><span class="eyebrow">${p.step==='art'?tr('Direção de arte'):tr('Revisão')} / Materiais</span>${button('exit',tr('Fechar ×'),'quiet')}</div>
    <div class="trio" role="group" aria-label="Materiais visuais">${button('identity',tr('Marca e identidade'),tab==='identity'?'selected':'',active('identity'))}${button('photos',tr('Fotos das páginas'),tab==='photos'?'selected':'',active('photos'))}</div>
    <div role="status" id="alertVisual" hidden></div>
    <div id="visualWait" hidden></div></div>
    <div id="visualBody">${tab==='identity'?identity():photos()}
    <div class="visualFoot"><small>${icon('shield-check',16)}Use apenas materiais autorizados.</small>${button('apply',tr('Aplicar marca e imagens'),'primary')}</div></div>`

   dlg.scrollTop=top
   if(focus==='top')dlg.scrollTop=0
   else if(focus)dlg.querySelector(focus)?.scrollIntoView({block:'center'})
   // Keep keyboard navigation on the active control after replacing the panel body.
   const next=focus==='top'||!address?undefined:[...dlg.querySelectorAll<HTMLButtonElement>('button[data-visual]')]
      .find(b=>['visual','id','hex','mode'].every((k,i)=>b.dataset[k]===address[i]))
   const target=focus&&focus!=='top'?dlg.querySelector<HTMLElement>(focus):null
   const anchor=(target?.matches('input,select,textarea')?target:next)??dlg.querySelector<HTMLElement>('.visualHead button.selected')
   anchor?.focus({preventScroll:true})
   previews().catch(e=>message(localizedError(e.message)))
   void checkReuse()
 }
 function register(result:{project:Project,uploaded?:Asset}){
   p=result.project
   env.update(p)
   m.assets=p.media!.assets
   prepared=undefined
 }
 function place(id:string){
   const current=chosen()
   if(current?.source===id)return
   m.photos=m.photos.filter(s=>s.page!==selected)
   m.photos.push({page:selected,source:id,mode:current?.mode||defaultMode,alt:'',actor:'',action:'',scene:'',candidate:'',approved:false})
   prepared=undefined
 }
 function newImage(id:string){
   const s=chosen()!
   s.candidate=id
   s.approved=false
   prepared=undefined
   draw('.compare')
 }
 async function uploadFile(file:File,role:string){
   if(!file.size||file.size>10000000)throw Error(tr('Use um arquivo de até 10 MB.'))
   if(role==='font'){
     if(!/\.woff2$/i.test(file.name)||file.size>2000000)throw Error(tr('Escolha uma fonte WOFF2 de até 2 MB.'))
     const data=await file.arrayBuffer()
     if(!validWoff2(new Uint8Array(data)))throw Error(tr('Escolha uma fonte WOFF2 válida de até 2 MB.'))
     try{await new FontFace(tr('Conferir'),data).load()}
     catch{throw Error(tr('Este navegador não conseguiu abrir a fonte. Confira se o arquivo WOFF2 está íntegro.'))}
   }
   const data:string=await new Promise((ok,fail)=>{
     const reader=new FileReader()
     reader.onload=()=>ok((reader.result as string).split(',')[1])
     reader.onerror=()=>fail(Error(tr('Falha ao ler o arquivo.')))
     reader.readAsDataURL(file)
   })
   if(role==='angle'&&(chosen()?.references?.length||0)>=3)throw Error(tr('Use até três ângulos adicionais.'))
   const result=await env.api('upload',{data,role:role==='angle'?'source':role,name:file.name,parent:chosen()?.source})
   register(result)
   const id=result.uploaded.id
   if(role==='source')place(id)
   else if(role==='angle'){
     const s=chosen()!
     s.references=[...s.references||[],id];s.candidate='';s.approved=false
     draw('.photoPlan');message(tr('Ângulo adicionado e selecionado.'));return
   }
   else if(role==='logo')m.logo=id
   else if(role==='candidate'){newImage(id);return}
   else if(role==='identity'&&result.uploaded.text)m.guides=[...m.guides||[],id]
   draw(role==='source'?'#alt':role==='font'?`[data-font="${id}"]`:role==='identity'&&result.uploaded.text?`[data-guide="${id}"]`:`[data-preview="${id}"]`)
 }
 function leave(){
   if((sign(m)!==sign(p.media||empty())||palette)&&!confirm(tr('Sair sem aplicar as escolhas? Os arquivos importados continuarão na biblioteca local.')))return
   dlg.close()
 }
 async function run(b:HTMLButtonElement){
   const a=b.dataset.visual!,id=b.dataset.id!,s=chosen()
   if(a==='exit'){leave();return}
   if(a==='identity'||a==='photos'){tab=a;prepared=undefined;draw('top');return}
   if(a==='color'){
     palette??=[...localArt.colors]
     palette[Number(tone)]=b.dataset.hex!
     draw();message(tr('Cor aplicada à amostra. Confirme a paleta na direção de arte.'));return
   }
   if(a==='selectLogo'||a==='noLogo'){m.logo=a==='noLogo'?'':id;draw();return}
   if(a==='selectPage'){selected=Number(b.dataset.page);prepared=undefined;draw('#photoPage');return}
   if(a==='choose'){place(id);draw('#alt');return}
   if(a==='removePhoto'){m.photos=m.photos.filter(x=>x.page!==selected);prepared=undefined;draw();return}
   if(a==='mode'){
      const mode=b.dataset.mode as PhotoMode
      defaultMode=mode
      if(s&&mode!==s.mode){s.mode=mode;s.approved=false;s.candidate='';prepared=undefined}
      draw(s?'.treatments':'[data-role="source"]')
      if(!s)message(tr('Adicione ou selecione a foto que servirá de referência.'))
      return
   }
   if(a==='zoom'){
     const popup=document.createElement('dialog')
     popup.className='zoom'
     popup.innerHTML=markup('<button class="quiet" type="button">Fechar ×</button><img alt="Material ampliado">')
     popup.querySelector('img')!.src=await url(id,true)
     popup.querySelector('button')!.onclick=()=>popup.close()
     popup.onclose=()=>popup.remove();document.body.appendChild(popup);popup.showModal();return
   }
   if(a==='preparePhoto'){budget=await env.api('budget');prepared=await env.api('imagePrompt',{slot:s});draw('.makeImage');return}
   if(a==='limit'){
     if(!input('imageLimit').value||!input('imageLimit').reportValidity())throw Error(tr('Informe o limite de solicitações.'))
     budget=await env.api('setBudget',{limit:input('imageLimit').valueAsNumber,cap:budget?.cap??null})
     draw('#provider');message(tr('Limite atualizado.'));return
   }
   if(a==='copyPhoto'){
     try{await navigator.clipboard.writeText(prepared!.instruction);message(tr('Pedido copiado. Anexe as referências ao chat.'))}
     catch{const range=document.createRange();range.selectNodeContents(dlg.querySelector('.makeImage pre')!);window.getSelection()?.removeAllRanges();window.getSelection()?.addRange(range);message(tr('Texto selecionado. Copie para o chat.'))}
     return
   }
   if(a==='saveSource'){
     const link=document.createElement('a');link.href=await url(id,true);link.download='referencia-'+id.slice(0,6)+'.webp';link.click();return
   }
   if(a==='generate'){
     if(!prepared||!input('allowImage').checked)return
     const key=input('keyImage')?.value
     if(input('keyImage'))input('keyImage').value=''
     const result=await env.generateImage({slot:s,confirm:true,provider,key,instruction:prepared.instruction,requestKey:prepared.key})
     register(result);newImage(result.uploaded.id);return
   }
   if(a==='apply'){
     for(const x of m.photos){
       if(x.mode==='interaction'&&(!x.actor.trim()||!x.action.trim())){
          selected=x.page;tab='photos';prepared=undefined;draw('.photoPlan')
          throw Error(tr('Página ')+pad(x.page)+tr(' · Descreva quem interage com o item e como.'))
       }
       if(!x.alt.trim()||(x.mode!=='original'&&(!x.approved||!x.candidate))){
          selected=x.page;tab='photos';prepared=undefined;draw('#photoPage')
          throw Error(tr('Página ')+pad(x.page)+' · '+(!x.alt.trim()?tr('Descreva a referência.'):tr('Compare a nova imagem e aprove, ou escolha a foto original.')))
       }
     }
     const {assets,...selection}=m
     const result=await env.api('media',{media:selection})
     register(result)
     await env.finish(palette);dlg.close()
   }
 }
 async function attempt(f:()=>Promise<void>){
   if(busy)return
   busy=true;message('')
   try{await f()}catch(e){
     message(e instanceof Error&&e.name!=='AbortError'?localizedError(e.message):tr('Interrompido. Confira o uso do provedor antes de repetir.'))
   }finally{busy=false}
 }
 dlg.addEventListener('click',e=>{
    const b=(e.target as HTMLElement).closest<HTMLButtonElement>('[data-visual]')
    if(!b)return
    void attempt(()=>run(b))
 })
 dlg.addEventListener('input',e=>{
    const x=e.target as HTMLInputElement,id=x.id,s=chosen()
    if(id==='brandRules')m.brandRules=x.value
    if(id==='allowImage')input('generate').disabled=!x.checked
    if(x.dataset.share)m.share=x.checked?[...m.share,x.dataset.share]:m.share.filter(v=>v!==x.dataset.share)
   if(x.dataset.guide)m.guides=x.checked?[...m.guides||[],x.dataset.guide]:(m.guides||[]).filter(v=>v!==x.dataset.guide)
   if(x.dataset.font){
     if(x.checked)m.font=x.dataset.font
     else delete m.font
     for(const mark of dlg.querySelectorAll<HTMLInputElement>('[data-font]')){
       mark.checked=m.font===mark.dataset.font
       mark.closest('.visualFile')?.classList.toggle('chosen',mark.checked)
     }
   }
    if(!s)return
    if(id==='approved')s.approved=x.checked
    if(x.dataset.angle){
      if(x.checked&&(s.references?.length||0)>=3){x.checked=false;message(tr('Use até três ângulos adicionais.'));return}
      s.references=x.checked?[...s.references||[],x.dataset.angle]:(s.references||[]).filter(v=>v!==x.dataset.angle)

s.candidate='';s.approved=false;prepared=undefined
      draw('.photoPlan');dlg.querySelector('.photoPlan details')?.setAttribute('open','')
    }
    if(id==='alt'||id==='actor'||id==='action'||id==='scene'){
      s[id]=x.value;s.approved=false;prepared=undefined
      if(node('approved'))input('approved').checked=false
      dlg.querySelector('.makeImage')?.remove()
    }
 })
 dlg.addEventListener('change',e=>{
   const x=e.target as HTMLInputElement
   if(x.type==='file'){
     const files=Array.from(x.files||[])
     void attempt(async()=>{
       const started=performance.now()
       for(const [i,file] of files.entries()){
         const host=node('visualWait'),section=node('visualBody')
         host.hidden=false
         section.inert=true
         const note=tr('Lendo o material no computador…')+' '+(i+1)+' / '+files.length+' · '+file.name
         const reading=inlineProgress(host,note,false,started)
         try{await uploadFile(file,x.dataset.role!)}
         finally{reading.stop();host.hidden=true;section.inert=false}
       }
     })
   }else if(x.id==='photoPage'){selected=Number(x.value);prepared=undefined;draw('#photoPage')}
   else if(x.id==='candidate')newImage(x.value)
   else if(x.id==='provider'){provider=x.value;draw('#provider')}
   else if(x.id==='tone')tone=x.value
 })
 dlg.addEventListener('cancel',e=>{e.preventDefault();if(!busy)leave()})
 dlg.onclose=()=>{
   for(const face of faces.values())document.fonts.delete(face)
   dlg.remove()
 }
 dlg.showModal()
 draw()
}
