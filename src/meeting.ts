// Presentation pages use a 16:9 grid in their own document. Each sheet keeps
// the approved copy, source order and explicit replacements of the portrait edition.
import type {Art,Deck,RenderMedia} from './types.js'
import {casaLayout} from './casa-layout.ts'
import {chaveLayout} from './chave-layout.ts'

type Slide=Deck['pages'][number]
type Tools={
  escape:(value:string)=>string
  weight:(text:string)=>number
  visual:(index:number)=>{treatment?:string,stages:boolean,svg:string,heading?:string}
  mini:(index:number,motif:Art['motif'])=>string
  number:(n:number)=>string
  comparison:string[]
}
const attr=(classes:(string|false|undefined)[])=>classes.filter(Boolean).join(' ')

function typeset(title:string,n:number,house:boolean,bike:boolean,esc:Tools['escape']){
  if(title.includes('https://'))return esc(title)
  if(house&&n===1)return esc(title).replace(' de ',' <i>de</i> ')
  if(house&&n===7&&/^(R\$|BRL)\s+[\d.,\s]+$/u.test(title))
    return esc(title).replace(/^(R\$|BRL)/,'<small>$1</small>')
  if(house&&[2,3,4,5,6,9,10].includes(n)){
    const end=title.search(n===2||n===10?/\s\S+\s+\S+$/u:/\s\S+$/u)
    if(end>0)return esc(title.slice(0,end))+'<i>'+esc(title.slice(end))+'</i>'
  }
  if(bike&&n===4){
    const parts=title.match(/^(.{0,14}?)(R\$|BRL)(\s*\p{N}{1,3})(.{0,20})$/u)
    if(parts)return (parts[1]?'<em>'+esc(parts[1])+'</em>':'')+
      '<small>'+parts[2]+'</small>'+parts[3]+(parts[4]?'<em>'+esc(parts[4])+'</em>':'')
  }
  return esc(title)
}

export function renderMeeting(deck:Deck,art:Art,media:RenderMedia,index:number|undefined,tools:Tools){
  const {escape:esc,number,weight,comparison}=tools
  const style=art.style??'editorial'
  const house=media.casa===true&&style==='editorial'&&art.images!=='diagram'
  const bike=media.chave===true&&style==='poster'&&art.images!=='diagram'
  const hasPhotos=!art.images||art.images==='auto'
  const faces=house&&art.font==='serif'?casaLayout.faces:bike&&art.font==='sans'?chaveLayout.faces:[]
  const assets=house?media.casaAssets:media.chaveAssets
  const fonts=faces.map(name=>{
    const src=assets?.[name]
    return src?`@font-face{font-family:Meeting-${name};src:url("${src}") format("truetype")}`:''
  }).join('\n')
  const original=house&&art.colors.map(c=>c.toLowerCase()).join('')==='#f9f5eb#15362f#30564b'
  const classes=attr(['meeting',style,house&&'house',bike&&'bike',original&&'pine',
    art.background==='fixed'&&'fixed',media.font&&'custom',art.spacing==='airy'&&'airy',!!faces.length&&'edition'])
  function compose(slide:Slide,i:number){
    const {title,body,label,kind,points}=slide
    const n=(house?media.casaOrder:media.chaveOrder)?.[i]??i+1
    const photo=hasPhotos&&media.photos?.[i+1]
    const key=house?casaLayout.pictures[n]:bike?chaveLayout.pictures[n]:''
    const native=!!photo&&!!key&&assets?.[key]===photo.src
    const paired=kind==='mechanism'||kind==='comparison'||kind==='offers'
    const plan=house||bike?undefined:tools.visual(i)
    const visual=photo?`<figure class="photo"><img src="${photo.src}" alt="${esc(photo.alt)}"></figure>`:
      plan?.stages?`<div class="art stages" aria-hidden="true">${[0,1,2].map(i=>tools.mini(i,art.motif)).join('')}</div>`:
      plan?.svg?`<div class="art" aria-hidden="true">${plan.svg}</div>`:''
    const logo=media.logo?`<span class="logo"><img src="${media.logo}" alt="${esc(deck.brand)}"></span>`:''
    const brand=logo||(!house&&!bike||i===0&&deck.brand!==title?`<span class="brand" dir="auto">${esc(deck.brand)}</span>`:'')
    const tag=i===0?'h1':'h2'
    const heading=`<${tag} id="title-${i}">${plan?.heading??typeset(title,n,house,bike,esc)}</${tag}>`
    const count=`<span class="index" dir="ltr">${number(i+1)} / ${number(deck.pages.length)}</span>`
    const header=`<header>${brand}<span class="label">${esc(label)}</span>${count}</header>`
    const rows=points.map((point,k)=>{
      const marker=kind==='comparison'?comparison[k]:number(k+1)
      const showMarker=kind==='process'||paired&&!bike
      const lead=showMarker&&!house?`<b aria-hidden="true">${marker}</b>`:''
      const text=house&&n===8&&!point.includes('https://')
        ?esc(point).replace(/^(.*·\s+)([^·]+)$/u,'$1<em dir="auto">$2</em>'):esc(point)
      return `<li>${lead}<span>${text}</span></li>`
    }).join('')
    const items=rows?`<ul>${rows}</ul>`:''
    const copy=`<div class="copy">${header}${heading}${body?'<p>'+esc(body)+'</p>':''}</div>`
    const size=weight(title),load=size*1.9+weight(body)+weight(points.join(''))+weight(label)*.5
    const reversed=house?[2,5,9].includes(n):bike?[3,6,7].includes(n):kind==='problem'||kind==='proof'
    const roomy=!visual&&!!items
    const wrap=attr(['sheet',kind,plan?.treatment,house&&'b'+n,bike&&'c'+n,!!visual&&'illustrated',native&&'native',
      reversed&&!!visual&&'reverse',!!photo&&'picture',roomy&&'split',!items&&!visual&&'words',
      size>24&&'long',size>43&&'longer',!!items&&'listed',paired&&'pair',house&&n===7&&size<15&&'price',
      (load>198||size>49)&&'compact',(load>310||size>73)&&'dense',load>430&&'packed'])
    return `<article class="${wrap}" data-page="${i+1}" data-kind="${esc(kind)}" aria-labelledby="title-${i}">
      <div class="page"><div class="main">${copy}${roomy?'':items}</div>${roomy?items:visual}</div>
    </article>`
  }
  const pages=index===undefined?deck.pages.map(compose).join('\n'):compose(deck.pages[index],index)
  return {css:fonts+meetingCSS,classes,pages}
}

