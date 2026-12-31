// Matriz única da amostra local e do HTML de impressão. Sem dependências de rede ou do tema do aplicativo.
import type {Art, Deck, Media, Study, RenderMedia, StoryPage} from './types.js'
import type {questions} from './questions.js'
import {casaLayout,renderCasa} from './casa-layout.ts'
import {chaveLayout,renderChave} from './chave-layout.ts'
import {renderMeeting} from './meeting.ts'

type Slide = Deck['pages'][number]
type Kind = Slide['kind']
type OutputLanguage=keyof typeof questions|'ar'

const escape = (value: string) => value.replaceAll('&', '&amp;').replaceAll('<', '&lt;')
  .replaceAll('>', '&gt;').replaceAll('"', '&quot;').replaceAll("'", '&#39;')
const series = (count: number, draw: (i: number) => string) => Array.from({length: count}, (_, i) => draw(i)).join('')

// These are generated captions for wireframes, never replacements for supplied
// headings, labels or company names. They depend only on the document language.
const labels:Record<OutputLanguage,Record<Kind,string>>={
  pt:{cover:'Apresentação',problem:'O desafio',process:'Etapas',mechanism:'Como funciona',comparison:'Comparação',offers:'Ofertas',proof:'Evidência',action:'Próximo passo'},
  en:{cover:'Overview',problem:'Challenge',process:'Steps',mechanism:'How it works',comparison:'Comparison',offers:'Offers',proof:'Evidence',action:'Next step'},
  es:{cover:'Presentación',problem:'El desafío',process:'Etapas',mechanism:'Cómo funciona',comparison:'Comparación',offers:'Ofertas',proof:'Evidencia',action:'Próximo paso'},
  de:{cover:'Überblick',problem:'Die Herausforderung',process:'Ablauf',mechanism:'So funktioniert es',comparison:'Vergleich',offers:'Angebote',proof:'Nachweis',action:'Nächster Schritt'},
  ja:{cover:'ご提案',problem:'課題',process:'手順',mechanism:'仕組み',comparison:'比較',offers:'プラン',proof:'根拠',action:'次のステップ'},
  fr:{cover:'Présentation',problem:'Le défi',process:'Étapes',mechanism:'Fonctionnement',comparison:'Comparaison',offers:'Offres',proof:'Éléments de preuve',action:'Prochaine étape'},
  ru:{cover:'Обзор',problem:'Задача',process:'Этапы',mechanism:'Как это работает',comparison:'Сравнение',offers:'Предложения',proof:'Подтверждение',action:'Следующий шаг'},
  it:{cover:'Presentazione',problem:'La sfida',process:'Fasi',mechanism:'Come funziona',comparison:'Confronto',offers:'Offerte',proof:'Riscontri',action:'Prossimo passo'},
  nl:{cover:'Overzicht',problem:'De uitdaging',process:'Stappen',mechanism:'Zo werkt het',comparison:'Vergelijking',offers:'Aanbod',proof:'Onderbouwing',action:'Volgende stap'},
  pl:{cover:'Prezentacja',problem:'Wyzwanie',process:'Etapy',mechanism:'Jak to działa',comparison:'Porównanie',offers:'Oferty',proof:'Potwierdzenie',action:'Następny krok'},
  tr:{cover:'Genel bakış',problem:'Sorun',process:'Adımlar',mechanism:'Nasıl çalışır?',comparison:'Karşılaştırma',offers:'Teklifler',proof:'Kanıt',action:'Sonraki adım'},
  id:{cover:'Gambaran umum',problem:'Tantangan',process:'Tahapan',mechanism:'Cara kerja',comparison:'Perbandingan',offers:'Penawaran',proof:'Bukti',action:'Langkah berikutnya'},
  zh:{cover:'方案概览',problem:'面临的挑战',process:'实施步骤',mechanism:'运作原理',comparison:'方案对比',offers:'可选方案',proof:'依据',action:'下一步'},
  ar:{cover:'العرض',problem:'التحدي',process:'الخطوات',mechanism:'كيف يعمل',comparison:'المقارنة',offers:'العروض',proof:'الدليل',action:'الخطوة التالية'},
  fa:{cover:'معرفی',problem:'چالش',process:'مراحل',mechanism:'روش کار',comparison:'مقایسه',offers:'پیشنهادها',proof:'شواهد',action:'گام بعدی'},
  cs:{cover:'Přehled',problem:'Výzva',process:'Postup',mechanism:'Jak to funguje',comparison:'Srovnání',offers:'Nabídky',proof:'Podklady',action:'Další krok'}
}
// The free-form language field in existing projects may contain the name
// of a language instead of a BCP 47 tag. Never inspect or translate the copy.
const languageNames:Record<string,string>={
  português:'pt',portugues:'pt',portuguese:'pt','português (brasil)':'pt-BR','português brasileiro':'pt-BR',
  inglés:'en',inglês:'en',ingles:'en',english:'en',spanish:'es',espanhol:'es',español:'es',
  alemão:'de',alemao:'de',german:'de',deutsch:'de',japonês:'ja',japones:'ja',japanese:'ja',日本語:'ja',
  francês:'fr',frances:'fr',french:'fr',français:'fr',russo:'ru',russian:'ru',русский:'ru',
  italiano:'it',italian:'it',neerlandês:'nl',holandês:'nl',dutch:'nl',nederlands:'nl',
  polonês:'pl',polish:'pl',polski:'pl',turco:'tr',turkish:'tr',türkçe:'tr',
  indonésio:'id',indonesio:'id',indonesian:'id','bahasa indonesia':'id',
  chinês:'zh-Hans','chinês simplificado':'zh-Hans','chinês (simplificado)':'zh-Hans',
  chinese:'zh-Hans','simplified chinese':'zh-Hans',中文:'zh-Hans',简体中文:'zh-Hans','中文（简体）':'zh-Hans',
  árabe:'ar',arabe:'ar',arabic:'ar',العربية:'ar',عربي:'ar',
  persa:'fa',farsi:'fa',persian:'fa',فارسی:'fa',tcheco:'cs',checo:'cs',czech:'cs',čeština:'cs'
}
function documentLocale(raw:string){
  const name=raw.trim().normalize('NFC').toLowerCase()
  const tag=Object.hasOwn(languageNames,name)?languageNames[name]:name.replaceAll('_','-')
  let lang='und'
  try{lang=Intl.getCanonicalLocales(tag)[0]??lang}catch{/* Leave unknown language unspecified. */}
  if(lang==='zh')lang='zh-Hans'
  const code=lang.split('-')[0]
  const rtl=/^(ar|fa|he|ur|ps|dv|yi)$/.test(code)&&!lang.includes('-Latn')
  const caption=Object.hasOwn(labels,code)?labels[code as OutputLanguage]:undefined
  const comparison=code==='ar'?['أ','ب']:code==='fa'?['الف','ب']:code==='ru'?['А','Б']:code==='zh'?['甲','乙']:['A','B']
  const number=(n:number)=>{
    const digits=String(n).padStart(2,'0')
    if(code==='ar')return digits.replace(/\d/g,d=>'٠١٢٣٤٥٦٧٨٩'[Number(d)])
    return code==='fa'?digits.replace(/\d/g,d=>'۰۱۲۳۴۵۶۷۸۹'[Number(d)]):digits
  }
  return {lang,code,rtl,caption,comparison,number}
}

