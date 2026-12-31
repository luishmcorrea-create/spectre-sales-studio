import { spawn } from 'node:child_process'
import { randomUUID } from 'node:crypto'
import { lstat, mkdir, open, realpath, rename, unlink, writeFile } from 'node:fs/promises'
import { projectHome } from './storage.ts'
import { isAbsolute, join, relative, resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'

// Um segredo por provedor no perfil do Windows. Nenhuma chave é salva pela consulta de estado.
const profile = process.env.LOCALAPPDATA
const system = process.env.SystemRoot
// O nome do diretório e o propósito DPAPI são identificadores persistentes do cofre.
const directory = join(profile || '', 'PrismSalesStudio-Vault')
const providers = {
  gemini: { purpose:'Gemini', name:'o Gemini' },
  openai: { purpose:'OpenAI', name:'a OpenAI' },
  anthropic: { purpose:'Anthropic', name:'a Anthropic' },
  xai: { purpose:'xAI', name:'a xAI' },
} as const
type Provider = keyof typeof providers
function slot(provider:Provider) {
  if(typeof provider!=='string'||!Object.hasOwn(providers,provider))throw Error('Escolha um provedor de API válido.')
  return { file:join(directory,provider+'.dpapi'), ...providers[provider] }
}
const program = join(system || '', 'System32', 'WindowsPowerShell', 'v1.0', 'powershell.exe')
const roots = [fileURLToPath(new URL('../', import.meta.url)), projectHome()]
const supported = process.platform === 'win32' && !!profile && !!system &&
  /^[a-z]:\\/i.test(profile) && /^[a-z]:\\/i.test(system) &&
  roots.every(root => {
    const path = relative(root, directory)
    return isAbsolute(path) || path.startsWith('..' + sep)
  })
const failure = 'O Windows não conseguiu usar o cofre. Tente novamente ou use a chave apenas nesta sessão.'
const maxBytes = 8192
const valid = (s:string) => typeof s === 'string' && /^[!-~]{8,512}$/.test(s)

// Só constantes da tabela acima definem a finalidade de proteção. O segredo jamais
// entra nos argumentos, no ambiente, no script, no fluxo de erros ou em um arquivo de texto.
// Preservar exatamente a finalidade e o caminho anteriores do Gemini.
const prelude = (purpose:typeof providers[Provider]['purpose'])=>`
$ErrorActionPreference = 'Stop'
try {
  [void][System.Reflection.Assembly]::Load('System.Security, Version=4.0.0.0, Culture=neutral, PublicKeyToken=b03f5f7f11d50a3a')
  $scope = [System.Security.Cryptography.DataProtectionScope]::CurrentUser
  $purpose = [System.Text.Encoding]::ASCII.GetBytes('Prism Sales Studio / ${purpose} / v1')
  $stream = [System.IO.MemoryStream]::new()
  [Console]::OpenStandardInput().CopyTo($stream)
  $inputBytes = $stream.ToArray()
`
const protect = '[System.Security.Cryptography.ProtectedData]::Protect($inputBytes, $purpose, $scope)'
const release = '[System.Security.Cryptography.ProtectedData]::Unprotect($inputBytes, $purpose, $scope)'
const commands = { save: protect, read: release, probe: protect + '\n  $inputBytes = $result\n  $result = ' + release }

function dpapi(operation:keyof typeof commands, input:Buffer, purpose:typeof providers[Provider]['purpose']):Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const script = prelude(purpose) + '  $result = ' + commands[operation] + `
  [Console]::OpenStandardOutput().Write($result, 0, $result.Length)
} catch { exit 1 }
`
    const child = spawn(program, ['-NoLogo','-NoProfile','-NonInteractive','-Command',script], {
      shell:false, windowsHide:true, cwd:system, stdio:['pipe','pipe','ignore'],
      env:{ SystemRoot:system, WINDIR:system, TEMP:process.env.TEMP, TMP:process.env.TMP,
        PSModulePath:join(system!, 'System32', 'WindowsPowerShell', 'v1.0', 'Modules') },
    })
    const chunks:Buffer[]=[]
    let size=0, failed=false
    const stop=()=>{ failed=true; child.kill() }
    const timer=setTimeout(stop,10000)
    child.on('error',()=>{ failed=true })
    child.stdin.on('error',stop)
    child.stdout.on('error',stop)
    child.stdout.on('data',(part:Buffer)=>{
      size+=part.length
      if(size>maxBytes) return stop()
      chunks.push(part)
    })
    child.once('close',code=>{
      clearTimeout(timer)
      if(!failed && code===0 && size>0) resolve(Buffer.concat(chunks))
      else reject(Error(failure))
      chunks.forEach(part=>part.fill(0))
    })
    child.stdin.end(input)
  })
}

