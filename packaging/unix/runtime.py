"""Entradas imutáveis de Node.js, verificadas antes de usar em cada build."""
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from urllib.request import urlopen
from hashlib import sha256
import shutil
import subprocess
import sys

HERE = Path(__file__).resolve().parent
SOURCE = HERE.parent.parent
WORK = HERE / ".work"
OUT = HERE.parent / "dist"
VERSION = "24.24.0"
# https://nodejs.org/dist/v24.24.0/SHASUMS256.txt
CHECKS = {
    "darwin-arm64": "a729e07b7a04780eaf657544ab0a6d6c25a64a06f835cbc4caf50d9fe4126e14",
    "darwin-x64": "584e8ea7a28ae61bd74d550c23883026b6febf7c0def35588a0ff62128875272",
    "linux-arm64": "b6f6681e3560e4d61ffbcd6686e25640624276f4b6b28015647bbeee0fb9a5a8",
    "linux-x64": "dde10a3a9dc4b3a942ecd0aef322dd9ed3ad869eebe7988cfba8101efd6ea937",
}

def directory(path):
    if path.is_symlink() or path.resolve() != path:
        raise ValueError(f"Destino redirecionado: {path}")
    path.mkdir(exist_ok=True)

def prepare(target):
    directory(WORK)
    directory(OUT)
    base = WORK / target
    directory(base)
    name = f"node-v{VERSION}-{target}.tar.gz"
    archive = base / name
    if not archive.exists():
        with urlopen(f"https://nodejs.org/dist/v{VERSION}/{name}", timeout=60) as response:
            data = response.read(80 * 1024 * 1024)
        if sha256(data).hexdigest() != CHECKS[target]:
            raise ValueError("SHA-256 inválido para " + name)
        with archive.open("xb") as output:
            output.write(data)
    if archive.is_symlink() or sha256(archive.read_bytes()).hexdigest() != CHECKS[target]:
        raise ValueError("Falha ao validar Node.js. Confira o cache local.")
    for file in ("package.json","pnpm-lock.yaml"):
        shutil.copyfile(SOURCE / file, base / file)
    os_name, cpu = target.split("-")
    pnpm = shutil.which("pnpm.cmd" if sys.platform == "win32" else "pnpm")
    if not pnpm:
        raise RuntimeError("Instale pnpm 11 para montar os pacotes.")
    cmd = [pnpm, "install","--prod","--frozen-lockfile","--ignore-scripts","--config.node-linker=hoisted",
           f"--os={os_name}",f"--cpu={cpu}","--reporter=silent"]
    if os_name == "linux":
        cmd.append("--libc=glibc")
    subprocess.run(cmd,cwd=base,check=True)
    print("Preparado",target,flush=True)
    return target,archive

def prepare_all():
    with ThreadPoolExecutor(max_workers=3) as pool:
        return dict(pool.map(prepare,CHECKS))

if __name__ == "__main__":
    prepare_all()