function luminance(hex: string) {
  const channels = [1,3,5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map(v => v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4)
  return .2126 * channels[0]! + .7152 * channels[1]! + .0722 * channels[2]!
}
function contrast(first: string, second: string) {
  const a = luminance(first) + .05, b = luminance(second) + .05
  return Math.max(a, b) / Math.min(a, b)
}
export function validatePalette(art: Art) {
  if (art.colors.length !== 3 || !art.colors.every(hex => /^#[0-9a-fA-F]{6}$/.test(hex))) {
    throw new Error('Confira as três cores da direção de arte. Use o formato #RRGGBB.')
  }
  const [paper, ink, accent] = art.colors as [string, string, string]
  const ratio = contrast(paper, ink)
  if (ratio < 4.5) throw new Error('Aumente o contraste entre papel e texto para pelo menos 4,5:1.')
  const light = contrast(accent, paper), dark = contrast(accent, ink)
  const invert = art.background!=='fixed'&&Math.max(light, dark) >= 4.5
  return { paper, ink, accent, ratio,
    closePaper: invert ? accent : paper,
    closeInk: invert ? (light > dark ? paper : ink) : ink,
    disc: invert ? paper : accent,
    closeRatio: invert ? Math.max(light, dark) : ratio }
}

export const allowsPhotos = (art:Art) => !art.images || art.images==='auto'
const styleOf = (art:Art) => art.style==='technical' ? 'technical' : art.style==='poster' ? 'poster' : 'editorial'
const components:Kind[]=['cover','problem','mechanism','comparison','offers','process','proof','action']
const paired=(kind:Kind)=>kind==='mechanism'||kind==='comparison'||kind==='offers'
const serif = "Georgia,'Times New Roman',serif"
const sans = "Arial,'Helvetica Neue',sans-serif"
const mono = "'Courier New',monospace"
const families={
  ja:{serif:"'Yu Mincho','Hiragino Mincho ProN','Noto Serif CJK JP','MS Mincho',serif",
    sans:"Arial,'Hiragino Kaku Gothic ProN','Noto Sans CJK JP','Meiryo','MS Gothic','Yu Gothic Medium',sans-serif"},
  zh:{serif:"'Songti SC','Noto Serif CJK SC','SimSun',serif",
    sans:"'Microsoft YaHei','PingFang SC','Noto Sans CJK SC','WenQuanYi Micro Hei',sans-serif"},
  fa:{serif:"'Times New Roman','Geeza Pro','Noto Naskh Arabic',serif",
    sans:"'Noto Sans Arabic','Tahoma','Geeza Pro',sans-serif"}
}
function systemType(code:string) {
  return code==='ar'?families.fa:code==='ja'||code==='zh'||code==='fa'?families[code]:{serif,sans}
}
const rhythm = {
  editorial:{margin:6.8, gap:4, weight:400, reading:'marca, título, argumento, diagrama'},
  technical:{margin:5.6, gap:3.6, weight:700, reading:'marca, título, diagrama, argumento'},
  poster:{margin:6.4, gap:3.3, weight:800, reading:'marca, arte, título, argumento'}
} as const

// O pacote não transporta o binário, o nome do arquivo nem o texto do manual.
export function designTokens(art:Art,media?:Partial<Pick<Media,'font'|'logo'>>,language='') {
  const style=styleOf(art), airy=art.spacing==='airy', spec=rhythm[style]
  const {paper,ink,accent,ratio,closeInk,closePaper,closeRatio}=validatePalette(art)
  const {lang,code,rtl}=documentLocale(language)
  const type=systemType(code)
  const scriptLayout=rtl||code==='ja'||code==='zh'
  const heading=art.font==='serif'?type.serif:type.sans
  return {
    schemaVersion:1,
    palette:{paper, ink, accent, closePaper, closeInk, background:art.background==='fixed'?'fixed':'rhythm',
      problemPaper:art.background==='fixed'?paper:ink,problemInk:art.background==='fixed'?ink:paper,
      contrast:+ratio.toFixed(2), closeContrast:+closeRatio.toFixed(2),
      accentUse:contrast(accent,paper)>=4.5?'texto no fundo ou ilustração':'ilustração'},
    typography:{
      heading:media?.font?'LocalHeading, '+heading:heading, fallback:heading, body:type.sans, label:style==='technical'&&!scriptLayout?mono:type.sans,
      weight:media?.font?400:spec.weight, bodyWeight:400, bodyWidthPercent:3.72, minimumBodyWidthPercent:3.1,
      titleWidthPercent:[7.3,8.2,9,9.9,11.3], lang, direction:rtl?'rtl':lang==='und'?'auto':'ltr',
      tracking:media?.font||scriptLayout?0:style==='poster'?-.049:art.font==='serif'?-.045:-.051
    },
    composition:{style,ratio:'4:5',width:800,height:1000,unit:'% da largura',align:style==='poster'?'center':'start',
      margin:spec.margin+(airy?1.8:0),gap:spec.gap+(airy?1.5:0),spacing:airy?'airy':'normal',
      cover:art.images==='type'?'marca, título, argumento':spec.reading, components:[...components],
      pairs:{mechanism:'ação e efeito',comparison:'duas alternativas pelo mesmo critério',offers:'duas ofertas, cada uma com uma necessidade'}},
    images:{policy:art.images??'auto',motif:art.images==='type'?null:art.motif,fit:'contain',maxPerPage:allowsPhotos(art)?1:0,
      alt:'Descrição autorizada do produto',logo:!!media?.logo,source:'arquivos locais selecionados',generation:'somente com autorização separada'},
    continuity:{header:'marca, seção, índice',reverse:art.background==='fixed'?null:'problem',emphasis:'action',rhythm:'uma decisão por página'},
    constraints:{minimumContrast:4.5,title:76,body:180,point:55,proof:'Mantenha a condição na mesma página da promessa.'}
  }
}

// O peso tipográfico é uma estimativa prévia. A composição ainda precisa passar pela medição renderizada.
const eastAsian=/[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}\u3000-\u303f\uff01-\uff60]/u
const arabic=/\p{Script=Arabic}/u
function weight(text:string) {
  return Array.from(text).reduce((sum,c) =>
    sum + (/[\p{M}\u200c\u200d]/u.test(c)?0:eastAsian.test(c)?2:arabic.test(c)?1.16:
      /[MW@%]|\p{Extended_Pictographic}/u.test(c) ? 1.85 : /\p{Lu}/u.test(c) ? 1.35 : 1), 0)
}
function textBudget(text:string,limit:number){
  const chars=Array.from(text)
  const extra=chars.reduce((count,c)=>count+(eastAsian.test(c)?1:arabic.test(c)?0.16:0),0)
  return extra?Math.floor(limit*chars.length/(chars.length+extra)):limit
}
const normalize = (s:string) => s.toLowerCase().normalize('NFD').replace(/\p{M}/gu,'')
const contractual = /\b(prazo\w*|dias?\s+(uteis|habil|habiles|laborables?)|horas?|preco\w*|garant\w*|contrat\w*|custo\w*|investimento|desconto|taxa\w*|deadline|delivery|guarantee|cost|price|business days?|plazo\w*|precio\w*|costos?)\b/
const quantitative = /\p{N}|[%$€£¥]|\b(dobro|metade|triplo|melhor do mercado|mais rapid\w*|double|half|mitad)\b/u
const processTerms = /\b(etapas?|processo|passos?|sequencia|procedimento|passo a passo|implantacao|como funciona|process|steps?|pasos?|proceso)\b/
const mechanismTerms=/\b(mecanismo|causa e efeito|acao e efeito|entrada e saida|como funciona|como funciona[nm]|mechanism|how it works|cause and effect|input and output)\b/
const offerTerms=/\b(ofertas|planos|pacotes|opcoes de (compra|servico)|modalidades|bundles|plans|packages|offers|planes|paquetes|ofertas disponibles)\b/
const comparisonTerms=/\b(comparar|comparacao|comparativo|contrast(ar|e)|versus|vs|compare|comparison|side by side|comparacion|comparativa)\b/
const proofTerms = /\b(evidencia|prova|condic\w*|provar|compar\w*|dados|proof|evidence|evidenciar|mostrar resultados?|prueba)\b/
// Short, conservative cues for page roles outside the original three languages.
// Normalize Latin marks consistently with the incoming title, purpose and argument.
const otherSignals={
  terms:/(?<!\p{L})(?:lieferzeit|werktagen?|preis|frist|kosten|garantie|delai|jours? ouvres?|prix|tarif|срок\p{L}*|доставк\p{L}*|стоимость|цен[ауые]|гаранти\p{L}*|рабочих (?:дня|днеи)|consegna|prezzo|costo|garanzia|giorni lavorativi|levering|werkdagen|prijs|dostaw\p{L}*|termin|cena|gwarancj\p{L}*|dni roboczych|teslimat|ucret|fiyat|garanti|is gunu|harga|biaya|pengiriman|hari kerja|garansi|مهلت|تحویل|هزینه|قیمت|روز کاری|ضمانت|dodani|zaruka|pracovnich dnu)(?!\p{L})|納期|営業日|価格|料金|保証|費用|お届け|工作日|交付|交货|送达|价格|费用|保证|保修/u,
  comparison:/\b(?:vergleich|vergleichen|comparaison|comparer|confronto|confrontare|vergelijking|vergelijken|porownanie|porownaj|karsılastırma|karsılastırın|perbandingan|bandingkan|srovnani|porovnani|porovnat)\b|сравн|مقایسه|比較|比べ|对比|比较/,
  offers:/\b(?:angebote|offres|offerte|aanbod|oferty|teklifler|penawaran|nabidky)\b|предложения|پیشنهادها|プラン|可选方案/,
  mechanism:/\b(?:so funktioniert|funktionsweise|fonctionnement|come funziona|zo werkt|jak to działa|nasıl calısır|cara kerja|jak to funguje)\b|как это работает|روش کار|仕組み|原理/,
  process:/\b(?:ablauf|schritte|etapes|fasi|passaggi|stappen|etapy|adımlar|tahapan|langkah|postup|kroky)\b|этап|шаги|مراحل|手順|流れ|实施步骤|流程/,
  approvals:/\b(?:approves?|approvals?|aprueba|freigaben?|validations?|approvazioni|goedkeuring|akceptacje|onay sureci\w*|persetujuan|schvalovani)\b|согласован|承認の流れ|确认流程|مراحل تایید/,
  proof:/\b(?:nachweis|beleg|preuves?|riscontri|onderbouwing|potwierdzenie|kanıt|bukti|podklady)\b|подтверждение|شواهد|根拠|依据/
}
type Density='leve'|'regular'|'alta'

export function pagePlan(study:Study, art:Art, media?:Media, story?:StoryPage[]) {
  const script=story??study.story
  const pages=script.map((entry,i)=>{
    const page=i+1, detail=story?.[i]
    const argument=entry.argument??''
    const purpose=normalize([entry.title,entry.goal].join(' '))
    const text=purpose+' '+normalize(argument)
    const terms=contractual.test(text)||otherSignals.terms.test(text), figures=quantitative.test(text)
    // A question about trying the product may mention comparing colours in
    // its answer. It is not a choice between two offers.
    const trial=i===1&&/[?？؟]/u.test(entry.title)&&/\b(?:prova|prueba|trial|essai|probe)\b/.test(purpose)
    const kind:Kind=i===0?'cover':page===script.length?'action':
      trial&&!terms&&!figures&&!comparisonTerms.test(purpose)?'problem':
      comparisonTerms.test(text)||otherSignals.comparison.test(text)?'comparison':
      offerTerms.test(text)||otherSignals.offers.test(text)?'offers':
      mechanismTerms.test(text)||otherSignals.mechanism.test(text)?'mechanism':
      terms||figures?'proof':
      otherSignals.approvals.test(purpose)?'process':
      proofTerms.test(text)||otherSignals.proof.test(text)?'proof':
      processTerms.test(text)||otherSignals.process.test(text)?'process':i===1?'problem':'proof'
    const photo=allowsPhotos(art)&&!!media?.photos.some(slot=>slot.page===page)
    const airy=art.spacing==='airy'
    const style=styleOf(art)
    const target=kind==='cover'||kind==='action'?110:kind==='process'?98:paired(kind)?112:150
    const titleLimit=(kind==='cover'||kind==='action'?50:60)-(airy?6:0)-(style==='poster'?8:0)-(media?.font?4:0)
    const bodyLimit=Math.max(62,target-(photo?22:0)-(airy?18:0)-(style==='poster'?12:0)
      -(weight(entry.title)>titleLimit?14:0)-(media?.logo?5:0)+(art.images==='type'?18:0))
    const points=kind==='process'?3:kind==='cover'||kind==='action'?0:2
    const pointLimit=points?(kind==='comparison'?42:50)-(airy?6:0)-(photo?8:0):0
    const load=Math.max(weight(entry.title)/titleLimit,weight(argument)/bodyLimit)
    const density:Density=load>1?'alta':load>.68?'regular':'leve'
    const findings=study.analysis?.findings.filter(f=>f.pages.includes(page))??[]
    const claims=detail?.claimIds.length??findings.length
    let score=0
    const reasons:string[]=[]
    const add=(n:number,reason:string)=>{score+=n;reasons.push(reason)}
    if(terms) add(8,/\b(respost\w*|respond\w*|retorn\w*)\b/.test(text)&&/\b(prazo|dias?|entreg\w*)\b/.test(text)?
      'Separe o prazo de resposta do prazo de entrega e diga quando começa a contagem.':
      'Mantenha o compromisso e suas condições juntos para evitar uma promessa indevida.')
    if(figures) add(6,'Confira o número, a unidade e a base de comparação na fonte.')
    if(findings.some(f=>f.kind==='hypothesis')) add(4,'Uma hipótese precisa ser identificada como tal.')
    if(claims>1) add(Math.min(5,claims),'Separe o que cada evidência permite afirmar.')
    if(density==='alta') add(Math.min(8,Math.ceil(load*3)),'O texto ultrapassa o espaço sugerido. Preserve as ressalvas ao encurtar.')
    else if(density==='regular') score++
    if(photo) add(2,'A foto divide espaço com o texto. Confira a escala do produto.')
    else if(allowsPhotos(art)&&study.photo?.page===page&&study.photo.mode!=='none') add(3,'A foto sugerida ainda não foi aplicada. Valide se o diagrama basta.')
    if(kind==='proof') add(2,'Confira se a prova sustenta a mensagem.')
    if(kind==='process') add(2,'Verifique a ordem e o espaço para três passos.')
    if(kind==='mechanism') add(2,'Confira se a ação explica o efeito sem garantir um resultado.')
    if(kind==='comparison') add(5,'Compare as duas alternativas com o mesmo critério, período e unidade.')
    if(kind==='offers') add(3,'Diga a quem cada oferta atende e o que ela inclui.')
    if(!reasons.length) add(1,kind==='action'?'Confira se a próxima ação é clara.':kind==='cover'?'Teste se a oferta é reconhecível na primeira leitura.':'Verifique se o comprador reconhece a situação.')
    return {page,kind,titleLimit:textBudget(entry.title,titleLimit),bodyLimit:textBudget(argument||entry.title,bodyLimit),
      pointLimit:textBudget(argument||entry.title,pointLimit),points,density,score,reasons,photo}
  })
  const risk=pages.reduce((first,next)=>next.score>first.score?next:first).page
  const candidates=pages.filter(p=>p.page>1&&p.page!==risk)
  const content=(candidates.find(p=>p.kind==='process'||paired(p.kind))??candidates[0])!.page
  return {pages,risk,content}
}

// The marks form a purely decorative layer. All commercial meaning stays in selectable type.
const paper = 'var(--paper)', ink = 'var(--ink)', clay = 'var(--accent)'
const stroke = (color: string, width: number) => `fill="none" stroke="${color}" stroke-width="${width}"`
const disk = (x:number, y:number, r:number, fill:string) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}"/>`
const line = (path: string, color: string, w=1.5) => `<path d="${path}" ${stroke(color,w)}/>`
const shape = (path: string, color: string) => `<path fill="${color}" d="${path}"/>`
const plot = (height:number, figure:string) =>
  `<svg aria-hidden="true" viewBox="0 0 800 ${height}" width="800" height="${height}" fill="none" xmlns="http://www.w3.org/2000/svg">${figure}</svg>`

