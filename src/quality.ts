import type {Deck,Project} from './types.ts'
import {protectOutput,selected} from './evidence.ts'
import {download,publicUrl,WebIssue,type WebTransport} from './web-http.ts'

type Severity='critical'|'important'|'tip'
const rule=(severity:Severity,reason:string,impact:string,fix:string,verify:string)=>({severity,reason,impact,fix,verify})
export const qualityRules={
  private:rule('critical','Há conteúdo de uso restrito.','A entrega pode expor informações privadas.','Retire o trecho e confira as permissões.','Compare a página com as fontes liberadas.'),
  'invalid-link':rule('critical','O endereço é inválido ou restrito.','O leitor pode não chegar ao destino.','Use um endereço HTTPS público, sem credenciais.','Confirme o endereço com o responsável.'),
  contact:rule('critical','O contato diverge da referência autorizada.','A resposta pode chegar à pessoa errada.','Corrija o endereço ou o telefone.','Compare cada caractere com o contato confirmado.'),
  'unverified-contact':rule('important','O contato não consta nas fontes.','A mensagem pode não chegar.','Confirme o destino com o responsável.','Confira o contato antes de liberar.'),
  'unsupported-claim':rule('critical','A promessa não tem respaldo nas fontes liberadas.','O comprador pode contar com um resultado incerto.','Retire a afirmação ou apresente a fonte autorizada.','Confira o valor, a unidade e o que foi medido.'),
  scope:rule('critical','A página altera uma condição da oferta.','A promessa ultrapassa o que a fonte permite.','Recupere o prazo, a condição e o alcance originais.','Compare a frase completa com a ficha vigente.'),
  'review-scope':rule('important','A condição precisa de confirmação.','O leitor pode entender o valor como garantia.','Inclua o período e os limites aplicáveis.','Confira a ressalva junto da promessa.'),
  'missing-destination':rule('critical','Falta o destino indicado na chamada.','O leitor não consegue concluir a ação.','Inclua o destino ou peça uma resposta direta.','Teste a ação usando apenas a última página.'),
  cta:rule('important','O próximo passo está pouco claro.','O leitor pode não saber como agir.','Diga o que fazer e por qual canal.','Leia o encerramento fora de contexto.'),
  'cta-mismatch':rule('important','A chamada pede outra decisão.','O pedido pode antecipar a compra.','Retome o próximo passo do briefing.','Compare a chamada com a oitava resposta.'),
  vague:rule('important','A abertura não identifica a oferta.','O comprador pode não entender o que recebe.','Nomeie o produto ou serviço e seu uso.','Leia apenas a primeira página.'),
  placeholder:rule('critical','Há uma marca de edição no texto.','A peça revela uma instrução interna.','Substitua o marcador pelo texto aprovado.','Leia a página sem as notas do projeto.'),
  repeated:rule('important','O argumento já aparece em outra página.','A sequência pode parecer repetitiva.','Dê uma função diferente a cada página.','Compare os trechos repetidos em sequência.'),
  'repeated-title':rule('tip','Este título já apareceu.','Pode ser difícil distinguir as páginas.','Destaque a diferença entre os argumentos.','Leia os títulos na ordem.'),
  dense:rule('tip','Há muito texto para uma tela pequena.','A leitura pode exigir ampliação.','Encurte o texto sem retirar as condições.','Confira o PDF no celular.'),
  hypothesis:rule('important','A evidência ainda é uma hipótese.','A conclusão pode parecer comprovada.','Identifique a incerteza ou retire a afirmação.','Revise a hipótese no estudo.'),
}
type Code=keyof typeof qualityRules
export type QualityIssue={severity:Severity,page:number,code:string,excerpt:string,reason:string,impact:string,fix:string,verify:string}
type Sheet=Deck['pages'][number]
type Mark=(page:number,code:Code,excerpt:string)=>void
const norm=(s:string)=>s.normalize('NFKD').replace(/\p{M}/gu,'').toLowerCase()
  .replace(/[۰-۹]/g,c=>String('۰۱۲۳۴۵۶۷۸۹'.indexOf(c))).replace(/\s+/gu,' ').trim()
