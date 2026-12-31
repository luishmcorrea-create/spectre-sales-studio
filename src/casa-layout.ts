import type { Art, Deck, RenderMedia } from './types.js'

type Page = Deck['pages'][number]
type Escape = (text:string)=>string
type Width = (text:string)=>number
const pictures = ['', 'capa', 'mesa', 'quarto', 'cafe', 'refeicao', 'serra', '', '', 'reserva', 'varanda']
const faces = ['texto','livro','titulo','cursiva'] as const
export const casaLayout={pictures,faces}

// Preserve the complete copy, including decimal separators, punctuation and
// the user's language. A missing phrase simply leaves the heading unstyled.
function headline(s:string,n:number,esc:Escape) {
  const price=n===7&&s.match(/^((?:R\$|BRL))(\s+[\d.,\s]+)$/u)
  if(price)return `<small>${price[1]}</small>${price[2]}`
  const words=s.match(/\S+/gu)??[]
  if(words.length<2)return esc(s)
  if(n===1)return esc(s).replace(/ de /u,' <i>de</i> ')
  if(n===7||n===8)return esc(s)
  const count=(n===2||n===10)&&words.length>2?2:1
  const end=s.search(count===2?/\S+\s+\S+\s*$/u:/\S+\s*$/u)
  return end<1?esc(s):esc(s.slice(0,end))+'<i>'+esc(s.slice(end))+'</i>'
}

function item(text:string,n:number,esc:Escape){
  if(n===4){
    const split=text.match(/^(.{1,15}?[,，،、:：·])(\s*)(.+)$/u)
    if(split)return `<li><b>${esc(split[1])}</b>${split[2]}<span>${esc(split[3])}</span></li>`
  }
  if(n===8){
    const split=text.match(/^(.+?)(\s*·\s*)(.+?)(\s*·\s*)(.+)$/u)
    if(split)return `<li><span>${esc(split[1])}<span class="divider">${split[2]}</span><em>${esc(split[3])}</em></span><span class="divider">${split[4]}</span><b dir="auto">${esc(split[5])}</b></li>`
  }
  return `<li class="line"><span>${esc(text)}</span></li>`
}

function compose(deck:Deck, page:Page, i:number, art:Art, media:RenderMedia, width:Width, esc:Escape){
  const n=media.casaOrder?.[i]??i+1
  const {kind,title,body,points,label}=page
  const photo=media.photos?.[i+1]
  const isOriginal=!!photo&&!!pictures[n]&&media.casaAssets?.[pictures[n]]===photo.src
  const hero=n===1&&isOriginal&&art.background!=='fixed'
  const image=photo?`<figure class="photo${hero?' hero':''}${isOriginal?'':' replacement'}"><img src="${photo.src}" alt="${esc(photo.alt)}"></figure>`:''
  const logo=media.logo?`<div class="logo"><img src="${media.logo}" alt="${esc(deck.brand)}"></div>`:''
  const showBrand=n===1&&!media.logo&&deck.brand!==title&&deck.brand!=='Casa de Junho'
  const name=showBrand?`<div class="name" dir="auto">${esc(deck.brand)}</div>`:''
  const tag=i===0?'h1':'h2'
  const heading=`<${tag} id="title-${i}">${headline(title,n,esc)}</${tag}>`
  const tagLine=`<div class="caption">${esc(label)}</div>`
  const lead=esc(body)
  const copy=body?`<p>${n===1?lead.replace(' só para',' <br>só para'):n===10?lead.replace(' A gente',' <br>A gente'):lead}</p>`:''
  const list=points.length?`<ul>${points.map(t=>item(t,n,esc)).join('')}</ul>`:''
  const cost=n===7&&/^(?:R\$|BRL)\s+[\d.,\s]+$/u.test(title)
  const headingWidth=width(title)
  const amount=width(body+points.join(''))
  const crowded=amount>250||headingWidth>52||amount>190&&headingWidth>35||n===8&&(!!logo||!!photo)
  const classes=[n>=pictures.length?'extra':`b${n}`,hero?'on-photo':'',photo?'':'no-photo',media.logo?'branded':'',
    crowded?'compact':'',amount>360||headingWidth>100?'dense':'',cost?'price':'',
    headingWidth>25?'long':'',headingWidth>37?'longer':''].filter(Boolean).join(' ')
  let content:string
  switch(n){
    case 1:content=`${image}<div class="cover">${logo}${name}${tagLine}${heading}${copy}${list}</div>`;break
    case 2:content=`${image}<div class="copy">${logo}${heading}${copy}${list}</div>`;break
    case 3:content=logo+heading+image+copy+list;break
    case 4:content=`${logo}${heading}${list}<div class="morning">${image}${copy}</div>`;break
    case 5:content=`${logo}${heading}${image}${copy}${list}`;break
    case 6:content=`${image}<div class="copy">${logo}${tagLine}${heading}${copy}${list}</div>`;break
    case 7:
    case 8:content=logo+tagLine+heading+copy+image+list;break
    case 9:content=logo+heading+copy+image+list;break
    case 10:content=logo+heading+copy+list+image;break
    default:content=logo+tagLine+heading+copy+image+list
  }
  return `<article data-page="${i+1}" data-kind="${esc(kind)}" class="sheet ${classes}" aria-label="${esc(label)}" aria-labelledby="title-${i}">
    <div class="page">${content}</div></article>`
}

