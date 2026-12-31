import type {Art,Deck,RenderMedia} from './types.js'

type Page=Deck['pages'][number]
type Escape=(s:string)=>string
type Width=(s:string)=>number
const pictures=['','mascote','caixa','corrente','freio','','vaga','agenda','bomba']
const faces=['corpo','forte','cartaz','marca'] as const
export const chaveLayout={pictures,faces}

function compose(deck:Deck,page:Page,i:number,art:Art,media:RenderMedia,width:Width,esc:Escape){
  const n=media.chaveOrder?.[i]??i+1
  const {kind,label,title,body,points}=page
  const photo=media.photos?.[i+1]
  const original=photo&&pictures[n]&&media.chaveAssets?.[pictures[n]]===photo.src
  const picture=photo?`<figure class="photo${original?' print':''}"><img src="${photo.src}" alt="${esc(photo.alt)}"></figure>`:''
  const logo=media.logo?`<div class="logo"><img src="${media.logo}" alt="${esc(deck.brand)}"></div>`:''
  const name=n===1&&!logo&&deck.brand!==title&&deck.brand!=='Chave 15'?`<div class="name" dir="auto">${esc(deck.brand)}</div>`:''
  const tag=i===0?'h1':'h2'
  const money=n===4?title.match(/^(.{0,15}?)(R\$|BRL)(\s+\p{N}{1,3})(.{0,17})$/u):null
  const unit=(s:string)=>s?`<em>${esc(s)}</em>`:''
  const text=money?`${unit(money[1])}<small>${money[2]}</small>${money[3]}${unit(money[4])}`:esc(title)
  const heading=`<${tag} id="title-${i}">${text}</${tag}>`
  const caption=`<div class="caption">${esc(label)}</div>`
  const str=esc(body)
  const copy=body?`<p>${n===1?str.replace(' no seu',' <br>no seu'):n===5?str.replace('quinta às 18h','<b>quinta às 18h</b>'):str}</p>`:''
  const list=points.length?`<ul>${points.map(t=>`<li><span>${esc(t)}</span></li>`).join('')}</ul>`:''
  const size=width(title), amount=width(body+points.join(''))
  const classes=[n>=pictures.length?'extra':`c${n}`,photo?'':'no-photo',logo?'branded':'',money?'fare':'',
    money&&width(money[1]+money[4])>10?'wide-unit':'',!money&&size>18?'long':'',!money&&size>30?'longer':'',n===1&&width(body)>44?'long-cover':'',
    amount>212||size>40||amount>176&&size>23||n===5&&(photo||logo)?'compact':'',amount>315||size>90?'dense':''
  ].filter(Boolean).join(' ')
  let content:string
  switch(n){
    case 1:content=logo+name+heading+picture+copy+list;break
    case 2:
    case 3:content=logo+heading+copy+picture+list;break
    case 4:content=logo+caption+heading+copy+`<div class="parts">${picture}${list}</div>`;break
    case 5:content=logo+caption+heading+copy+picture+list;break
    case 6:content=logo+heading+picture+list+copy;break
    case 7:content=logo+caption+picture+heading+copy+list;break
    case 8:content=logo+heading+picture+copy+list+caption;break
    default:content=logo+caption+heading+picture+copy+list
  }
  return `<article data-page="${i+1}" data-kind="${esc(kind)}" class="sheet ${classes}" aria-label="${esc(label)}" aria-labelledby="title-${i}"><div class="page">${content}</div></article>`
}