const info = (path:string)=>lstat(path).catch(e=>{ if(e.code!=='ENOENT')throw e })
async function check(file:string,create=false){
  if(!supported)throw Error(failure)
  const root=await realpath(profile!)
  if(root.toLowerCase()!==resolve(profile!).toLowerCase())throw Error(failure)
  if(create)await mkdir(directory,{mode:0o700}).catch(e=>{ if(e.code!=='EEXIST')throw e })
  const dir=await info(directory)
  if(!dir)return false
  if(!dir.isDirectory()||dir.isSymbolicLink())throw Error(failure)
  const stat=await info(file)
  if(!stat)return false
  if(!stat.isFile()||stat.isSymbolicLink()||stat.nlink!==1)throw Error(failure)
  return true
}

let probe:Promise<boolean>|undefined
export async function vaultStatus(provider:Provider='gemini'):Promise<{available:boolean,saved:boolean}> {
  const {file,purpose}=slot(provider)
  let saved=false
  try {
    saved=await check(file)
    // O teste do cofre não abre a chave existente.
    const sample=Buffer.from('Prism')
    probe ??= dpapi('probe',sample,purpose).then(b=>b.equals(sample)).catch(()=>false)
    const available=await probe
    if(!available)probe=undefined
    return {available,saved}
  } catch { return {available:false,saved} }
}

export async function saveKey(key:string,provider:Provider='gemini'):Promise<void>{
  const {file,purpose,name}=slot(provider)
  if(!valid(key))throw Error('Confira a chave d'+name+' antes de salvar.')
  const bytes=Buffer.from(key,'ascii')
  try {
    await check(file,true)
    const encrypted=await dpapi('save',bytes,purpose)
    const path=file+'.'+randomUUID()+'.tmp'
    try {
      // Somente o resultado já protegido pelo Windows é gravado, inclusive durante a troca.
      await writeFile(path,encrypted,{flag:'wx',mode:0o600})
      await rename(path,file)
    } finally { await unlink(path).catch(()=>{}) }
  } catch { throw Error(failure) }
  finally { bytes.fill(0) }
}

export async function readKey(provider:Provider='gemini'):Promise<string> {
  const {file,purpose,name}=slot(provider)
  try {
    if(!await check(file))throw Error(failure)
    const handle=await open(file,'r')
    let encrypted:Buffer
    try {
      const stat=await handle.stat()
      if(!stat.isFile()||stat.nlink!==1||!stat.size||stat.size>maxBytes)throw Error(failure)
      encrypted=await handle.readFile()
    } finally { await handle.close() }
    const bytes=await dpapi('read',encrypted,purpose)
    const key=bytes.toString('utf8')
    bytes.fill(0)
    if(!valid(key))throw Error(failure)
    return key
  } catch { throw Error('Não consegui recuperar a chave salva. Reconecte '+name+' ou continue pelo chat.') }
}

export async function forgetKey(provider:Provider='gemini'):Promise<void>{
  const {file}=slot(provider)
  if(!supported)return
  try { if(await check(file))await unlink(file) }
  catch { throw Error('Não consegui remover a chave do cofre. Confira o acesso ao perfil do Windows e tente novamente.') }
}
