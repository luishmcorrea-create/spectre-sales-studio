"""Teste da lógica de abertura e cópia. Não executa o binário de outro SO."""
from hashlib import sha256
from pathlib import Path
from runtime import HERE,OUT,WORK,CHECKS
from tempfile import TemporaryDirectory
import os,sys,subprocess,shutil,tarfile,json

bash = Path('C:/Program Files/Git/bin/bash.exe') if sys.platform=='win32' else Path('/bin/bash')
node = shutil.which('node')
if not bash.is_file() or not node:
    raise RuntimeError('O teste requer Bash e Node.js 24.')
mock = """
import os from 'node:os'
import {syncBuiltinESMExports} from 'node:module'
import { resolve } from 'node:path'
const root=resolve('perfil')
os.homedir=()=>root
syncBuiltinESMExports()
Object.defineProperty(process,'platform',{value:process.argv[1]})
Object.defineProperty(process,'arch',{value:process.argv[2]})
Object.defineProperty(process,'getuid',{value:()=>1000})
await import('./setup.mjs')
"""
def write(target,body):
    target.write_text(body,encoding='utf8',newline='\n')
    target.chmod(0o755)

def call(cwd,args,env=None,success=True):
    res=subprocess.run(args,cwd=cwd,capture_output=True,env=env,encoding='utf8',timeout=12)
    if (res.returncode==0)!=success:
        raise RuntimeError(f'{args[0]} | {res.stdout} | {res.stderr}')
    return res

def test_target(target,tmp):
    mac=target.startswith('darwin')
    system,cpu=target.split('-')
    machine='arm64' if cpu=='arm64' else 'x86_64'
    extension='.command' if mac else '.sh'
    launch='Abrir Spectre'+extension
    install='Instalar Spectre'+extension
    label=target.replace('darwin','macos')
    archive=OUT/('Spectre-Sales-Studio-'+label+'.tar.gz')
    assert sha256(archive.read_bytes()).hexdigest()==Path(str(archive)+'.sha256').read_text().split()[0]
    selected=['setup.mjs',launch,install]
    required={'app/public/ui/'+name for name in ['orbita.png','eclipse.webp','lentes.webp','manrope.woff2','instrument.woff2',
              'LICENSE-manrope.txt','LICENSE-instrument.txt','LICENSE-lucide.txt',
              'casa.json','chave.json','LICENSE-newsreader.txt','LICENSE-archivo.txt']}
    required.update('app/public/build/interface/'+name+'.js' for name in ['edition','depth-copy','progress'])
    required.add('app/src/depth.ts')
    for name in ['samples','casa','chave','casa-layout','chave-layout']:
        required.update(['app/public/build/src/'+name+'.js','app/src/'+name+'.ts'])
    required.add('TERCEIROS.txt')
    with tarfile.open(archive,mode='r|gz') as package:
        for f in package:
            assert f.name.startswith('Spectre Sales Studio/')
            name=f.name.split('/',1)[1]
            if name in required:
                assert f.isfile() and f.size>0, name
                if name=='TERCEIROS.txt':
                    notices=package.extractfile(f).read().decode('utf8')
                    for font in ['newsreader','archivo']:
                        assert f'app/public/ui/LICENSE-{font}.txt' in notices
                required.remove(name)
            if name in selected:
                if name!=selected[0]:
                    assert f.mode&0o100
                write(tmp/name,package.extractfile(f).read().decode())
    assert not required, required
    # Simula a identificação do sistema e o processo filho apenas durante o teste de shell.
    (tmp/'runtime').mkdir()
    (tmp/'app').mkdir()
    (tmp/'app/src').mkdir()
    write(tmp/'fake.sh',"""#!/bin/sh
set -eu
uname() {
  case "$1" in
    -s) echo "$FAKE_OS";;
    -m) echo "$FAKE_CPU";;
  esac
}
getconf() { echo "glibc 2.35"; }
. "$0"
""")
    write(tmp/'runtime/node',"""#!/bin/sh
set -eu
if [ "$#" = 1 ]; then
    dirname "$1"
    exit
fi
test "$1" = src/server.ts && test "$2" = --open && test -f src/server.ts || exit 5
echo ABERTURA_SIMULADA
""")
    write(tmp/'app/src/server.ts','Apenas um marcador de teste.')
    env={**os.environ,'FAKE_OS':'Darwin' if mac else 'Linux','FAKE_CPU':machine}
    for file in [launch,install]:
        call(tmp,[bash,'-n',file])
        args=[bash,'-c','. ./fake.sh','./'+file]
        result=call(tmp,args,env)
        assert 'ABERTURA_SIMULADA' in result.stdout
        call(tmp,args,{**env,'FAKE_CPU':'arquitetura-incompativel'},False)
    # O instalador real recebe somente três arquivos de teste e uma pasta de perfil isolada.
    meta={'platform':system,'arch':cpu,'files':{name:sha256((tmp/name).read_bytes()).hexdigest()
          for name in [launch,'runtime/node','app/src/server.ts']}}
    write(tmp/'manifest.json',json.dumps(meta))
    args=[node,'--input-type=module','-e',mock,system,cpu]
    first=call(tmp,args)
    destination=tmp/'perfil'/('Applications/Spectre Sales Studio' if mac else '.local/share/spectre-sales-studio')
    assert Path(first.stdout)==destination
    assert (destination/'app/src/server.ts').read_bytes()==(tmp/'app/src/server.ts').read_bytes()
    assert (destination/launch).is_file()
    assert not (destination/'setup.mjs').is_file()
    if not mac:
        menu=tmp/'perfil/.local/share/applications/spectre-sales-studio.desktop'
        if not any(c in str(destination) for c in ('"','\\','`','$','%')):
            entry=menu.read_text(encoding='utf8')
            assert 'Name=Spectre Sales Studio' in entry
            assert 'Icon='+str(destination/'app/public/ui/orbita.png') in entry
    call(tmp,args,success=False)
    print(label,'| shell e instalação em perfil simulado passaram',flush=True)

if __name__=='__main__':
    for target in CHECKS:
        with TemporaryDirectory(prefix='verificar Spectre ',dir=WORK) as tmp:
            test_target(target,Path(tmp))
