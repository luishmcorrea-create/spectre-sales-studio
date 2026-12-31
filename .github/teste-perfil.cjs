// Diagnóstico com entrada fictícia. Registra apenas tempos e etapas, sem imprimir os dados.
const {spawn}=require('node:child_process')
const {join}=require('node:path')
const {mkdirSync,realpathSync}=require('node:fs')
const temp=realpathSync.native(process.env.RUNNER_TEMP)
const root=process.env.SystemRoot
const system=join(root,'System32')
const program=join(system,'WindowsPowerShell','v1.0','powershell.exe')
const simple={SystemRoot:root,WINDIR:root,TEMP:temp,TMP:temp,PSModulePath:join(system,'WindowsPowerShell','v1.0','Modules')}
const paths={...simple,PATH:system,ComSpec:join(system,'cmd.exe'),SystemDrive:process.env.SystemDrive}
const local={...paths,USERPROFILE:join(temp,'user'),APPDATA:join(temp,'user','Roaming'),LOCALAPPDATA:join(temp,'user','Local')}
for(const d of [local.APPDATA,local.LOCALAPPDATA])mkdirSync(d,{recursive:true})
const env={...simple}
for(const k of ['USERNAME','USERPROFILE','APPDATA','LOCALAPPDATA','ComSpec','SystemDrive','ProgramFiles','ProgramData','ProgramFiles(x86)','CommonProgramFiles','ALLUSERSPROFILE','PROCESSOR_ARCHITECTURE','HOMEDRIVE','HOMEPATH','PUBLIC','OS','USERDOMAIN','COMPUTERNAME','PATHEXT','NUMBER_OF_PROCESSORS'])if(process.env[k])env[k]=process.env[k]
env.PATH=system
const script=String.raw`
$ErrorActionPreference = 'Stop'
[Console]::Write('A')
try {
  Add-Type -AssemblyName System.Security
  [Console]::Write('B')
  $scope = [System.Security.Cryptography.DataProtectionScope]::CurrentUser
  $purpose = [System.Text.Encoding]::ASCII.GetBytes('Spectre CI')
  $stream = [System.IO.MemoryStream]::new()
  [Console]::Write('C')
  [Console]::OpenStandardInput().CopyTo($stream)
  $inputBytes = $stream.ToArray()
  [Console]::Write('D')
  $result = [System.Security.Cryptography.ProtectedData]::Protect($inputBytes,$purpose,$scope)
  [Console]::Write('E')
  $inputBytes = [System.Security.Cryptography.ProtectedData]::Unprotect($result,$purpose,$scope)
  if($inputBytes.Length -ne 5){ exit 2 }
  [Console]::Write('F')
} catch { exit 1 }
`
async function check(name,vars,exe=program,cwd=root) {
 return new Promise(ok=>{
  const start=Date.now(),child=spawn(exe,['-NoLogo','-NoProfile','-NonInteractive','-Command',script],
    {cwd,env:vars,windowsHide:true,stdio:['pipe','pipe','ignore']})
  const frames=[]
  child.stdout.on('data',bytes=>frames.push([String(bytes).replace(/[^ABCDEF]/g,''),Date.now()-start]))
  child.stdin.on('error',()=>{})
  child.stdin.end('abcde')
  const timer=setTimeout(()=>child.kill(),28000)
  child.once('error',()=>{})
  child.once('close',code=>{clearTimeout(timer);console.log(name,code,Date.now()-start,JSON.stringify(frames));ok()})
 })
}
async function main(){
 await Promise.all([check('minimo',simple),check('padrao',env),check('perfil',local),check('caminhos',paths)])
 await Promise.all([check('temp',simple,program,temp),check('padrao2',env),check('core',local,join(process.env.ProgramFiles,'PowerShell','7','pwsh.exe')),check('minimo2',simple)])
}
main()

