import {randomUUID} from 'node:crypto'
import type {Account,Budget,Project,Quote,ApiProvider,CliProvider,ReportPhase} from './types.ts'
import {detectCli,runCli} from './provider-cli.ts'
import {estimateApi,runApi,API_MODELS,keyOwner} from './provider-api.ts'
import {apis,isApi,isCli,isAutomatic,family,families} from './providers.ts'
import {detectCodex,runCodex} from './codex.ts'
import {estimateGemini,runGemini,GEMINI_MODEL} from './gemini.ts'
import {vaultStatus,saveKey,forgetKey,readKey} from './vault.ts'
import {readUsage,write} from './storage.ts'

const probe='Retorne exatamente a palavra “cerâmica” no campo text.'
const shape={type:'object',properties:{text:{type:'string'}},required:['text'],additionalProperties:false}
type Input=Record<string,unknown>
type Job={prompt:string,schema:object}
const expired='A conexão desta API mudou ou terminou. Conecte novamente ou continue pelo chat.'
const blocked='O limite deste projeto foi atingido. Ajuste o limite ou continue pelo chat.'
function ensure(ok:unknown,reason:string):asserts ok{if(!ok)throw Error(reason)}
function checked(value:Budget){
  const {limit,used,estimated,cap}=value
  ensure(Number.isInteger(limit)&&limit>=0&&limit<=50&&Number.isInteger(used)&&used>=0&&used<=50&&
    Number.isFinite(estimated)&&estimated>=0&&(cap===null||Number.isFinite(cap)&&cap>=0&&cap<=500),
    'Informe de 0 a 50 solicitações e, se desejar, um limite estimado de até US$ 500.')
  return {limit,used,estimated,cap}
}
export async function budget(p:Project):Promise<Budget>{
 const text=await readUsage(p.id)
 return text===null?{limit:6,used:0,estimated:0,cap:null}:checked(JSON.parse(text))
}
export async function setBudget(p:Project,data:Input){
 const next=checked({...await budget(p),limit:data.limit as number,cap:data.cap as number|null})
 await write(p.id,'internal/usage.json',next)
 return next
}
// Called under the same project lock that protects generation. A request that
// may have reached a provider stays counted even if its result never arrived.
export async function reserve(p:Project,price?:Quote){
 const state=await budget(p)
 ensure(state.used<state.limit,blocked)
 if(price&&state.cap!==null)ensure(price.usd!==null&&state.estimated+price.usd<=state.cap+1e-9,blocked)
 state.used++
 state.estimated=Math.ceil((state.estimated+(price?.usd??0))*1e7)/1e7
 await write(p.id,'internal/usage.json',checked(state))
}
function estimate(provider:ApiProvider,job:Job){
 return provider==='gemini'?estimateGemini(job.prompt,job.schema):estimateApi(provider,job.prompt,job.schema)
}
export async function previewUse(p:Project,job:Job){
 const quotes=Object.fromEntries(apis.map(id=>[id,estimate(id,job)]))
 return {budget:await budget(p),quote:quotes.gemini,quotes}
}
const unavailable='Escolha uma conexão compatível.'
export async function detectProvider(provider:unknown='codex',signal?:AbortSignal){
 ensure(isCli(provider),unavailable)
 return provider==='codex'?detectCodex(signal):detectCli(provider,signal)
}
type Terminal={version:string,auth?:string,source?:string,token:string,tested:boolean}
const recheck='O terminal mudou. Confira a conexão antes de enviar.'
const untested='Teste a conexão com uma palavra antes de enviar o projeto.'
const matches=(p:Terminal,state:Awaited<ReturnType<typeof detectProvider>>)=>
   state.available&&p.auth===state.auth&&p.version===state.version&&p.source===state.source
