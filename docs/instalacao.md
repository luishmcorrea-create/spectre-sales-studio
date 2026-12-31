# Instalar e abrir o Spectre Sales Studio

[Início](../README.md) · [Demonstração](https://luishmcorrea-create.github.io/spectre-sales-studio/demo.html) · [Compatibilidade](compatibilidade.md) · [Privacidade](privacidade.md)

## Experimentar sem instalar

Abra a [demonstração da Casa de Junho](https://luishmcorrea-create.github.io/spectre-sales-studio/demo.html). Experimente 6, 8 e 12 hóspedes e confira o custo por pessoa. Para montar sua apresentação, use o aplicativo local.

## Instalar com um comando

Se você já usa Node.js 24 com npm, cole esta linha em um terminal local, inclusive no terminal do seu assistente de programação. No Windows PowerShell, use `npx.cmd` no lugar de `npx`. No Linux e macOS, tenha `tar` e `unzip` instalados.

```sh
npx --yes --ignore-scripts https://github.com/luishmcorrea-create/spectre-sales-studio/releases/download/v0.1.0-beta.1/spectre.tgz
```

O [iniciador](../packaging/start.mjs) roda com as permissões do seu usuário. Confira a URL antes de executar. Ele baixa o ZIP da versão no GitHub Releases, verifica o SHA-256, obtém o pnpm e os pacotes do registro oficial do npm, prepara a interface e abre o navegador. Use o comando em uma pasta de confiança. O assistente pode pedir autorização para executar o comando e acessar a internet. Mantenha a sessão aberta enquanto usa o app.

Repita o comando para abrir de novo. O npm pode consultar a rede. A instalação fica em `.spectre-sales-studio` na sua pasta de usuário. Para remover essa cópia, feche o app e remova a pasta da versão instalada ali. A biblioteca fica separada. O ZIP é uma alternativa para quem não usa npm.

## Windows x64

1. Baixe o [ZIP oficial](https://github.com/luishmcorrea-create/spectre-sales-studio/releases/download/v0.1.0-beta.1/spectre-sales-studio-0.1.0-beta.1-source.zip) na página da [versão v0.1.0-beta.1](https://github.com/luishmcorrea-create/spectre-sales-studio/releases/tag/v0.1.0-beta.1). A soma de integridade do arquivo está em `SHA256SUMS.txt`. Ela ajuda a detectar um download incompleto.
2. Escolha **Extrair tudo** e abra a pasta extraída. Execute **Abrir Spectre.cmd** com seu usuário. Leia quais dependências serão obtidas antes de confirmar o primeiro uso. A instalação inicial requer internet.
3. Mantenha o terminal aberto enquanto usa o Spectre. Se o navegador não abrir sozinho, use o endereço local mostrado no terminal. Para criar o PDF, tenha Chrome ou Edge instalado.

[Detalhes e solução de problemas no Windows](windows.md). Mantenha as proteções do sistema. Se a abertura for bloqueada, confira a procedência do download e use a demonstração.

## Pelo terminal em Windows, macOS ou Linux

Abra a pasta com `package.json` no terminal. Use Node.js 24, pnpm 11 e Chrome, Edge ou Chromium compatível. A primeira instalação acessa o registro de pacotes. O suporte a instaladores nativos no macOS e no Linux continua em avaliação.

```sh
pnpm install --frozen-lockfile
pnpm build
pnpm start
```

Para imprimir o endereço local sem abrir o navegador, use `pnpm serve`.

## Primeiro PDF

Em **Explorar exemplo**, abra **Casa de Junho** e selecione **Criar uma cópia**. Os exemplos funcionam sem uma conta de IA. Confira a oferta, o roteiro e a arte. Na revisão, gere e abra a prova do PDF antes de liberar a entrega. O arquivo a enviar fica em `07-delivery/apresentacao.pdf`. A pasta de trabalho pode conter dados privados.

## Encerrar, atualizar ou remover

Em **Ajuda**, confira onde ficam os projetos. Para sair, use **Encerrar servidor local** ou pressione **Ctrl+C** no terminal. Fechar só a aba deixa o servidor ativo. Faça uma cópia da biblioteca em local autorizado antes de atualizar. Extraia a versão nova em outra pasta para evitar misturar arquivos. Para remover a versão, exclua apenas a pasta extraída depois de sair. A biblioteca é separada. Use **Esquecer chave** antes da remoção se houver uma credencial guardada.

[Preparar um relato sem dados privados](relato.html) · [Receitas experimentais de empacotamento](../packaging/README.md)

**English.** Extract the [ZIP](https://github.com/luishmcorrea-create/spectre-sales-studio/releases/download/v0.1.0-beta.1/spectre-sales-studio-0.1.0-beta.1-source.zip). On Windows x64, open `Abrir Spectre.cmd`. Internet is required for the first launch. For a manual setup, use the three terminal commands above. [Full instructions in English](../README.en.md).

**Español.** Extrae el [ZIP](https://github.com/luishmcorrea-create/spectre-sales-studio/releases/download/v0.1.0-beta.1/spectre-sales-studio-0.1.0-beta.1-source.zip). En Windows x64 abre `Abrir Spectre.cmd`. El primer inicio necesita internet. Para instalar desde el código, usa los tres comandos anteriores. [Guía en español](../README.es.md).
