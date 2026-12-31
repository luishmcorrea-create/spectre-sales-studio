import {tr,ui,markup} from './i18n.js'
import type {Project,Notes,Deck} from '../src/types.js'
export function blankNotes(deck:Deck):Notes{
 return {all:'',brand:'',pages:deck.pages.map(pg=>({label:'',title:'',body:'',points:pg.points.map(()=>'')}))}
}
export function amount(notes:Notes) {
 return [notes.all,notes.brand,...notes.pages.flatMap(x=>[x.title,x.body,x.label,...x.points])].filter(t=>t.trim()).length
}
const esc=(t:string)=>t.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const number=(i:number)=>String(i+1).padStart(2,'0')
const comment=(key:string,title:string,v:string,hint:string,rows=2)=>`<label>${esc(title)}
 <textarea data-note="${key}" id="note-${key}" dir="auto" rows="${rows}" maxlength="${key==='all'?2400:800}" placeholder="${esc(hint)}">${esc(v)}</textarea></label>`
export function perPage(notes:Notes,i:number){
 const n=notes.pages[i]
 return ui`<div class="annotations"><span class="eyebrow">Orientações · Página ${number(i)}</span>
 ${comment('label',tr('Nome da seção'),n.label,tr('Ex. Deixe claro que é um teste.'))}
 ${comment('title',tr('Título'),n.title,tr('Ex. Abra com uma pergunta mais direta.'))}
 ${comment('body',tr('Texto de apoio'),n.body,tr('Ex. Mostre o que o comprador precisa decidir.'),3)}
 ${n.points.map((t,j)=>comment('point'+j,tr('Item ')+(j+1),t,tr('O que a IA deve mudar neste item?'))).join('')}</div>`
}
export function globalNotes(notes:Notes){
 return ui`<section class="global"><span class="eyebrow">Todas as páginas</span><h2>O que muda no conjunto?</h2>
 ${comment('all',tr('Orientação geral'),notes.all,tr('Ex. Detalhe as opções de preço em páginas separadas e resuma a introdução.'),3)}
 <details ${notes.brand?'open':''}><summary>Nome da marca em toda a peça</summary>
 ${comment('brand',tr('Orientação sobre o nome da marca'),notes.brand,tr('Ex. Use o nome da linha junto do nome da empresa.'))}</details>
 <p class="muted">Peça mais detalhes ou um resumo. A IA pode propor incluir, dividir, juntar ou retirar páginas. Você compara e aprova as mudanças.</p>
 <div class="actions"><span id="counter" aria-live="polite"></span><div class="trio">
 <button type="button" id="clearNotes" data-action="clearNotes" class="quiet">Limpar pedidos</button>
 <button type="button" class="primary" id="revise" data-action="revise">Revisar com IA →</button></div></div></section>`
}
export function noteSummary(n:Notes){
 const rows:string[]=[]
 const add=(k:string,v:string)=>{if(v.trim())rows.push('<li><b>'+esc(k)+'</b> · '+esc(v)+'</li>')}
 add(tr('Geral'),n.all);add(tr('Marca'),n.brand)
 n.pages.forEach((pg,i)=>{
  const pgNo=number(i)+' / '
  add(pgNo+tr('Seção'),pg.label);add(pgNo+tr('Título'),pg.title);add(pgNo+tr('Texto'),pg.body)
  pg.points.forEach((v,j)=>add(pgNo+tr('Item ')+(j+1),v))
 })
 return '<ul>'+rows.join('')+'</ul>'
}
export function differences(p:Project){
 const old=p.deck!, updated=p.proposed!.deck
 const parts:string[]=[]
 const diff=(label:string,a:string,b:string,key='')=>{
  if(a!==b)parts.push(ui`<div class="diff">${key&&!p.proposed!.origins?`<label class="pfCheck"><input type="checkbox" checked data-revision-field="${key}"><span class="eyebrow">${label}</span></label>`:`<span class="eyebrow">${label}</span>`}<div class="pair"><div><small>Antes</small><p dir="auto">${esc(a)}</p></div><div><small>Proposta</small><p dir="auto">${esc(b)}</p></div></div></div>`)
 }
 diff(tr('Marca'),old.brand,updated.brand,'brand')
 const origins=p.proposed!.origins??old.pages.map((_,i)=>i+1)
 const present=new Set(origins)
 const describe=(pg:Deck['pages'][number])=>[pg.label,pg.title,pg.body,...pg.points].join(' · ')
 old.pages.forEach((pg,i)=>{
    if(!present.has(i+1))diff(number(i)+' · '+tr('Página removida'),describe(pg),'—')
 })
 updated.pages.forEach((next,i)=>{
    const from=origins[i]-1
    if(from<0){diff(number(i)+' · '+tr('Página nova'),'—',describe(next));return}
    const pg=old.pages[from],pre=(from===i?'':number(from)+' → ')+number(i)+' / '
    diff(pre+tr('Seção'),pg.label,next.label,i+'/label')
    diff(pre+tr('Título'),pg.title,next.title,i+'/title')
    diff(pre+tr('Texto'),pg.body,next.body,i+'/body')
    pg.points.forEach((v,j)=>diff(pre+tr('Item ')+(j+1),v,next.points[j],i+'/point'+j))
 })
 return {changed:parts.length,html:ui`<section class="notice"><span class="eyebrow">Resposta da IA</span><p>${esc(updated.changes)}</p>${p.proposed!.origins?`<strong>${tr('Antes')} · ${old.pages.length}${tr(' páginas')} → ${tr('Proposta')} · ${updated.pages.length}${tr(' páginas')}</strong>`:''}</section>
 ${parts.join('')||markup('<h3>O texto foi preservado.</h3>')}
 <details><summary>Pedidos enviados</summary>${noteSummary(p.notes!)}</details>
 <details open><summary>Observações da IA</summary><p>${esc(updated.critique)}</p></details>`}
}
