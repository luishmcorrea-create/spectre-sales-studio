"""Read-only Unix package checks. Run only trusted local builds on matching hosts."""
from __future__ import annotations

import argparse
import hashlib
import json
import os
from pathlib import Path
import platform
import re
import struct
import subprocess
import sys
import tarfile
from tempfile import TemporaryDirectory
from time import monotonic
import unicodedata


DIST = Path(__file__).resolve().parent / 'dist'
ROOT = 'Spectre Sales Studio'
TARGETS = ('linux-x64', 'linux-arm64', 'macos-x64', 'macos-arm64')


def check(condition, message):
    if not condition:
        raise ValueError(message)


def host_target():
    """Only run the native runtime. No emulation, installer or privilege elevation."""
    system = {'darwin': 'macos', 'linux': 'linux'}.get(sys.platform)
    cpu = {'x86_64': 'x64', 'aarch64': 'arm64', 'arm64': 'arm64'}.get(platform.machine().lower())
    if not system or not cpu:
        return None, 'host sem pacote Unix correspondente'
    if os.geteuid() == 0:
        return None, 'use uma conta sem privilégios'
    if system == 'macos':
        if tuple(map(int, platform.mac_ver()[0].split('.')[:2])) < (13, 5):
            return None, 'macOS anterior a 13.5'
        translated = subprocess.run(['/usr/sbin/sysctl', '-in', 'sysctl.proc_translated'],
                                    capture_output=True, timeout=5)
        if translated.stdout.strip() == b'1':
            return None, 'processo traduzido pelo Rosetta'
    else:
        kernel = re.match(r'^(\d+)\.(\d+)', platform.release())
        if not kernel or tuple(map(int, kernel.groups())) < (4, 18):
            return None, 'kernel abaixo de 4.18 ou desconhecido'
        try:
            libc = os.confstr('CS_GNU_LIBC_VERSION') or ''
        except (ValueError, OSError):
            libc = ''
        version = re.match(r'^glibc (\d+)\.(\d+)', libc)
        if not version or tuple(map(int, version.groups())) < (2, 28):
            return None, 'glibc 2.28 ou superior não identificada'
        if cpu == 'x64':
            info = Path('/proc/cpuinfo')
            if not info.is_file() or 'sse4_2' not in info.read_text(errors='replace').split():
                return None, 'SSE4.2 não identificado'
    return f'{system}-{cpu}', None


def binary_kind(name, target, header):
    """Return the verified component, or None for non-native files."""
    system, arch = target.split('-')
    posix = target.replace('macos', 'darwin')
    canvas = posix + ('-gnu' if system == 'linux' else '')
    if name == 'runtime/node':
        component = 'node'
    elif name.startswith(f'app/node_modules/@img/sharp-{posix}/lib/sharp-') and name.endswith('.node'):
        component = 'sharp'
    elif name.startswith(f'app/node_modules/@img/sharp-libvips-{posix}/lib/libvips-cpp.'):
        component = 'libvips'
    elif name == f'app/node_modules/@napi-rs/canvas-{canvas}/skia.{canvas}.node':
        component = 'canvas'
    else:
        check(not name.endswith(('.node', '.dylib', '.so')) and '.so.' not in name
              and header[:4] not in (b'\x7fELF', b'\xcf\xfa\xed\xfe'), 'binário inesperado em '+name)
        return None
    if system == 'linux':
        check(header[:7] == b'\x7fELF\x02\x01\x01', 'ELF 64 bits inválido em '+name)
        kind, machine = struct.unpack_from('<HH', header, 16)
        check(machine == {'arm64': 183, 'x64': 62}[arch], 'CPU ELF incorreta em '+name)
        check(kind in ((2, 3) if component == 'node' else (3,)), 'tipo ELF incorreto em '+name)
    else:
        magic, machine, _, kind = struct.unpack_from('<IIII', header)
        check(magic == 0xfeedfacf, 'Mach-O 64 bits inválido em '+name)
        check(machine == {'arm64': 0x100000c, 'x64': 0x1000007}[arch], 'CPU Mach-O incorreta em '+name)
        check(kind in {'node': (2,), 'sharp': (6, 8), 'canvas': (6, 8), 'libvips': (6,)}[component],
              'tipo Mach-O incorreto em '+name)
    return component


