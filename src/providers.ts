import type { Chat, Route, ApiProvider, CliProvider } from './types.js'

// The route is also stored on disk. Preserve the historical identifiers for Codex and Gemini API.
export const families = {
  chatgpt: { chat:'ChatGPT', cli:'codex',       api:'openai',    company:'OpenAI',    tool:'Codex' },
  claude:  { chat:'Claude',  cli:'claude-code', api:'anthropic', company:'Anthropic', tool:'Claude Code' },
  grok:    { chat:'Grok',    cli:'grok-build',  api:'xai',       company:'xAI',       tool:'Grok Build' },
  gemini:  { chat:'Gemini',  cli:'antigravity', api:'gemini',    company:'Google',    tool:'Antigravity' },
} as const satisfies Record<Chat,{chat:string,cli:CliProvider,api:ApiProvider,company:string,tool:string}>
export const chats=Object.keys(families) as Chat[]
export const apis=chats.map(k=>families[k].api)
export const isChat=(v:unknown):v is Chat=>typeof v==='string'&&Object.hasOwn(families,v)
export const isCli=(v:unknown):v is CliProvider=>chats.some(k=>families[k].cli===v)
export const isApi=(v:unknown):v is ApiProvider=>apis.some(k=>k===v)
export const isAutomatic=(v:unknown):v is CliProvider|ApiProvider=>isCli(v)||isApi(v)
export const isChoice=(v:unknown):v is Exclude<Route,'demo'>=>v==='manual'||isAutomatic(v)
export function family(route:Route, fallback:Chat='chatgpt'):Chat {
  return chats.find(k=>families[k].cli===route||families[k].api===route)??fallback
}
export function routeTitle(route:Route) {
  if(route==='manual')return 'Chat'
  if(route==='demo')return 'Exemplo pronto'
  const f=families[family(route)]
  return isCli(route)?f.tool:(route==='openai'?f.company:f.chat)+' · API'
}
