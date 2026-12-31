// Conector de texto. A URL é fixa. A chave só viaja no cabeçalho desta chamada.
// https://aistudio.google.com/api-reference/generate-content/generate-content
import {acceptsKey,readApiText,validApiText} from './provider-api.ts'
export const GEMINI_MODEL = 'gemini-3.5-flash-lite'
const endpoint = 'https://generativelanguage.googleapis.com/v1beta/models/' + GEMINI_MODEL + ':generateContent'
const fallback = ' Você pode continuar pelo chat.'
const invalid = 'A resposta do Gemini veio em um formato inesperado.' + fallback
const interrupted = 'Chamada ao Gemini interrompida. Confira o consumo antes de repetir.'
const blocked = 'O Gemini bloqueou o conteúdo. Confira os dados autorizados e as políticas do provedor.'
const noKey = 'Confira a chave da API do Gemini no Google AI Studio e conecte novamente.'
const unavailable = 'O Gemini está indisponível. Confira o consumo antes de tentar mais tarde.' + fallback
const network = 'Sem resposta do Gemini. Confira a rede e o consumo antes de tentar de novo.' + fallback

type Estimate = { inputTokens: number, maxOutputTokens: number, usd: number | null }
export function estimateGemini(prompt: string, schema: object): Estimate {
  const fields = Object.keys((schema as {properties?: object}).properties || {})
  const maxOutputTokens = fields.length === 1 && fields[0] === 'text' ? 256 : 8192
  // Aproximação local. A chamada countTokens também revelaria o pedido antes do aceite.
  // Tarifa Standard em 30/12/2026. https://aistudio.google.com/docs/models/gemini-3.5-flash-lite#pricing
  const inputTokens = Math.ceil((Buffer.byteLength(prompt) + Buffer.byteLength(JSON.stringify(schema))) / 3)
  return { inputTokens, maxOutputTokens, usd: (inputTokens * .30 + maxOutputTokens * 2.50) / 1_000_000 }
}

function failure(code: number, data: string): string {
  // O texto do provedor nunca é devolvido ao cliente. Inclusive em HTML, 4xx ou diagnóstico de proxy.
  if (code === 401) return noKey + ' Se acabou de criar a chave, aguarde um minuto antes de testar outra vez.'
  if (/API_KEY_INVALID|API_KEY_EXPIRED|API key not valid|UNAUTHENTICATED/i.test(data)) return noKey
  if (/API_KEY_SERVICE_BLOCKED|API_KEY_HTTP_REFERRER_BLOCKED|API_KEY_IP_ADDRESS_BLOCKED|unrestricted standard key/i.test(data))
    return 'Confira as restrições da chave. Use uma chave autorizada para a API do Gemini no Google AI Studio.'+fallback
  if (code === 402 || /BILLING_DISABLED|INSUFFICIENT_CREDITS|billing account|prepay balance/i.test(data))
    return 'Verifique o saldo e o faturamento do projeto no Google AI Studio.' + fallback
  if (code === 429 || /RESOURCE_EXHAUSTED/.test(data))
    return 'O Gemini atingiu um limite de uso. Confira a cota, o saldo e os limites por minuto no Google AI Studio.' + fallback
  if (code === 403)
    return 'Acesso negado pelo Gemini. Confira as permissões da chave, a conta e a região.' + fallback
  if (code === 404)
    return 'O modelo do Gemini não está disponível para este projeto. Confira a disponibilidade no Google AI Studio.' + fallback
  if (code === 400 || code === 422)
    return 'O Gemini recusou o pedido. Confira a chave e se o modelo aceita a saída estruturada nesta conta.' + fallback
  if (code === 413) return 'O pedido é muito grande para o Gemini. Reduza o volume de texto autorizado.'
  if (code === 408 || code === 504 || /DEADLINE_EXCEEDED/.test(data)) return network
  return unavailable
}

