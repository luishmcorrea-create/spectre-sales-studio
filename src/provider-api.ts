import type { ApiProvider, Quote } from './types.ts'

export type ExtraApi = Exclude<ApiProvider,'gemini'>

// Shared by the four server-side adapters. Prefixes identify obvious
// mismatches, not whether a key is active or a model is available.
export function keyOwner(key:string):ApiProvider|undefined {
  if(key.startsWith('sk-ant-'))return 'anthropic'
  if(key.startsWith('sk-'))return 'openai'
  if(key.startsWith('xai-'))return 'xai'
  if(/^(AIza|AQ\.)/.test(key))return 'gemini'
}

export function acceptsKey(provider:ApiProvider,key:string){
  if(typeof key!=='string'||!/^[!-~]{8,512}$/.test(key))return false
  const owner=keyOwner(key)
  return !owner||owner===provider
}

// Tarifas públicas padrão por milhão de tokens. Fontes e data em docs/compatibilidade.md.
export const API_MODELS: Record<ExtraApi, string> = Object.freeze({
  openai: 'gpt-5.4-mini',
  anthropic: 'claude-sonnet-5-6',
  xai: 'grok-4.3',
})
const providers = {
  openai: {name:'OpenAI',url:'https://api.openai.com/v1/responses',input:.75,output:4.50},
  anthropic: {name:'Claude',url:'https://api.anthropic.com/v1/messages',input:2,output:10},
  xai: {name:'Grok',url:'https://api.grok.com/v1/responses',input:1.25,output:2.50},
}
function config(id: ExtraApi) {
  if (typeof id !== 'string' || !Object.hasOwn(providers,id)) throw Error('Escolha uma API disponível.')
  return providers[id]
}

export function estimateApi(provider: ExtraApi, prompt: string, schema: object): Quote {
  const rates = config(provider)
  const fields = Object.keys((schema as {properties?:object}).properties || {})
  const probe = fields.length === 1 && fields[0] === 'text'
  // Sonnet 5.6 divide a cota de saída com o raciocínio, inclusive na conexão.
  const maxOutputTokens = probe ? (provider === 'anthropic' ? 1024 : 256) : 8192
  const inputTokens = Math.ceil((Buffer.byteLength(prompt)+Buffer.byteLength(JSON.stringify(schema)))/3)
  const factor = provider === 'xai' && inputTokens >= 200_000 ? 2 : 1
  return {inputTokens,maxOutputTokens,usd:factor*(inputTokens*rates.input+maxOutputTokens*rates.output)/1e6}
}

function payload(id: ExtraApi, prompt: string, schema: object) {
  const model = API_MODELS[id]
  const {maxOutputTokens} = estimateApi(id,prompt,schema)
  if (id === 'anthropic') return {
    model, max_tokens:maxOutputTokens, messages:[{role:'user',content:prompt}],
    output_config:{effort:maxOutputTokens === 1024 ? 'low' : 'medium',format:{type:'json_schema',schema}},
  }
  return {
    model, input:prompt, store:false, max_output_tokens:maxOutputTokens,
    reasoning:{effort:'none'},
    text:{format:{type:'json_schema',name:'prism_sales',schema,...(id === 'openai' && {strict:true})}},
  }
}

function failure(name:string, status:number, text:string): string {
  // Mensagens externas podem incluir cabeçalhos, prompt e diagnósticos. Nunca exibi-las.
  if(name==='Claude'&&/anthropic-workspace-id|workspace_id_required/i.test(text))
    return 'Use uma chave de desenvolvedor do Claude com escopo de um único espaço de trabalho.'
  if (status === 401 || /authentication_error|invalid_api_key/i.test(text))
    return 'Confira a chave da API de '+name+' e conecte novamente.'
  if (/spend_limit_exceeded|usage_limit_exceeded/i.test(text))
    return 'Confira o limite de gastos ou de uso da chave, do projeto e da organização em '+name+'.'
  if (status === 402 || /insufficient_quota|billing_error|insufficient_credits|credit.balance|purchased.{0,100}credits/i.test(text))
    return 'Confira o saldo e o faturamento da conta da API de '+name+'.'
  if (status === 429 || /rate_limit_error|slow_down/i.test(text))
    return 'Limite de uso em '+name+'. Confira a cota e os limites de frequência antes de tentar novamente.'
  if (status === 403) return 'Acesso negado em '+name+'. Confira as permissões da chave e a região.'
  if (status === 404 || /model_not_found/i.test(text)) return 'Confira o acesso ao modelo na conta de '+name+'.'
  if (status === 413 || /context_length_exceeded|request_too_large/i.test(text)) return 'Reduza o volume de texto autorizado.'
  if (status === 408 || status === 504 || /timeout_error/i.test(text)) return 'Sem resposta de '+name+'. Confira a rede e o consumo.'
  if (status === 529 || /overloaded_error/i.test(text)) return 'A API de '+name+' está sobrecarregada. Confira o consumo e tente mais tarde.'
  if (status === 400 || status === 422) return 'Pedido recusado em '+name+'. Confira a chave e o acesso à saída estruturada.'
  return 'Serviço de '+name+' indisponível. Confira o consumo antes de repetir.'
}