function rings(x:number, y:number, start:number, step:number, count:number, color:string) {
  return `<g ${stroke(color, 1.4)}>${series(count, i =>
    `<circle cx="${x}" cy="${y}" r="${start + step*i}"/>`)}</g>`
}

// Elevation, plan and section. No stock imagery or claims about a finished product.
function ceramic(kind: Kind) {
  if (kind === 'cover') {
    // Side elevation. The two silhouettes rest on a common line.
    return plot(430, disk(498,173,130,clay)
      + rings(498,173,139,6,5,clay)
      + line('M0 376H800',ink)
      + shape('M99 133H558Q550 289 389 349V375H268V349Q108 289 99 133Z',ink)
      + series(11,i=>line(`M${118+i*19} 145Q${128+i*18} 277 ${277+i*5} 343`,paper,1.2))
      + series(11,i=>line(`M${539-i*19} 145Q${529-i*18} 277 ${380-i*5} 343`,paper,1.2))
      + line('M103 143H553M268 351H389',paper,1.4)
      + shape('M338 283H748Q685 348 597 354V375H489V354Q398 347 338 283Z',clay)
      + line('M338 283Q398 347 489 354',paper,1.7)
      + line('M335 282H749M349 292H738M488 355H597',paper,2)
      + line('M31 133H78M47 119V147M751 134V252M744 245H758',ink,1.3))
  }
  if (kind === 'problem') {
    return plot(328,
      disk(260,165,147,clay) + rings(260,165,99,7,6,paper)
      + disk(260,165,76,ink) + rings(260,165,53,6,3,clay)
      + disk(552,165,101,paper) + rings(552,165,62,8,4,ink)
      + line('M113 9V321M407 9V321M451 52V278M653 52V278',paper,1.5)
      + line('M0 165H800M245 165H275M260 150V180',paper,1.5)
      + line('M451 165H653M552 150V180',ink,1.5))
  }
  if (kind === 'proof') {
    return plot(260, disk(384,99,82,clay)
      + rings(384,99,89,6,2,clay)
      + line('M0 235H800M97 47H296M481 47H703',ink,1.5)
      + shape('M87 99H713Q625 192 473 206V235H327V206Q175 192 87 99Z',ink)
      + series(8,i=>line(`M${104+i*14} 103Q400 ${288-i*19} ${696-i*14} 103`,paper,1.5))
      + line('M328 210H472',paper,2))
  }
  return plot(320,
    disk(283,161,150,ink) + rings(283,161,91,8,7,paper)
    + disk(519,161,119,paper) + rings(519,161,56,8,8,ink)
    + line('M0 160H121M678 160H800', 'currentColor')
    + line('M519 142V180M500 161H538',ink,2))
}

function geometry(kind: Kind) {
  switch (kind) {
    case 'cover':
      return plot(416, disk(538,158,146,clay)
        + series(9,i=>shape(`M${66+54*i} 380V${225-i*23}l42 -18V380Z`,ink))
        + line('M0 381H800',ink)
        + series(7,i=>line(`M194 ${367-i*10}L728 ${128-i*10}`,paper,2)))
    case 'problem':
      return plot(307, shape('M87 273V41H319L439 273Z',clay)
        + series(9,i=>line(`M${155+i*22} 272l113 -232H${707-i*11}V272Z`,paper,2)))
    case 'proof':
      return plot(251, disk(282,127,114,clay)
        + series(12,i=>line(`M${113+i*24} 225l96 -193H${691-i*14}l-96 193Z`,ink,2)))
    default:
      return plot(322, disk(525,160,140,'var(--disc)')
        + series(8,i=>shape(`M${87+i*46} 38l103 122 -103 122h28l103 -122 -103 -122Z`,ink)))
  }
}