type Candidate = {
  finishReason?: string,
  content?: {role?:string,parts?: {text?:string, thought?:boolean}[]}
}
function unpack(body: string, key: string) {
  let data: {error?:unknown,promptFeedback?:{blockReason?:string}, candidates?:Candidate[]}
  try { data = JSON.parse(body) } catch { throw Error(invalid) }
  if(data?.error)throw Error(failure(0,body))
  if (data?.promptFeedback?.blockReason) throw Error(blocked)
  if (!Array.isArray(data?.candidates) || data.candidates.length !== 1) throw Error(invalid)
  const candidate = data.candidates[0]
  const reason = candidate?.finishReason
  if (reason === 'MAX_TOKENS' || reason === 'CONTINUATION')
    throw Error('O Gemini atingiu o limite de resposta. Reduza o material ou peça um texto mais curto pelo chat.')
  if (reason && ['SAFETY','RECITATION','BLOCKLIST','PROHIBITED_CONTENT','SPII','IMAGE_SAFETY','IMAGE_PROHIBITED_CONTENT','IMAGE_RECITATION'].includes(reason)) throw Error(blocked)
  if (reason==='LANGUAGE')throw Error('O Gemini não aceitou o idioma da resposta. Confira o idioma do material.'+fallback)
  const parts = candidate?.content?.parts
  const role=candidate?.content?.role
  if (reason !== 'STOP' || !Array.isArray(parts) || (role!==undefined&&role!=='model')) throw Error(invalid)
  let result = ''
  for (const part of parts) {
    // A Part is a union. Reject executable/media payloads even if the same
    // object also carries a valid text field or is marked as a thought.
    if(!part||typeof part!=='object'||['functionCall','functionResponse','inlineData','fileData','executableCode',
      'codeExecutionResult','toolCall','toolResponse'].some(name=>Object.hasOwn(part,name)))throw Error(invalid)
    if (part?.thought === true) continue
    if (typeof part.text !== 'string') throw Error(invalid)
    result += part.text
  }
  if(!validApiText(result,key))throw Error(invalid)
  return result
}

export async function runGemini(key: string, prompt: string, schema: object, signal?: AbortSignal,onReceiving?:()=>void): Promise<string> {
  if (signal?.aborted) throw Error(interrupted)
  if (!acceptsKey('gemini',key)) throw Error(noKey)
  if (typeof prompt !== 'string' || !prompt.trim() || !schema || typeof schema !== 'object' ||
      Array.isArray(schema) || prompt.includes(key) || JSON.stringify(schema).includes(key))
    throw Error('Confira o pedido ao Gemini e retire qualquer chave do texto.')
  const {maxOutputTokens} = estimateGemini(prompt, schema)
  const body = JSON.stringify({
    contents: [{role:'user', parts:[{text:prompt}]}],
    generationConfig: {
      candidateCount: 1, maxOutputTokens,
      thinkingConfig: {thinkingLevel:'MINIMAL'},
      responseMimeType: 'application/json', responseJsonSchema: schema,
    },
  })
  if(body.includes(key))throw Error('Confira o pedido ao Gemini e retire qualquer chave do texto.')
  if (Buffer.byteLength(body) > 550_000) throw Error('Reduza o volume de texto antes de chamar o Gemini.')
  const timeout = AbortSignal.timeout(180_000)
  const until = signal ? AbortSignal.any([signal,timeout]) : timeout
  let response: Response, data: string
  try {
    response = await fetch(endpoint, {
      method: 'POST', redirect: 'error', credentials:'omit', signal: until, body,
      headers: {'content-type':'application/json', 'x-goog-api-key':key},
    })
    data = await readApiText(response,onReceiving)
  } catch {
    if (signal?.aborted) throw Error(interrupted)
    if (timeout.aborted) throw Error('O Gemini excedeu três minutos. Confira o consumo antes de repetir.' + fallback)
    throw Error(network)
  }
  if (until.aborted) throw Error(interrupted)
  if (!response.ok) throw Error(failure(response.status, data))
  return unpack(data, key)
}
