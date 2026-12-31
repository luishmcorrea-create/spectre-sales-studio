// Windows x64. Usar o projeto compilado e as dependências resolvidas pelo lockfile.
import fs from 'node:fs'
import path from 'node:path'
import { createHash } from 'node:crypto'
import { execFileSync } from 'node:child_process'
import { createRequire } from 'node:module'
import { performance } from 'node:perf_hooks'

const start = performance.now()
if(process.platform!=='win32'||process.arch!=='x64')throw Error('Execute o build no Windows x64.')
const dir = import.meta.dirname, work=path.join(dir,'.work')
const dist=path.resolve(dir,'../dist'), source=path.resolve(dir,'../..')
const pkg=JSON.parse(fs.readFileSync(path.join(source,'package.json'),'utf8'))
const root=path.join(work,'app')
const sharp=createRequire(path.join(source,'package.json'))('sharp')

const bin=(file,...args)=>execFileSync(file,args,{cwd:dir,stdio:'inherit',windowsHide:true})
const digest=(file)=>createHash('sha256').update(fs.readFileSync(file)).digest('hex')
const copy=(a,b)=>{fs.mkdirSync(path.dirname(b),{recursive:true});fs.copyFileSync(a,b)}
for (const dest of [dist,work]) fs.mkdirSync(dest,{recursive:true})
if(fs.lstatSync(work).isSymbolicLink()||fs.lstatSync(dist).isSymbolicLink())throw Error('Destino de compilação não permitido.')
if(fs.existsSync(root)){
  if(path.dirname(root)!==work||path.basename(root)!=='app'||fs.lstatSync(root).isSymbolicLink())throw Error('Pasta inválida.')
  fs.rmSync(root,{recursive:true,force:true,maxRetries:3})
}
fs.mkdirSync(root)
// Reutiliza só o ZIP oficial com o SHA-256 publicado pelo Node.js para esta versão.
const node='node-v24.24.0-win-x64', archive=path.join(work,node+'.zip')
const official='97cde0e6f2bfc44422cdb37ea507ca06f257b8bd70852ee532d44684e46561fc'
if(!fs.existsSync(archive)){
  const reply=await fetch('https://nodejs.org/dist/v24.24.0/'+node+'.zip',{redirect:'error'})
  if(!reply.ok)throw Error('Falha ao baixar o Node.js oficial.')
  fs.writeFileSync(archive,Buffer.from(await reply.arrayBuffer()),{flag:'wx'})
}
if(digest(archive)!==official)throw Error('O arquivo do Node.js não corresponde ao SHA-256 esperado.')
const tar=path.join(process.env.WINDIR,'System32/tar.exe')
bin(tar,'-xf',archive,'-C',work,node+'/node.exe',node+'/LICENSE')
copy(path.join(work,node,'node.exe'),path.join(root,'node.exe'))
copy(path.join(work,node,'LICENSE'),path.join(root,'LICENSE-node.txt'))
// Só arquivos publicados pela interface e módulos do servidor entram no pacote.
const webFiles=['index.html','app.css','studio.css','connect.css','research.css','materials.css',
  'brand.css','narrative.css','direction.css','languages.css','proof.css',
  'ui/orbita.png','ui/eclipse.webp','ui/lentes.webp','ui/manrope.woff2','ui/instrument.woff2',
  'ui/LICENSE-manrope.txt','ui/LICENSE-instrument.txt','ui/LICENSE-lucide.txt',
  'ui/casa.json','ui/chave.json','ui/LICENSE-newsreader.txt','ui/LICENSE-archivo.txt']