def inspect_package(archive, target, extract_to=None):
    system, arch = target.split('-')
    extension = '.command' if system == 'macos' else '.sh'
    launch, install = 'Abrir Spectre'+extension, 'Instalar Spectre'+extension
    executables = {launch, install, 'runtime/node'}
    required = executables | {'setup.mjs', 'manifest.json', 'app/src/server.ts', 'app/public/index.html',
                              'app/public/build/interface/app.js', 'app/public/build/interface/progress.js',
                              'runtime/LICENSE', 'TERCEIROS.txt'}
    checksum = archive.with_name(archive.name+'.sha256')
    for path in (archive, checksum):
        check(path.is_file() and not path.is_symlink(), 'arquivo ausente ou redirecionado '+path.name)
    expected = checksum.read_text(encoding='utf8').split()
    check(len(expected) == 2 and expected[1] == archive.name, 'nome incorreto no arquivo SHA-256')
    manifest = {}
    files, modes, components, names = {}, {}, {}, set()
    total = 0
    with archive.open('rb') as stream:
        sha = hashlib.sha256()
        for chunk in iter(lambda: stream.read(1024*1024), b''):
            sha.update(chunk)
        check(sha.hexdigest() == expected[0], 'SHA-256 externo divergente')
        stream.seek(0)
        with tarfile.open(fileobj=stream, mode='r|gz') as tar:
            for entry in tar:
                prefix, sep, name = entry.name.partition('/')
                check(prefix == ROOT and sep and name and entry.isfile() and not entry.issparse(),
                      'item inesperado em '+archive.name)
                parts = name.split('/')
                check(not {'', '.', '..'}.intersection(parts) and not re.search(r'[\\:\x00-\x1f]', name),
                      'caminho rejeitado em '+archive.name)
                canonical = unicodedata.normalize('NFC', name).casefold()
                check(canonical not in names, 'item repetido em '+name)
                names.add(canonical)
                check(entry.mode == (0o755 if name in executables else 0o644), 'permissões em '+name)
                modes[oct(entry.mode)] = modes.get(oct(entry.mode), 0)+1
                total += entry.size
                check(0 <= entry.size <= 256*1024**2 and total <= 1024**3 and len(names) <= 50000,
                      'dimensões inesperadas do pacote')
                with tar.extractfile(entry) as item:
                    data = item.read()
                check(len(data) == entry.size, 'arquivo truncado em '+name)
                if name in required:
                    check(entry.size>0, 'arquivo de abertura vazio em '+name)
                files[name] = hashlib.sha256(data).hexdigest()
                component = binary_kind(name, target, data[:32])
                if component:
                    check(component not in components, 'binário repetido em '+name)
                    components[component] = name
                if name == 'manifest.json':
                    manifest = json.loads(data)
                if name in (launch, install):
                    script = data.decode('utf8')
                    check(script.startswith('#!/bin/sh\n') and '\r' not in script and
                          ('"Darwin"' if system == 'macos' else '"Linux"') in script and
                          ('aarch64|arm64)' if arch == 'arm64' else 'x86_64)') in script and
                          ('if [ "open" = install ]' if name == launch else 'if [ "install" = install ]') in script,
                          'lançador incompatível em '+name)
                if extract_to:
                    # Only ordinary files in a private empty directory. No tar metadata,
                    # links, owners or extraction API with platform-dependent filtering.
                    target_file = extract_to.joinpath(*parts)
                    check(target_file.resolve().is_relative_to(extract_to), 'caminho fora do temporário')
                    target_file.parent.mkdir(parents=True, exist_ok=True)
                    with target_file.open('xb') as output:
                        output.write(data)
                    target_file.chmod(entry.mode)
    check(required <= files.keys(), 'faltam arquivos de abertura')
    check(components.keys() == {'node', 'sharp', 'libvips', 'canvas'}, 'faltam componentes nativos')
    check(manifest['platform'] == ('darwin' if system == 'macos' else 'linux')
          and manifest['arch'] == arch, 'plataforma incorreta no manifesto')
    private = {'manifest.json', 'setup.mjs', install}
    check(manifest['files'] == {k: v for k, v in files.items() if k not in private}, 'manifesto divergente')
    return {'target': target, 'sha256': sha.hexdigest(), 'files': len(files), 'modes': modes,
            'binaries': sorted(components), 'type': 'Mach-O 64' if system == 'macos' else 'ELF 64'}


