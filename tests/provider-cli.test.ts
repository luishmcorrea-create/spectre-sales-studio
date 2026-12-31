import test,{type TestContext} from 'node:test'
import assert from 'node:assert/strict'
import childProcess,{type SpawnOptions} from 'node:child_process'
import {EventEmitter} from 'node:events'
import fs from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {basename,delimiter,join} from 'node:path'
import {PassThrough} from 'node:stream'
import {detectCli,runCli,type ExtraCli} from '../src/provider-cli.ts'

const fixtures=['claude-code','antigravity','grok-build'] as const
const payload={text:'cerâmica'}
const schema={type:'object',properties:{text:{type:'string'}},required:['text'],additionalProperties:false}
const question='NÃO EXIBIR linhas\n"; executar? $dir $(...)'
const win=process.platform==='win32'
const commands={'claude-code':'claude','grok-build':'grok',antigravity:'agy'}
const flags='--safe-mode --no-session-persistence --tools --strict-mcp-config --json-schema --print --input-format --output-format --settings --no-server --disable-slash-commands --deny --no-subagents --disable-web-search --no-memory --no-auto-update --no-plan --model --disallowedTools --permission-mode --max-turns'
const example='dados-reservados@example.invalid'
type Mode='success'|'no-login'|'old'|'tool'|'bad'|'extensions'|'cancel'|'wrapper'|'missing-field'|'prefix'|
  'api-key'|'third-party'|'unknown-auth'|'unavailable'|'blocked'|'mcp'|'plugins'|'quota'|'many'|'subagent'|
  'no-model'|'no-auth-result'|'unsupported-acp'|'extra-session'|'slow'|'truncated'|'denied'|'oversize'|'malformed'