// Desenho axonométrico em três explodidos. A trama é abstrata, sem eixos ou escalas quantitativas.
function technical(kind:Kind) {
  const base=kind==='problem'?'var(--problem-ink)':kind==='action'?'var(--close-ink)':ink
  const backdrop=kind==='problem'?'var(--problem-paper)':kind==='action'?'var(--close-paper)':paper
  const grid='<g opacity=".22">'+series(20,i=>line(`M${i*52-700} 360l770 -385M${i*52+438} 360l-770 -385`,base,1))+'</g>'
  const block=(x:number,y:number,w:number,h:number,fill:string)=>`<g transform="translate(${x} ${y})">`+
    `<path d="M0 0l${w} ${-w/2} ${w} ${w/2}v${h}l${-w} ${w/2} ${-w} ${-w/2}Z" fill="${fill}" stroke="${base}" stroke-width="2"/>`+
    shape(`M0 0l${w} ${w/2}v${h}l${-w} ${-w/2}Z`,base)+
    line(`M0 0l${w} ${w/2} ${w} ${-w/2}M${w} ${w/2}v${h}`,base,2)+
    series(9,i=>line(`M${w*(1+i/10)} ${w/2-i*w/20}v${h}`,base,1))+'</g>'
  const guide=(x:number,y:number)=>line(`M${x-9} ${y}h18m-9 -9v18`,base,1.5)
  const guides=guide(58,24)+guide(742,24)+guide(58,322)+guide(742,322)
  if(kind==='proof') return plot(346, grid+guides+block(170,157,190,44,backdrop)+block(340,94,134,36,clay))
  if(kind==='problem') return plot(346,grid+guides+block(236,150,160,100,clay)+block(298,71,98,43,backdrop))
  if(kind==='action') return plot(346,grid+guides+block(116,128,110,74,backdrop)+block(286,162,110,74,backdrop)+block(456,196,110,74,ink))
  return plot(346,grid+guides+
    block(232,202,168,43,backdrop)+block(232,134,168,30,clay)+block(232,87,168,23,backdrop)+
    line('M174 65h48l80 40M625 284h-48l-54 -27',base,2)+disk(174,65,5,clay)+disk(625,284,5,clay))
}

function poster(kind:Kind) {
  const base=kind==='problem'?'var(--problem-ink)':kind==='action'?'var(--close-ink)':ink
  const highlight=kind==='action'?'var(--disc)':clay
  const daisy=(x:number,y:number,r:number,petals:number,a:string,b:string)=>
    `<g transform="translate(${x} ${y}) scale(${r/100})">`+
    series(petals,i=>`<ellipse rx="${160/petals}" ry="60" cy="-40" fill="${a}" transform="rotate(${i*360/petals})"/>`)+disk(0,0,27,b)+'</g>'
  const leaf=(x:number,y:number,r:number,angle:number,color:string)=>
    `<g transform="translate(${x} ${y}) rotate(${angle}) scale(${r/100})">`+
      shape('M0 0Q4 -100 160 -90Q123 -49 74 -33L147 -56Q117 8 0 0Z',color)+'</g>'
  if(kind==='action') return plot(365,
    leaf(320,260,142,213,base)+leaf(462,260,148,28,base)+
    leaf(350,179,106,244,highlight)+leaf(438,176,113,-5,highlight)+
    daisy(401,189,157,9,base,highlight)+daisy(201,170,60,7,highlight,base)+daisy(605,172,60,7,highlight,base))
  return plot(365, leaf(306,293,127,205,base)+leaf(538,261,120,53,highlight)+
    (kind==='problem'?daisy(417,167,160,14,base,highlight)+daisy(227,190,81,7,highlight,base):
    kind==='proof'?daisy(430,148,120,6,base,highlight)+daisy(282,209,122,11,highlight,base):
    daisy(329,165,161,10,highlight,base)+daisy(557,176,119,7,base,highlight))+
    leaf(349,316,75,-1,base)+leaf(501,68,62,2,highlight))
}

// Desenhos sem eixos, escalas ou textos. O significado e todos os valores
// comerciais continuam no texto selecionável, inclusive na impressão.
const detailNames=['lens','fold','daylight'] as const
type Detail=typeof detailNames[number]
function detail(kind:Kind,art:Art,drawing:Detail){
  const ground=kind==='problem'?'var(--problem-paper)':kind==='action'?'var(--close-paper)':paper
  const accent=kind==='action'?'var(--disc)':clay
  const pen='currentColor'
  const fine=art.style==='poster'?4:1.6
  if(drawing==='lens'){
    // A lupa revela uma trama mais aberta que a do papel.
    return plot(324,
      shape('M157 32H509V286H157Z',accent)+
      series(12,i=>line(`M143 ${53+i*19}h388`,ground,3))+
      line('M133 14h55m-40 0v298m-22 -17h73M333 15V307',pen,fine)+
      line('M484 203L641 293',pen,42)+line('M519 207L646 280',ground,3)+
      disk(412,147,139,pen)+disk(412,147,124,ground)+
      series(7,i=>{
        const y=(i-3)*30, x=Math.sqrt(112**2-y*y)
        return line(`M${412-x} ${147+y}h${x*2}`,i===3?accent:pen,i===3?19:6)
      })+line('M412 49V245',pen,fine))
  }
  if(drawing==='fold'){
    // Tríptico contínuo com uma dobra em negativo.
    return plot(332,
      shape('M119 84L308 16V246L119 314Z',pen)+
      shape('M308 16L491 84V314L308 246Z',accent)+
      line('M491 84L680 16V246L491 314Z',pen,2)+
      series(12,i=>line(`M119 ${115+i*15}l189 -68 183 68 189 -68`,ground,fine))+
      series(12,i=>line(`M491 ${115+i*15}l189 -68`,pen,fine))+
      disk(588,161,52,accent)+line('M491 76V322M308 9V254',pen,fine))
  }
  return plot(328,
    disk(400,181,118,accent)+
    series(28,i=>`<path d="M400 49V16" ${stroke(pen,i%3===0?5:fine)} transform="rotate(${(i-13.5)*6.5} 400 181)"/>`)+
    shape('M0 184H800V328H0Z',ground)+
    line('M83 184H717',pen,3)+
    series(8,i=>line(`M${110+i*5} ${200+i*14}q70 -18 144 0t144 0t144 0t144 0`,pen,fine))+
    disk(596,102,31,pen)+line('M596 58v88M552 102h88',ground,2))
}

type Drawing='primary'|'stages'|Detail
type Treatment='statement'|'register'|'spotlight'|'stacked'
type Visual={drawing?:Drawing,treatment?:Treatment}

// Planeje a sequência inteira até para uma prévia isolada. O repertório
// de desenhos é finito, mas a quantidade de páginas não é. Fotos aprovadas
// podem ser repetidas pelo autor e não consomem um desenho automático.
export function illustrationPlan(deck:Deck,art:Art,media:Pick<RenderMedia,'format'|'visuals'|'font'>&{photos?:Record<string,unknown>}):Visual[]{
  const primary=new Set<Kind>()
  // O modo automático não pode gastar uma ilustração pedida mais adiante.
  // Repetir uma sugestão da IA não equivale a uma escolha explícita do autor.
  const reserved=new Map<Detail,number>()
  const hasPhoto=(i:number)=>allowsPhotos(art)&&media.photos?.[i+1]
  for(const [i,page] of deck.pages.entries()){
    if(paired(page.kind)||page.kind==='process'||hasPhoto(i))continue
    const hint=media.visuals?.[i]
    const detail=detailNames.find(name=>name===hint)
    if(detail&&!reserved.has(detail))reserved.set(detail,i)
  }
  const available=detailNames.filter(name=>!reserved.has(name))
  const counts=new Map<Kind,number>()
  let textPage=0, lastSpot=-3, lastDrawing=-2
  return deck.pages.map((page,i):Visual=>{
    const {kind,title,points}=page
    if(art.images==='type'||hasPhoto(i))return {}
    const hint=media.visuals?.[i]??'auto'
    const count=(counts.get(kind)??0)+1
    counts.set(kind,count)
    if(paired(kind))return kind==='comparison'&&count%2===0?{treatment:'stacked'}:{}
    if(kind==='process'&&points.length){
      if(hint==='type')return {}
      if(count===1&&(media.format==='horizontal'?art.motif==='ceramic':styleOf(art)==='editorial'))return {drawing:'stages'}
      if(media.format!=='horizontal')return {}
    }
    const selected=detailNames.find(name=>reserved.get(name)===i)
    if(selected){
      lastDrawing=i
      return {drawing:selected}
    }
    // Preço ou percentual já aprovado no título. Nunca inferir uma série,
    // uma unidade ou uma proporção a partir de números soltos no texto.
    if(kind==='proof'&&hint!=='motif'&&i>lastSpot+1&&!media.font&&art.motif!=='ceramic'&&
       weight(title)<=48&&weight(page.body+points.join('')+page.label+deck.brand)<=245&&
       headlineValue(title)){
      lastSpot=i
      return {treatment:'spotlight'}
    }
    // Processos sem lista compartilham o desenho da capa ou do fecho
    // em algumas famílias. Reserve os dois originais para essas páginas.
    if(hint!=='type'&&kind!=='process'&&!primary.has(kind)){
      primary.add(kind)
      lastDrawing=i
      return {drawing:'primary'}
    }
    if(hint!=='type'&&available.length&&i>lastDrawing+1){
      lastDrawing=i
      return {drawing:available.shift()}
    }
    return {treatment:textPage++%2===0?'register':'statement'}
  })
}