export async function readApiText(response: Response,onReceiving?:()=>void): Promise<string> {
  if (!response.body) return ''
  let size = 0
  const chunks: Uint8Array[] = []
  for await (const bytes of response.body) {
    if(!size&&bytes.byteLength&&response.ok)onReceiving?.()
    size += bytes.byteLength
    if (size > 1_000_000) throw Error('Resposta excede o limite.')
    chunks.push(bytes)
  }
  return new TextDecoder('utf-8',{fatal:true}).decode(Buffer.concat(chunks))
}

// The task validator checks the fields. Here the only acceptable root is one
// JSON object, with no credential even if a provider returned Unicode escapes.
export function validApiText(text:string,key:string){
  if(!text||text.length>100_000||text.includes(key))return false
  try{
    const result:unknown=JSON.parse(text)
    return !!result&&typeof result==='object'&&!Array.isArray(result)&&!JSON.stringify(result).includes(key)
  }catch{return false}
}

const malformed = 'A resposta veio em formato inesperado. Confira a solicitação ou continue pelo chat.'
const truncated = 'A resposta ficou incompleta. Confira o limite de saída ou reduza o material.'
const refusal = 'O provedor recusou a tarefa. Confira o conteúdo autorizado e as políticas de uso.'
const interrupted = 'Chamada interrompida. Confira o consumo antes de repetir.'
type Part = {type?:string, text?:string}
type Envelope = {
  type?:string, role?:string, stop_reason?:string, content?:Part[],
  status?:string, error?:unknown, incomplete_details?:{reason?:string},
  output?:{type?:string, status?:string, role?:string, content?:Part[]}[],
}

function unpack(id: ExtraApi, data: string, key: string): string {
  let reply: Envelope
  try { reply = JSON.parse(data) } catch { throw Error(malformed) }
  if (!reply||typeof reply!=='object'||Array.isArray(reply))throw Error(malformed)
  if (reply.error||reply.status==='failed')
    throw Error(failure(config(id).name,0,data)+' Você pode continuar pelo chat.')
  if (reply.status==='cancelled')throw Error(interrupted)
  let content: Part[] | undefined
  if (id === 'anthropic') {
    if (reply.stop_reason === 'refusal') throw Error(refusal)
    if (reply.stop_reason === 'max_tokens' || reply.stop_reason === 'model_context_window_exceeded') throw Error(truncated)
    if (reply.type !== 'message' || reply.role !== 'assistant' || reply.stop_reason !== 'end_turn') throw Error(malformed)
    content = reply.content
  } else {
    if (reply.incomplete_details?.reason === 'content_filter') throw Error(refusal)
    if (reply.status === 'incomplete'||reply.incomplete_details) throw Error(truncated)
    if (reply.status !== 'completed' || !Array.isArray(reply.output)) throw Error(malformed)
    const out = reply.output.filter(item => item?.type !== 'reasoning')
    const message = out[0]
    if (message?.status==='incomplete')throw Error(truncated)
    if (out.length !== 1 || message?.type !== 'message' || message.role !== 'assistant' ||
      (message.status !== undefined && message.status !== 'completed')) throw Error(malformed)
    content = message.content
  }
  if (!Array.isArray(content)) throw Error(malformed)
  let text = ''
  for (const part of content) {
    if (id === 'anthropic' && (part?.type === 'thinking' || part?.type === 'redacted_thinking')) continue
    if (part?.type === 'refusal') throw Error(refusal)
    if (part?.type !== (id === 'anthropic' ? 'text' : 'output_text') || typeof part.text !== 'string') throw Error(malformed)
    text += part.text
  }
  if(!validApiText(text,key))throw Error(malformed)
  return text
}

export async function runApi(provider: ExtraApi, key: string, prompt: string, schema: object, signal?: AbortSignal,onReceiving?:()=>void): Promise<string> {
  const {url,name} = config(provider)
  if (signal?.aborted) throw Error(interrupted)
  if (!acceptsKey(provider,key))
    throw Error('Confira se a chave pertence à API de '+name+'.')
  if (typeof prompt !== 'string' || !prompt.trim() || !schema || typeof schema !== 'object' ||
      Array.isArray(schema) || prompt.includes(key) || JSON.stringify(schema).includes(key))
    throw Error('Confira o pedido e retire qualquer chave do texto.')
  const body = JSON.stringify(payload(provider,prompt,schema))
  if(body.includes(key))throw Error('Confira o pedido e retire qualquer chave do texto.')
  if (Buffer.byteLength(body) > 550_000) throw Error('Reduza o volume de texto antes de chamar a IA.')
  const headers:Record<string,string> = {'content-type':'application/json',authorization:'Bearer '+key}
  // Developer API key scoped to one workspace. No bearer from a browser or CLI.
  if (provider === 'anthropic')headers['anthropic-version'] = '2026-10-21'
  const timeout = AbortSignal.timeout(180_000)
  const until = signal ? AbortSignal.any([signal,timeout]) : timeout
  let response: Response, data: string
  try {
    response = await fetch(url,{method:'POST',headers,body,signal:until,redirect:'error',credentials:'omit'})
    data = await readApiText(response,onReceiving)
  } catch {
    if (signal?.aborted) throw Error(interrupted)
    if (timeout.aborted) throw Error('A API de '+name+' excedeu três minutos. Confira o consumo antes de repetir.')
    throw Error('Não foi possível ler a resposta de '+name+'. Confira a rede e o consumo ou continue pelo chat.')
  }
  if (until.aborted) throw Error(interrupted)
  if (!response.ok) throw Error(failure(name,response.status,data)+' Você pode continuar pelo chat.')
  return unpack(provider,data,key)
}