const meetingCSS=`
*{margin:0;padding:0;box-sizing:border-box}
html{-webkit-print-color-adjust:exact;print-color-adjust:exact}
body{background:#181818;font-kerning:normal}
main{max-width:1280px;margin-inline:auto}
.sheet{position:relative;width:100%;aspect-ratio:16/9;container-type:inline-size;overflow:hidden;color:var(--ink);background:var(--paper)}
.sheet+.sheet{margin-top:18px}
.meeting{
  --face:var(--font);--reading:var(--body);--italic:var(--font);--strong:var(--body);
  --folio:var(--label);--space:4.9cqw;--stage:45%;--title:5.65cqw;--copy:2.48cqw;
  --details:2.22cqw;--ruler:color-mix(in srgb,currentColor 42%,transparent)
}
.page{height:100%;display:grid;grid-template-columns:minmax(0,1fr) minmax(0,var(--stage));grid-template-rows:minmax(0,1fr);overflow-wrap:anywhere;font:400 var(--copy)/1.26 var(--reading);letter-spacing:-.015em}
.reverse .page{grid-template-columns:minmax(0,var(--stage)) minmax(0,1fr)}
.reverse .main{grid-column:2;grid-row:1}
.main,.page>ul{display:flex;flex-direction:column;justify-content:center;min-width:0;min-height:0;padding:3.7cqw var(--space)}
.illustrated:not(.reverse) .main,.split .main{padding-inline-end:2.7cqw}
.reverse .main{padding-inline-start:2.7cqw}
.main>*{flex:none}
.copy{display:flex;flex-direction:column;gap:2.2cqw}
header{display:flex;align-items:center;gap:1.45cqw;padding-bottom:1.3cqw;border-bottom:.11cqw solid currentColor;font:400 1.48cqw/1.2 var(--folio)}
.brand{font:700 1.86cqw/1.18 var(--reading);letter-spacing:-.03em}
.label{text-wrap:balance}
.index{flex:none;margin-inline-start:auto;font-variant-numeric:tabular-nums}
.logo{display:block;flex:none;height:3.6cqw;max-width:13.5cqw}
.logo img{height:100%;max-width:100%;object-fit:contain}
h1,h2{font:var(--weight) var(--title)/1.05 var(--face);letter-spacing:var(--track);text-wrap:balance}
p{text-wrap:pretty}
.art,.photo{position:relative;min-height:0;margin:4cqw var(--space) 4cqw 0}
.art,.photo{margin-inline:0 var(--space)}
.reverse :is(.art,.photo){margin-inline:var(--space) 0}
.art svg,.photo img{position:absolute;inset:0;width:100%;height:100%;object-fit:contain}
.stages{display:grid;grid-template:repeat(2,1fr)/repeat(2,1fr);gap:1.5cqw;align-content:center;margin-block:8cqw}
.stages svg{position:static}
.stages svg:first-child{grid-row:1/3;align-self:center}
.stages svg:last-child{margin-inline-start:-20%}
.problem{background:var(--problem-paper);color:var(--problem-ink)}
.action{background:var(--close-paper);color:var(--close-ink)}
ul{list-style:none;font:400 var(--details)/1.2 var(--reading)}
.main ul{margin-top:1.9cqw}
li{display:flex;gap:1.35cqw;align-items:baseline;padding-block:1.22cqw;border-block-start:.11cqw solid var(--ruler)}
li span{flex:1;min-width:0}
li b{font:500 .85em/1.1 var(--folio);font-variant-numeric:tabular-nums}
.main li:last-child{padding-bottom:0}
.page>ul{padding-inline:2cqw var(--space)}
.page>ul li{flex:none;font-size:1.16em;padding-block:2cqw}
.page>ul li:last-child{border-block-end:.11cqw solid var(--ruler)}
.pair .page>ul b{font:var(--weight) 1.7em/1 var(--face)}
.mechanism .page>ul li+li{margin-inline-start:3.5cqw}
.listed{--title:4.7cqw;--copy:2.17cqw;--details:2.07cqw;--stage:40%}
.split{--stage:47%;--title:5.5cqw;--copy:2.42cqw;--details:2.15cqw}
.words .page{display:block}
.words .main{height:100%;max-width:84%;margin:auto}
.words p{text-wrap:balance;max-width:65cqw}
.spotlight{--stage:40%;--title:3.55cqw}
.spotlight.words .main{max-width:none}
.spotlight .value{display:block;font-size:8.1cqw;letter-spacing:-.06em;line-height:1.12}
.spotlight.split .value{font-size:7.2cqw}
.spotlight .copy>p{padding-top:1.5cqw;border-top:.38cqw solid var(--accent)}
.register .page>ul li:first-child{border-top:.5cqw solid var(--accent)}
.register.words p,.statement .copy>p{border-inline-start:.65cqw solid var(--accent);padding-inline-start:1.7cqw}
.statement.split .page{grid-template-columns:minmax(0,var(--stage)) minmax(0,1fr)}
.statement.split .main{grid-column:2;grid-row:1;padding-inline:2.7cqw var(--space)}
.statement.split .page>ul{padding-inline:var(--space) 2cqw}
.stacked .page>ul li:first-child{border-top:.55cqw solid var(--accent)}
.stacked .page>ul b{font:700 1em/1 var(--folio)}
.technical{--space:4cqw}
.technical .main header{border-top:.55cqw solid;padding-top:1.2cqw;font-weight:700}
.technical li b{font-weight:700}
.poster .main,.poster .page>ul{text-align:center}
.poster p{text-wrap:balance}
.poster header{border:none;justify-content:center;padding:0}
.poster .index{margin:0}
.airy{--space:6.1cqw}
.airy .copy{gap:2.8cqw}
/* A pousada mantém o papel marfim, fotografias em página inteira e a tipografia de livro. */
.house,.bike{font-synthesis:none}
.house.edition{--reading:Meeting-texto,var(--font);--face:Meeting-titulo,var(--font);--italic:Meeting-cursiva,var(--font);--strong:Meeting-livro,var(--font);--folio:var(--reading)}
.house{--sage:var(--paper);--cream:var(--paper)}
.house.pine:not(.fixed){--sage:#e1e7d9;--cream:#fff8df}
.house .sheet,.bike .sheet{background:var(--paper);color:var(--ink)}
.house .native .photo{margin:0}
.house .native .photo img{object-fit:cover}
.house :is(.b3,.b9){background:var(--sage)}
.house .b3.native .photo{margin:6.8cqw 4.8cqw 6.8cqw .4cqw}
.house .b3.native .photo{margin-inline:.4cqw 4.8cqw}
.house :is(.b2,.b5,.b6,.b10){--stage:48%}
.house :is(.b4,.b9){--stage:36%}
.house :is(.b4,.b9) .photo img{object-position:65% 50%}
.house .b1:not(.long) h1{font-size:7.7cqw}
.house .b7.price:not(.picture) .copy :is(h1,h2){font-size:9.8cqw;letter-spacing:-.05em}
.house small{font-size:.45em;vertical-align:.55em}
.house .b8 li em{font:400 1.15em/1.2 var(--strong)}
.house:not(.fixed) :is(.b1,.b4,.b8){color:var(--cream);background:var(--ink)}
.house header{border:0;letter-spacing:.12em;text-transform:uppercase;padding-bottom:.55cqw}
.house .index{letter-spacing:.03em}
.house h1 i,.house h2 i{font:400 1em/1 var(--italic);letter-spacing:-.035em}
.house .b1 h1 i{font-size:.78em}
.house .b1 p,.house .b10 p{font-size:1.1em;text-wrap:balance}
.house .b4 .main li:first-child,.house .b7 .page>ul li:last-child,.house .b9 .main li:last-child{font-family:var(--strong)}
/* A oficina usa o desenho de cartaz, com faixas de tinta e títulos condensados. */
.bike.edition{--reading:Meeting-corpo,var(--body);--strong:Meeting-forte,var(--body);--face:Meeting-cartaz,var(--font);--italic:Meeting-marca,var(--font);--folio:var(--face)}
.bike .main{text-align:start}
.bike .copy header{font-size:1.98cqw;text-transform:uppercase;justify-content:flex-start;letter-spacing:normal}
.bike .index{margin-inline-start:auto}
.bike .main :is(h1,h2){text-transform:uppercase;letter-spacing:-.012em;line-height:1}
.bike .c1 h1,.bike .c8 h2{font-family:var(--italic)}
.bike .c1 h1{transform:rotate(-4deg);font-size:9.4cqw;letter-spacing:-.043em;margin-block:1.75cqw}
.bike .c1 p{font:400 4.45cqw/1.01 var(--face);text-transform:uppercase}
.bike .c4 .main h2{font-size:8.6cqw}
.bike small{font-size:.5em;vertical-align:.6em}
.bike em{display:inline-block;max-width:20cqw;font:400 3.4cqw/.99 var(--italic);vertical-align:.14em;margin-inline:.85cqw}
.bike .main li:last-child{font-family:var(--strong)}
.bike:not(.fixed) .c2 ul{background:var(--ink);color:var(--paper);padding:1.5cqw 2cqw}
.bike .c2 li{border:0;padding:0;text-transform:uppercase;font:400 2.7cqw/1.05 var(--face)}
.bike:not(.fixed) .c5 .main{background:var(--ink);color:var(--paper)}
.bike .c5 .main{padding-inline-end:var(--space)}
.bike .c5 .page>ul{padding-inline:var(--space);text-align:start;flex-direction:column-reverse}
.bike .c5 .page>ul li:last-child{font:400 3.6cqw/1.04 var(--face);text-transform:uppercase;border-top:0}
.bike .c5 .page>ul li:first-child{border:0}
.bike .c7 .main{border-inline-start:.3cqw dashed var(--ink);padding-inline-start:4.2cqw}
.bike .c7 p{text-align:start;text-wrap:pretty}
.custom{--face:var(--font)!important;--italic:var(--font)!important}
.custom .sheet .main :is(h1,h2){font-size:min(5.3cqw,var(--title));line-height:1.1;letter-spacing:normal}
.long{--title:4.8cqw}
.longer{--title:4.05cqw}
.compact{--copy:2.14cqw;--details:1.97cqw;--title:4.14cqw}
.compact .main{padding-block:2.55cqw}
.compact .copy{gap:1.55cqw}
.compact header{padding-bottom:.65cqw}
.compact .main li{padding-block:.83cqw}
.dense{--copy:1.94cqw;--details:1.85cqw;--title:3.65cqw}
.dense .main{padding-block:2.2cqw}
.dense .main .copy{gap:1.05cqw}
.dense .main ul{margin-top:1.3cqw}
.dense .main li{padding-block:.62cqw}
.dense .page>ul li{padding-block:1cqw;font-size:1em}
.packed{--copy:1.68cqw;--details:1.63cqw;--title:3.15cqw}
.packed.illustrated{--stage:30%}
.compact .main .copy :is(h1,h2){font-size:var(--title)}
.bike .compact.c1 p{font-size:2.6cqw}
html:is([dir=rtl],:lang(zh),:lang(ja)) .main :is(header,.brand,h1,h2,i,em,small,p,b,li),html:is([dir=rtl],:lang(zh),:lang(ja)) .page>ul li {
  letter-spacing:normal;text-transform:none;line-height:1.28;word-break:normal;line-break:strict
}
html[dir=rtl] :is(.main p,li) {line-height:1.46}
html[dir=rtl] :is(li b,li span) {unicode-bidi:isolate}
html:lang(ja) .main :is(h1,h2) {word-break:auto-phrase}
@page {size:1280px 720px;margin:0}
@media print {
  html,body,main{width:1280px;background:transparent}
  .sheet{height:720px;break-inside:avoid}
  .sheet+.sheet{margin:0;break-before:page}
}
`