async function mockClient(t:TestContext,p:ExtraCli,mode:Mode='success'){
  const name=commands[p]+(win?'.exe':'')
  const bin=await fs.mkdtemp(join(tmpdir(),'prism-cli-mock-'))
  const signature=win?'4d5a0000':process.platform==='darwin'?'cffaedfe':'7f454c46'
  const fake=join(bin,name)
  await fs.writeFile(fake,mode==='wrapper'?'#!/bin/sh':Buffer.from(signature,'hex'),{mode:0o700})
  const file=await fs.realpath(fake)
  const {PATH,ANTHROPIC_API_KEY}=process.env
  process.env.PATH=['.',process.cwd(),'"'+bin+'"'].join(delimiter)
  process.env.ANTHROPIC_API_KEY='invalid-dummy'
  t.after(async()=>{
    if(PATH===undefined)delete process.env.PATH;else process.env.PATH=PATH
    if(ANTHROPIC_API_KEY===undefined)delete process.env.ANTHROPIC_API_KEY;else process.env.ANTHROPIC_API_KEY=ANTHROPIC_API_KEY
    await fs.rm(bin,{recursive:true,force:true})
  })
  t.mock.method(fs,'realpath',async(path:string)=>{
    if(path===fake)return file
    throw Object.assign(Error('missing'),{code:'ENOENT'})
  })
  t.mock.method(fs,'lstat',async(path:string)=>{
    if(mode==='extensions'||mode==='mcp'&&basename(path)==='mcp_config.json')return {}
    if(mode==='plugins'&&basename(path)==='plugins')return {isDirectory:()=>true}
    throw Object.assign(Error('missing'),{code:'ENOENT'})
  })
  if(mode==='plugins')t.mock.method(fs,'readdir',async()=>['demo-extension'])
  const calls:string[][]=[],inputs:string[]=[],dirs=new Set<string>()
  const controller=new AbortController()
  t.mock.method(childProcess,'spawn',(path:string,args:string[],opts:SpawnOptions)=>{
    assert.equal(path,file)
    assert.equal(basename(path),name)
    assert.equal(opts.shell,false)
    assert.equal(opts.windowsHide,true)
    assert.equal(opts.env?.ANTHROPIC_API_KEY,undefined)
    assert.deepEqual(opts.env?.PATH?.split(delimiter),[bin])
    assert(!args.join(' ').includes('NÃO EXIBIR'))
    assert(!args.includes('--always-approve'))
    assert(!args.includes('--dangerously-skip-permissions'))
    assert.equal(typeof opts.cwd,'string')
    assert.notEqual(opts.cwd,process.cwd())
    dirs.add(String(opts.cwd))
    calls.push(args)
    let done=false
    const proc=Object.assign(new EventEmitter(),{
      stdin:new PassThrough(),stdout:new PassThrough(),stderr:new PassThrough(),
      kill(){if(!done){done=true;queueMicrotask(()=>proc.emit('close',null))}}
    })
    const emit=(value:unknown)=>proc.stdout.write(JSON.stringify(value)+'\n')
    let input=''
    const acp=args.includes('stdio')
    proc.stdin.on('data',(buf:Buffer)=>{
      if(!acp){input+=String(buf);return}
      const {id,method,params}=JSON.parse(String(buf))
      queueMicrotask(()=>{
        if(done)return
        const rpc=(result:object)=>emit({jsonrpc:'2.0',id,result})
        if(method==='initialize'){
          assert.deepEqual(params.clientCapabilities,{})
          rpc({protocolVersion:mode==='unsupported-acp'?2:1,authMethods:[{id:'cached_token'},{id:'xai.api_key'}]})
        }else if(method==='authenticate'){
          assert.deepEqual(params,{methodId:'cached_token',_meta:{headless:true}})
          if(mode==='no-login')emit({jsonrpc:'2.0',id,error:{message:example}})
          else if(mode==='no-auth-result')emit({jsonrpc:'2.0',id})
          else rpc({})
        }else if(method==='session/new'){
          assert.deepEqual(params,{cwd:opts.cwd,mcpServers:[]})
          rpc({sessionId:'123'})
        }else if(method==='session/prompt'){
          inputs.push(params.prompt[0].text)
          if(mode==='cancel')return controller.abort()
          if(mode==='tool')return emit({jsonrpc:'2.0',id:10,method:'session/request_permission',params:{}})
          if(mode==='quota')return emit({jsonrpc:'2.0',id,error:{message:'rate_limit '+example}})
          if(mode==='malformed')return proc.stdout.write(example+'\n')
          const chunk=(text:string,sessionId='123')=>emit({jsonrpc:'2.0',method:'session/update',params:{
            sessionId,update:{sessionUpdate:'agent_message_chunk',content:{type:'text',text}}
          }})
          chunk(example,'wrong-session')
          if(mode==='oversize')return chunk('ç'.repeat(1_000_000))
          chunk('{"text":')
          rpc({stopReason:mode==='bad'?'max_tokens':'end_turn'})
          if(mode==='slow')setTimeout(()=>chunk('"cerâmica"}'),350)
          else chunk('"cerâmica"}')
        }
      })
    })
    proc.stdin.on('finish',()=>{
      if(acp||done)return
      let code=0
      const cmd=args.join(' ')
      if(cmd==='--version'||cmd==='--no-auto-update version')proc.stdout.write('Client v2.1.320\n')
      else if(args.includes('--help')){
        const ordinary=flags.replace('--safe-mode','').replace('--max-turns','').replace('--disallowedTools','--disallowed-tools')
        const prefixes=flags.replace('--output-format','--output-format-example').replace('--deny ','--deny-example ')
        proc.stdout.write(mode==='old'?'--help':mode==='prefix'?prefixes:ordinary)
      }
      else if(cmd==='auth status'||cmd==='--no-server login --status'){
        const authMethod=mode==='api-key'?'api_key':mode==='third-party'?'third_party':mode==='unknown-auth'?'other':'claude.ai'
        emit({loggedIn:mode!=='no-login',authMethod,email:example})
        code=mode==='no-login'?1:0
      }else if(cmd==='--no-server models'){
        proc.stdout.write(mode==='no-model'?'gemini-helium-medium-other':'gemini-helium-medium   Gemini Helium (Medium)\n')
      }else if(cmd.includes('inspect --json')){
        emit({hooks:mode==='extensions'?[{command:example}]:[],plugins:mode==='plugins'?[example]:[],mcp_servers:mode==='mcp'?{custom:{}}:{}})
      }else{
        inputs.push(input)
        if(mode==='cancel')return controller.abort()
        const structured_output=mode==='missing-field'?undefined:payload
        if(mode==='quota'||mode==='unavailable'){code=1;proc.stderr.write((mode==='quota'?'rate_limit':'model_not_found')+' '+example)}
        else if(mode==='oversize')proc.stdout.write('ç'.repeat(1_000_000)+'!')
        else if(mode==='bad'||mode==='malformed'){proc.stderr.write(example);proc.stdout.write('malformed '+example)}
        else if(p==='claude-code'){
          emit({type:'result',subtype:mode==='tool'?'error_max_turns':'success',is_error:mode==='tool',
            permission_denials:mode==='denied'?[{tool_name:'Read'}]:[],result:JSON.stringify(payload),structured_output})
        }else{
          emit({event:'init',conversation_id:'A',init:{model:'gemini-helium-medium',permission_mode:mode==='blocked'?'always-proceed':'strict'}})
          if(mode==='tool')emit({event:'step_update',step_update:{step_type:'tool'}})
          if(mode==='subagent')emit({event:'step_update',step_update:{subagent_info:{}}})
          if(mode==='success')emit({event:'step_update',step_update:{}})
          const last={event:'result',result:{conversation_id:mode==='extra-session'?'B':'A',status:'SUCCESS',response:JSON.stringify(payload),structured_output}}
          if(mode!=='truncated')emit(last)
          if(mode==='many')emit(last)
        }
      }
      done=true
      proc.emit('close',code)
    })
    return proc
  })
  return {calls,inputs,dirs,controller}
}

