#!/usr/bin/env node
// Iniciador do GitHub Releases. O empacotador fixa a versão e o SHA-256 do ZIP.
import fs from 'node:fs'
import { homedir } from 'node:os'
import { join, dirname, delimiter } from 'node:path'
import { createHash } from 'node:crypto'
import { spawnSync } from 'node:child_process'

const win = process.platform === 'win32'
const root = join(homedir(), '.spectre-sales-studio')
const {version,spectreSHA256} = JSON.parse(fs.readFileSync(join(import.meta.dirname,'package.json'),'utf8'))
const folder = 'spectre-sales-studio-'+version
const source = 'https://github.com/luishmcorrea-create/spectre-sales-studio/releases/download/v'+version+'/'+folder+'-source.zip'
const registry = 'https://registry.npmjs.org/'
const pnpm = '11.25.0'
const integrity = 'XN6SW08HX3Jetx+64YpC/+eEUkeJ8ZthxzHLhyHsKKruFg4BqNWvT+2ypCzb8wDv4j2zVrDUoXtNY+EfirfJVg=='
const system = win ? join(process.env.SystemRoot,'System32') : '/usr/bin'
const tar = join(system,win?'tar.exe':'tar')
const fail = msg => { throw new Error(msg) }
const step = msg => console.log('  '+msg)
const damage = 'A instalação local mudou. Confira a pasta da versão e o guia oficial antes de instalar novamente.'

function run(program,args,cwd,env) {
  const result = spawnSync(program,args,{cwd,env,stdio:'inherit',shell:false})
  if(result.status!==0) fail(result.error?.code==='ENOENT'?'Ferramenta necessária ausente. Confira tar e unzip.':'A execução foi interrompida. Confira a mensagem anterior.')
}

async function download(url,expected,algorithm,output) {
  const response = await fetch(url,{signal:AbortSignal.timeout(180000)})
  if(!response.ok || !response.url.startsWith('https://')) fail('Falha no download ('+response.status+'). Confira a conexão.')
  const bytes = Buffer.from(await response.arrayBuffer())
  if(createHash(algorithm).update(bytes).digest(algorithm==='sha256'?'hex':'base64')!==expected)
    fail('Arquivo divergente. A instalação foi interrompida antes da extração.')
  fs.writeFileSync(output,bytes,{flag:'wx'})
}

function fingerprint(app) {
  const hash = createHash('sha256')
  function visit(dir) {
    for(const name of fs.readdirSync(join(app,dir)).sort()) {
      const file = join(dir,name), path = join(app,file), stat = fs.lstatSync(path)
      if(stat.isDirectory()) visit(file)
      else if(stat.isFile()) hash.update(file+'\0'+createHash('sha256').update(fs.readFileSync(path)).digest('hex'))
      else fail(damage)
    }
  }
  visit('.')
  return hash.digest('hex')
}

async function install(target) {
  const work = fs.mkdtempSync(join(root,'temp-'))
  try {
    const ready=join(work,'ready'), temp=join(work,'profile'), app=join(ready,folder)
    for(const path of [ready,temp]) fs.mkdirSync(path,{mode:0o700})
    // O gerenciador não recebe chaves, credenciais de registro ou arquivos de configuração pessoais.
    const env={HOME:temp,USERPROFILE:temp,LOCALAPPDATA:temp,APPDATA:temp,PNPM_HOME:temp,
      TMP:temp,TMPDIR:temp,TEMP:temp,PATH:[dirname(process.execPath),system,...(win?[]:['/bin'])].join(delimiter),
      CI:'true',NO_UPDATE_NOTIFIER:'1',npm_config_registry:registry}
    if(win) Object.assign(env,{SystemRoot:process.env.SystemRoot,windir:process.env.SystemRoot,
      ComSpec:join(system,'cmd.exe'),PROCESSOR_ARCHITECTURE:process.env.PROCESSOR_ARCHITECTURE})
    const zip=join(work,'app.zip'),tgz=join(work,'pnpm.tgz')
    step('Baixando o Spectre '+version+' do GitHub Releases e verificando o SHA-256…')
    await download(source,spectreSHA256,'sha256',zip)
    if(win) run(tar,['-xf',zip],ready,env)
    else run('/usr/bin/unzip',['-q',zip],ready,env)
    step('Conferindo o pnpm e preparando as dependências. Pode levar alguns minutos…')
    await download(registry+'pnpm/-/pnpm-'+pnpm+'.tgz',integrity,'sha512',tgz)
    run(tar,['-xf',tgz],work,env)
    run(process.execPath,[join(work,'package/bin/pnpm.mjs'),'install','--frozen-lockfile','--ignore-scripts',
      '--ignore-workspace','--config.ignore-pnpmfile=true','--config.node-linker=hoisted',
      '--config.registry='+registry,'--store-dir='+join(work,'store'),'--reporter=append-only'],app,env)
    // Os atalhos e os metadados do pnpm contêm caminhos temporários.
    const modules=join(app,'node_modules')
    for(const name of fs.readdirSync(modules)) if(name.startsWith('.')) fs.renameSync(join(modules,name),join(work,name))
    step('Preparando a interface…')
    run(process.execPath,['--no-global-search-paths','node_modules/typescript/bin/tsc','-p','interface'],app,env)
    // Conservar apenas dependências de execução.
    for(const name of ['typescript','@types','undici-types']) fs.renameSync(join(modules,name),join(work,name))
    fs.writeFileSync(join(ready,'checksum.txt'),fingerprint(app),{flag:'wx'})
    if(fs.existsSync(target)) fail('Outra instalação foi criada em paralelo. Execute o comando novamente.')
    fs.renameSync(ready,target)
  } finally {
    if(dirname(work)===root && fs.lstatSync(work).isDirectory() && dirname(fs.realpathSync(work))===fs.realpathSync(root))
      fs.rmSync(work,{recursive:true,force:true,maxRetries:3})
  }
}

async function main() {
  if(Number(process.versions.node.split('.')[0])<24) fail('Use Node.js 24 com npm ou abra o ZIP oficial para Windows x64.')
  if(!/^[a-f0-9]{64}$/.test(spectreSHA256)) fail('Use o pacote spectre.tgz do GitHub Releases.')
  fs.mkdirSync(root,{recursive:true,mode:0o700})
  if(!fs.lstatSync(root).isDirectory()) fail(damage)
  const target=join(root,version+'-'+process.platform+'-'+process.arch+'-'+spectreSHA256.slice(0,12))
  const app=join(target,folder)
  if(!fs.existsSync(target)) await install(target)
  else {
    step('Conferindo a instalação local…')
    if(!fs.lstatSync(target).isDirectory() || !fs.lstatSync(app).isDirectory() ||
       fingerprint(app)!==fs.readFileSync(join(target,'checksum.txt'),'utf8')) fail(damage)
  }
  step('Abrindo o Spectre. Para reabrir depois, repita o comando.')
  const env={...process.env}
  for(const key of Object.keys(env)) if(/^(npm_|node_options$|node_path$)/i.test(key)) delete env[key]
  run(process.execPath,['--no-global-search-paths','src/server.ts',...(env.SPECTRE_NO_OPEN==='1'?[]:['--open'])],app,env)
}
main().catch(err=>{
  step(err.code==='ENOSPC'?'Espaço insuficiente.':err.code==='ENOENT'?damage:err.message)
  process.exitCode=1
})

