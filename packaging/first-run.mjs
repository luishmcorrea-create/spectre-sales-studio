// Entrada exclusiva do ZIP de código para Windows x64. Não usa o Node, pnpm,
// node_modules ou arquivos de configuração de pacotes instalados pelo usuário.
import fs from 'node:fs'
import { join, dirname, resolve } from 'node:path'
import { spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'

const source=resolve(import.meta.dirname,'..')
const cache=join(process.env.LOCALAPPDATA,'Spectre','codigo')
const system=join(process.env.SystemRoot,'System32')
const registry='https://registry.npmjs.org/'
const pnpm='11.25.0'
const integrity='XN6SW08HX3Jetx+64YpC/+eEUkeJ8ZthxzHLhyHsKKruFg4BqNWvT+2ypCzb8wDv4j2zVrDUoXtNY+EfirfJVg=='
// SHA-256 dos pacotes Windows x64 desta edição, sem os metadados locais do pnpm.
const modules='8a69ab3a6bdb20214bb4b4f9d0ef661e83b3f4ee61f47919d4278c9706809739'
const runtime='a45c6671e72544b150e6a65e2e9bf25d7e483fda207223fbd041aaa8f63e6798'
const pinned={
  'package.json':'9850b03e5f6da7e0559460520b9903a34dc314dc177d683dc5b37679078f28e4',
  'pnpm-lock.yaml':'320884a89c20842bdc2efec5c76135b1aefda8b79872e058f7de2d1aa42e2b80'
}
const hash=bytes=>createHash('sha256').update(bytes).digest('hex')
const message=text=>console.log('  '+text)
const fail=text=>{throw new Error(text)}
const damaged='A cópia local mudou ou está incompleta. Confira a origem e siga docs/windows.md.'

function folder(dir){
  if(!fs.lstatSync(dir).isDirectory())fail(damaged)
}

function checkFiles(base,expected){
  const sum=createHash('sha256')
  function visit(dir){
    folder(join(base,dir))
    for(const name of fs.readdirSync(join(base,dir)).sort()){
      const file=join(dir,name), full=join(base,file), info=fs.lstatSync(full)
      if(info.isDirectory()){
        if(file==='node_modules')sum.update(verifyModules(base))
        else visit(file)
      }else if(info.isFile()){
        const bytes=fs.readFileSync(full), original=expected?.get(file.replaceAll('\\','/'))
        if(original&&!original.equals(bytes))fail(damaged)
        sum.update(file+'\0'+hash(bytes))
      }
      else fail(damaged)
    }
  }
  visit('.')
  return sum.digest('hex')
}

function verifyModules(app,expected=runtime){
  if(checkFiles(join(app,'node_modules'))!==expected)
    fail('Os componentes instalados não correspondem a esta edição. Confira docs/windows.md.')
  return expected
}

function readSource(){
  const files=new Map()
  const include=file=>{
    const full=join(source,file)
    if(!fs.lstatSync(full).isFile())fail(damaged)
    const bytes=fs.readFileSync(full)
    if(pinned[file]&&hash(bytes.toString('utf8').replaceAll('\r\n','\n'))!==pinned[file])
      fail('A lista de componentes não corresponde a esta edição. Extraia novamente o ZIP original.')
    files.set(file,bytes)
  }
  for(const file of Object.keys(pinned))include(file)
  include('interface/tsconfig.json')
  for(const dir of ['src','interface','public','public/ui']){
    folder(join(source,dir))
    const pattern=dir.startsWith('public') ? /^[\w-]+\.(css|html|json|woff2|png|webp|txt)$/ : /^[\w-]+\.ts$/
    for(const name of fs.readdirSync(join(source,dir)).sort())if(pattern.test(name))include(dir+'/'+name)
  }
  return files
}

function run(exe,args,cwd,env,tip){
  const result=spawnSync(exe,args,{cwd,env,stdio:'inherit',shell:false})
  if(result.status!==0)fail(tip)
}

async function prepare(files,target){
  if(process.env.SPECTRE_APPROVED!=='1'){
    message('Para preparar esta cópia, vamos baixar o pnpm '+pnpm+' e os componentes de registry.npmjs.org.')
    const approval=spawnSync(join(system,'choice.exe'),['/C','SN','/N','/M','  Permitir os downloads agora? [S/N] '],{stdio:'inherit'})
    if(approval.status!==1)return false
  }
  // Pasta nova a cada tentativa, inclusive depois de uma instalação interrompida.
  const work=fs.mkdtempSync(join(cache,'tmp-'))
  const release=join(work,'ready'), app=join(release,'app')
  const tools=join(work,'tools'), profile=join(work,'profile')
  try{
    for(const dir of [app,tools,profile])fs.mkdirSync(dir,{recursive:true})
    for(const [name,bytes] of files){
      const dest=join(app,name)
      fs.mkdirSync(dirname(dest),{recursive:true})
      fs.writeFileSync(dest,bytes,{flag:'wx'})
    }
    // A instalação não herda tokens, configurações de registro ou o PATH do usuário.
    const env={SystemRoot:process.env.SystemRoot,windir:process.env.SystemRoot,
      ComSpec:join(system,'cmd.exe'),PATH:dirname(process.execPath)+';'+system,
      LOCALAPPDATA:profile,APPDATA:profile,USERPROFILE:profile,HOME:profile,
      TEMP:profile,TMP:profile,PNPM_HOME:profile,CI:'true',NO_UPDATE_NOTIFIER:'1',
      npm_config_registry:registry,PROCESSOR_ARCHITECTURE:'AMD64'}
    message('Baixando e conferindo o pnpm '+pnpm+'…')
    const response=await fetch(registry+'pnpm/-/pnpm-'+pnpm+'.tgz',{redirect:'error',signal:AbortSignal.timeout(120000)})
    if(!response.ok)fail('O npm não entregou o pnpm. Confira a conexão e tente outra vez.')
    const archive=Buffer.from(await response.arrayBuffer())
    if(createHash('sha512').update(archive).digest('base64')!==integrity)
      fail('A verificação do pnpm falhou. O arquivo não foi usado.')
    const tgz=join(work,'pnpm.tgz')
    fs.writeFileSync(tgz,archive,{flag:'wx'})
    run(join(system,'tar.exe'),['-xf',tgz],tools,env,'O Windows não conseguiu extrair o pnpm. Confira tar.exe e o espaço livre.')
    message('Preparando os componentes. Esta etapa pode levar alguns minutos…')
    run(process.execPath,[join(tools,'package/bin/pnpm.mjs'),'install','--frozen-lockfile',
      '--ignore-scripts','--ignore-workspace','--config.ignore-pnpmfile=true','--config.node-linker=hoisted',
      '--config.registry='+registry,'--store-dir='+join(work,'store'),'--reporter=append-only'],app,env,
      'Não foi possível instalar os componentes. Confira a conexão com registry.npmjs.org e o espaço livre.')
    // Não incorporar .bin, mapas e configurações com caminhos temporários.
    const deps=join(app,'node_modules')
    for(const name of fs.readdirSync(deps)){
      if(name.startsWith('.'))fs.renameSync(join(deps,name),join(work,name))
    }
    verifyModules(app,modules)
    message('Preparando as telas…')
    run(process.execPath,['--no-global-search-paths','node_modules/typescript/bin/tsc','-p','interface'],app,env,
      'Não foi possível compilar as telas. Extraia o ZIP completo em uma pasta local.')
    // A compilação terminou. Não manter o compilador e as definições de tipos.
    for(const name of ['typescript','@types','undici-types'])fs.renameSync(join(deps,name),join(work,name))
    fs.writeFileSync(join(release,'integridade.txt'),checkFiles(app,files),{flag:'wx'})
    fs.renameSync(release,target)
    return true
  }finally{
    // Só o diretório temporário exclusivo desta tentativa. Nunca o ZIP ou a biblioteca.
    if(dirname(work)===cache&&fs.lstatSync(work).isDirectory()&&
        dirname(fs.realpathSync(work))===fs.realpathSync(cache)){
      fs.rmSync(work,{recursive:true,force:true,maxRetries:2})
    }
  }
}

async function main(){
  if(process.platform!=='win32'||process.arch!=='x64'||process.version!=='v24.24.0'||
     process.execPath.toLowerCase()!==join(cache,'node-24.24.0','node.exe').toLowerCase())
    fail('Abra o arquivo Abrir Spectre.cmd na raiz da pasta extraída.')
  folder(dirname(cache))
  folder(cache)
  const files=readSource()
  const revision=createHash('sha256').update('windows-v2:'+pnpm+runtime)
  for(const [name,bytes] of files)revision.update(name+'\0'+hash(bytes))
  const target=join(cache,'app-'+revision.digest('hex').slice(0,24))
  const app=join(target,'app')
  if(fs.existsSync(target)){
    message('Conferindo os componentes salvos neste computador…')
    folder(target)
    const receipt=join(target,'integridade.txt')
    if(!fs.lstatSync(receipt,{throwIfNoEntry:false})?.isFile()||
       checkFiles(app,files)!==fs.readFileSync(receipt,'utf8'))fail(damaged)
  }else if(!await prepare(files,target))return
  const args=['--no-global-search-paths','src/server.ts']
  if(process.env.SPECTRE_NO_OPEN!=='1')args.push('--open')
  message('Abrindo o Spectre. Se a aba não aparecer, copie o endereço abaixo no navegador.')
  run(process.execPath,args,app,process.env,'Não foi possível manter o Spectre aberto. Consulte docs/windows.md.')
}

main().catch(err=>{
  if(err.code==='ENOSPC')message('Faltou espaço em disco. Libere espaço e tente outra vez.')
  else if(err instanceof TypeError||err.name==='TimeoutError')message('Confira a conexão com registry.npmjs.org e tente outra vez.')
  else if(err.code)message('Confira se o ZIP foi extraído por inteiro e se sua conta pode gravar na pasta local.')
  else message(err.message)
  process.exitCode=1
})