for(const name of webFiles){
  const file=path.join(source,'public',name)
  if(!fs.lstatSync(file).isFile())throw Error('Recurso da interface inválido: '+name)
  copy(file,path.join(root,'public',name))
}
for(const folder of ['src','public/build/interface','public/build/src']){
  for(const entry of fs.readdirSync(path.join(source,folder),{withFileTypes:true})){
    const name=entry.name
    if(entry.isFile()&&/^[a-z][a-z0-9-]*\.(?:ts|js)$/i.test(name))copy(path.join(source,folder,name),path.join(root,folder,name))
  }
}
// A cópia acima inclui os módulos compilados. Recuse uma compilação antiga
// mesmo quando os arquivos TypeScript já estiverem no pacote do servidor.
for(const name of ['interface/locale-six','interface/link-state','interface/progress','interface/edition','interface/depth-copy','src/samples',
  'src/casa','src/chave','src/casa-layout','src/chave-layout']){
  if(!fs.statSync(path.join(root,'public/build',name+'.js'),{throwIfNoEntry:false})?.size)throw Error('Recompile a interface. Falta '+name+'.js')
}
fs.writeFileSync(path.join(root,'package.json'),JSON.stringify({name:pkg.name,type:'module',private:true,version:pkg.version,dependencies:pkg.dependencies},null,2)+'\n')
for(const name of ['LICENSE.md','THIRD_PARTY_NOTICES.md','docs/privacidade.md','docs/compatibilidade.md']){
  copy(path.join(source,name),path.join(root,name))
}
const noticesDir=path.join(source,'licenses')
for(const row of fs.readdirSync(noticesDir,{recursive:true})){
  const f=path.join(noticesDir,row)
  const st=fs.lstatSync(f)
  if(st.isSymbolicLink()||!fs.realpathSync(f).startsWith(noticesDir+path.sep))throw Error('Aviso inválido')
  if(st.isFile()&&/\.(?:txt|md)$/i.test(row))copy(f,path.join(root,'licenses',row))
}
const packages=new Map()
function visit(owner,name,optional=false){
  if(!/^(?:@[a-z0-9_-]+\/)?[a-z0-9_-]+$/i.test(name))throw Error('Dependência não suportada '+name)
  let from=owner
  for(;!fs.existsSync(path.join(from,'node_modules',name,'package.json'));from=path.dirname(from)){
    if(from===source||!from.startsWith(source+path.sep)){
      if(optional)return
      throw Error('Dependência ausente '+name)
    }
  }
  const folder=fs.realpathSync(path.join(from,'node_modules',name))
  if(!folder.startsWith(path.join(source,'node_modules')+path.sep))throw Error('Pacote fora da instalação.')
  const meta=JSON.parse(fs.readFileSync(path.join(folder,'package.json'),'utf8'))
  if(meta.name!==name)throw Error('Nome incorreto no pacote '+name)
  if(packages.has(name)){
    if(packages.get(name).version!==meta.version)throw Error('Versões incompatíveis em '+name)
    return
  }
  packages.set(name,{version:meta.version,license:meta.license})
  fs.cpSync(folder,path.join(root,'node_modules',name),{recursive:true,filter(file){
    if(path.basename(file)==='node_modules'||file.endsWith('.map'))return false
    if(fs.lstatSync(file).isSymbolicLink())throw Error('Vínculo não permitido em '+file)
    return true
  }})
  for(const dep of Object.keys(meta.dependencies||{}))visit(folder,dep)
  for(const dep of Object.keys(meta.optionalDependencies||{}))visit(folder,dep,true)
}
for(const dep of Object.keys(pkg.dependencies))visit(source,dep)
for(const dep of ['@img/sharp-win32-x64','@napi-rs/canvas-win32-x64-msvc'])if(!packages.has(dep))throw Error('Dependência nativa ausente '+dep)
copy(path.join(root,'node_modules/@napi-rs/canvas/LICENSE'),path.join(root,'node_modules/@napi-rs/canvas-win32-x64-msvc/LICENSE'))
const notices=[
  'Spectre Sales Studio | 0.1.0-beta.2 · Windows x64',
  'Node.js v24.24.0 | https://nodejs.org/dist/v24.24.0/ | Consulte LICENSE-node.txt.',
  'Manrope, Instrument Serif e Lucide | Avisos e licenças em public/ui.',
  'Newsreader | Copyright 2020 The Newsreader Project Authors | SIL OFL 1.1 | public/ui/LICENSE-newsreader.txt',
  'Archivo | Copyright 2020 The Archivo Project Authors | SIL OFL 1.1 | public/ui/LICENSE-archivo.txt',
  'Dependências de produção | Avisos e licenças acompanham cada pacote em node_modules.',
  ...[...packages].map(([name,meta])=>name+' '+meta.version+' | '+meta.license),
  'As DLLs libvips ficam separadas em node_modules/@img/sharp-win32-x64/lib.',
  'Fontes e instruções de compilação | https://github.com/lovell/sharp-libvips | https://github.com/libvips/libvips',
  'Confira licenças e obrigações de redistribuição antes de publicar o piloto.'
]
fs.writeFileSync(path.join(root,'TERCEIROS.txt'),notices.join('\r\n')+'\r\n')
// Renderiza o próprio símbolo na grade de tamanhos do formato ICO.
const ico=path.join(work,'Spectre.ico')
const sizes=[16,24,32,48,64,128,256], icons=[]
const head=Buffer.alloc(6+sizes.length*16)
head.writeUInt16LE(1,2);head.writeUInt16LE(sizes.length,4)
let offset=head.length
for(const [i,side] of sizes.entries()){
  const margin=Math.floor(side*.08)
  const symbol=await sharp(path.join(source,'public/ui/orbita.png')).resize(side-2*margin,side-2*margin,{fit:'contain',background:'#00000000'}).png().toBuffer()
  const png=await sharp({create:{width:side,height:side,channels:4,background:'#171514'}}).composite([{input:symbol,gravity:'centre'}]).png().toBuffer()
  let pos=6+i*16
  head[pos]=head[pos+1]=side%256
  head.writeUInt16LE(1,pos+4);head.writeUInt16LE(32,pos+6);head.writeUInt32LE(png.length,pos+8);head.writeUInt32LE(offset,pos+12)
  icons.push(png);offset+=png.length
}
fs.writeFileSync(ico,Buffer.concat([head,...icons]))

