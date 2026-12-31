// Instalação opcional por perfil. A execução portátil não chama este arquivo.
import {homedir} from 'node:os'
import {join,dirname,resolve,sep,isAbsolute} from 'node:path'
import {readFile,writeFile,mkdir,lstat,chmod} from 'node:fs/promises'
import {createHash} from 'node:crypto'

async function install() {
  const from=import.meta.dirname
  const mac=process.platform==='darwin'
  const home=homedir()
  if(!['darwin','linux'].includes(process.platform)||process.getuid?.()===0||!isAbsolute(home)||/[\r\n]/.test(home))
    throw Error('Use sua conta pessoal no macOS ou no Linux.')
  const dest=join(home,...(mac?['Applications','Spectre Sales Studio']:['.local','share','spectre-sales-studio']))
  const entries=JSON.parse(await readFile(join(from,'manifest.json'),'utf8'))
  if(entries.platform!==process.platform||entries.arch!==process.arch)throw Error('Confira a plataforma e a arquitetura.')
  await mkdir(dirname(dest),{recursive:true,mode:0o700})
  // Reservar pasta nova de forma exclusiva. Uma instalação anterior nunca é apagada.
  try {await mkdir(dest,{mode:0o700})}
  catch (error) {
    if(error.code==='EEXIST')throw Error('A pasta do Spectre já existe. Abra a cópia instalada ou use outra versão no modo portátil.')
    throw error
  }
  for(const [name,hash] of Object.entries(entries.files)){
    const src=resolve(from,name), target=resolve(dest,name)
    if(!src.startsWith(from+sep)||!target.startsWith(dest+sep)||!(await lstat(src)).isFile())throw Error('Arquivo inesperado.')
    const data=await readFile(src)
    if(createHash('sha256').update(data).digest('hex')!==hash)throw Error('Confira a integridade dos arquivos extraídos.')
    await mkdir(dirname(target),{recursive:true,mode:0o700})
    const executable=name==='runtime/node'||name==='Abrir Spectre.sh'||name==='Abrir Spectre.command'
    await writeFile(target,data,{flag:'wx',mode:0o600})
    if(executable)await chmod(target,0o700)
  }
  if(!mac){
    const launch=join(dest,'Abrir Spectre.sh')
    const menu=join(home,'.local','share','applications')
    // Quoting conforme a especificação Desktop Entry, sem interpolação de shell.
    if(!/["\\`$%]/.test(dest)){
      try {
        await mkdir(menu,{recursive:true,mode:0o700})
        await writeFile(join(menu,'spectre-sales-studio.desktop'),[
          '[Desktop Entry]','Type=Application','Name=Spectre Sales Studio','Terminal=true',
          'Exec="'+launch+'"','Icon='+join(dest,'app','public','ui','orbita.png'),'Categories=Office;Presentation;',''
        ].join('\n'),{flag:'wx',mode:0o600})
      }catch{console.error('Use Abrir Spectre.sh na pasta instalada. O atalho do menu não pôde ser criado.')}
    }
  }
  process.stdout.write(dest)
}

install().catch(error=>{
  console.error(error.code?'Confira espaço e permissão na sua pasta pessoal.':error.message)
  process.exitCode=1
})