for(const p of fixtures){
  test(p+' · confirma login sem pedido e recebe JSON só por stdin em sessão isolada',async t=>{
    const {calls,inputs,dirs}=await mockClient(t,p)
    const status=await detectCli(p)
    assert.equal(status.available,true,status.detail)
    assert.equal(status.version,'2.1.320')
    assert.equal(status.source,'PATH')
    assert.match(status.detail,/detectado/)
    assert(!JSON.stringify(status).includes(example))
    assert.equal(inputs.length,0)
    assert(!calls.some(c=>c.includes('--print')||c.includes('stream-json')))
    const phases:string[]=[]
    assert.deepEqual(JSON.parse(await runCli(p,question,schema,undefined,undefined,undefined,phase=>phases.push(phase))),payload)
    assert.deepEqual(phases,p==='antigravity'?['processing','receiving']:['receiving'])
    assert.equal(inputs.length,1)
    const args=calls.at(-1)!
    if(p==='claude-code'){
      assert.equal(args[args.indexOf('--tools')+1],'')
      assert(args.includes('--safe-mode')&&args.includes('--no-session-persistence')&&args.includes('--strict-mcp-config'))
      assert.equal(inputs[0],question)
    }else if(p==='antigravity'){
      const controls=JSON.parse(args[args.indexOf('--settings')+1])
      assert.equal(controls.useG1Credits,false)
      assert.equal(controls.toolPermission,'strict')
      assert(controls.permissions.deny.includes('command(*)')&&controls.permissions.deny.includes('mcp(*)')&&controls.permissions.deny.includes('download_url(*)'))
      assert.deepEqual(JSON.parse(inputs[0]),{event:'user',message:{content:question}})
    }else{
      assert(args.includes('--no-memory')&&args.includes('--disable-web-search')&&args.includes('--deny'))
      assert.equal(args[args.indexOf('--tools')+1],'read_file')
      assert.equal(args[args.indexOf('--deny')+1],'Read')
      assert(inputs[0].includes(question)&&inputs[0].includes(JSON.stringify(schema)))
    }
    for(const dir of dirs)await assert.rejects(fs.access(dir))
  })
  test(p+' · bloqueia login ausente sem transmitir dados',async t=>{
    const {inputs}=await mockClient(t,p,'no-login')
    const state=await detectCli(p)
    assert(!state.available)
    assert.match(state.detail,/entre na sua conta/)
    assert(!JSON.stringify(state).includes(example))
    await assert.rejects(runCli(p,question,schema),/entre na sua conta/)
    assert.equal(inputs.length,0)
  })
  test(p+' · bloqueia cliente sem os controles necessários',async t=>{
    const {inputs}=await mockClient(t,p,'old')
    await assert.rejects(runCli(p,question,schema),/Atualize/)
    assert.equal(inputs.length,0)
  })
  test(p+' · recusa resultado de execução de ferramenta ou incompleta',async t=>{
    await mockClient(t,p,'tool')
    await assert.rejects(runCli(p,question,schema),/chat/)
  })
  test(p+' · rejeita texto malformado e não divulga diagnósticos',async t=>{
    await mockClient(t,p,'bad')
    await assert.rejects(runCli(p,question,schema),e=>e instanceof Error&&!e.message.includes(example))
  })
  test(p+' · aceita cancelamento em execução',async t=>{
    const {controller,dirs}=await mockClient(t,p,'cancel')
    await assert.rejects(runCli(p,question,schema,controller.signal),/interrompida/)
    for(const dir of dirs)await assert.rejects(fs.access(dir))
  })
  test(p+' · troca de acesso ou versão exige novo teste antes do envio',async t=>{
    const {inputs}=await mockClient(t,p)
    const {auth,version}=await detectCli(p)
    await assert.rejects(runCli(p,question,schema,undefined,'outro',version),/mudou/)
    await assert.rejects(runCli(p,question,schema,undefined,auth,'1.0.0'),/mudou/)
    assert.equal(inputs.length,0)
  })
  for(const [mode,reason] of [['prefix',/Atualize/],['quota',/limites/],['oversize',/JSON/],['malformed',/JSON/]] as const){
    test(p+' · '+mode+' sem divulgar dados',async t=>{
      await mockClient(t,p,mode)
      await assert.rejects(runCli(p,question,schema),e=>e instanceof Error&&reason.test(e.message)&&!e.message.includes(example))
    })
  }
}
for(const p of ['antigravity','grok-build'] as const){
  test(p+' · recusa automações adicionais detectadas',async t=>{
    const {inputs}=await mockClient(t,p,'extensions')
    assert(!(await detectCli(p)).available)
    await assert.rejects(runCli(p,question,schema),/automações/)
    assert.equal(inputs.length,0)
  })
}
test('antes de iniciar, rejeita script no lugar do executável, caminho arbitrário, texto longo e cancelamento',async t=>{
  const {calls}=await mockClient(t,'claude-code','wrapper')
  await assert.rejects(runCli('claude-code',question,schema),/nativo/)
  await assert.rejects(runCli('outro' as ExtraCli,question,schema),/inválido/)
  await assert.rejects(runCli('grok-build','á'.repeat(125_001),schema),/250 kB/)
  await assert.rejects(runCli('antigravity',question,schema,AbortSignal.abort()),/interrompida/)
  assert.equal(calls.length,0)
})

