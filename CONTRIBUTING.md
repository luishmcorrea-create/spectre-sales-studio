# Como contribuir com o Spectre

[Início](README.md) · [Segurança](SECURITY.md) · [Privacidade](docs/privacidade.md) · [Situação da licença](LICENSE.md)

Uma contribuição pode ser uma tradução, um teste, uma correção ou uma ideia. [Abra uma issue](https://github.com/luishmcorrea-create/spectre-sales-studio/issues/new/choose) com um exemplo fictício. Para enviar código, faça um fork, crie uma branch, registre os testes e abra um pull request para `main`. Apenas o mantenedor integra mudanças e publica versões oficiais. Ao contribuir com material próprio, você o oferece sob a [licença MIT](LICENSE.md). Consulte a [governança](GOVERNANCE.md) para marca e componentes de terceiros.

English and Spanish contributions are welcome. You can report a problem or send a pull request in Portuguese, English or Spanish. Please use fictional data only.

Puedes enviar propuestas o correcciones en español, portugués o inglés. Usa solo datos ficticios. Para informar de un posible problema de seguridad, utiliza el canal privado descrito en [SECURITY.md](SECURITY.md).

## Comece por uma dúvida concreta

Escolha uma atividade e anote o resultado esperado antes do teste. Não é preciso usar uma IA nem um projeto real.

| Atividade | Experimento | Como conferir |
| --- | --- | --- |
| Conferir um preço | Em uma cópia da Casa de Junho, leia apenas a página 8. Explique o que uma pessoa paga em um grupo de 6, 8 ou 12. | A estadia de duas noites custa R$ 6.600 pela casa. R$ 550 por pessoa vale apenas para 12 hóspedes. Registre em qual frase teve dúvida. |
| Revisar uma tradução | Compare a página da Chave 15 que explica o preço em português e em outro idioma que você conhece. | A revisão custa R$ 85 por bicicleta. A substituição de peças precisa de autorização e custa à parte. Proponha uma frase que preserve esses termos e caiba na página. |
| Testar o teclado | Abra a galeria, selecione um exemplo, volte e abra a ajuda usando o teclado. Repita em janela estreita. | Identifique o primeiro controle inacessível, o último foco visível e o que aconteceu ao pressionar Esc. Confira se a biblioteca ficou intacta. |
| Verificar a entrega | Na Linha de Barro, altere um título e exporte nos dois formatos, conferindo cada arquivo antes da próxima exportação. | O título alterado deve aparecer nas duas provas. O prazo de dois dias úteis vale para a resposta após os dados completos. A entrega das peças tem prazo próprio. |
| Melhorar um teste | Acrescente a [estes testes de revisão](tests/revisions.test.ts) um pedido que altere apenas um item de uma página com três itens, em outro idioma. | Aceite a mudança pedida. Recuse uma resposta que também mude o preço ou outro item protegido. |

Para um problema comum, use o [gerador offline](docs/relato.html) ou consulte os [campos sugeridos](.github/ISSUE_TEMPLATE/bug.yml). Registre versão, sistema, navegador, idioma, exemplo, sequência de ações, expectativa e resultado observado. Recorte capturas e confira o conteúdo antes de qualquer compartilhamento. O gerador não envia dados para uma equipe. Para exposição de dados ou acesso indevido, use o [procedimento privado](SECURITY.md).

## Preparar o ambiente

Na pasta com `package.json`, use Node.js 24, pnpm 11 e Chrome ou Edge. Testes de interface e composição abrem um navegador local. A primeira instalação das dependências usa internet.

```sh
pnpm install --frozen-lockfile
pnpm build
```

Abra um terminal separado para o ensaio. Configure o destino **antes** de iniciar o servidor, importar o armazenamento ou gravar um projeto. Verifique se o caminho impresso é novo e temporário. A variável da biblioteca não isola o perfil do navegador nem o de um cliente de IA. Para esses casos, use um perfil de teste do sistema. Não conecte contas pessoais.

### Windows · PowerShell

```powershell
$ensaio = Join-Path ([System.IO.Path]::GetTempPath()) ('spectre-' + [guid]::NewGuid())
$env:SPECTRE_HOME = Join-Path $ensaio 'biblioteca'
$env:LOCALAPPDATA = Join-Path $ensaio 'perfil'
$env:PRISM_TEST_CODEX = '0'
New-Item -ItemType Directory -Path $env:SPECTRE_HOME, $env:LOCALAPPDATA -Force
```

### macOS e Linux · shell

```sh
ensaio="$(mktemp -d)" || exit 1
export SPECTRE_HOME="$ensaio/biblioteca"
export PRISM_TEST_CODEX=0
mkdir "$SPECTRE_HOME"
printf '%s\n' "$SPECTRE_HOME"
```

### Validar a alteração

```sh
pnpm build
pnpm check
pnpm test
pnpm start
```

`pnpm build` compila a interface em `public/build/`. Altere os arquivos de origem em `interface/` e `src/`. Ao adicionar módulos de interface, confira a lista de arquivos servidos em [src/server.ts](src/server.ts). Para repetir apenas os testes de revisão, use `node --test tests/revisions.test.ts`.

Mantenha o teste opcional com Codex real desativado. Use respostas simuladas para rede, terminais e APIs. Registre testes ignorados e falhas de ambiente separadamente. Uma resposta simulada não comprova acesso ao serviço. Ensaios que usem credenciais ou consumam saldo exigem autorização de quem controla a conta.

Ao terminar, use **Ajuda → Encerrar servidor local** ou **Ctrl+C**. Feche o terminal de ensaio para dispensar as variáveis temporárias. Se precisar remover os dados fictícios, confira primeiro o caminho registrado. Preserve qualquer biblioteca pessoal.

## Onde investigar

- **Perguntas e tradução** ficam em [src/questions.ts](src/questions.ts), [src/languages.ts](src/languages.ts) e [interface/i18n.ts](interface/i18n.ts). Preserve os textos digitados pelo autor ao trocar o idioma da interface.
- **Materiais, permissões e IA** passam por [src/evidence.ts](src/evidence.ts), [src/tasks.ts](src/tasks.ts) e [src/connections.ts](src/connections.ts). Confira um trecho privado, um trecho liberado só para análise e uma resposta inválida. A última aprovação precisa sobreviver à falha.
- **Revisão, versões e PDF** passam por [interface/proof.ts](interface/proof.ts), [src/versions.ts](src/versions.ts), [src/composer.ts](src/composer.ts) e [src/release.ts](src/release.ts). Reabra a versão escolhida e compare o título na prévia, na prova e no arquivo final.

## Prepare uma mudança fácil de conferir

Descreva quem encontrou o problema, o que mudou, como reproduzir o caso com dados fictícios, o que foi testado e o que ainda falta. Em alterações visuais, inclua antes e depois da mesma página, no mesmo tamanho. Em mudanças de comportamento, inclua um teste que demonstre a falha e a correção.

Mantenha fora da proposta projetos pessoais, credenciais, dados de sessão, instalações, dependências baixadas e arquivos de diagnóstico brutos. Registre a origem e os direitos de qualquer fonte, imagem ou biblioteca nova. Consulte os [avisos de terceiros](THIRD_PARTY_NOTICES.md) antes de incluir esses materiais.