export function renderCasa(deck:Deck,art:Art,media:RenderMedia,index:number|undefined,width:Width,esc:Escape) {
  const pages=deck.pages.map((slide,i)=>index!==undefined&&index!==i?'':compose(deck,slide,i,art,media,width,esc)).join('\n')
  const needed={texto:true,livro:/class="sheet b[4789]\b/.test(pages),titulo:!media.font,cursiva:!media.font&&pages.includes('<i>')}
  const fonts=art.font==='serif'?faces.map(name=>{
    const src=media.casaAssets?.[name]
    return !needed[name]||!src?'':`@font-face{font-family:Casa-${name};src:url("${src}") format("truetype")}`
  }).join('\n'):''
  const originalPalette=art.colors.map(c=>c.toLowerCase()).join('')==='#f9f5eb#15362f#30564b'
  const classes=['casa',art.background==='fixed'?'fixed':'',originalPalette?'original':'',
    art.font==='serif'?'book':'',media.font?'custom':'',art.spacing==='airy'?'airy':''].join(' ')
  return {pages,classes,css:fonts+sheetCSS}
}

const sheetCSS=`
* {box-sizing:border-box;margin:0;padding:0}
html {-webkit-print-color-adjust:exact;print-color-adjust:exact}
body {background:#181818;font-kerning:normal;font-synthesis:none}
main {max-width:800px;margin-inline:auto}
.sheet {position:relative;width:100%;aspect-ratio:4/5;container-type:inline-size;overflow:hidden;color:var(--ink);background:var(--paper)}
.sheet+.sheet {margin-top:14px}
.casa {
  --text:var(--body); --title:var(--font); --italic:var(--body); --cursive:var(--font);
  --cream:var(--paper); --gold:var(--paper); --sand:var(--paper); --sage:var(--paper);
  --rule:color-mix(in srgb,currentColor 40%,transparent);
}
.book {
  --text:Casa-texto,var(--font); --title:Casa-titulo,var(--font);
  --italic:Casa-livro,var(--font); --cursive:Casa-cursiva,var(--font);
}
.custom {--title:var(--font);--cursive:var(--font)}
.original:not(.fixed) {--cream:#fff8df;--gold:#e1dfaa;--sand:#faf4e6;--sage:#e1e7d9}
.page {
  height:100%;display:flex;flex-direction:column;overflow-wrap:anywhere;
  font:400 4.5cqw/1.22 var(--text);letter-spacing:-.018em;
}
.page>* {flex:none}
.caption,.name {font-size:3cqw;line-height:1.15;letter-spacing:.16em;text-transform:uppercase;text-wrap:balance}
.name {text-transform:none;letter-spacing:normal;margin-bottom:2cqw}
.logo {height:5.4cqw;margin-bottom:2cqw}
.logo img {display:inline-block;max-width:34cqw;height:100%;object-fit:contain}
.photo {position:relative;flex:0 1 62cqw;min-height:16cqw}
.photo img {display:block;position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
.photo.replacement img {object-fit:contain}
h1,h2 {font:400 9.5cqw/1.06 var(--title);letter-spacing:-.037em;text-wrap:balance}
i,em,b {font:inherit;font-family:var(--italic);letter-spacing:-.023em}
h1 i,h2 i {font-family:var(--cursive);letter-spacing:-.036em}
p {text-wrap:balance}
ul {list-style:none}
li {border-top:.1875cqw solid var(--rule);padding-block:2.5cqw;font-size:4cqw}
/* Capa e sala. A abertura original usa o céu escuro da foto. Fotografias
   substituídas ficam em uma área própria, preservando toda a imagem. */
.on-photo {background:#182e2b;color:#fff8df}
.hero {position:absolute;inset:0}
.cover {position:relative;margin:10.75cqw 4cqw 5cqw;text-align:center}
.cover :is(h1,h2) {font-size:15cqw;letter-spacing:-.048em;margin:7.25cqw 0 1.75cqw}
.cover i {font-size:.78em}
.cover p {font-size:4.75cqw;line-height:1.13;max-width:83cqw;margin-inline:auto}
.b1:not(.on-photo) .photo {order:1;margin-top:auto}
.b2 .photo {flex-basis:66.25cqw}
.b2 .copy {margin:9.75cqw 6.25cqw 6.5cqw 7cqw}
.b2 h2 {margin-bottom:4.125cqw}
.b2 p {max-width:83.125cqw}
/* Quartos, agenda da equipe e café. */
.b3 {text-align:center;background:var(--sage)}
.b3 .page {padding:10.625cqw 8.5cqw 5cqw}
.b3 h2 {font-size:11.25cqw;margin-inline:-5cqw}
.b3 .photo {flex-basis:55.25cqw;margin:5.075cqw 0 8cqw}
.b3 p {margin-inline:.5cqw}
.casa:not(.fixed) :is(.b4,.b8){background:var(--ink);color:var(--cream)}
.b4 h2 {font-size:10cqw;margin:9.625cqw 6.375cqw 6.15cqw}
.b4 ul {margin-inline:6.875cqw}
.b4 li {
  display:grid;grid-template-columns:23.375cqw 1fr;align-items:baseline;gap:1cqw;
  font-size:4.25cqw;padding-block:3cqw 2.875cqw;
}
.b4 li.line span {grid-column:1/-1}
.b4 b {font-size:4.625cqw;color:var(--gold)}
.b4 .morning {
  flex:0 1 48.875cqw;min-height:min-content;margin-top:auto;
  display:grid;grid-template-columns:52.375cqw 1fr;
}
.b4 .photo img {object-position:70% 100%}
.b4 .replacement img {object-position:center}
.morning p {font:400 4.375cqw/1.2 var(--italic);margin:3cqw 5.125cqw 8.375cqw 6.25cqw;align-self:end}
html:not(:lang(pt)) .b4 h2,body:not(.book) .b4 h2 {font-size:8.8cqw;margin-block:7cqw 4.75cqw}
html:not(:lang(pt)) .b4 li,body:not(.book) .b4 li {font-size:3.85cqw;gap:2cqw;padding-block:2.5cqw}
html:not(:lang(pt)) .b4 b,body:not(.book) .b4 b {font-size:4.1cqw}
html:lang(ru) .b4 li {grid-template-columns:29cqw 1fr}
html:not(:lang(pt)) .morning p,body:not(.book) .morning p {font-size:4cqw;margin-block-end:6cqw}
.b5 .page {padding:9cqw 0 7cqw}
.b5 h2 {font-size:11.75cqw;margin:0 6.75cqw 6cqw}
.b5 .photo {flex-basis:61cqw;margin-inline-end:7cqw}
.b5 p {margin:6.5cqw 7cqw 0 16cqw}
.b6 .photo {flex-basis:60cqw}
.b6 .copy {margin:7.25cqw 7cqw 6cqw}
.b6 .caption {margin-bottom:3.5cqw}
.b6 h2 {font-size:10.75cqw;margin-bottom:3.5cqw}
/* Valores e condições continuam juntos e selecionáveis. */
.b7 {background:var(--sand);text-align:center}
.b7 .page {padding:14.75cqw 0 10cqw}
.b7 h2 {margin:7.25cqw 4.375cqw 1.625cqw}
.price h2 {font-size:24.75cqw;line-height:1.05;letter-spacing:-.052em}
.price small {font-size:.404em;letter-spacing:-.065em;vertical-align:.55em}
.b7 p {margin-inline:10cqw;font-size:5cqw;line-height:1.16}
.b7 ul {margin:auto 8.5cqw 0;text-wrap:balance}
.b7 li {padding-block:3.125cqw 2.625cqw}
.b7 li:last-child,.b9 li:last-child {font-family:var(--italic)}
.b8 .page,.extra .page {padding:10cqw 7cqw 8cqw}
.b8 h2,.extra :is(h1,h2) {margin-block:4.6cqw}
.extra .photo {flex:1 1 28cqw;margin-block:3.5cqw}
.extra li {text-wrap:pretty}
.extra .caption {padding-bottom:3cqw;border-bottom:.22cqw solid var(--accent)}
.b8 ul {margin-block:auto;border-bottom:.1875cqw solid var(--rule)}
.b8 p {margin-bottom:3cqw}
.b8 li {display:flex;gap:1.5cqw;align-items:center;padding-block:4cqw}
.b8 em {display:block}
.b8 li>span:first-child {flex:1}
.b8 b {color:var(--gold);font-size:6.5cqw;min-width:27cqw;text-align:end}
.b8 .divider {font-size:0}
.b9 {background:var(--sage)}
.b9 .page {padding:8.5cqw 7cqw 6.5cqw}
.b9 h2 {font-size:10.5cqw;margin-bottom:3cqw}
.b9 .photo {flex-basis:41cqw;margin-block:5cqw}
.b9 li {font-size:4.375cqw}
.b10 {text-align:center}
.b10 h2 {margin:8.875cqw 4.5cqw 6cqw;font-size:10.25cqw}
.b10 p {font-size:4.375cqw;margin-inline:6.75cqw}
.b10 .photo {flex-basis:64.875cqw;margin-top:auto}
.b10 .photo:not(.replacement) img {object-position:center bottom}
.b7:not(.no-photo) .page,.b8:not(.no-photo) .page {padding-block:6cqw}
.b7:not(.no-photo) .photo,.b8:not(.no-photo) .photo {margin-block:3cqw;flex:1 1 20cqw}
.b7:not(.no-photo) h2 {font-size:11cqw;margin-block:3cqw}
.b4 .logo,.b10 .logo {margin:3cqw 6cqw 0}
.b4.branded li {padding-block:1.9cqw}
.b2 ul,.b5 ul,.b6 ul,.b10 ul {margin:3cqw 6cqw 0}
.b3 ul,.extra ul {margin-block-start:3cqw}
.casa .no-photo:not(.b7,.b8) .page {justify-content:center}
.no-photo .morning {display:block;margin-top:5cqw;flex:0 0 auto}
.no-photo .morning p,.no-photo.b9 ul,.no-photo.b3 p {margin-top:6cqw}
.fixed .sheet {--gold:currentColor}
.casa:not(.original) .page li {border-color:color-mix(in srgb,var(--accent) 62%,currentColor)}
.custom .page :is(h1,h2,i) {letter-spacing:normal;line-height:1.15}
.airy .page {padding-inline:10cqw}
.airy .page p {line-height:1.35}
.airy .page .copy {margin-inline:0}
.airy .page .photo:not(.hero) {flex-basis:46cqw}
.airy .b4 .page {padding-inline:2.2cqw}
.airy .b4 .morning {grid-template-columns:46cqw 1fr}
.airy .b4 .morning p {font-size:4cqw}
.airy .b4 .page li {font-size:3.8cqw}
/* Text edits and translated copy can occupy more lines than the original. */
.long .page :is(h1,h2),.custom .page :is(h1,h2),.airy .page :is(h1,h2) {font-size:8cqw}
.longer .page :is(h1,h2) {font-size:7cqw}
.page .logo~h2 {margin-top:3cqw}
.compact .page {padding-block:5cqw;line-height:1.2;font-size:3.85cqw}
.compact .page :is(h1,h2) {margin-block:2.5cqw;font-size:6.6cqw}
.compact .page .copy,.compact .page .cover {margin-block:4cqw}
.compact .page p {font-size:3.8cqw;margin-block:2.8cqw}
.compact .page li {padding-block:1.9cqw;font-size:3.4cqw}
.compact .page .photo:not(.hero) {margin-block:2cqw;min-height:12cqw}
.compact .morning {display:flex;min-height:14cqw;gap:3cqw;margin:3cqw 6cqw 0;flex:1;flex-direction:column-reverse}
.compact .morning .photo {flex:1}
.compact .morning p {margin-inline:0}
.compact .page li b {font-size:3.9cqw}
.dense .page :is(h1,h2) {font-size:5.2cqw}
.dense .page :is(p,li) {font-size:3.15cqw;padding-block:1cqw;margin-block:1.4cqw}
.dense .page li {display:block}
html:is([dir=rtl],:lang(ja),:lang(zh)) .page :is(h1,h2,i,b,p,li,em,.caption,small) {
  letter-spacing:normal;line-height:1.32;text-transform:none
}
html[dir=rtl] .page :is(p,li) {line-height:1.52}
html[dir=rtl] .page :is(li b,li span) {unicode-bidi:isolate}
html[dir=rtl] .b8 .page {padding-block:7cqw}
html[dir=rtl] .b8 li {padding-block:2.65cqw}
html[dir=rtl] .b8 b {text-align:left}
html:is(:lang(ja),:lang(zh)) .page {line-break:strict}
html:lang(ja) .page :is(h1,h2) {word-break:auto-phrase}
@page {size:800px 1000px;margin:0}
@media print {
  html,body,main {width:800px;background:transparent}
  .sheet {height:1000px;break-inside:avoid}
  .sheet+.sheet {margin:0;break-before:page}
}
`