function headlineValue(title:string){
  if(/https?:|[\p{Script=Arabic}\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]/iu.test(title))return
  const match=/(?<![\p{L}\p{N}.,+\-−])(?:(?:R\$|US\$|[$€£¥₹])\s?\d+(?:[,.]\d+)*|\d+(?:[,.]\d+)*\s?[%€£])(?:[!?])?(?![\p{L}\p{N}]|[.,]\d)/u.exec(title)
  if(!match||match[0].length>11)return
  const before=title.slice(0,match.index),after=title.slice(match.index+match[0].length)
  if(/\d/.test(before+after)||after&&!after.startsWith(' ')||/^\s+(?:mi|mil\p{L}*|bi\p{L}*|тыс\p{L}*|млн|mrd)(?!\p{L})/iu.test(after))return
  return escape(before)+'<span class="value">'+escape(match[0])+'</span>'+escape(after)
}

function figure(kind:Kind,art:Art,drawing:Drawing) {
  if(drawing!=='primary'&&drawing!=='stages')return detail(kind,art,drawing)
  if(art.motif==='ceramic')return ceramic(kind)
  if(art.style==='poster')return poster(kind)
  if(art.style==='technical')return technical(kind)
  return geometry(kind)
}

function mini(index:number, motif:Art['motif']) {
  const stage = index % 3
  const drawing = motif === 'ceramic'
    ? [rings(41,41,20,6,3,ink) + disk(41,41,11,clay),
       disk(41,35,25,clay) + shape('M1 34H81Q78 57 51 62V69H31V62Q4 57 1 34Z', ink),
       shape('M2 24H80Q66 43 41 43Q16 43 2 24Z',clay)
         + series(3,i=>line(`M4 ${34+8*i}Q41 ${72+8*i} 78 ${34+8*i}`,ink,2.2))]
    : [disk(41,41,27,clay), shape('M41 6L76 71H6Z',ink),
       shape('M4 19H78L41 69Z',clay)+line('M3 69L41 7L79 69Z',ink,2)]
  return `<svg viewBox="0 0 82 82" aria-hidden="true">${drawing[stage]}</svg>`
}


