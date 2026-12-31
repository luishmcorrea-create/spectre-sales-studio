import type {Study,TaskInput} from './types.js'

type DepthPlan={recommended:number,rich:boolean}
const variants=/\b(planos|pacotes|modalidades|ofertas|produtos|modulos|tiers|packages|plans|options|planes|opciones|paquetes|angebote|forfaits|formules|pacchetti|pakketten|pakiety|paketler|pilihan|balicky)\b|вариант|тарифы|プラン|套餐|选项|گزینه/u

// O volume só conta quando acrescenta informação. Preços, números de linha,
// palavras repetidas e cópias de um anexo não criam novas razões de compra.
function coverage(input:TaskInput){
  const known=new Set<string>()
  let choices=false, units=0, listed=0
  const read=(text:string,offer=false)=>{
    const clean=text.toLowerCase().normalize('NFKD').replace(/\p{M}/gu,'')
      .replace(/https?:\/\/\S+/gu,' ')
    let volume=0
    for(const line of clean.split(/[\r\n;.!?。！？；•]+/u)){
      // Ideogramas também contam em textos sem espaços entre palavras.
      const words=new Set(line.match(/[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]|\p{L}{3,}/gu)??[])
      const fresh=[...words].filter(w=>!known.has(w))
      if(words.size<3||fresh.length<2)continue
      for(const word of fresh)known.add(word)
      volume+=Math.min(16,fresh.length)
      units++
      if(offer&&variants.test(line))choices=true
      if(/^\s*[-*] +/.test(line))listed++
    }
    return volume
  }
  const answers=input.brief.answers.map((text,i)=>read(text,i===1))
  const answered=answers.filter(n=>n>=3).length
  const response=answers.reduce((a,b)=>a+b,0)
  const answerUnits=units
  let material=0, sources=0
  function include(text:string,offer:boolean){
    const added=read(text,offer)
    material+=added
    if(added>=12)sources++
  }
  // Uma fonte de orientação interna pode definir a arte, mas não fornece
  // argumentos publicáveis. Metadados e buscas pendentes também ficam fora.
  for(const s of input.brief.sources)if(s.share===true&&s.publish===true)include(s.text,true)
  if(input.research?.mode==='ready')for(const s of input.research.sources)
    if(s.selected===true&&s.publish===true&&s.kind!=='metadata')include(s.excerpt,false)
  return {answered,response,material,sources,units,listed,choices,offer:answers[1]>=3,details:units-answerUnits}
}

export function depthPlan(input:TaskInput):DepthPlan {
  const {answered,response,material,sources,units,listed,choices,offer,details}=coverage(input)
  const volume=response+material
  // O material suplementar precisa de contexto sobre a venda. Um documento
  // extenso sozinho não obriga a montar uma apresentação longa.
  const context=(offer||material>=40)&&(answered>=5||(answered>=2&&sources>=2&&material>=160)
    ||(answered>=1&&sources>=1&&details>=12&&material>=225)||response>=225)
  const rich=context&&units>=10&&(
    response>=175 || volume>=225 || (volume>=140&&(choices||sources>=2)) ||
    (answered>=7&&details>=8&&(response>=120||listed>=8))
  )
  // A quantidade de aspectos comprovados aumenta o espaço sugerido. Vários
  // detalhes podem sustentar a mesma decisão, daí o crescimento sublinear.
  const recommended=rich
    ? 3+Math.round(Math.sqrt(units/2+volume/18)+Math.sqrt(Math.max(0,sources-1)))+Number(choices)
    : 3+Number(answered>=3)+Number(answered>=6)+Number(context&&volume>=120)+Number(context&&choices)
  return {recommended,rich}
}

// Validar no aceite de um estudo novo. Projetos antigos e cortes posteriores
// feitos pelo autor conservam a sequência aprovada.
export function validateDepth(study:Study,input:TaskInput):void {
  const {recommended,rich}=depthPlan(input)
  if(rich&&study.story.length<=5)
    throw Error(`O estudo resumiu a oferta em ${study.story.length} páginas. Peça uma versão que desenvolva as decisões, as evidências, as objeções e as condições disponíveis. Use ${recommended} páginas como referência, sem repetir argumentos.`)
  if(!rich&&study.story.length<=5)return
  for(const field of ['title','argument'] as const){
    const seen=new Map<string,number>()
    let repeats=0
    for(const page of study.story){
      const key=page[field]?.normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim()
      if(!key)continue
      const count=seen.get(key)??0
      if(count)repeats++
      if(count>=2||repeats>=Math.max(3,Math.ceil(study.story.length/4))){
        const label=field==='title'?'títulos':'argumentos'
        throw Error(`O roteiro repete vários ${label}. Peça uma nova versão em que cada página ajude o comprador a decidir algo diferente, com base nas fontes autorizadas.`)
      }
      seen.set(key,count+1)
    }
  }
}
