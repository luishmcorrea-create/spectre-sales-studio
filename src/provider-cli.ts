// Official, separately installed clients. No shell, downloaded executables,
// credential files, externally supplied command names or custom API endpoints.
import childProcess from 'node:child_process'
import type {ReportPhase} from './types.ts'
import fs from 'node:fs/promises'
import {constants} from 'node:fs'
import {homedir,tmpdir} from 'node:os'
import {basename,delimiter,dirname,isAbsolute,join,resolve} from 'node:path'

export type ExtraCli='claude-code'|'grok-build'|'antigravity'
type Status={available:boolean,version:string,detail:string,source?:string,auth?:string}
type Client={provider:ExtraCli,file:string,source:string,cwd:string,signal?:AbortSignal,progress?:ReportPhase}
type Reply={code:number|null,out:string,err:string}
const names={'claude-code':'Claude Code','grok-build':'Grok Build',antigravity:'Antigravity CLI (Gemini)'}
const commands={'claude-code':'claude','grok-build':'grok',antigravity:'agy'}
const win=process.platform==='win32'
const fallback=' Você pode continuar pelo chat.'
const interrupted='Execução interrompida. Confira o uso na sua conta antes de repetir.'
const invalid='O terminal não entregou um objeto JSON completo.'+fallback
const changed='A versão ou o tipo de acesso do terminal mudou. Detecte e teste a conexão novamente.'
const tools='O terminal tentou usar uma ferramenta ou pedir outra permissão. A tarefa foi interrompida.'+fallback
const noModel='O modelo solicitado não está disponível neste terminal. Confira o acesso na sua conta.'+fallback
const restricted='Esta versão do terminal não oferece os controles necessários. Atualize o aplicativo.'+fallback
const extensions='O terminal tem extensões ou automações locais que podem receber o pedido. Revise a configuração ou use o chat.'
const failed='O terminal não concluiu a tarefa. Confira a rede, a conta e a versão instalada.'+fallback
const login=(p:ExtraCli)=>'Abra o '+names[p]+' e entre na sua conta pelo aplicativo oficial.'+fallback
class CliError extends Error {}
function requireOk(ok:unknown,message:string):asserts ok{if(!ok)throw new CliError(message)}
const local=(v:string)=>isAbsolute(v)&&!/[\0\r\n"]/.test(v)&&(!win||/^[a-z]:[\\/][^:]*$/i.test(v))
const same=(a:string,b:string)=>win?a.toLowerCase()===b.toLowerCase():a===b
function safePath(){
  return (process.env.PATH||'').split(delimiter).map(d=>d.replace(/^"|"$/g,''))
    .filter(dir=>local(dir)&&!same(resolve(dir),process.cwd()))
}

async function native(file:string){
  const handle=await fs.open(file,'r')
  try{
    const head=Buffer.alloc(4)
    if((await handle.read(head,0,4,0)).bytesRead!==4)return false
    const signature=head.toString('hex')
    if(win)return signature.startsWith('4d5a')
    if(process.platform==='darwin')return ['cffaedfe','feedfacf','cafebabe','cafebabf'].includes(signature)
    return signature==='7f454c46'
  }finally{await handle.close()}
}

async function locate(p:ExtraCli){
  const binary=commands[p]+(win?'.exe':'')
  const folders=new Map<string,string>()
  const add=(dir:string,source:string)=>{if(local(dir)&&!same(resolve(dir),process.cwd())&&!folders.has(dir))folders.set(dir,source)}
  for(const dir of safePath())add(dir,'PATH')
  const known='Instalação local'
  add(join(homedir(),'.local','bin'),known)
  if(p==='grok-build')add(join(homedir(),'.grok','bin'),known)
  if(win&&p==='antigravity'&&process.env.LOCALAPPDATA)add(join(process.env.LOCALAPPDATA,'agy','bin'),known)
  if(!win)for(const dir of ['/opt/homebrew/bin','/usr/local/bin','/usr/bin'])add(dir,known)
  for(const [dir,source] of folders){
    try{
      const file=await fs.realpath(join(dir,binary))
      if(!local(file)||same(dirname(file),process.cwd()))continue
      // Unix native installers may point to a version-numbered binary.
      if(win&&!same(basename(file),binary))continue
      const st=await fs.stat(file)
      if(!st.isFile()||(!win&&(st.mode&0o002)))continue
      await fs.access(file,constants.X_OK)
      if(await native(file))return {file,source}
    }catch{ /* Missing, inaccessible or script wrapper. */ }
  }
  throw new CliError('Não encontrei o aplicativo nativo '+names[p]+'. Instale pelo site oficial e entre na sua conta.'+fallback)
}

async function isolated<T>(p:ExtraCli,signal:AbortSignal|undefined,run:(c:Client)=>Promise<T>){
  requireOk(typeof p==='string'&&Object.hasOwn(commands,p),'Terminal inválido.')
  requireOk(!signal?.aborted,interrupted)
  const installation=await locate(p)
  const cwd=await fs.mkdtemp(join(tmpdir(),'prism-cli-'))
  try{return await run({provider:p,...installation,cwd,signal})}
  finally{await fs.rm(cwd,{force:true,recursive:true,maxRetries:3})}
}

function environment(p:ExtraCli){
  // Do not forward SDK keys, tokens, runtime hooks or endpoint overrides.
  const env:NodeJS.ProcessEnv={PATH:safePath().join(delimiter)}
  if(p==='claude-code')env.CLAUDE_CODE_SAFE_MODE='1'
  for(const key of ['HOME','USERPROFILE','SystemRoot','WINDIR','LOCALAPPDATA','APPDATA',
    'TEMP','TMP','TMPDIR','ProgramData','ProgramFiles','ProgramFiles(x86)','LANG','LC_ALL',
    'XDG_CONFIG_HOME','XDG_DATA_HOME','XDG_RUNTIME_DIR','DBUS_SESSION_BUS_ADDRESS']){
    if(process.env[key])env[key]=process.env[key]
  }
  return env
}

function report(p:ExtraCli,errors:string){
  if(/unauthori[sz]ed|sign.in|not logged in|authentication.failed|login required|\b401\b|invalid.api.key/i.test(errors))return login(p)
  if(/model.not.found|unknown model|invalid model|model (?:is )?(?:unavailable|not available)|no access to (?:the )?model/i.test(errors))return noModel
  if(/max.turns|max.output.tokens|max.structured.output|error_max_budget|invalid.json.schema/i.test(errors))return invalid
  if(/unknown (?:option|flag)|unexpected argument|unrecognized option|invalid value/i.test(errors))return restricted
  if(/rate.limit|quota|usage.limit|billing.error|account.on.hold|insufficient.credits|\b429\b/i.test(errors))return 'Confira os limites da conta no '+names[p]+'.'+fallback
  return failed
}

function parseObject(text:string,message=invalid){
  try{
    const data=JSON.parse(text)
    if(data&&typeof data==='object'&&!Array.isArray(data))return data
  }catch{ /* Never expose raw diagnostics, account identifiers or text. */ }
  throw new CliError(message)
}

// Grok Build ACP. Each response advances exactly one step. The prompt enters
// stdin only after authentication. Never supply an API key or grant tools.
function acp(c:Client,prompt:string|undefined,send:(value:object)=>void,finish:(result:string)=>void){
  let step=0,session='',response='',finished=false,settle:NodeJS.Timeout|undefined
  function finalChunks(){
    // Grok may flush text after end_turn. Wait for quiet *after* the last chunk.
    clearTimeout(settle)
    settle=setTimeout(()=>finish(response),450)
    settle.unref()
  }
  function request(method:string,params:object){
    send({jsonrpc:'2.0',id:++step,method,params})
  }
  request('initialize',{protocolVersion:1,clientCapabilities:{}})
  return (line:string)=>{
    const msg=parseObject(line)
    requireOk(msg.jsonrpc==='2.0',restricted)
    if(msg.method&&msg.id!=null)throw new CliError(tools)
    if(msg.method==='session/update'){
      const update=msg.params?.update
      if(!session||msg.params?.sessionId!==session)return
      requireOk(!['tool_call','tool_call_update'].includes(update?.sessionUpdate),tools)
      if(update?.sessionUpdate==='agent_message_chunk'&&update.content?.type==='text'){
        requireOk(typeof update.content.text==='string',invalid)
        if(!response&&update.content.text)c.progress?.('receiving')
        response+=update.content.text
        if(finished)finalChunks()
      }
      return
    }
    if(msg.id!==step||finished)return
    if(msg.error)throw new CliError(step===2?login(c.provider):report(c.provider,String(msg.error.message)))
    requireOk(msg.result&&typeof msg.result==='object'&&!Array.isArray(msg.result),step===2?login(c.provider):restricted)
    if(step===1){
      requireOk(msg.result.protocolVersion===1,restricted)
      requireOk(Array.isArray(msg.result?.authMethods)&&msg.result.authMethods.some((m:{id:string})=>m.id==='cached_token'),login(c.provider))
      request('authenticate',{methodId:'cached_token',_meta:{headless:true}})
    }else if(step===2){
      if(prompt===undefined){finished=true;finish('ok');return}
      request('session/new',{cwd:c.cwd,mcpServers:[]})
    }else if(step===3){
      session=msg.result?.sessionId
      requireOk(typeof session==='string'&&session.length>0,failed)
      request('session/prompt',{sessionId:session,prompt:[{type:'text',text:prompt}]})
    }else if(step===4){
      requireOk(msg.result?.stopReason==='end_turn',invalid)
      finished=true
      finalChunks()
    }
  }
}

function invoke(c:Client,args:string[],input?:string,useAcp=false):Promise<Reply>{
  return new Promise((resolve,reject)=>{
    const {signal}=c
    requireOk(!signal?.aborted,interrupted)
    const proc=childProcess.spawn(c.file,args,{cwd:c.cwd,env:environment(c.provider),shell:false,windowsHide:true,stdio:'pipe'})
    const googleStream=c.provider==='antigravity'&&input!==undefined
    let out='',err='',reason='',bytes=0,buffer='',acpDone=false,closed=false,processing=false
    const stop=(message:string)=>{
      if(closed||reason)return
      reason=message
      proc.kill('SIGKILL')
    }
    const abort=()=>stop(interrupted)
    signal?.addEventListener('abort',abort,{once:true})
    const timer=setTimeout(()=>stop(input?'O terminal excedeu três minutos. '+interrupted:failed),input?180_000:12_000)
    proc.once('error',()=>{reason||=failed})
    proc.stdin.on('error',()=>{ /* A client may exit early on an unsupported option. */ })
    proc.stderr.setEncoding('utf8').on('data',(s:string)=>{err=(err+s).slice(-8_000)})
    proc.once('close',code=>{
      closed=true
      clearTimeout(timer)
      signal?.removeEventListener('abort',abort)
      if(reason)return reject(new CliError(reason))
      if(useAcp&&!acpDone)return reject(new CliError(report(c.provider,err)))
      resolve({code:acpDone?0:code,out,err})
    })
    let onLine:((line:string)=>void)|undefined
    proc.stdout.setEncoding('utf8').on('data',(s:string)=>{
      if(reason||acpDone)return
      bytes+=Buffer.byteLength(s)
      if(bytes>2_000_000)return stop(invalid)
      if(c.provider==='claude-code'&&!out&&s)c.progress?.('receiving')
      if(!useAcp)out+=s
      if(!useAcp&&!googleStream)return
      const lines=(buffer+s).split('\n')
      buffer=lines.pop()!
      for(const line of lines){
        if(!line.trim()||reason||acpDone)continue
        try{
          if(googleStream){
            const event=parseObject(line)
            checkGoogleEvent(event)
            if(!processing&&event.event==='step_update'){
              processing=true
              c.progress?.('processing')
            }
            if(event.event==='result')c.progress?.('receiving')
          }else onLine!(line)
        }catch(e){stop(e instanceof CliError?e.message:invalid)}
      }
    })
    if(useAcp){
      onLine=acp(c,input,msg=>proc.stdin.write(JSON.stringify(msg)+'\n'),result=>{
        if(closed||reason)return
        acpDone=true
        out=result
        proc.stdin.end()
        proc.kill()
      })
    }else proc.stdin.end(input)
  })
}

const claudeFlags=['--safe-mode','--disable-slash-commands','--no-session-persistence','--strict-mcp-config',
  '--tools','','--disallowedTools','mcp__*','--permission-mode','dontAsk','--output-format','json','--max-turns','3']
const googleSettings={
  agentMode:'',toolPermission:'strict',allowNonWorkspaceAccess:false,useG1Credits:false,
  statusLine:{enabled:false},title:{enabled:false},
  permissions:{deny:['read_file(*)','write_file(*)','read_url(*)','execute_url(*)','download_url(*)','command(*)','mcp(*)']},
}
const googleModel='gemini-helium-medium'
const googleFlags=['--no-server','--disable-slash-commands','--input-format','stream-json',
  '--output-format','stream-json','--model',googleModel,'--settings',JSON.stringify(googleSettings)]
// Limit built-ins to Read, then deny Read along with file, shell, MCP and network operations.
const grokFlags=['--no-auto-update','--no-memory','--no-plan','--no-subagents','--disable-web-search',
  '--tools','read_file',...['Read','Edit','Grep','Bash','MCPTool','WebSearch','WebFetch'].flatMap(t=>['--deny',t]),
  'agent','stdio']
const needed={
  'claude-code':[...claudeFlags,'--json-schema','--print'],
  antigravity:[...googleFlags,'--json-schema'],
  'grok-build':grokFlags,
}

function extensionsPresent(value:unknown):boolean{
  if(!value||typeof value!=='object')return false
  return Object.entries(value).some(([key,v])=>{
    if(/^(hooks|mcp_?servers|lsp_?servers|plugins)$/i.test(key)&&v){
      return typeof v==='object'?Object.keys(v).length>0:true
    }
    return extensionsPresent(v)
  })
}

async function checkGoogleProfile(){
  // The CLI can run global hooks from plugins too. Inspect presence only:
  // MCP files can contain secrets and must never enter the studio.
  for(const entry of ['hooks.json','mcp_config.json','plugins']){
    const path=join(homedir(),'.gemini','config',entry)
    try{
      const st=await fs.lstat(path)
      if(entry==='plugins'&&st.isDirectory()&&!(await fs.readdir(path)).length)continue
      throw new CliError(extensions)
    }catch(e){if((e as NodeJS.ErrnoException).code!=='ENOENT')throw new CliError(extensions)}
  }
}

function checkGoogleEvent(e:Record<string,any>){
  const step=e.step_update
  requireOk(!step?.tool_info&&!step?.subagent_info&&!['tool','subagent'].includes(step?.step_type)
    &&e.event!=='control_request'&&e.init?.permission_mode!=='always-proceed',tools)
  requireOk(!e.init?.model||e.init.model===googleModel,noModel)
}

const claudeAuth={
  'claude.ai':'Conta Claude',oauth_token:'Acesso OAuth pelo Claude Code',
  api_key:'Chave de API · cobrança por uso',api_key_helper:'Chave gerenciada · cobrança por uso',
  third_party:'Provedor externo · confira o destino e a cobrança',
}

async function check(c:Client,probeOnly:boolean){
  const p=c.provider
  if(p==='antigravity')await checkGoogleProfile()
  const prefix=p==='grok-build'?['--no-auto-update']:[]
  const info=await invoke(c,[...prefix,p==='grok-build'?'version':'--version'])
  const version=/\bv?(\d+\.\d+(?:\.\d+){0,3}(?:[-+][a-z\d.-]{1,50})?)\b/i.exec(info.out)?.[1]
  const help=await invoke(c,[...prefix,'--help'])
  requireOk(info.code===0&&version&&help.code===0,restricted)
  const [major,minor,patch]=version.split('.').map(Number)
  // Help is incomplete on Claude Code. Both flags remain mandatory at
  // execution even where --max-turns and --safe-mode are hidden.
  const hasSafeMode=p==='claude-code'&&(major>2||major===2&&(minor>1||minor===1&&patch>=169))
  const flags=new Set(help.out.match(/--[a-zA-Z][a-zA-Z0-9-]*/g))
  if(hasSafeMode){flags.add('--safe-mode');flags.add('--max-turns')}
  if(flags.has('--disallowed-tools'))flags.add('--disallowedTools')
  requireOk(needed[p].every(flag=>!flag.startsWith('--')||flags.has(flag)),restricted)
  let auth='Login do aplicativo'
  if(p==='claude-code'){
    const status=await invoke(c,['auth','status'])
    requireOk(status.code===0,login(p))
    const parsed=parseObject(status.out,restricted)
    requireOk(parsed.loggedIn!==false&&typeof parsed.authMethod==='string'&&parsed.authMethod!=='none',login(p))
    requireOk(Object.hasOwn(claudeAuth,parsed.authMethod),restricted)
    auth=claudeAuth[parsed.authMethod as keyof typeof claudeAuth]
  }else if(p==='antigravity'){
    const status=await invoke(c,['--no-server','login','--status'])
    requireOk(status.code===0,login(p))
    const models=await invoke(c,['--no-server','models'])
    requireOk(models.code===0,report(p,models.err))
    requireOk(models.out.replace(/\x1b\[[0-9;]*m/g,'').split(/\s+/).includes(googleModel),noModel)
    auth='Conta do Antigravity'
  }else{
    const inspection=await invoke(c,['--no-auto-update','inspect','--json'])
    requireOk(inspection.code===0,restricted)
    const settings=parseObject(inspection.out,restricted)
    requireOk(Object.keys(settings).some(key=>/^(hooks|plugins|mcp_?servers)$/i.test(key)),restricted)
    requireOk(!extensionsPresent(settings),extensions)
    if(probeOnly)await invoke(c,grokFlags,undefined,true)
    auth='Login local do Grok'
  }
  return {version,auth}
}

export async function detectCli(provider:ExtraCli,signal?:AbortSignal):Promise<Status>{
  try{
    return await isolated(provider,signal,async c=>{
      const {version,auth}=await check(c,true)
      return {available:true,version,auth,source:c.source,detail:names[provider]+' detectado. Confira a conta, os limites e eventuais cobranças no aplicativo antes de autorizar o teste.'}
    })
  }catch(e){return {available:false,version:'',detail:e instanceof CliError?e.message:failed}}
}

function unpack(p:ExtraCli,result:Reply){
  const {code,out,err}=result
  requireOk(code===0,report(p,err+'\n'+out))
  let value:unknown
  try{
    if(p==='claude-code'){
      const response=parseObject(out)
      requireOk(response.type==='result',invalid)
      requireOk(!response.permission_denials?.length,tools)
      requireOk(response.is_error===false&&response.subtype==='success',report(p,out))
      value=response.structured_output
    }else if(p==='antigravity'){
      const events=out.split('\n').filter(r=>r.trim()).map(r=>parseObject(r))
      events.forEach(checkGoogleEvent)
      const result=events.at(-1)?.result
      requireOk(result?.status!=='ERROR',report(p,String(result?.error)))
      requireOk(events[0]?.event==='init'&&events.at(-1)?.event==='result'&&
        events.slice(1,-1).every(e=>e.event==='step_update')&&result?.status==='SUCCESS',invalid)
      requireOk(!events[0].conversation_id||result.conversation_id===events[0].conversation_id,invalid)
      value=result.structured_output
    }else value=JSON.parse(out.trim().replace(/^\x60{3}(?:json)?\s*([\s\S]*?)\s*\x60{3}$/i,'$1'))
    requireOk(value&&typeof value==='object'&&!Array.isArray(value),invalid)
    const json=JSON.stringify(value)
    requireOk(json.length<=100_000,invalid)
    return json
  }catch(e){if(e instanceof CliError)throw e;throw new CliError(invalid)}
}

export async function runCli(provider:ExtraCli,prompt:string,schema:object,signal?:AbortSignal,expectedAuth?:string,expectedVersion?:string,progress?:ReportPhase):Promise<string>{
  requireOk(!signal?.aborted,interrupted)
  requireOk(typeof prompt==='string'&&prompt.trim()&&Buffer.byteLength(prompt)<=250_000,'Revise o texto da tarefa. O limite de envio é 250 kB.')
  requireOk(schema&&typeof schema==='object'&&!Array.isArray(schema),invalid)
  try{
    return await isolated(provider,signal,async c=>{
      const {auth,version}=await check(c,false)
      requireOk((expectedAuth===undefined||expectedAuth===auth)&&(expectedVersion===undefined||expectedVersion===version),changed)
      const shape=JSON.stringify(schema)
      requireOk(shape.length<=14_000,invalid)
      // Exclui a saída da verificação local e da autenticação do terminal.
      c.progress=progress
      if(provider==='claude-code'){
        return unpack(provider,await invoke(c,['--print',...claudeFlags,'--json-schema',shape],prompt))
      }
      if(provider==='antigravity'){
        await fs.writeFile(join(c.cwd,'schema.json'),shape,{flag:'wx',mode:0o600})
        const message=JSON.stringify({event:'user',message:{content:prompt}})+'\n'
        return unpack(provider,await invoke(c,[...googleFlags,'--json-schema','schema.json'],message))
      }
      // Project handoffs already include the schema. Only add it for short
      // requests such as the fictitious connection test.
      const request=prompt.includes(shape)?prompt:prompt+'\nResponda só com JSON, sem ferramentas.\n'+shape
      return unpack(provider,await invoke(c,grokFlags,request,true))
    })
  }catch(e){throw e instanceof CliError?e:new CliError(failed)}
}