const canSend=(id:CliProvider,terminal:Terminal)=>terminal.tested||id==='codex'&&terminal.auth==='ChatGPT'
function sendCli(provider:CliProvider,job:Job,expected:Terminal,signal?:AbortSignal,report?:ReportPhase){
 return provider==='codex'?runCodex(job.prompt,job.schema,signal,expected.auth,expected.version,report?()=>report('processing'):undefined):
   runCli(provider,job.prompt,job.schema,signal,expected.auth,expected.version,report)
}
function sendApi(provider:ApiProvider,key:string,job:Job,signal?:AbortSignal,report?:ReportPhase){
 const receiving=()=>report?.('receiving')
 return provider==='gemini'?runGemini(key,job.prompt,job.schema,signal,receiving):runApi(provider,key,job.prompt,job.schema,signal,receiving)
}
type Session={key:string,token:string,persistent:boolean}
export class Connections{
 #active=new Map<ApiProvider,Session>()
 #cli=new Map<CliProvider,Terminal>()
 #runtime:{detect:typeof detectProvider,send:typeof sendCli}
 constructor(runtime={detect:detectProvider,send:sendCli}){this.#runtime=runtime}
 #testing=false
 #closed=false
 async detect(provider:unknown='codex',signal?:AbortSignal){
   ensure(isCli(provider),unavailable)
   ensure(!this.#closed,expired)
   const state=await this.#runtime.detect(provider,signal)
   signal?.throwIfAborted()
   ensure(!this.#closed,expired)
   const prior=this.#cli.get(provider)
   if(!state.available){
     this.#cli.delete(provider)
     return {...state,tested:false,ready:false,token:''}
   }
   const session=prior&&matches(prior,state)?prior:{
     version:state.version,source:state.source,auth:state.auth,token:randomUUID(),tested:false}
   this.#cli.set(provider,session)
   return {...state,tested:session.tested,ready:canSend(provider,session),token:session.token}
 }
 async status(provider:unknown='gemini'):Promise<Account>{
   if(isCli(provider)){
     const known=this.#cli.get(provider)
     return {provider,model:families[family(provider)].tool,active:!!known?.tested,token:known?.token??'',persistent:false,
       vault:false,stored:false,tested:!!known?.tested,test:{usd:null,inputTokens:0,maxOutputTokens:0}}
   }
   ensure(isApi(provider),unavailable)
   const v=await vaultStatus(provider)
   const state=this.#active.get(provider)
   return {provider,model:provider==='gemini'?GEMINI_MODEL:API_MODELS[provider],token:state?.token??'',
     active:!!state,persistent:!!state?.persistent,vault:v.available,stored:v.saved,tested:!!state,
     test:estimate(provider,{prompt:probe,schema:shape})}
 }
 async manage(data:Input,signal?:AbortSignal,report?:ReportPhase){
   ensure(!this.#closed,expired)
   ensure(!this.#testing,'Aguarde a verificação em andamento.')
   this.#testing=true
   try{
     if(data.op==='forget'){
       const id=data.provider===undefined?'gemini':data.provider
       ensure(isApi(id),unavailable)
       this.#active.delete(id)
       await forgetKey(id)
       return await this.status(id)
     }
     ensure(data.op==='probe'&&data.confirm===true,'Autorize o teste com o exemplo fictício.')
     const provider=data.provider
     ensure(isAutomatic(provider),unavailable)
     let key='',terminal:Terminal|undefined
     if(isCli(provider)){
       report?.('connecting')
       const state=await this.detect(provider,signal)
       ensure(state.available,state.detail)
       terminal=this.#cli.get(provider)
       ensure(terminal&&terminal.token===data.connection,recheck)
       terminal.tested=false
     }else{
       ensure(!this.#active.has(provider),'Desconecte a chave atual antes de testar outra.')
       if(data.source==='stored')key=await readKey(provider)
       else{
         ensure(data.source==='typed'&&typeof data.secret==='string','Cole uma chave ou use o chat.')
         key=data.secret.trim()
         const v=await vaultStatus(provider)
         ensure(!v.saved,'Use a chave salva ou esqueça a anterior antes de trocar.')
         ensure(data.remember!==true||v.available,'O cofre não está disponível. Escolha usar só nesta sessão.')
       }
       ensure(/^[!-~]{8,512}$/.test(key),'Confira a chave. Ela deve estar completa e sem espaços.')
       const owner=keyOwner(key)
       ensure((!owner||owner===provider)&&![...this.#active.values()].some(s=>s.key===key),
         'Esta chave parece ser de outro provedor. Confira a seleção. Nenhuma chave foi enviada.')
     }
     signal?.throwIfAborted()
     const test={prompt:probe,schema:shape}
     report?.('provider')
     const raw=isCli(provider)?await this.#runtime.send(provider,test,terminal!,signal,report):await sendApi(provider,key,test,signal,report)
     report?.('checking')
     let good=false
     try{const v=JSON.parse(raw);good=v.text==='cerâmica'&&Object.keys(v).length===1}catch{}
     ensure(good,'A resposta do teste veio em outro formato. Use o chat ou tente outra conexão.')
     signal?.throwIfAborted()
     ensure(!this.#closed,expired)
     if(isCli(provider)){
       ensure(terminal&&terminal===this.#cli.get(provider),recheck)
       terminal.tested=true
     }
     else{
       const persist=data.source==='typed'&&data.remember===true
       if(persist)await saveKey(key,provider)
       ensure(!this.#closed,expired)
       this.#active.set(provider,{key,token:randomUUID(),persistent:persist||data.source==='stored'})
     }
     return await this.status(provider)
   }finally{this.#testing=false}
 }
 async generate(p:Project,body:Input,job:Job,signal?:AbortSignal,report?:ReportPhase){
    ensure(body.confirm===true,'Confira o conteúdo e autorize o envio à IA escolhida.')
    signal?.throwIfAborted()
    const id=body.route
    ensure(isAutomatic(id),unavailable)
    ensure(!this.#closed,expired)
    const payload=job.prompt+JSON.stringify(job.schema)
    ensure(![...this.#active.values()].some(s=>payload.includes(s.key)),'Retire as chaves de API do texto antes de enviar.')
    if(isApi(id)){
       const session=this.#active.get(id)
       ensure(session&&session.token===body.connection,expired)
       await reserve(p,estimate(id,job))
       signal?.throwIfAborted()
       ensure(this.#active.get(id)===session,expired)
       report?.('provider')
       return sendApi(id,session.key,job,signal,report)
    }
    ensure(job.prompt.trim()&&Buffer.byteLength(job.prompt)<=250_000,'A tarefa ultrapassa o limite do modo automático. Reduza os anexos ou a seleção de referências para até 250 kB no total.')
    const terminal=this.#cli.get(id)
    ensure(terminal&&body.connection===terminal.token,recheck)
    ensure(canSend(id,terminal),untested)
    report?.('connecting')
    const verified=await this.detect(id,signal)
    ensure(verified.ready&&verified.token===terminal.token,recheck)
    await reserve(p)
    signal?.throwIfAborted()
    ensure(!this.#closed&&terminal===this.#cli.get(id)&&canSend(id,terminal),recheck)
    report?.('provider')
    return this.#runtime.send(id,job,terminal,signal,report)
 }
 close(){this.#closed=true;this.#active.clear();this.#cli.clear()}
}