// Faixa de boas-vindas do NSIS renderizada a partir do símbolo do estúdio.
const width=328, height=628
const panel=await sharp(path.join(source,'public/ui/orbita.png')).toColourspace('srgb')
  .resize(width,height,{fit:'contain',background:'#171514'}).flatten({background:'#171514'}).removeAlpha().raw().toBuffer()
const bmp=Buffer.alloc(54+width*height*3)
bmp.write('BM');bmp.writeUInt32LE(bmp.length,2);bmp.writeUInt32LE(54,10);bmp.writeUInt32LE(40,14)
bmp.writeUInt32LE(width,18);bmp.writeUInt32LE(height,22);bmp.writeUInt16LE(1,26);bmp.writeUInt16LE(24,28)
bmp.writeUInt32LE(panel.length,34)
for(let y=0;y<height;y++)for(let x=0;x<width;x++){
  const i=3*(y*width+x),j=54+3*((height-y-1)*width+x)
  bmp[j]=panel[i+2];bmp[j+1]=panel[i+1];bmp[j+2]=panel[i]
}
fs.writeFileSync(path.join(work,'Spectre.bmp'),bmp)
copy(ico,path.join(root,'Spectre.ico'))
fs.writeFileSync(path.join(root,'Abrir Spectre.cmd'),fs.readFileSync(path.join(dir,'Abrir Spectre.cmd'),'utf8').replace(/\r?\n/g,'\r\n'))
const compiler=path.join(work,'nsis-3.13.zip')
const nsisURL='https://downloads.sourceforge.net/project/nsis/NSIS%203/3.13/nsis-3.13.zip'
if(!fs.existsSync(compiler)){
  let response=await fetch(nsisURL)
  if(response.headers.get('content-type')?.includes('text/html')){
    const mirror=(await response.text()).match(/data-release-url="([^"]+)"/)?.[1].replaceAll('&amp;','&')
    if(!mirror?.startsWith(nsisURL+'?'))throw Error('Não consegui confirmar o download do NSIS.')
    response=await fetch(mirror)
  }
  if(!response.ok)throw Error('Falha no download do compilador NSIS.')
  const archive=Buffer.from(await response.arrayBuffer())
  if(archive[0]!==80||archive[1]!==75)throw Error('Esperava um ZIP do NSIS.')
  fs.writeFileSync(compiler,archive,{flag:'wx'})
}
if(digest(compiler)!=='ba63dffc4410ee89193e1cb5a41989991bd77c61068da17e3156d136b7b0b3d8')throw Error('O pacote do compilador não confere.')
bin(tar,'-xf',compiler,'-C',work)
const nsis=path.join(work,'nsis-3.13')
copy(path.join(nsis,'COPYING'),path.join(root,'LICENSE-NSIS.txt'))
const cleanup=[]
function list(folder) {
  for(const part of fs.readdirSync(folder,{withFileTypes:true})){
    const name=path.join(folder,part.name)
    const relative=path.relative(root,name)
    if(!relative||relative.startsWith('..')||/[\r\n:$"]/.test(relative)||part.isSymbolicLink())throw Error('Arquivo inválido '+name)
    if(part.isDirectory())list(name)
    cleanup.push((part.isDirectory()?'RMDir':'Delete')+' "$INSTDIR\\'+relative+'"')
  }
}
list(root)
fs.writeFileSync(path.join(work,'remove-files.nsh'),cleanup.join('\r\n')+'\r\n')
const installer=path.join(dist,'Spectre-Sales-Studio-Setup-x64.exe')
bin(path.join(nsis,'Bin/makensis.exe'),'/V2','/INPUTCHARSET','UTF8','setup.nsi')
fs.writeFileSync(installer+'.sha256',digest(installer)+'  '+path.basename(installer)+'\n')
console.log({installer,bytes:fs.statSync(installer).size,packages:packages.size,seconds:(performance.now()-start)/1000})