const css = `
* { box-sizing: border-box; margin: 0; padding: 0 }
html { -webkit-print-color-adjust: exact; print-color-adjust: exact }
body { background: #181818; font-family:var(--body); font-kerning:normal }
main { margin-inline: auto; max-width: 800px }
.sheet {
  width: 100%; aspect-ratio: 4/5; container-type: inline-size;
  color: var(--ink); background: var(--paper); overflow: hidden;
}
.sheet + .sheet { margin-top: 14px }
.problem { color: var(--problem-ink); background: var(--problem-paper) }
.action { color: var(--close-ink); background: var(--close-paper) }
.page {
  height: 100%; padding: 5.35cqw var(--margin) 7.1cqw; display: flex;
  flex-direction: column; gap: var(--gap); overflow-wrap: anywhere;
}
.page > * { flex: none }
header {
  display: grid; grid-template-columns: minmax(0,1fr) 41% auto; gap: 2.3cqw;
  align-items: center; padding-bottom: 2.6cqw;
  border-bottom: .14cqw solid currentColor; margin-bottom: 3.4cqw;
}
.brand { font-size: 3.55cqw; font-weight: 600; letter-spacing: -.04em; line-height: 1.12 }
.label, .index { font:400 2.42cqw/1.24 var(--label); letter-spacing: .04em }
.label { text-align: end; text-transform: uppercase; text-wrap: balance }
.index { letter-spacing: -.01em; font-variant-numeric: tabular-nums; direction:ltr; unicode-bidi:isolate; white-space:nowrap }
h1, h2 {
  font: var(--weight) var(--size)/1.018 var(--font); letter-spacing: var(--track);
  text-wrap: balance; font-kerning: normal;
}
p { font-size: 3.72cqw; line-height: 1.29; max-width: 41ch; letter-spacing: -.026em; text-wrap: balance }
.serif .action h2 {font-style: italic}
.page > .art { position: relative; flex: 1; min-height: 11cqw; margin-inline: calc(-1 * var(--margin)) }
.art svg { width:100%; height:100%; position:absolute; inset:0; }
ul, ol { list-style: none; border-bottom: .115cqw solid currentColor }
li {
  display: flex; align-items: center; gap: 3.1cqw; padding-block: 1.9cqw;
  border-top: .115cqw solid currentColor; font-size: 3.28cqw;
  line-height: 1.18; letter-spacing: -.022em;
}
li span { flex: 1; min-width: 0; text-wrap: pretty }
li b { font-size: 2.2cqw; font-weight: 400; font-variant-numeric: tabular-nums }
li svg { width: 10cqw; height: 10cqw; flex: none }
li > i { display: block; width: 1.45cqw; height: 1.45cqw; background: currentColor; border-radius: 50% }
.proof li > i { background: var(--accent) }
.page > ol { flex: 1; display: flex; flex-direction: column }
ol li { flex: 1; font-size: 3.55cqw; gap: 4cqw; padding-block: 1.45cqw }
.process ol {margin-block: 1cqw 2cqw}
.cover p, .proof p { max-width: 37ch }
.cover .page { padding-bottom: 2.8cqw }
.action .page { gap: 5.6cqw }
.compact .page { gap: 2.7cqw; padding-block: 4cqw }
.compact header { margin-bottom: 1.8cqw }
.compact p { font-size: 3.36cqw; line-height: 1.25; max-width: none }
.compact li { font-size: 3.12cqw; padding-block: 1.3cqw }
.compact li svg { width: 8cqw; height: 8cqw }
.compact .art { min-height: 7cqw }
.dense .page { padding-block: 3.8cqw; gap: 1.9cqw }
.dense p { font-size: 3.1cqw; line-height: 1.24 }
.dense .brand { font-size: 2.8cqw }
.dense li { font-size: 3.0cqw; line-height: 1.17; padding-block: 1.15cqw }
.dense li svg { width: 6.2cqw; height: 6.2cqw }
.dense header { padding-bottom: 1.3cqw; margin-bottom: .65cqw }
.dense .art { min-height: 5cqw }

.logo { display: flex; height: 6.6cqw; max-width: 32cqw; align-items: center }
.logo img {
  display: block; max-width: 100%; height: 100%; width: auto;
  object-fit: contain;
}
.page > .photo { position: relative; flex: 1; min-height: 20cqw }
.photo img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: contain }
.cover.with-photo .page { padding-bottom: 6cqw }
.process.with-photo .page { gap: 3cqw }
.process.with-photo ol { flex: none; margin: 0 }
.process.with-photo li { padding-block: 1.8cqw; font-size: 3.3cqw }
.compact.with-photo .page { gap: 2.1cqw }
.compact.with-photo li { padding-block: 1.15cqw; font-size: 3.1cqw }
.compact .photo { min-height: 15cqw }
.dense .logo { height: 4.8cqw }
.dense.with-photo .page { gap: 1.55cqw }
.dense.with-photo li { font-size: 3cqw; padding-block: .8cqw; gap: 2cqw }
.dense .photo { min-height: 12cqw }
.technical header {border-top:.65cqw solid currentColor; padding-top:1.5cqw; margin-bottom:1.5cqw}
.technical .brand {letter-spacing:-.05em;font-weight:800}
.technical .label, .technical .index {font-weight:700;letter-spacing:.015em}
.dense.process.with-photo header {border-top:0;padding-top:0;margin-bottom:0}
.dense.process.with-photo .page {padding-block:3cqw;gap:1.3cqw}
.dense.process.with-photo li {padding-block:.55cqw}
.technical li > i {border-radius:0}
.technical li b {font:700 4cqw/1 var(--label)}
.technical .proof li > i {background:currentColor}
.technical .art {margin-inline:0}
.technical .cover .page {padding-bottom:5cqw}
.poster .page {text-align:center}
.poster .brand, .poster .index {font-weight:800}
.poster header {text-align:start;border:0;margin:0;gap:1cqw;padding-bottom:0}
.poster .label {text-align:center}
.poster h1,.poster h2 {line-height:.98;letter-spacing:-.049em}
.poster p {margin-inline:auto}
.poster .sheet:not(.compact) p {max-width:33ch}
.poster li {text-align:start}
.poster li b {font-weight:800;font-size:4cqw}
.poster .cover .page {padding-bottom:6cqw}
.poster .art {margin-inline:-3cqw}
.poster .sheet:not(.compact) .page > ol {margin-top:3cqw}
.dense.process .page > ol {margin-block:0}
.airy .art {margin-inline:1cqw}
.type .page {padding-bottom:7cqw}
.type header{margin-bottom:auto}
.type .page > p:last-child {margin-bottom:auto}
.type .page > ul {margin-top:auto}
.type .page > ol {flex:0}
.type .page > ol li {padding-block:2.6cqw}
.type .compact .page > ol li {padding-block:1cqw}
/* Duas partes com relações diferentes. O diagrama guia a leitura sem acrescentar fatos. */
.page > .pair {
  display:grid; flex:1; border:0; margin:0; align-content:center;
  text-align:start; min-width:0; gap:0;
}
.pair li {display:flex; flex:none; padding:3.4cqw 0; align-items:center; gap:3cqw; font-size:4cqw; text-wrap:balance}
.pair li span {min-width:0;flex:1}
.pair b {font:var(--weight) 5cqw/1 var(--font); letter-spacing:var(--track)}
.pair.draft li span {height:4cqw;border-top:1cqw solid;border-bottom:1cqw solid;opacity:.24}
.pair.draft li span::after {content:'';display:block;margin-top:5.2cqw;width:58%;border-bottom:1cqw solid}
.mechanism .pair {gap:3cqw}
.mechanism .pair li {width:84%;position:relative;padding-inline:3cqw;border:0;border-inline-start:.8cqw solid var(--accent)}
.mechanism .pair li+li {justify-self:end;border-color:currentColor;font-weight:700}
.mechanism .pair b {font-size:2.7cqw;font-family:var(--label)}
.mechanism .pair li:first-child::after {
  content:'';position:absolute;inset-inline-start:22%;bottom:-2cqw;width:3cqw;height:3cqw;
  border-bottom:.45cqw solid;border-right:.45cqw solid;transform:rotate(45deg)
}
.comparison .pair {grid-template-columns:repeat(2,minmax(0,1fr))}
.comparison .pair li {display:block;border:0;padding-block:2cqw;padding-inline:0 4cqw;font-size:3.8cqw}
.comparison .pair li+li {border-inline-start:.15cqw solid;padding-inline:4cqw 0}
.comparison .pair b {display:block;font-size:9cqw;line-height:1;margin-bottom:3cqw}
.comparison .pair span {display:block;border-top:.17cqw solid;padding-block:2.2cqw}
.comparison .pair.draft span {padding:0;border-top-width:1cqw}
.offers .pair li {padding:4cqw 0;border-top:.16cqw solid}
.offers .pair li:last-child {border-bottom:.16cqw solid}
.offers .pair b {min-width:15cqw;font-size:8cqw;font-variant-numeric:tabular-nums}
.offers .pair li::after {content:'';display:block;border:1cqw solid var(--accent);width:2cqw;height:2cqw;border-radius:50%}
.offers .pair li+li::after {border-radius:0}
.type .pair li::after {display:none}
.with-photo .page > .pair {flex:none}
.compact .page > .pair li, .with-photo .page > .pair li {font-size:3.26cqw; padding-block:1.8cqw}
.compact .pair b, .with-photo .pair b {font-size:3.8cqw}
.compact .pair span, .with-photo .pair span {padding-block:0}
.compact .pair:not(.draft) span, .with-photo .pair:not(.draft) span {border:0}
.dense .page > .pair li {font-size:3cqw;padding-block:1cqw}
.dense .page > .pair b {font-size:3cqw;margin-bottom:1cqw;min-width:0}
.dense .page > .pair li::after {display:none}
.dense .page > .pair li {width:100%}
/* As páginas de leitura usam o espaço antes ocupado pela figura. */
:is(.register,.statement,.spotlight) header{margin-bottom:auto}
:is(.register,.statement,.spotlight) .page>:last-child{margin-bottom:auto}
:is(.register,.spotlight) .page>ul{margin-block:auto 0}
.register .page>ul li:first-child{border-top:.7cqw solid var(--accent)}
.register:not(.compact) .page>ul li{font-size:4.15cqw;padding-block:3.3cqw}
.register .page>ul i,.statement .page>ul i{display:none}
.register .page>p:last-child{padding-top:3.1cqw;border-top:.65cqw solid var(--accent)}
.statement .page>p{padding-inline-start:3cqw;border-inline-start:1.1cqw solid var(--accent)}
.statement:not(.compact) .page>p:last-child{font-size:4.45cqw}
.statement .page>ul{border:0}
.statement .page>ul li{border-top:0;padding-block:.8cqw}
.statement .page>ul li+li{border-top:.13cqw solid currentColor}
.spotlight :is(h1,h2){font-size:6.3cqw;line-height:1.03}
.value{white-space:nowrap}
.spotlight .value{display:block;font-size:13.5cqw;line-height:1.12;letter-spacing:-.06em;font-variant-numeric:lining-nums}
.spotlight .page>p{padding-top:3cqw;border-top:.65cqw solid var(--accent)}
.spotlight:not(.compact) li{font-size:3.8cqw}
.comparison.stacked:not(.compact) .pair{grid-template-columns:1fr}
.comparison.stacked:not(.compact) .pair li{display:flex;gap:4cqw;border:0;border-top:.16cqw solid;padding:3.2cqw 0}
.comparison.stacked:not(.compact) .pair li:last-child{border-bottom:.16cqw solid}
.comparison.stacked:not(.compact) .pair b{font-size:6cqw;margin:0;min-width:9cqw}
.comparison.stacked .pair:not(.draft) span{border:0;padding:0}
.brand-font .sheet :is(h1,h2) {line-height:1.12;letter-spacing:normal;font-style:normal}
html:is([dir=rtl],:lang(ja),:lang(zh)) .sheet :is(.brand,.label,.index,h1,h2,p,li,b) {
  letter-spacing:normal; font-style:normal; text-transform:none;
}
html:is(:lang(ja),:lang(zh)) .sheet {line-break:strict;word-break:normal}
html:is(:lang(ja),:lang(zh)) .sheet :is(h1,h2) {line-height:1.19}
html:lang(ja) .sheet:not(.compact) :is(h1,h2) {word-break:auto-phrase;font-size:min(var(--size),8.8cqw)}
html:is(:lang(ja),:lang(zh)) .sheet :is(p,li,.brand,.label) {line-height:1.43}
html:is(:lang(ja),:lang(zh)) .sheet p {max-width:100%;text-wrap:pretty}
html:is(:lang(ja),:lang(zh)) .dense :is(p,li) {line-height:1.28}
html:is(:lang(ja),:lang(zh)) .dense .page {padding-block:3cqw;gap:1.3cqw}
html:is(:lang(ja),:lang(zh)) .dense header {padding-block:0 1cqw;margin:0}
html:is(:lang(ja),:lang(zh)) .dense.process li {padding-block:.55cqw}
html[dir=rtl] .sheet :is(h1,h2) {line-height:1.34}
html[dir=rtl] .sheet :is(.brand,.label,.index,p,li,b) {line-height:1.48}
html[dir=rtl] .dense :is(p,li) {line-height:1.35}
html[dir=rtl] .sheet :is(.brand,.label,li span) {unicode-bidi:isolate}
html[dir=rtl] .sheet li b {font-family:var(--body);unicode-bidi:isolate}
@page { size: 800px 1000px; margin: 0 }
@media print {
  html, body, main { width: 800px; margin: 0; background: transparent }
  .sheet + .sheet { margin: 0; break-before: page }
  .sheet { width: 800px; height: 1000px; break-inside: avoid }
}`

function layout(slide:Slide, brand:string, art:Art) {
  const length = weight(slide.title)
  const total = weight(slide.body + slide.points.join('') + brand + slide.label)
  const compact = total > 275 || length > 70 || (length > 53 && total > 225)
  const dense = total > 500 || (length > 105 && total > 360)
  // On dense pages a full-width title at the 76-character limit takes
  // six lines at the Latin size. Keep space for the body and up to three steps.
  const size = length <= 19 ? 11.3 : length <= 35 ? 9.9 : length <= 47 ? 9.0 : length <= 61 ? 8.2 :
    dense && length>125 && eastAsian.test(slide.title) ? 5.35 : 7.3
  return {compact, dense, size: size * (dense ? .76 : compact ? .91 : 1) * (art.font === 'serif' ? 1 : .96)}
}

