"""Pacotes privados, construídos em qualquer host. Sem publicar e sem instalar no host."""
from concurrent.futures import ThreadPoolExecutor
from hashlib import sha256
from pathlib import PurePosixPath
from io import BytesIO
from runtime import CHECKS,HERE,OUT,SOURCE,WORK,VERSION,prepare_all
from time import monotonic
import gzip
import json
import re
import tarfile

def protected_file(f):
    if f.is_symlink() or not f.is_file() or f.resolve()!=f:
        raise ValueError("Arquivo de entrada inesperado: "+str(f))
    return f.read_bytes()

def packages(target):
    # Só o grafo de produção e os binários opcionais para o alvo selecionado.
    modules=WORK / target / 'node_modules'
    canvas='@napi-rs/canvas-'+target+('-gnu' if target.startswith('linux') else '')
    pending=list(json.loads((SOURCE/'package.json').read_text())['dependencies'])
    pending.extend(['@img/sharp-'+target,'@img/sharp-libvips-'+target,'@napi-rs/canvas',canvas])
    notices=[]
    files={}
    seen=set()
    while pending:
        name=pending.pop()
        if name in seen:
            continue
        if not re.fullmatch(r'(?:@[\w.-]+/)?[\w.-]+',name):
            raise ValueError(name)
        seen.add(name)
        path=modules/name
        meta=json.loads(protected_file(path/'package.json'))
        if meta['name']!=name:
            raise ValueError(name)
        notices.append(f"{name} {meta['version']} | {meta.get('license','ver pacote')}")
        pending.extend(meta.get('dependencies',{}))
        for f in sorted(path.rglob('*')):
            if f.is_symlink() or f.name=='node_modules':
                raise ValueError('Dependência não plana: '+str(f))
            if f.is_file() and f.suffix!='.map':
                files['app/node_modules/'+f.relative_to(modules).as_posix()]=protected_file(f)
    files[f'app/node_modules/{canvas}/LICENSE']=protected_file(modules/'@napi-rs/canvas/LICENSE')
    files['TERCEIROS.txt']=('\n'.join([
        'Spectre Sales Studio | 0.1.0-beta.2 · '+target,
        f'Node.js {VERSION} | https://nodejs.org/dist/v{VERSION}/ | runtime/LICENSE',
        'Manrope, Instrument Serif e Lucide | Avisos e licenças em app/public/ui.',
        'Newsreader | Copyright 2020 The Newsreader Project Authors | SIL OFL 1.1 | app/public/ui/LICENSE-newsreader.txt',
        'Archivo | Copyright 2020 The Archivo Project Authors | SIL OFL 1.1 | app/public/ui/LICENSE-archivo.txt',
        'Dependências de produção. Avisos de licença nos pacotes da pasta app/node_modules.',
        *sorted(notices),
        'libvips e dependências | https://github.com/lovell/sharp-libvips | https://github.com/libvips/libvips',
        'Rever obrigações de redistribuição e licenças antes de publicar.', ''])).encode()
    return files

def appfiles():
    paths=[SOURCE/'package.json',*sorted((SOURCE/'src').glob('*.ts'))]
    public=['app.css','index.html','studio.css','connect.css','research.css','materials.css']
    public.extend(['brand.css','narrative.css','direction.css','languages.css','proof.css'])
    public.extend('build/interface/'+name+'.js' for name in ['narrative','direction','refine','i18n','catalogue','core-copy','art-copy','story-copy','sample-copy','research-copy','terms','edition','depth-copy','proof','proof-copy','quality-copy','locale-six','link-state'])
    public.extend('build/src/'+name+'.js' for name in ['brand','design','narrative','example','languages',
                  'meeting','samples','casa','chave','casa-layout','chave-layout'])
    public.extend('ui/'+name for name in ['orbita.png','eclipse.webp','lentes.webp','manrope.woff2','instrument.woff2',
                  'LICENSE-manrope.txt','LICENSE-instrument.txt','LICENSE-lucide.txt',
                  'casa.json','chave.json','LICENSE-newsreader.txt','LICENSE-archivo.txt'])
    public.extend('build/interface/'+x+'.js' for x in ['app','connect','feedback','visual','icons','materials','research','progress'])
    public.extend(['build/src/questions.js','build/src/types.js','build/src/providers.js'])
    paths.extend(SOURCE/'public'/p for p in public)
    paths.extend(SOURCE/p for p in ['LICENSE.md','THIRD_PARTY_NOTICES.md','docs/privacidade.md','docs/compatibilidade.md'])
    paths.extend(p for p in sorted((SOURCE/'licenses').rglob('*')) if p.suffix.lower() in ('.txt','.md'))
    return {'app/'+f.relative_to(SOURCE).as_posix():protected_file(f) for f in paths}

