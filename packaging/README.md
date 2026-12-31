# Baixar e reproduzir a beta

O pacote público é o ZIP do aplicativo e o iniciador `spectre.tgz` do [GitHub Releases](https://github.com/luishmcorrea-create/spectre-sales-studio/releases). Para reproduzir a distribuição a partir de um checkout limpo da tag, use Python 3.12 e Git na raiz do repositório.

```sh
python packaging/release.py
```

A saída em `packaging/dist` inclui o ZIP e o iniciador. O ZIP contém fontes, exemplos, testes e licenças. O site, os PDFs de apresentação e o filme ficam fora. O iniciador não tem dependências e contém o SHA-256 do ZIP. As somas podem variar conforme as versões de compressão. Confira as somas da versão oficial antes de usá-la.

## Pacotes nativos experimentais


Os cinco pacotes são artefatos locais. Os comandos partem da raiz da cópia extraída. Verifique a versão no `package.json`. Para reproduzir o ambiente, use Windows x64, Node 24.24.0, pnpm 11, Python 3.12 ou posterior, Chrome ou Edge e o Bash do Git para Windows. Não execute como administrador.

```powershell
pnpm install --frozen-lockfile
pnpm build
pnpm check
pnpm test
node packaging/windows/build.mjs
node packaging/windows/test-install.mjs
python packaging/unix/build.py
python packaging/unix/test.py
python packaging/check-systems.py
```

O processo busca Node e NSIS com versões e resumos SHA-256 fixados. A instalação das dependências nativas usa o lockfile, a arquitetura e o sistema de destino. O teste de Windows executa o instalador em perfil temporário, compara os arquivos instalados, produz o PDF e verifica a preservação de projetos. O ensaio dos instaladores Unix neste host usa simulação. Em cada máquina Unix nativa, use `python3 packaging/check-systems.py` com os quatro arquivos Unix em `packaging/dist` para inspecionar os arquivos e iniciar o teste compatível em perfil temporário.

Os pacotes e seus resumos ficam em `packaging/dist`. O conteúdo da pasta `.work` é intermediário e deve ficar fora da distribuição. [Avisos de terceiros](../THIRD_PARTY_NOTICES.md) · [Estado da licença](../LICENSE.md)