function renderSlide(slide:Slide, index:number, deck:Deck, art:Art, media:RenderMedia,locale:ReturnType<typeof documentLocale>,visual:Visual) {
  const {kind, label, title, body, points} = slide
  const {number,comparison}=locale
  if (!components.includes(kind)) throw new Error('Modelo de página desconhecido.')
  const {size,compact,dense} = layout(slide, deck.brand, art)
  const tag = index === 0 ? 'h1' : 'h2'
  const photo = allowsPhotos(art) ? media.photos?.[String(index+1)] : undefined
  const brand = media.logo
    ? `<span class="logo"><img src="${media.logo}" alt="${escape(deck.brand)}"></span>`
    : `<span class="brand" dir="auto">${escape(deck.brand)}</span>`
  const header = `<header>
    ${brand}
    <span class="label">${escape(label)}</span>
    <span class="index">${number(index+1)} / ${number(deck.pages.length)}</span>
  </header>`
  const {treatment,drawing}=visual
  const highlighted=treatment==='spotlight'||(kind==='comparison'&&!compact&&!media.font&&weight(title)<=48)
  const headline=highlighted?headlineValue(title):undefined
  const heading = `<${tag} id="title-${index}">${headline??escape(title)}</${tag}>`
  const copy = body ? `<p>${escape(body)}</p>` : ''
  const illustration = art.images==='type'?'':photo
    ? `<figure class="photo"><img src="${photo.src}" alt="${escape(photo.alt)}"></figure>`
    : drawing&&drawing!=='stages'?`<div class="art" aria-hidden="true">${figure(kind,art,drawing)}</div>`:''
  const items = points.length ? '<ul>' + points.map(point =>
    `<li><i aria-hidden="true"></i><span>${escape(point)}</span></li>`).join('') + '</ul>' : ''
  const rows = '<ol>' + points.map((point,i) =>
    `<li><b>${number(i+1)}</b><span>${escape(point)}</span>${drawing==='stages'&&i<3?mini(i,art.motif):''}</li>`).join('') + '</ol>'

  const pair=()=>{
    const tag=kind==='mechanism'?'ol':'ul'
    const draft=!points.length
    const entries=(draft?['','']:points).map((text,i)=>
      `<li><b aria-hidden="true">${kind==='comparison'?comparison[i]:number(i+1)}</b><span>${escape(text)}</span></li>`
    ).join('')
    return `<${tag} class="pair${draft?' draft':''}"${draft?' aria-hidden="true"':''}>${entries}</${tag}>`
  }
  const content = paired(kind) ? heading + (kind==='mechanism'?'':copy) + (photo?illustration:'') + pair() + (kind==='mechanism'?copy:'')
    : kind === 'process' && points.length ? heading + (photo ? illustration : '') + rows + copy
    : art.style==='poster' && (kind==='cover'||kind==='action') ? illustration + heading + copy + items
    : kind === 'cover' && styleOf(art)==='editorial' ? heading + copy + items + illustration
    : kind === 'proof' ? heading + copy + illustration + items
    : heading + illustration + copy + items
  const scale=media.font ? 0.9 : art.images==='type'&&!compact?1.2:art.style==='poster'&&!compact?1.1:1
  return `<article class="sheet ${kind}${photo ? ' with-photo' : ''}${compact ? ' compact' : ''}${dense ? ' dense' : ''}${treatment?' '+treatment:''}" aria-labelledby="title-${index}"
    data-kind="${kind}" data-page="${index+1}" style="--size:${(size*scale).toFixed(2)}cqw">
    <div class="page">${header}${content}</div></article>`
}

// The built-in illustrations follow the original page when the author moves it.
// A replacement belongs to the current page number and always takes priority.
export function layoutMedia(media:RenderMedia, deck:Deck, art:Art, index?:number, exporting=false):RenderMedia {
  if(media.casa!==true&&media.chave!==true)return media
  if(media.casa===true&&media.chave===true)throw Error('Escolha apenas uma das duas apresentações de exemplo.')
  const house=media.casa===true
  const {faces,pictures}=house?casaLayout:chaveLayout
  const assets=house?media.casaAssets:media.chaveAssets
  const order=house?media.casaOrder:media.chaveOrder
  const withPhotos=allowsPhotos(art)
  const photos:NonNullable<RenderMedia['photos']>=withPhotos?{...media.photos}:{}
  const active=art.images!=='diagram'&&(house?styleOf(art)==='editorial'&&art.font==='serif':styleOf(art)==='poster'&&art.font==='sans')
  for(const name of faces){
    const src=assets?.[name]
    if(src===undefined&&(!exporting||!active))continue
    if(typeof src!=='string'||src.length>3000000||!/^data:font\/ttf;base64,AAE[A-Za-z0-9+/]+={0,2}$/.test(src))
      throw Error('Não foi possível carregar a tipografia do exemplo.')
  }
  deck.pages.forEach((page,i)=>{
    const n=order?.[i]??i+1
    if(!Number.isSafeInteger(n)||n<1)throw Error('Confira a ordem das páginas do exemplo.')
    if(!withPhotos||index!==undefined&&index!==i||photos[i+1])return
    const name=pictures[n]
    if(!name)return
    const src=assets?.[name]
    if(src===undefined&&!exporting)return
    if(typeof src!=='string'||src.length>7340032||!/^data:image\/jpeg;base64,\/9j\/[A-Za-z0-9+/]+={0,2}$/.test(src))
      throw Error('Não foi possível carregar a imagem do exemplo na página '+(i+1)+'.')
    photos[i+1]={src,alt:page.label}
  })
  return {...media,photos}
}

