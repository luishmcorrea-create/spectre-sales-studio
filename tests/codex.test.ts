import test, { type TestContext } from 'node:test'
import assert from 'node:assert/strict'
import childProcess, {type SpawnOptions} from 'node:child_process'
import { EventEmitter } from 'node:events'
import fs from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { basename, delimiter, join } from 'node:path'
import { PassThrough } from 'node:stream'
import { detectCodex, executable, runCodex } from '../src/codex.ts'

const schema = {
  type: 'object', additionalProperties: false, required: ['text'],
  properties: { text: { type: 'string' } },
}

function pathFor(t:TestContext, value:string){
  const saved=process.env.PATH
  process.env.PATH=value
  t.after(()=>{if(saved===undefined)delete process.env.PATH;else process.env.PATH=saved})
}
const win=process.platform==='win32'
const name=win?'codex.exe':'codex'
const app=String.raw`C:\Program Files\WindowsApps\OpenAI.Codex_26.1218.14179.0_x64__2p2nqsd0c76g0`
const flags='--ignore-user-config --no-read-memories --no-subagents --web-search --output-schema --ephemeral --json --sandbox --effort --skip-git-repo-check --config --disable --color'
function fakeCli(t:TestContext,status='Logged in using ChatGPT',ok=true,install=app,events?:object[]){
  const calls:string[][]=[]
  t.mock.method(childProcess,'spawn',(file:string,args:string[],opts:SpawnOptions)=>{
    assert.equal(opts.shell,false)
    assert.equal(opts.windowsHide,true)
    assert.equal(opts.env?.OPENAI_API_KEY,undefined)
    calls.push(args)
    const proc=Object.assign(new EventEmitter(),{stdin:new PassThrough(),stdout:new PassThrough(),stderr:new PassThrough(),kill(){}})
    proc.stdin.on('finish',()=>{
      let code=0
      if(basename(file)==='powershell.exe'){
        assert.deepEqual(args.slice(0,4),['-NoLogo','-NoProfile','-NonInteractive','-Command'])
        assert.match(args[4],/Get-AppxPackage -Name OpenAI\.Codex/)
        assert.match(args[4],/PackageFamilyName/)
        assert.match(args[4],/SignatureKind/)
        proc.stdout.write(install+'\n')
      }else{
        assert.equal(basename(file),name)
        if(args[0]==='--version')proc.stdout.write('codex-cli 1.2.3\n')
        else if(args.join(' ')==='exec --help')proc.stdout.write(flags)
        else if(args[0]==='exec'&&events){
          assert.equal(args.at(-1),'-')
          assert(!args.includes('conteúdo sintético'))
          for(const option of flags.split(' '))assert(args.includes(option==='--config'?'-c':option))
          for(const event of events){
            const line=JSON.stringify(event)+'\n'
            proc.stdout.write(line.slice(0,13))
            proc.stdout.write(line.slice(13))
          }
        }
        else{
          assert.deepEqual(args,['login','status'])
          proc.stderr.write(status+'\n')
          if(!ok)code=1
        }
      }
      proc.emit('close',code)
    })
    return proc
  })
  return calls
}

test('recusa texto vazio, excesso e cancelamento anterior sem abrir o Codex', async () => {
  await assert.rejects(runCodex('   ', schema), /250 kB/)
  await assert.rejects(runCodex('ç'.repeat(125_001), schema), /250 kB/)
  await assert.rejects(runCodex('teste', schema, AbortSignal.abort()), /interrompida/)
})

test('sem binário no PATH nem nos locais conhecidos, oferece chat e preserva os dados', async t=>{
  pathFor(t,['.',process.cwd(),'codex.cmd'].join(delimiter))
  // Nenhuma variável de simulação nem caminho de teste é exposto no conector do produto.
  t.mock.method(fs,'realpath',async()=>{throw Error('Nenhuma instalação disponível')})
  const calls=fakeCli(t)
  const status=await detectCodex()
  assert.equal(status.available,false)
  assert.match(status.detail,/chat/)
  await assert.rejects(runCodex('Não exibir esta amostra',schema),error=>
    error instanceof Error&&/chat/.test(error.message)&&!/amostra/.test(error.message))
  assert.ok(calls.every(args=>args[0]==='-NoLogo'))
})
for(const [label,reply,kind] of [
  ['conta ChatGPT','Logged in using ChatGPT\nperfil-teste@example.invalid','ChatGPT'],
  ['login por API','API key configured - sk-SECRET\nAuthentication is checked when you send a request.','Chave de API · cobrança por uso'],
  ['login por token','Logged in using access token\nsk-SECRET','Outro método de acesso'],
]){
  test('status com '+label+' expõe somente a origem e o tipo, sem consumir cota',async t=>{
    const dir=await fs.mkdtemp(join(tmpdir(),'prism-login-'))
    t.after(()=>fs.rm(dir,{force:true,recursive:true}))
    await fs.writeFile(join(dir,name),'',{mode:0o700})
    pathFor(t,['.',process.cwd(),'"'+dir+'"'].join(delimiter))
    const calls=fakeCli(t,reply)
    const result=await detectCodex()
    assert(result.available)
    assert.equal(result.source,'PATH')
    assert.equal(result.auth,kind)
    assert(!JSON.stringify(result).includes(dir))
    assert.doesNotMatch(JSON.stringify(result),/SECRET|example\.invalid/)
    if(kind.startsWith('Chave'))assert.match(result.detail,/cobrança/)
    assert.deepEqual(calls,[['--version'],['exec','--help'],['login','status']])
    assert.equal(await executable(),await fs.realpath(join(dir,name)))
  })
}