const words=(s:string)=>norm(s).replace(/[^\p{L}\p{N}]+/gu,' ').trim()
const fields=(s:Sheet)=>[s.label,s.title,s.body,...s.points]
const token=/\b(?:https?:\/{0,2}|https?\/\/|www\.|[a-z][\w+.-]*:\/\/|javascript:|data:)[^\s<>"“”]+/giu
const emails=/[\p{L}\d_.+-]+@[\p{L}\d.-]+/gu
const phones=/(?<![\p{N}])(?:\+?\d{1,3}[\s.-])?(?:\(\d{2,3}\)|\d{2,3})[\s.-]?\d{4,5}[\s.-]?\d{4}(?!\d)/gu
const reserved=/(?:^|\.)example\.(?:net|org|com)$/iu
const sensitive=/(?:\b(?:bearer|password|senha|token|api[-_]?key|secret|authorization|session)\s*[:=]\s*\S+|(?:sk-|xox[baprs]-|gh[pousr]_)[\w-]{16,}|https?:\/\/[^/?#\s]+@)/iu
function credentials(value:string){
  if(sensitive.test(value))return true
  let decoded=value
  try{decoded=decodeURIComponent(value)}catch{/* Uma codificação inválida também não será liberada como URL. */}
  return sensitive.test(decoded)||/[?#&](?:key|token|secret|sig|signature|password|passwd|session|auth|jwt|sso|code|pwd|access[-_]?key|access[-_]?token|credential)=/iu.test(decoded)
}
const strip=(s:string)=>s.replace(/[.!?,;:，。！？、；»'’]+$/u,'').replace(/\]+$/u,'')
export function addresses(text:string){
  return (text.match(token)??[]).map(raw=>{
    let s=strip(raw)
    while(s.endsWith(')')&&s.split(')').length>s.split('(').length)s=strip(s.slice(0,-1))
    return s
  })
}

export function destination(value:string){
  const address=new URL(publicUrl(value))
  if(reserved.test(address.hostname)||credentials(value)||/\s/.test(value))
    throw Error('Confira o destino HTTPS público.')
  return new URL(value).href
}

// Chamado somente pelo fluxo de verificação de uma URL confirmada pelo autor.
// A política da pesquisa fixa o IP público e impede redirecionar para outra origem.
export async function checkLink(url:string,signal?:AbortSignal,transport?:WebTransport):Promise<{url:string,ok:boolean}>{
  destination(url)
  try{
    await download(url,signal??new AbortController().signal,false,transport)
    return {url,ok:true}
  }catch(error){
    signal?.throwIfAborted()
    if(error instanceof WebIssue&&/\(HTTP (404|410)\)/.test(error.message))return {url,ok:false}
    throw Error('A conexão não confirmou o destino. Confira o link antes de liberar.')
  }
}

// Primeira leitura extrativa. Nem o estudo, nem os pareceres de criação,
// nem as referências estão disponíveis para esta função.
function readPages(pages:Sheet[],mark:Mark){
  const first=pages[0],last=pages.at(-1)!
  const titles=new Set<string>(),bodies=new Set<string>()
  const offer=first.title+' · '+first.body
  const action=[last.title,last.body,...last.points].join(' ')
  const vague=/^(?:saiba mais|fale (?:conosco|com a gente)|entre em contato|clique aqui|vamos conversar|vamos la|obrigad[oa]|learn more|contact us|get in touch|click here|thank you|saber mas|contactanos|mas informacion)$/
  if(!words(first.body)||/^(?:a solucao ideal|o futuro comeca aqui|transforme seu negocio|inovacao e qualidade|your perfect solution)$/.test(words(first.body)))mark(1,'vague',first.body)
  if(!words(last.body)||vague.test(words(last.body))&&!last.points.length)mark(pages.length,'cta',last.body)
  if(/\b(?:clique|acesse (?:o |este )?link|use o link|click here|follow the link|haz clic)\b/.test(norm(action))&&!addresses(action).length)
    mark(pages.length,'missing-destination',last.body)
  for(const [i,sheet] of pages.entries()){
    const title=words(sheet.title),body=words(sheet.body)
    if(body.length>=18&&bodies.has(body))mark(i+1,'repeated',sheet.body)
    else if(title&&titles.has(title))mark(i+1,'repeated-title',sheet.title)
    titles.add(title)
    bodies.add(body)
    if(sheet.body.length>160&&sheet.points.join(' ').length>70)mark(i+1,'dense',sheet.body)
    for(const field of fields(sheet)){
      if(/\b(?:lorem ipsum|tbd|xxx+|inserir aqui|placeholder)\b|\{\{.+?\}\}|\[(?:link|inserir|adicione|telefone|email|nome|contato|preço)[^\]]*\]/iu.test(field)||/\bTODO:/.test(field))
        mark(i+1,'placeholder',field)
    }
  }
  return {offer,action,doubt:pages.slice(1,-1).find(x=>/[?？؟]$/.test(x.title))?.title??''}
}

const metric=/(?:r\$|us\$|brl|[$€£])\s*\d+(?:[.,]\d+)*|\d+(?:[.,]\d+)*\s*(?:%|٪|por cento\b|percent\b|milhoes\b|milhao\b|mil\b|reais\b|dias?\b|horas?\b|mes(?:es)?\b|anos?\b|clientes?\b|empresas?\b|pessoas?\b|vezes\b|days?\b|hours?\b|years?\b|customers?\b|x\b)/giu
const absolute=/\b(?:garantimos|garantid[ao]s?|garante|sem risco|risco zero|melhor do mercado|lider (?:absoluto|mundial|do mercado)|numero um|dobra(?:mos|r)?|triplica(?:mos|r)?|resultados comprovados|guaranteed|we guarantee|risk.free|garantizado|garantizamos)\b/u
const caveat=/\b(?:ate|up to|hasta|estimativa|estimad[oa]|em media|pode|podem|previsao|sujeit[oa]|a partir de|sob consulta)\b/u
const upperBound=/\b(?:ate|up to|hasta|maximo de)\s*(?:r\$ *)?\d/u
const shipment=/\b(?:entreg(?:a|ue|amos|ar|ues)|chega(?:ra)?|deliver(?:y|ed)?|llega)\b/u
const answer=/\b(?:respost\w*|respond\w*|retorn\w*|reply|respuesta)\b/u
const duration=/\b(?:um|uma|dois|duas|tres|quatro|cinco|seis|sete|oito|nove|dez|one|two|dos|\d+)\s+(?:dias?|horas?|days?|hours?)\b/u
const spelled:Record<string,string>={um:'1',uma:'1',one:'1',dois:'2',duas:'2',dos:'2',two:'2',tres:'3',
  quatro:'4',cinco:'5',seis:'6',sete:'7',oito:'8',nove:'9',dez:'10'}
function period(line:string){
  const match=line.match(duration)?.[0]
  if(!match)return ''
  const [n,unit]=match.split(' ')
  return (spelled[n]??n)+(unit[0]==='d'?'d':'h')
}
const extra=/\b(?:pecas?|frete|instalacao|almoco|jantar|transporte|impostos?|materiais|hospedagem|seguro|parts|shipping|delivery fee|piezas|repuestos)\b/gu
const separate=/\b(?:a parte|separadamente|avulso|cobranca adicional|custo extra|nao (?:inclu\w+|estao inclus\w*)|cost extra|separate charge|aparte)\b/u
const included=/\b(?:inclu\w+|inclus\w+|gratis|gratuit[ao]s?|sem custo|incluid[ao]s?|included|free of charge)\b/u
const clauses=(s:string)=>s.split(/(?:[.!?;。！？]+(?=\s|$)|\n+)/u).map(norm)
const compareNumber=(s:string)=>norm(s).replace(/por cento|percent|٪/gu,'%').replace(/\s+/g,'')
const available=(p:Project)=>[
  ...p.brief.answers,...p.brief.sources.filter(s=>s.publish).map(s=>s.text),
  ...selected(p.research).filter(s=>s.publish).map(s=>s.excerpt)
]

function proof(texts:string[]){
  const evidence=texts.flatMap(clauses)
  const values=new Map<string,string[]>()
  for(const phrase of evidence)for(const number of phrase.match(metric)??[]){
    const key=compareNumber(number)
    if(!values.has(key))values.set(key,[])
    values.get(key)!.push(phrase)
  }
  const times=evidence.filter(s=>duration.test(s))
  const extras=new Set(evidence.filter(s=>separate.test(s)).flatMap(s=>s.match(extra)??[]))
  return (page:number,text:string,mark:Mark,context:string)=>{
    for(const line of clauses(text)){
      if(!line||evidence.includes(line))continue
      if(absolute.test(line)&&!/\b(?:nao|sem garantia|not guaranteed|no guarantee)\b/.test(line)&&
        !evidence.some(x=>x.includes(line)&&!/\b(?:nao|not)\b/.test(x)))
        mark(page,'unsupported-claim',text)
      if(included.test(line)&&!separate.test(line)&&(line.match(extra)??[]).some(x=>extras.has(x)))
        mark(page,'scope',text)
      const time=period(line)
      if(time&&(shipment.test(line)||answer.test(line))&&!/\bnao\b/.test(line)){
        const matches=times.filter(s=>period(s)===time)
        if(!matches.length)mark(page,'unsupported-claim',text)
        else if(shipment.test(line)&&matches.some(s=>answer.test(s))&&!matches.some(s=>shipment.test(s)&&!/\bnao\b/.test(s)))
          mark(page,'scope',text)
      }
      for(const number of line.match(metric)??[]){
        if(period(number)&&times.some(s=>period(s)===period(number)))continue
        const sources=values.get(compareNumber(number))
        if(!sources?.length)mark(page,'unsupported-claim',text)
        else if(sources.every(x=>upperBound.test(x))&&!upperBound.test(context))
          mark(page,'scope',text)
        else if(sources.every(x=>caveat.test(x))&&!caveat.test(context)&&!sources.some(x=>x.includes(line)))
          mark(page,'review-scope',text)
      }
    }
  }
}

export function quality(p:Project){
  if(!p.deck?.pages.length)throw Error('Abra a apresentação para conferir a qualidade.')
  const {pages,brand}=p.deck
  const issues:QualityIssue[]=[],links=new Set<string>()
  const unique=new Set<string>()
  const mark:Mark=(page,code,excerpt)=>{
    const key=page+'/'+code
    if(unique.has(key))return
    unique.add(key)
    issues.push({page,code,excerpt,...qualityRules[code]})
  }
  const reading=readPages(pages,mark)
  const texts=available(p),check=proof(texts)
  const privatePages=new Set<number>()
  const sources=texts.join('\n')
  const emailSet=new Set((sources.match(emails)??[]).map(s=>strip(s).toLowerCase()))
  const digits=(s:string)=>s.replace(/\D/g,'')
  const phoneSet=new Set((sources.match(phones)??[]).map(digits))
  const publicUrls=new Set<string>()
  for(const url of addresses(sources)){try{publicUrls.add(destination(url))}catch{/* referência inválida */}}
  const guides=(p.media?.assets??[]).filter(x=>x.role==='identity'&&x.text).map(x=>({
    name:x.name,text:x.text!.replace(/#[\da-f]{6}\b/gi,''),share:false,publish:false
  }))
  const guard=guides.length?{...p,brief:{...p.brief,sources:[...p.brief.sources,...guides]}}:p
  for(const [i,sheet] of pages.entries()){
    const page=i+1
    const parts=[...(i===0?[brand]:[]),...fields(sheet)]
    const text=parts.join('\n')
    try{
      if(credentials(text))throw Error()
      protectOutput(guard,text,true)
    }catch{
      privatePages.add(page)
      mark(page,'private','')
      continue
    }
    for(const field of parts){
      for(const url of addresses(field)){
        try{
          const target=destination(url)
          links.add(url)
          if(!publicUrls.has(target))mark(page,publicUrls.size?'contact':'unverified-contact',url)
        }catch{mark(page,'invalid-link','')}
      }
      const plain=field.replace(token,'')
      for(const match of plain.match(emails)??[]){
        const email=strip(match).toLowerCase()
        const domain=email.split('@')[1]
        if(!/^[^\s@]+@[^\s@]+\.[\p{L}]{2,}$/u.test(email)||reserved.test(domain)||/\.(?:invalid|test|example|localhost)$/.test(domain))
          mark(page,'contact',email)
        else if(!emailSet.has(email))mark(page,emailSet.size?'contact':'unverified-contact',email)
      }
      for(const number of plain.match(phones)??[])if(!phoneSet.has(digits(number)))
        mark(page,phoneSet.size?'contact':'unverified-contact',number)
      check(page,plain.replace(phones,''),mark,norm(text))
    }
    for(const finding of p.study?.analysis?.findings??[]){
      if(finding.kind==='hypothesis'&&finding.pages.includes(page)&&words(finding.claim).length>=12&&words(text).includes(words(finding.claim)))
        mark(page,'hypothesis',finding.claim)
    }
  }
  const request=norm(p.brief.answers[7]??'')
  if(request&&/\b(?:pague|compre|assine|pagar agora|buy now|pay now)\b/.test(norm(reading.action))&&!/\b(?:pag\w*|compr\w*|assin\w*|buy|pay)\b/.test(request))
    mark(pages.length,'cta-mismatch',pages.at(-1)!.body)
  if(privatePages.size){
    for(const issue of issues)if(privatePages.has(issue.page))issue.excerpt=''
    if(privatePages.has(1))reading.offer=''
    if(privatePages.has(pages.length))reading.action=''
    reading.doubt=''
  }
  return {reading,issues,links:[...links]}
}