// O relatório autoriza endereços literais. Nunca transforme um prefixo, um
// atributo (incluindo o alt da foto) ou o restante da frase em área clicável.
function linkText(pages:string,links:string[]|undefined) {
  if(!links?.length)return pages
  const allowed=new Set(links.filter(value=>{
    if(typeof value!=='string'||!/^https:\/\/[^/\\\s<>"\p{C}][^\\\s<>"\p{C}]*$/iu.test(value))return false
    try {
      const url=new URL(value)
      return !url.username&&!url.password&&url.protocol==='https:'
    }catch{return false}
  }))
  if(!allowed.size)return pages
  const entities:Record<string,string>={'&amp;':'&','&lt;':'<','&gt;':'>','&quot;':'"','&#39;':"'"}
  const strip=(s:string)=>s.replace(/[.!?,;:，。！？、；»'’]+$/u,'').replace(/\]+$/u,'')
  return pages
    // Na agenda da pousada o primeiro dois-pontos destaca a hora.
    .replace(/(<li><b>)([^<>]*https?:)<\/b><span>(\/\/[^<>]*<\/span>)/giu,'<li><span>$2$3')
    .replace(/>([^<>]+)(?=<)/gu,(match,chunk:string)=>{
      if(!/https:\/\//iu.test(chunk))return match
      return '>'+chunk.replace(/\bhttps:\/\/[^\s<>"“”]+/giu,raw=>{
        const text=raw.replace(/&(?:amp|lt|gt|quot|#39);/gu,e=>entities[e])
        let url=strip(text)
        while(url.endsWith(')')&&url.split(')').length>url.split('(').length)url=strip(url.slice(0,-1))
        if(!allowed.has(url))return raw
        const value=escape(url)
        return `<a href="${value}" rel="noopener noreferrer" target="_blank">${value}</a>${escape(text.slice(url.length))}`
      })
    })
}

// srcdoc e HTML impresso compartilham a marcação. No servidor, o compositor confere também os bytes.
export function renderMatrix(deck:Deck, art:Art, lang:string, media:RenderMedia={}, index?:number) {
  media=layoutMedia(media,deck,art,index)
  const raster=/^data:image\/(?:webp|jpeg|png);base64,[A-Za-z0-9+/]+={0,2}$/
  const isRaster=(src:string)=>typeof src==='string'&&src.length<=7340032&&raster.test(src)
  if(media.logo!==undefined&&!isRaster(media.logo)||Object.values(media.photos??{}).some(x=>!isRaster(x.src)))
    throw Error('Use apenas imagens locais autorizadas.')
  if(media.font!==undefined&&(typeof media.font!=='string'||media.font.length>3000000||!/^data:font\/woff2;base64,[A-Za-z0-9+/]+={0,2}$/.test(media.font)))
    throw Error('Use uma fonte WOFF2 local autorizada.')
  const locale=documentLocale(lang)
  const {palette,typography,composition}=designTokens(art,media,locale.lang)
  const {style,margin,gap}=composition
  const font=media.font?`@font-face {font-family:"LocalHeading";src:url("${media.font}") format("woff2")}`:''
  const vars = `:root {
    --disc:${palette.closePaper===palette.accent?palette.paper:palette.accent};
    --paper:${palette.paper}; --ink:${palette.ink}; --accent:${palette.accent};
    --problem-ink:${palette.problemInk}; --problem-paper:${palette.problemPaper};
    --close-ink:${palette.closeInk}; --close-paper:${palette.closePaper};
    --font:${typography.heading}; --label:${typography.label}; --body:${typography.body};
    --weight:${typography.weight}; --track:${typography.tracking}em;
    --margin:${margin}cqw; --gap:${gap}cqw;
  }`
  const bodyClass=[style, art.font==='serif'?'serif':'sans',art.spacing==='airy'?'airy':'',
    art.images==='type'?'type':'',media.font?'brand-font':''].filter(Boolean).join(' ')
  const preview=index!==undefined
  const layout=art.images==='diagram'?undefined:media.casa===true&&style==='editorial'?renderCasa:
    media.chave===true&&style==='poster'?renderChave:undefined
  if(deck.pages.some(p=>!components.includes(p.kind)))throw Error('Modelo de página desconhecido.')
  const plan=illustrationPlan(deck,art,media)
  const spread=media.format==='horizontal'?
    renderMeeting(deck,{...art,style:styleOf(art)},media,index,{weight,escape,mini,number:locale.number,comparison:locale.comparison,
      visual:i=>{
        const {treatment,drawing}=plan[i]
        const {kind,title}=deck.pages[i]
        return {treatment,stages:drawing==='stages',heading:treatment==='spotlight'?headlineValue(title):undefined,
          svg:drawing&&drawing!=='stages'?figure(kind,art,drawing):''}
      }}):
    layout?.(deck,art,media,index,weight,escape)
  const pages=spread?.pages??deck.pages.map((slide,i)=>preview&&i!==index?'':renderSlide(slide,i,deck,art,media,locale,plan[i])).join('\n')
  const linkCSS=media.links?.length?'a{color:inherit;text-decoration:underline;text-underline-offset:.12em;text-transform:none;direction:ltr;unicode-bidi:isolate;overflow-wrap:anywhere}':''
  return `<!doctype html>
<html lang="${escape(locale.lang)}" dir="${locale.rtl?'rtl':'ltr'}">
<head><meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src data:; font-src data:; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${escape(deck.brand)} · ${escape(deck.pages[index??0]!.title)}</title>
<style>${font}${vars}${spread?.css??css}${linkCSS}${preview?'html,body{overflow:hidden;background:transparent}main{max-width:none}':''}</style></head>
<body class="${spread?.classes??bodyClass}"><main>
${linkText(pages,media.links)}
</main></body></html>`
}

function sampleContent(study:Study,art:Art,brand:string,language:string,example?:Deck,narrative?:StoryPage[]):Deck {
  const entries=narrative??study.story
  // A cover thumbnail may have only one row. It has no other page to compare
  // for risk. A finished example already specifies every layout.
  const plan=entries.length>2&&entries.some((_,i)=>i>0&&!example?.pages[i])?pagePlan(study,art,undefined,narrative):undefined
  const locale=documentLocale(language)
  const pages=entries.map((entry,i)=>{
    const template=example?.pages[i]
    const kind=template?.kind??plan?.pages[i].kind??(i===0?'cover':'action')
    // O objetivo, as notas, a transição e as citações ficam no estudo. Nenhuma inferência vira texto de oferta.
    const body=entry.argument||template?.body||''
    return {kind,label:template?.label??locale.caption?.[kind]??'',title:entry.title,
      body:!template&&body===entry.title?'':body,points:template?.points??[]}
  })
  return {brand,pages,critique:'',changes:''}
}

export function sampleAt(study:Study,art:Art,brand:string,language:string,media:RenderMedia={},example?:Deck,narrative?:StoryPage[],index=0) {
  const deck=sampleContent(study,art,brand,language,example,narrative)
  const visuals=(narrative??study.story).map(row=>row.visual??'auto')
  return renderMatrix(deck,art,language,{...media,visuals},index)
}

export function samples(study:Study,art:Art,brand:string,language:string,media:RenderMedia={},example?:Deck,narrative?:StoryPage[]) {
  const deck=sampleContent(study,art,brand,language,example,narrative)
  const visuals=(narrative??study.story).map(row=>row.visual??'auto')
  return deck.pages.map((_,i)=>renderMatrix(deck,art,language,{...media,visuals},i))
}

// Executar após o carregamento da amostra e de suas fontes. Não lê o documento do estúdio.
export function measureSample(doc:Document=document):{overflow:boolean,lines:number} {
  const sheet=doc.querySelector<HTMLElement>('.sheet')
  const view=doc.defaultView
  if(!sheet||!view||!sheet.clientWidth)return {overflow:false,lines:0}
  const bounds=sheet.getBoundingClientRect()
  const overflow=sheet.scrollHeight>sheet.clientHeight+1||sheet.scrollWidth>sheet.clientWidth+1||
    Array.from(sheet.querySelectorAll('header,h1,h2,p,li,.art,.photo,img,.caption,.name')).some(node=>{
      const r=node.getBoundingClientRect()
      return r.top<bounds.top-1||r.bottom>bounds.bottom+1||r.left<bounds.left-1||r.right>bounds.right+1
    })
  const lines=Array.from(sheet.querySelectorAll('h1,h2,p,li span:not(.divider)')).reduce((count,node)=>{
    if(!node.textContent?.trim())return count
    const leading=parseFloat(view.getComputedStyle(node).lineHeight)
    if(!(leading>0))return count
    return count+Math.round(node.getBoundingClientRect().height/leading)
  },0)
  return {overflow,lines}
}

// Cenários originais para validação. Os textos não são instruções para a IA.
export const identities: {name:string,art:Art,deck:Deck}[] = [
  {
    name:'Terra Fina',
    art:{
      style:'editorial',font:'serif',motif:'ceramic',spacing:'airy',images:'diagram',
      colors:['#F6F0DE','#293E31','#AD492C'],
      concept:'Caderno de bancada. O desenho em corte ajuda a comparar o perfil das peças.',
      rules:'Use papel de algodão, tinta verde e argila. Deixe espaço à volta da louça. As cores são ilustrativas.'
    },
    deck:{brand:'Terra Fina',pages:[
      {kind:'cover',label:'Cerâmica de mesa',title:'Uma tigela para o caldo da casa.',body:'A forma da borda muda o jeito de servir. Experimente uma peça antes de escolher a louça do restaurante.',points:[]},
      {kind:'problem',label:'A escolha',title:'Como o prato chega à mesa?',body:'O diâmetro é só uma medida. Veja quanto espaço sobra para o acompanhamento e como a borda se apoia na mão.',points:[]},
      {kind:'proof',label:'Prova de bancada',title:'Leve a receita à oficina.',body:'Compare a mesma porção em dois formatos de tigela. A amostra fica na oficina para orientar a escolha do lote.',points:['Borda e espaço para servir','Esmalte sob a luz do salão']},
      {kind:'action',label:'Agendamento',title:'Que receita vamos provar?',body:'Responda com o nome do prato e um horário para a visita. Confirmamos a disponibilidade por mensagem.',points:[]}
    ],critique:'A ilustração não demonstra capacidade.',changes:'A prova de porção acontece na visita.'}
  },
  {
    name:'Dobra WMS',
    art:{
      style:'technical',font:'sans',motif:'geometry',spacing:'normal',images:'diagram',
      colors:['#112657','#F5FBFF','#58EBC2'],
      concept:'Desenho de montagem. As camadas separam as etapas de uma operação de estoque.',
      rules:'Alinhe títulos à esquerda. Use uma trama técnica e índices monoespaçados. Não simule medições de desempenho.'
    },
    deck:{brand:'Dobra WMS',pages:[
      {kind:'cover',label:'Piloto de armazém',title:'Um corredor para testar o inventário.',body:'Avalie o registro de divergências em uma seção do depósito antes de conectar o sistema à operação.',points:[]},
      {kind:'process',label:'Operação assistida',title:'Acompanhe um item do início ao fim.',body:'A equipe de operação participa da conferência.',points:['Escolha um endereço no depósito.','Simule a contagem com um item fictício.','Compare o registro com a contagem inicial.']},
      {kind:'proof',label:'Critérios de aceite',title:'Quem revisa a diferença?',body:'A supervisão abre o registro da contagem e confere as duas quantidades. A integração ao ERP fica fora deste piloto.',points:['Item e endereço utilizados','Quantidade inicial e valor contado']},
      {kind:'action',label:'Sessão técnica',title:'Escolha um corredor.',body:'Envie o tipo de produto e o turno disponível. Com esses dados, propomos um roteiro de teste.',points:[]}
    ],critique:'A simulação não mede ganho de produtividade.',changes:'Os critérios de aceite delimitam o piloto.'}
  },
  {
    name:'Flor de Rua',
    art:{
      style:'poster',font:'sans',motif:'geometry',spacing:'normal',images:'diagram',
      colors:['#FFD3DB','#271650','#DA3348'],
      concept:'Cartaz de oficina. As flores de recorte antecipam o gesto de montar um arranjo.',
      rules:'Combine formas botânicas de duas cores, tipos em negrito e chamadas curtas centralizadas.'
    },
    deck:{brand:'Flor de Rua',pages:[
      {kind:'cover',label:'Oficina de flores',title:'Uma tarde em flor.',body:'Monte um buquê com a sua equipe. A gente leva as flores e ensina a combinar formas, cores e alturas.',points:[]},
      {kind:'problem',label:'Ponto de partida',title:'Nunca montou um buquê?',body:'Comece com uma flor e uma folha. Teste as alturas com a ajuda de uma florista antes de amarrar.',points:[]},
      {kind:'proof',label:'Na sua empresa',title:'O que chega com a gente?',body:'Levamos as flores da estação, as ferramentas e a fita. Cada pessoa leva para casa o arranjo que montou.',points:['A equipe reserva uma mesa.','As espécies variam conforme a estação.']},
      {kind:'action',label:'Vamos combinar?',title:'Quantas pessoas vêm?',body:'Responda com o tamanho do grupo e o bairro da empresa. A gente confirma as datas e o valor da oficina.',points:[]}
    ],critique:'O desenho não promete uma espécie específica.',changes:'Sazonalidade explicada na oferta.'}
  }
]