export function renderChave(deck:Deck,art:Art,media:RenderMedia,index:number|undefined,width:Width,esc:Escape){
  const pages=deck.pages.map((slide,i)=>index!==undefined&&index!==i?'':compose(deck,slide,i,art,media,width,esc)).join('\n')
  const needed={corpo:true,forte:pages.includes('<li>')||pages.includes('<b>'),cartaz:true,
    marca:/class="sheet c[148]\b/.test(pages)}
  const fonts=art.font==='sans'?faces.map(name=>{
    const src=media.chaveAssets?.[name]
    return !src||!needed[name]?'':`@font-face{font-family:Chave-${name};src:url("${src}") format("truetype")}`
  }).join('\n'):''
  const classes=['chave',art.font==='sans'?'display':'',media.font?'custom':'',
    art.background==='fixed'?'fixed':'',art.spacing==='airy'?'airy':'',
    art.colors[0].toLowerCase()==='#fde790'?'original':''].join(' ')
  return {pages,classes,css:fonts+sheetCSS}
}

const sheetCSS=`
* {box-sizing:border-box;margin:0;padding:0}
html {-webkit-print-color-adjust:exact;print-color-adjust:exact}
body {background:#181818;font-kerning:normal;font-synthesis:none}
main {max-width:800px;margin-inline:auto}
.sheet {position:relative;width:100%;aspect-ratio:4/5;container-type:inline-size;overflow:hidden;color:var(--ink);background:var(--paper)}
.sheet+.sheet {margin-top:14px}
.chave {--text:var(--body);--strong:var(--body);--title:var(--font);--wordmark:var(--font)}
.display {--text:Chave-corpo,var(--body);--strong:Chave-forte,var(--body);--title:Chave-cartaz,var(--font);--wordmark:Chave-marca,var(--font)}
.custom {--title:var(--font);--wordmark:var(--font)}
.page {display:flex;flex-direction:column;height:100%;font:400 4.5cqw/1.19 var(--text);letter-spacing:-.035em;overflow-wrap:anywhere}
.page>* {flex:none}
.name {text-align:center;font-size:3cqw}
.logo {height:5cqw;margin:2cqw 6cqw 0}
.logo img {height:100%;max-width:32cqw;object-fit:contain}
.photo {position:relative;min-height:14cqw;flex:1 1 42cqw}
.photo img {position:absolute;inset:0;display:block;width:100%;height:100%;object-fit:contain}
body:not(.original) .print img {object-fit:contain}
h1,h2,.caption,.c1 p,.c2 li,.c5 li:last-child {
  font:400 12cqw/1 var(--title);letter-spacing:-.012em;text-transform:uppercase;text-wrap:balance
}
.caption {font-size:6cqw}
b,strong {font:inherit;font-family:var(--strong)}
ul {list-style:none}
li {font-size:4.14cqw}
/* Capa e oficina no prédio. */
.c1,.c8 {text-align:center}
.c1 .page {padding:3.875cqw 0 5.625cqw}
.c1 .logo,.c1 .name {margin-bottom:4cqw}
.c1 h1 {margin-inline:2.375cqw 3.5cqw;transform:rotate(-4deg);font:400 21.125cqw/1 var(--wordmark);letter-spacing:-.043em;word-spacing:.028em}
.c1 .photo {flex:0 1 73.75cqw;margin:4.25cqw 0 0}
.c1 p {font-size:8.5cqw;line-height:.96;margin:auto 2.5cqw 0;word-spacing:.045em}
.c1.long-cover p {font-size:6.9cqw}
.c2 h2 {font-size:10.125cqw;word-spacing:.04em;margin:6.875cqw 4.5cqw 7.375cqw 6cqw}
.c2 p {margin-inline:6.5cqw}
.c2 .photo {flex:0 1 53.625cqw;margin-block:3.2cqw}
.c2 ul {margin-top:auto;text-align:center;padding:6.375cqw 3.75cqw 6.875cqw}
.c2 li {font-size:6cqw;letter-spacing:-.011em;word-spacing:.035em}
.chave:not(.fixed) :is(.c2 ul,.c4 .caption,.c5,.c7 .caption) {color:var(--paper);background:var(--ink)}
.fixed :is(.c2 ul,.c4 .caption,.c5 ul) {border-block:.5cqw solid currentColor}
/* Escopo, valor unitário e autorização separada. */
.c3 .page,.extra .page {padding:6.5cqw 6cqw}
.c3 h2,.extra :is(h1,h2) {font-size:10cqw}
.extra .caption {font-size:5cqw;margin-bottom:5cqw}
.extra .photo {flex:1 1 28cqw;margin-block:3cqw}
.extra p {margin-block:4cqw}
.extra.no-photo .page {justify-content:center}
.c3 p {margin-top:3cqw}
.c3 .photo {margin-block:2cqw;flex-basis:38cqw}
.c3 li,.c6 li,.extra li {border-top:.35cqw solid var(--accent);padding-block:2.05cqw;font-family:var(--strong)}
.c4 .caption {font-size:6.125cqw;line-height:1.1;padding:3.875cqw 5.625cqw 3.75cqw;letter-spacing:.02em}
.c4 h2 {margin:3cqw 4.875cqw 2.5cqw}
.fare h2 {font-size:33.125cqw;letter-spacing:-.021em}
.fare small {font-size:.389em;vertical-align:.94em;letter-spacing:-.045em}
.fare em {display:inline-block;vertical-align:.25em;font:400 .298em/.9 var(--wordmark);width:27cqw;margin-inline-start:2.75cqw;letter-spacing:-.02em}
.fare em:first-child {margin-inline:0 2cqw;width:auto;max-width:32cqw}
.wide-unit h2 {font-size:27cqw}
.wide-unit em {font-size:5.2cqw;width:36cqw}
.c4 p {margin-inline:6.25cqw;font-size:5.25cqw}
.parts {display:flex;align-items:center;flex:0 1 47cqw;min-height:min-content;margin:auto 6cqw 0;border-top:.375cqw solid var(--accent);gap:4cqw}
.parts .photo {flex:1;align-self:stretch}
.parts ul {flex:1.15;padding-block:4cqw}
.parts li {font-size:4cqw;line-height:1.14;letter-spacing:-.025em}
.parts li+li {font-family:var(--strong);margin-top:3.375cqw}
/* Mínimo e janela de inscrição. */
.c5 .page {padding-top:13.125cqw}
.c5 .caption {font-size:5.625cqw;letter-spacing:.006em;margin-inline:6.375cqw}
.c5 h2 {font-size:14.25cqw;letter-spacing:-.023em;word-spacing:.04em;margin:3.5cqw 4.75cqw 11.5cqw 5.25cqw}
.c5 p {font-size:5.375cqw;line-height:1.21;text-wrap:balance;margin-inline:6.25cqw}
.c5 ul {display:flex;flex-direction:column-reverse;color:var(--ink);background:var(--paper);margin-top:auto;padding:8.125cqw 6.25cqw 8.625cqw}
.c5 li:first-child {font-size:4.5cqw;max-width:84.5cqw;text-wrap:balance}
.c5 li:last-child {font-size:8.375cqw;letter-spacing:-.011em;word-spacing:.035em;margin-bottom:2.75cqw}
html:not(:lang(pt)) .c5 .page {padding-top:8.5cqw}
html:not(:lang(pt)) .c5 h2 {font-size:11.6cqw;margin-bottom:6.5cqw}
html:not(:lang(pt)) .c5 ul {padding-block:6cqw}
html:not(:lang(pt)) .c5 li:last-child {font-size:6.4cqw}
html:lang(ru) .c5 h2 {font-size:9.3cqw}
/* Atendimento, convite destacável e assinatura. */
.c6 .page {padding:6cqw 6.25cqw}
.c6 h2 {font-size:10.75cqw}
.c6 .photo {flex-basis:37cqw;margin:2cqw 0}
.c6 p {margin-top:3cqw;font-size:4cqw}
.c7 .page {text-align:center;padding:0 0 6.75cqw}
.c7 .caption {padding:4cqw;border-bottom:.55cqw dashed var(--paper);font-size:5cqw}
.c7 .photo {margin-block:4cqw 2.5cqw}
.c7 h2 {font-size:10.5cqw;margin-inline:6cqw}
.c7 p {text-wrap:balance;margin:4cqw 7cqw 0}
.c7 ul {font-family:var(--strong);margin:3cqw 7cqw}
.c8 .page {padding:5.375cqw 0 4.125cqw}
.c8 h2 {font-family:var(--wordmark);font-size:12.25cqw;letter-spacing:-.025em;word-spacing:.04em;margin-inline:5cqw}
.c8 .photo {flex:0 1 55.25cqw;margin-block:5.375cqw 5.5cqw}
.c8 p {font-size:4.25cqw;line-height:1.12;margin-inline:6.25cqw;text-wrap:balance}
.c8 .caption {font:400 7.625cqw/1 var(--wordmark);letter-spacing:-.043em;word-spacing:.028em;margin-top:auto}
.no-photo .page {justify-content:space-evenly}
.no-photo.c1 p,.no-photo.c8 .caption {margin-top:0}
.c1 li,.c8 li {margin:2.5cqw 6cqw}
.long .page :is(h1,h2) {font-size:8.5cqw}
.longer .page :is(h1,h2) {font-size:7.4cqw}
.airy .page {padding-inline:4cqw}
.airy .page p {line-height:1.35}
.airy .sheet:not(.fare) h2,.custom .sheet:not(.fare) :is(h1,h2),body:not(.display) .sheet:not(.fare) :is(h1,h2) {font-size:8.4cqw}
.airy .fare h2,.custom .fare h2,body:not(.display) .fare h2 {font-size:21cqw}
.custom .page :is(h1,h2),body:not(.display) .page :is(h1,h2) {letter-spacing:normal;line-height:1.12}
.c5:not(.no-photo) .page,.compact .page {padding-block:4cqw}
.compact .page :is(h1,h2) {font-size:6.6cqw;margin-block:2.75cqw}
.compact .page :is(p,li),.compact .page .caption {font-size:3.6cqw;margin-block:1.8cqw;padding-block:1.25cqw}
.compact .page .photo {min-height:12cqw;margin-block:1cqw}
.compact .page ul {padding-block:1cqw}
.dense .page :is(h1,h2) {font-size:4.9cqw}
.dense .page :is(p,li,.caption) {font-size:3.1cqw;padding-block:.9cqw;margin-block:1cqw}
html:is([dir=rtl],:lang(ja),:lang(zh)) .page :is(h1,h2,p,b,li,.caption,small,em) {
  letter-spacing:normal;word-spacing:normal;line-height:1.27;text-transform:none
}
html[dir=rtl] .page :is(p,li) {line-height:1.45}
html:is([dir=rtl],:lang(ja),:lang(zh),:lang(ru)) .page :is(h1,h2,li:last-child,.caption,b) {font-weight:800}
html:is(:lang(ja),:lang(zh)) .page {line-break:strict}
html:lang(ja) .page h2 {word-break:auto-phrase}
@page {size:800px 1000px;margin:0}
@media print {
  html,body,main {width:800px;background:transparent}
  .sheet {height:1000px;break-inside:avoid}
  .sheet+.sheet {margin:0;break-before:page}
}
`