test('sem PATH, valida o endereço conhecido da plataforma e orienta sobre login expirado',async t=>{
  pathFor(t,'')
  const target=win?join(app,'app','resources',name):process.platform==='darwin'?'/Applications/Codex.app/Contents/Resources/codex':'/usr/local/bin/codex'
  t.mock.method(fs,'realpath',async(file:string)=>{
    if(file!==target)throw Error('Ausente')
    return target
  })
  t.mock.method(fs,'stat',async()=>({isFile:()=>true,mode:0o700}))
  t.mock.method(fs,'access',async()=>{})
  fakeCli(t,'Login failed sk-SECRET',false)
  const result=await detectCodex()
  assert(!result.available)
  assert.match(result.source||'',win?/Microsoft Store/:process.platform==='darwin'?/macOS/:/Instalação local/)
  assert.match(result.detail,/entre na sua conta/)
  assert.doesNotMatch(JSON.stringify(result),/SECRET/)
})

test('ignora localização inválida ou não local devolvida pela consulta Appx',{skip:!win},async t=>{
  pathFor(t,'')
  const calls=fakeCli(t,'',true,'\\\\servidor\\WindowsApps\\OpenAI.Codex_24.0.0.0_x64__2p2nqsd0c76g0')
  const result=await detectCodex()
  assert(!result.available)
  assert.equal(calls.length,1)
  assert.equal(calls[0][0],'-NoLogo')
})

test('não segue atalho que aponta para script de shell',async t=>{
  pathFor(t,tmpdir())
  t.mock.method(fs,'realpath',async()=>join(tmpdir(),'codex.cmd'))
  const calls=fakeCli(t)
  await assert.rejects(executable(),/chat/)
  assert.ok(calls.every(args=>args[0]==='-NoLogo'))
})

// Optional online test. Only synthetic text goes to the provider. This consumes account usage.
test('Codex local devolve JSON com a palavra pedida', { skip: process.env.PRISM_TEST_CODEX !== '1' }, async () => {
  const status = await detectCodex()
  assert.ok(status.available, status.detail)
  const reply = await runCodex('Retorne exatamente a palavra “cerâmica” no campo text.', schema)
  assert.deepEqual(JSON.parse(reply), { text: 'cerâmica' })
})

test('eventos JSONL do Codex exigem conclusão sem falha, operação externa ou evento posterior',async t=>{
 const dir=await fs.mkdtemp(join(tmpdir(),'spectre-events-'))
 t.after(()=>fs.rm(dir,{force:true,recursive:true}))
 await fs.writeFile(join(dir,name),'',{mode:0o700})
 pathFor(t,dir)
 const message={type:'item.completed',item:{type:'agent_message',text:'{"text":"cerâmica"}'}}
 const end={type:'turn.completed'}
 const events:object[]=[message,end]
 const calls=fakeCli(t,undefined,true,app,events)
 const send=()=>runCodex('conteúdo sintético',schema)
 assert.deepEqual(JSON.parse(await send()),{text:'cerâmica'})
 const signals:unknown[][]=[]
 const track=()=>runCodex('conteúdo sintético',schema,undefined,undefined,undefined,(...args)=>{signals.push(args)})
 await track()
 assert.deepEqual(signals,[])
 events.unshift({type:'thread.started',thread_id:'privado'},{type:'turn.started'},{type:'turn.started'})
 assert.deepEqual(JSON.parse(await track()),{text:'cerâmica'})
 assert.deepEqual(signals,[[]],'O início confirmado gera um único sinal, sem conteúdo nem identificadores.')
 for(const invalid of [[message],[end],[message,end,message],[{type:'turn.failed'},message,end],
    ...['command_execution','file_change','mcp_tool_call','web_search','collab_tool_call'].map(type=>[{type:'item.started',item:{type}},message,end])]){
   events.splice(0,events.length,...invalid)
   await assert.rejects(send())
 }
 const previous=calls.filter(args=>args[0]==='exec'&&args.includes('--json')).length
 await assert.rejects(runCodex('conteúdo sintético',schema,undefined,'ChatGPT','versão anterior'),/terminal mudou/)
 assert.equal(calls.filter(args=>args[0]==='exec'&&args.includes('--json')).length,previous)
})

