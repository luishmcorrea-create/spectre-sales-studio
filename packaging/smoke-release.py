"""Confere a instalação publicada em um runner temporário, sem abrir navegador nem usar IA."""
import json, os, re, shutil, subprocess, tempfile, urllib.request
from pathlib import Path

url = 'https://github.com/luishmcorrea-create/spectre-sales-studio/releases/download/v0.1.0-beta.1/spectre.tgz'
assert os.environ.get('GITHUB_ACTIONS') == 'true' and os.environ.get('RUNNER_ENVIRONMENT') == 'github-hosted'
npx = shutil.which('npx.cmd' if os.name == 'nt' else 'npx')
with tempfile.TemporaryDirectory() as tmp:
    work = Path(tmp)
    env = {k: v for k,v in os.environ.items() if k.upper() in {
        'PATH', 'PATHEXT', 'SYSTEMROOT', 'WINDIR', 'COMSPEC', 'SYSTEMDRIVE', 'TMPDIR', 'TEMP',
        'TMP', 'PROCESSOR_ARCHITECTURE', 'LANG', 'LC_ALL'}}
    env.update(HOME=tmp, USERPROFILE=tmp, LOCALAPPDATA=tmp, APPDATA=tmp, SPECTRE_NO_OPEN='1',
               SPECTRE_HOME=str(work/'library'), npm_config_cache=str(work/'npm'), PRISM_TEST_CODEX='0')
    for launch in range(2):
        ok = False
        proc = subprocess.Popen([npx, '--yes', '--ignore-scripts', url], cwd=work,
                                env=env, stdout=subprocess.PIPE, text=True, encoding='utf8', errors='replace')
        try:
            for line in proc.stdout:
                print(line.rstrip(), flush=True)
                match = re.fullmatch(r'(http://127\.0\.0\.1:\d+)/', line.strip())
                if not match:
                    continue
                origin = match[1]
                page = urllib.request.urlopen(origin,timeout=10).read().decode()
                token = re.search(r'<meta name="prism" content="([0-9a-f]{64})"',page)[1]
                def call(op):
                    req = urllib.request.Request(origin+'/api', json.dumps({'op':op}).encode(),
                        {'Content-Type':'application/json','Origin':origin,'X-Prism':token})
                    return json.load(urllib.request.urlopen(req,timeout=15))
                try:
                    assert call('list')['items'] == []
                    for path in ['build/interface/app.js','ui/eclipse.webp','ui/lentes.webp','ui/casa.json','ui/chave.json']:
                        assert len(urllib.request.urlopen(origin+'/'+path,timeout=15).read()) > 100
                    ok = True
                finally:
                    assert call('shutdown')['closed']
            assert proc.wait(timeout=30) == 0 and ok
        finally:
            if proc.poll() is None:
                proc.terminate()
        print('OK', launch+1)