def binary(blob,target):
    system,arch=target.split('-')
    if system=='linux':
        ok=(blob[:6]==b'\x7fELF\x02\x01' and int.from_bytes(blob[18:20],'little')=={'arm64':183,'x64':62}[arch])
    else:
        ok=(blob[:4]==b'\xcf\xfa\xed\xfe' and int.from_bytes(blob[4:8],'little')=={'arm64':0x100000c,'x64':0x1000007}[arch])
    if not ok:
        raise ValueError('Binário inesperado em '+target)

def verify(archive,target,files):
    seen=set()
    binaries=0
    total=0
    with tarfile.open(archive,mode='r|gz') as tar:
        for entry in tar:
            name=entry.name.split('/',1)[1]
            if entry.name!='Spectre Sales Studio/'+name or name in seen or not entry.isfile():
                raise ValueError(entry.name)
            if name not in files or PurePosixPath(name).is_absolute() or '..' in name.split('/'):
                raise ValueError(entry.name)
            seen.add(name)
            total+=entry.size
            data=tar.extractfile(entry).read()
            if data!=files[name]:
                raise ValueError('Divergência: '+name)
            if name=='runtime/node' or name.endswith(('.command','.sh')) and '/' not in name:
                if not entry.mode&0o100:
                    raise ValueError(name)
            if name=='runtime/node' or name.endswith(('.node','.dylib')) or '/libvips-cpp.so.' in name:
                binary(data,target)
                binaries+=1
    if seen!=set(files) or binaries!=4:
        raise ValueError('Conjunto incompleto: '+target)
    return total

def build(target,runtime,source):
    system,arch=target.split('-')
    mac=system=='darwin'
    label=target.replace('darwin','macos')
    ext='.command' if mac else '.sh'
    filename='Spectre-Sales-Studio-'+label+'.tar.gz'
    archive=OUT/filename
    files={**source,**packages(target)}
    with tarfile.open(runtime,mode='r|gz') as node:
        for part in node:
            if part.name in (f'node-v{VERSION}-{target}/bin/node',f'node-v{VERSION}-{target}/LICENSE'):
                if not part.isfile():
                    raise ValueError('Runtime inesperado.')
                files['runtime/'+part.name.split('/')[-1]]=node.extractfile(part).read()
    if 'runtime/LICENSE' not in files:
        raise ValueError('Licença ausente.')
    binary(files['runtime/node'],target)
    launch=(HERE/'launch.sh.in').read_text(encoding='utf8')
    launch=launch.replace('@SYSTEM@','Darwin' if mac else 'Linux').replace('@MACHINE@','aarch64|arm64' if arch=='arm64' else 'x86_64')
    files['Abrir Spectre'+ext]=launch.replace('@MODE@','open').encode()
    files['LEIA-ME.txt']=(HERE/'LEIA-ME.txt').read_text(encoding='utf8').replace('@ALVO@',label).replace('@EXT@',ext).encode()
    manifest={'platform':system,'arch':arch,'files':{name:sha256(blob).hexdigest() for name,blob in sorted(files.items())}}
    files['manifest.json']=json.dumps(manifest,indent=2,ensure_ascii=False).encode()
    files['Instalar Spectre'+ext]=launch.replace('@MODE@','install').encode()
    files['setup.mjs']=protected_file(HERE/'setup.mjs')
    candidate=WORK/target/filename
    for out in [candidate,archive,OUT/(filename+'.sha256')]:
        if out.is_symlink() or out.resolve()!=out:
            raise ValueError('Destino redirecionado.')
    with candidate.open('wb') as fd, gzip.GzipFile(fileobj=fd,filename='',mode='wb',compresslevel=5,mtime=0) as gzipstream:
        with tarfile.open(fileobj=gzipstream,mode='w|') as tar:
            for name,blob in sorted(files.items()):
                entry=tarfile.TarInfo('Spectre Sales Studio/'+name)
                entry.mode=0o755 if name in ('runtime/node','Instalar Spectre'+ext,'Abrir Spectre'+ext) else 0o644
                entry.size=len(blob)
                tar.addfile(entry,BytesIO(blob))
    total=verify(candidate,target,files)
    digest=sha256(candidate.read_bytes()).hexdigest()
    candidate.replace(archive)
    (OUT/(filename+'.sha256')).write_text(f'{digest}  {filename}\n',encoding='utf8',newline='\n')
    result={'package':filename,'bytes':archive.stat().st_size,'payload':total,'files':len(files),'sha256':digest}
    print(filename,'|',result['bytes'],'bytes |',len(files),'arquivos | SHA-256',digest,flush=True)
    return result

if __name__=='__main__':
    start=monotonic()
    app=appfiles()
    archives=prepare_all()
    with ThreadPoolExecutor(max_workers=2) as pool:
        results=list(pool.map(lambda t:build(t,archives[t],app),CHECKS))
    (WORK/'packages.json').write_text(json.dumps(results,indent=2)+'\n',encoding='utf8')
    print(f'Montagem e verificação concluídas em {monotonic()-start:.1f} s.')