for(const p of ['claude-code','antigravity'] as const){
  test(p+' · recusa JSON em texto livre sem structured_output',async t=>{
    await mockClient(t,p,'missing-field')
    await assert.rejects(runCli(p,question,schema),/JSON/)
  })
  test(p+' · modelo não disponível é diferente de retorno malformado',async t=>{
    await mockClient(t,p,'unavailable')
    await assert.rejects(runCli(p,question,schema),/modelo solicitado/)
  })
}
for(const p of ['grok-build','antigravity'] as const)for(const mode of ['plugins','mcp'] as const){
  test(p+' · bloqueia '+mode+' antes do pedido',async t=>{
    const {inputs}=await mockClient(t,p,mode)
    await assert.rejects(runCli(p,question,schema),/automações/)
    assert.equal(inputs.length,0)
  })
}
for(const [mode,auth] of [['api-key',/cobrança por uso/],['third-party',/Provedor externo/]] as const){
  test('Claude · identifica '+mode+' antes do teste',async t=>{
    const {inputs}=await mockClient(t,'claude-code',mode)
    const state=await detectCli('claude-code')
    assert.match(state.auth!,auth)
    assert.equal(inputs.length,0)
    assert.deepEqual(JSON.parse(await runCli('claude-code',question,schema,undefined,state.auth,state.version)),payload)
  })
}
for(const [p,mode,reason,before] of [
  ['claude-code','unknown-auth',/Atualize/,true],['claude-code','denied',/ferramenta/,false],
  ['antigravity','no-model',/modelo solicitado/,true],['antigravity','truncated',/JSON/,false],
  ['antigravity','many',/JSON/,false],['antigravity','extra-session',/JSON/,false],
  ['antigravity','subagent',/ferramenta/,false],['antigravity','blocked',/ferramenta/,false],
  ['grok-build','no-auth-result',/entre na sua conta/,true],['grok-build','unsupported-acp',/Atualize/,true],
] as const){
  test(p+' · recusa '+mode,async t=>{
    const {inputs}=await mockClient(t,p,mode)
    await assert.rejects(runCli(p,question,schema),reason)
    assert.equal(inputs.length,before?0:1)
  })
}
test('Grok · espera os últimos trechos de texto depois de end_turn',async t=>{
  const {inputs}=await mockClient(t,'grok-build','slow')
  const prompt=question+'\n'+JSON.stringify(schema)
  assert.deepEqual(JSON.parse(await runCli('grok-build',prompt,schema)),payload)
  assert.deepEqual(inputs,[prompt])
})
