"""Empacota só o código do app rastreado pelo Git e um iniciador sem dependências."""
from pathlib import Path
import gzip, hashlib, io, json, re, subprocess, tarfile, zipfile

base = Path(__file__).resolve().parents[1]
version = json.loads((base / 'package.json').read_text('utf8'))['version']
name = 'spectre-sales-studio-' + version
url = 'https://github.com/luishmcorrea-create/spectre-sales-studio/blob/v' + version + '/'
out = base / 'packaging/dist'

def sha(data):
    return hashlib.sha256(data).hexdigest()

def build(paths, dest):
    dest.mkdir(exist_ok=True, parents=True)
    keep = {'.nvmrc', 'Abrir Spectre.cmd', 'package.json', 'pnpm-lock.yaml', 'tsconfig.json',
            'packaging/first-run.mjs', 'docs/windows.md', 'docs/privacidade.md', 'docs/instalacao.md',
            'docs/compatibilidade.md', 'docs/relato.html', 'docs/marca/orbita.svg',
            'LICENSE.md', 'THIRD_PARTY_NOTICES.md', 'SECURITY.md', 'CONTRIBUTING.md', 'GOVERNANCE.md'}
    assert keep <= set(paths)
    keep.update(p for p in paths if re.fullmatch(
        r'(?:src|tests|interface)/[\w/.-]+\.(?:ts|json)|licenses/[\w.-]+\.txt|public/(?:ui/)?[\w.-]+\.(?:html|css|json|png|webp|woff2|txt)', p))
    def link(match):
        path = match[1]
        if path.startswith(('https://','http://','#','mailto:')):
            return match[0]
        return '](' + url + (directory / path).resolve().relative_to(base).as_posix() + ')'
    files = {}
    for p in sorted(keep):
        assert (base / p).resolve() == base / p
        data = (base / p).read_bytes()
        if p.endswith('.md'):
            directory = (base / p).parent
            data = re.sub(r'\]\(([^)\n]+)\)', link, data.decode('utf8')).encode('utf8')
        if p == 'docs/relato.html':
            data = data.replace(b'url(marca/', b'url(../public/ui/')
            data = data.replace(b'href="demo.html"', b'href="https://luishmcorrea-create.github.io/spectre-sales-studio/demo.html"')
        files[p] = data
    files['README.md'] = (base / 'packaging/LEIA-ME.md').read_bytes()
    archive = dest / (name + '-source.zip')
    with zipfile.ZipFile(archive, 'w') as z:
        for path, data in files.items():
            meta = zipfile.ZipInfo(name + '/' + path, (2026, 12, 30, 0, 0, 0))
            meta.create_system = 3
            meta.external_attr = 0o100644 << 16
            z.writestr(meta, data, compress_type=zipfile.ZIP_DEFLATED, compresslevel=9)
    with zipfile.ZipFile(archive) as z:
        assert not z.testzip() and len(z.namelist()) == len(files)
        for path, data in files.items():
            assert z.read(name + '/' + path) == data
    digest = sha(archive.read_bytes())
    pkg = dict(name='spectre-launcher', version=version, private=True, license='MIT',
               engines={'node':'>=24'}, bin={'spectre-launcher':'start.mjs'}, spectreSHA256=digest)
    launcher = dest / 'spectre.tgz'
    with launcher.open('wb') as stream, gzip.GzipFile(filename='', mode='wb', fileobj=stream, mtime=0) as gz, \
            tarfile.open(fileobj=gz, mode='w', format=tarfile.USTAR_FORMAT) as tgz:
        for fn, body in [('package.json',json.dumps(pkg, indent=2).encode()),
                         ('start.mjs',(base / 'packaging/start.mjs').read_bytes()),
                         ('LICENSE.md', files['LICENSE.md'])]:
            entry = tarfile.TarInfo('package/' + fn)
            entry.size = len(body)
            entry.mode = 0o755 if fn == 'start.mjs' else 0o644
            tgz.addfile(entry, io.BytesIO(body))
    print(archive.name, archive.stat().st_size, digest)
    print(launcher.name, launcher.stat().st_size, sha(launcher.read_bytes()))
    return dict(archive=archive.name, sha256=digest, files={p:sha(d) for p,d in files.items()})

if __name__ == '__main__':
    tracked = subprocess.check_output(['git','ls-files','-z'], cwd=base).decode().split('\0')
    build(tracked, out)