SMOKE = r"""
import assert from 'node:assert/strict'
import {once} from 'node:events'
import {readFile} from 'node:fs/promises'
import {createRequire} from 'node:module'
import {home} from './src/storage.ts'
import {serve} from './src/server.ts'
import sharp from 'sharp'
const fromPdf=createRequire(import.meta.resolve('pdfjs-dist/legacy/build/pdf.mjs'))
const {createCanvas}=fromPdf('@napi-rs/canvas')
assert.equal(home,process.env.SPECTRE_HOME)
assert.equal(process.platform,process.env.EXPECT_OS)
assert.equal(process.arch,process.env.EXPECT_ARCH)
assert.match(process.version,/^v24\./)
const png=createCanvas(8,8).toBuffer('image/png')
const resized=await sharp(png).resize(3,2).png().toBuffer({resolveWithObject:true})
assert.equal(resized.info.width,3)
assert.equal(resized.info.height,2)
let saved
for(let pass=0;pass<2;pass++){
  const {server,origin}=await serve()
  try{
    assert.match(origin,/^http:\/\/127\.0\.0\.1:\d+$/)
    const request=(path,init={})=>fetch(origin+path,{...init,redirect:'error',signal:AbortSignal.timeout(5000)})
    const page=await request('/')
    assert.equal(page.status,200)
    const token=(await page.text()).match(/name="prism" content="([^"]+)"/)?.[1]
    assert.ok(token)
    for(const name of ['app','progress']){
      const path='/build/interface/'+name+'.js'
      const js=await request(path)
      assert.equal(js.status,200)
      assert.match(js.headers.get('content-type')||'',/^(?:text|application)\/javascript\b/i)
      assert.deepEqual(Buffer.from(await js.arrayBuffer()),await readFile('public'+path))
    }
    const post=async(op,fields={})=>{
      const response=await request('/api',{method:'POST',headers:{origin,'x-prism':token,'content-type':'application/json'},
        body:JSON.stringify({op,...fields})})
      assert.equal(response.status,200)
      return await response.json()
    }
    if(pass===0){
      const {project}=await post('new',{sample:true,sampleEdition:'barro',language:'pt'})
      saved=project.id
      assert.ok(saved)
    }else{
      const {project}=await post('load',{id:saved})
      assert.equal(project.id,saved)
      assert.equal(project.sample,true)
    }
    const closed=once(server,'close')
    assert.equal((await post('shutdown')).closed,true)
    await closed
  }finally{
    if(server.listening)server.close()
    server.closeAllConnections()
  }
}
console.log(JSON.stringify({node:process.version,sharp:sharp.versions.sharp,vips:sharp.versions.vips,
  canvas:true,loopback:true,reopened:true,shutdown:true}))
"""


def smoke(root, target):
    started = monotonic()
    system, arch = target.split('-')
    home = root / 'perfil de teste'
    home.mkdir(mode=0o700)
    env = {'HOME': str(home), 'SPECTRE_HOME': str(home / 'projetos'), 'PRISM_HOME': str(home / 'projetos'),
           'LOCALAPPDATA': str(home / 'local'), 'XDG_CONFIG_HOME': str(home / 'config'),
           'XDG_CACHE_HOME': str(home / 'cache'), 'XDG_DATA_HOME': str(home / 'data'),
           'TMPDIR': str(home), 'TMP': str(home), 'TEMP': str(home), 'PATH': '/usr/bin:/bin',
           'EXPECT_OS': 'darwin' if system == 'macos' else 'linux', 'EXPECT_ARCH': arch}
    package = root / ROOT
    result = subprocess.run([str(package / 'runtime/node'), '--input-type=module', '-e', SMOKE],
                            cwd=package / 'app', env=env, stdin=subprocess.DEVNULL,
                            capture_output=True, timeout=45, encoding='utf8')
    check(result.returncode == 0, f'falha no teste nativo, código {result.returncode}')
    return {**json.loads(result.stdout), 'seconds': round(monotonic()-started, 2)}


def main():
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument('--static', action='store_true', help='não extrair nem executar os pacotes')
    cli.add_argument('--target', choices=TARGETS, help='avaliar apenas este pacote')
    args = cli.parse_args()
    native, reason = (None, 'inspeção estática solicitada') if args.static else host_target()
    report = {'host': platform.system(), 'machine': platform.machine(), 'nativeTarget': native,
              'skipped': reason, 'results': []}
    success = True
    for target in [args.target] if args.target else TARGETS:
        archive = DIST / f'Spectre-Sales-Studio-{target}.tar.gz'
        row = {'target': target, 'static': False, 'native': None}
        report['results'].append(row)
        try:
            if native != target:
                row.update(inspect_package(archive, target), static=True)
                continue
            if sys.platform == 'darwin':
                attrs = subprocess.run(['/usr/bin/xattr', str(archive)], timeout=5, capture_output=True)
                check(attrs.returncode == 0, 'não foi possível verificar os atributos no macOS')
                check(b'com.apple.quarantine' not in attrs.stdout.splitlines(),
                      'arquivo em quarentena. Mantenha as proteções do macOS')
            with TemporaryDirectory(prefix='spectre-unix-') as work:
                root = Path(work).resolve()
                row.update(inspect_package(archive, target, root / ROOT), static=True)
                row['native'] = smoke(root, target)
        except Exception as exc:
            success = False
            row['error'] = str(exc) if isinstance(exc, ValueError) else type(exc).__name__
    print(json.dumps(report, indent=2, ensure_ascii=False))
    return 0 if success else 1


if __name__ == '__main__':
    raise SystemExit(main())
