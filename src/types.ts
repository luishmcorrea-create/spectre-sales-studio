export type WorkPhase='preparing'|'connecting'|'provider'|'processing'|'receiving'|'checking'|'research'|'rendering'|'inspecting'|'saving'|'link'|'image'
export type ReportPhase=(phase:WorkPhase)=>void

export type Source = {name:string,text:string,share:boolean,publish:boolean,id?:string,locator?:string,url?:string,warning?:string}
export type Finding = {
  kind:'statement'|'document'|'external'|'calculation'|'hypothesis'|'recommendation'
  claim:string,source:string,quote:string,scope:string,implication:string,check:string,pages:number[]
}
export type ResearchAnalysis = {
  findings:Finding[],comparison:{criterion:string,primary:string,alternative:string}[],
  gaps:string[], counterpoint:string, creative:string
}
export type EvidenceSource={
  id:string,title:string,author:string,date:string,url:string,excerpt:string,locator:string,
  kind:'page'|'pdf'|'abstract'|'metadata',engine:string,accessed:string,query:string,
  selected:boolean,publish:boolean
}
export type ResearchRun={superseded?:true,term:string,at:string,count:number,gaps:string[],kind:'query'|'url'}
export type Research = {
  mode:'review'|'ready'|'limited',sources:EvidenceSource[],runs:ResearchRun[],queries:string[],
  approvedAt?:string
}
export type Brief = {
  name: string
  language: string
  market: string
  answers: string[]
  sources: Source[]
}
export type Art = {
  background?: 'fixed'|'rhythm'
  style?: 'editorial'|'technical'|'poster'
  spacing?: 'normal'|'airy'
  images?: 'auto'|'diagram'|'type'
  concept: string
  colors: string[]
  font: 'serif' | 'sans'
  motif: 'ceramic' | 'geometry'
  rules: string
}
// Suggestions are finite local choices. No external URLs, asset IDs or SVG markup.
export const visualHints=['auto','motif','lens','fold','daylight','type','photo'] as const
export type VisualHint=typeof visualHints[number]
export type Study = {
  analysis?:ResearchAnalysis
  photo?: PhotoAdvice
  audience: string
  decision: string
  proof: string
  next: string
  strategy: string
  alternative: string
  method: string
  evidence: string[]
  warnings: string[]
  story: { title: string, goal: string, argument?:string, transition?:string, visual?:VisualHint }[]
  art: Art
}
export type Deck = {
  brand: string
  pages: {
    kind: 'cover' | 'problem' | 'process' | 'proof' | 'action' | 'mechanism' | 'comparison' | 'offers'
    label: string
    title: string
    body: string
    points: string[]
  }[]
  critique: string
  changes: string
}
export type StoryPage={id:string,title:string,goal:string,argument:string,transition:string,claimIds:string[],visual?:VisualHint}
export type TaskInput = { research?:Research, visualBrief?:string, brief: Brief, study?: Study, art?: Art, refinement?: string,
  questionLocale?:import('./languages.js').Locale,
  narrative?:StoryPage[], storyRevision?:number, design?:object,
  omittedClaims?:{id:string,removedPageIds:string[]}[] }
export type Step = 'brief'|'sources'|'study'|'strategy'|'art'|'deck'|'review'|'delivery'
export type Chat='chatgpt'|'claude'|'grok'|'gemini'
export type CliProvider = 'codex'|'claude-code'|'grok-build'|'antigravity'
export type ApiProvider = 'openai'|'anthropic'|'xai'|'gemini'
export type Route = 'manual'|'demo'|CliProvider|ApiProvider
export type Budget={limit:number,used:number,estimated:number,cap:number|null}
export type Quote={inputTokens:number,maxOutputTokens:number,usd:number|null}
export type Account={provider:ApiProvider|CliProvider,model:string,active:boolean,token:string,stored:boolean,persistent:boolean,vault:boolean,tested:boolean,test:Quote}
export type Mark={x:number,y:number,w:number,h:number,note:string,format?:'horizontal'|'vertical'}
export type Project = TaskInput & {
  format?:'vertical'|'horizontal'
  locks?:Record<string,string[]>
  marks?:Record<string,Mark[]>
  rounds?:{limit:number,used:number,stop?:string}
  linkResults?:Record<string,{ok:boolean|null,at:string,edition:number}>
  reader?:{offer:string,doubt:string,action:string,edition:number}
  release?:{edition:number,format:string,hash:string,at:string}
  proof?:{hash:string,edition:number,links:string[],at:string,signature:string}
  showFolder?:boolean
  sampleEdition?:'casa'|'barro'|'chave'
  lastPageId?:number
  artRevision?:number
  reusable?:{deck:Deck,via?:Route,storyRevision:number}
  artDraft?:{art:Art,refinement:string,exceptions:string[]}
  id: string
  rev: number
  updated: string
  sample: boolean
  step: Step
  question: number
  route: Route
  preferred?:Exclude<Route,'demo'>
  chat?:Chat
  media?:Media
  notes?:Notes
  proposed?:{deck:Deck,via:Route,origins?:number[]}
  deck?: Deck
  edition: number
  exported?: number
  checks?: Record<string, unknown>
  checkedClaims?: string[]
  studyVia?: Route
  deckVia?: Route
}
export type Summary = Pick<Project,'id'|'step'|'updated'|'sample'> & {name:string}

export type RenderMedia={format?:'vertical'|'horizontal',visuals?:VisualHint[],links?:string[],chave?:boolean,chaveAssets?:Record<string,string>,chaveOrder?:number[],casa?:boolean,casaOrder?:number[],casaAssets?:Record<string,string>,font?:string,logo?:string,photos?:Record<string,{src:string,alt:string}>}
export type PhotoMode='original'|'interaction'|'editorial'|'studio'
export type PhotoAdvice={mode:PhotoMode|'none',page:number,reason:string,subject:string,interaction:string,why:Record<PhotoMode,string>}
export type PageNotes={label:string,title:string,body:string,points:string[]}
export type Notes={all:string,brand:string,pages:PageNotes[]}
export type Asset={id:string,name:string,role:'logo'|'identity'|'source'|'candidate'|'font', mime:string, bytes:number, width?:number, height?:number, text?:string, palette?:string[], parent?:string}
export type PhotoSlot={page:number,source:string,references?:string[],mode:PhotoMode,alt:string,scene:string,actor:string,action:string,candidate:string,approved:boolean}
export type Media={assets:Asset[],logo:string,share:string[],brandRules:string,photos:PhotoSlot[],guides?:string[],font?:string,exceptions?:string[]}
