# Créditos e licenças de terceiros

Spectre Sales Studio · 0.1.0-beta.2

Este registro identifica componentes usados nesta versão. Os direitos de cada autor continuam sujeitos às respectivas licenças. Consulte a [situação da licença do projeto](LICENSE.md). Conserve este arquivo, a pasta [licenses](licenses/) e os avisos que acompanham cada pacote ao fazer cópias.

## Fontes e ícones que acompanham o código

| Recurso | Origem, adaptação e atribuição | Licença completa |
| --- | --- | --- |
| `manrope.woff2` | [Manrope](https://fontsource.org/fonts/manrope), © 2018 The Manrope Project Authors. Arquivo latino de peso variável de `@fontsource-variable/manrope@6.0.0`, sem alteração do binário. | [SIL OFL 1.1](licenses/LICENSE-manrope.txt) |
| `instrument.woff2` | [Instrument Serif](https://fontsource.org/fonts/instrument-serif), © 2022 The Instrument Serif Project Authors. Itálico latino de peso 400 de `@fontsource/instrument-serif@6.0.1`, sem alteração do binário. | [SIL OFL 1.1](licenses/LICENSE-instrument.txt) |
| `public/ui/casa.json` | [Newsreader 1.003](https://fonts.google.com/specimen/Newsreader), © 2020 The Newsreader Project Authors. Instâncias estáticas com seleção de caracteres e nomes próprios `EnsaioTexto`, `EnsaioLivro`, `EnsaioTitulo` e `EnsaioCursiva`. | [SIL OFL 1.1](licenses/LICENSE-newsreader.txt) |
| `public/ui/chave.json` | [Archivo 2.001](https://fonts.google.com/specimen/Archivo), © 2020 The Archivo Project Authors. Instâncias estáticas com seleção de caracteres e nomes próprios `EnsaioCorpo`, `EnsaioForte`, `EnsaioCartaz` e `EnsaioMarca`. | [SIL OFL 1.1](licenses/LICENSE-archivo.txt) |
| `interface/icons.ts` e sua compilação | 89 formas SVG de [Lucide](https://lucide.dev/license), `lucide-static@1.97.0`, © 2026 Lucide Icons and Contributors. O componente compartilha o contêiner SVG e ajusta cor e tamanho. Há formas derivadas de Feather, © 2013–presente Cole Bemis. | [ISC e MIT, com a lista de derivados](licenses/LICENSE-lucide.txt) |

As fontes modificadas mantêm a OFL. A [licença e suas orientações sobre incorporação](https://openfontlicense.org/ofl-faq/) distinguem o arquivo da fonte do documento produzido com ela. Fontes do sistema e arquivos adicionados a um projeto têm suas próprias condições.

## Exemplos, imagens e marca

Linha de Barro, Casa de Junho e Chave 15 são cenários fictícios. Dados de venda, preços e documentos foram preparados para demonstração. Na Linha de Barro, o compositor desenha a cerâmica em SVG. As oito imagens de pousada da Casa de Junho e as sete ilustrações da Chave 15 foram geradas com ImageGen da OpenAI e recortadas ou convertidas para JPEG. As cenas da pousada são ilustrativas. As três ilustrações da interface também foram geradas com ImageGen da OpenAI. `orbita` foi otimizada em PNG, `eclipse` e `lentes` foram convertidas para WebP sem perdas para reduzir o download.

O conteúdo autoral dos exemplos acompanha a licença MIT segundo a [governança](GOVERNANCE.md). A marca, os arquivos enviados pelos usuários, as fontes e os demais materiais de terceiros mantêm suas condições próprias. O filme de lançamento usa uma clínica fictícia, imagens geradas para a demonstração e trilha original. A apresentação do filme é ilustrativa. O uso dos nomes de fornecedores identifica os produtos integrados. A conta, o software externo e o acesso a cada serviço seguem os termos do respectivo fornecedor.

## Pacotes de JavaScript

As versões abaixo vêm do `pnpm-lock.yaml` desta edição. A árvore de código registra as dependências. Os instaladores experimentais, que ficam fora desta publicação, incluem os pacotes de produção aplicáveis ao sistema em `node_modules`, dentro de `app` nos pacotes Unix. Preserve os arquivos `LICENSE`, `NOTICE`, avisos de copyright, seus equivalentes e os cabeçalhos do código.

| Uso | Pacotes desta versão e avisos adicionais |
| --- | --- |
| Composição e leitura de PDF | `pdf-lib` 1.17.1, `@pdf-lib/standard-fonts` 1.0.0 e `@pdf-lib/upng` 1.0.1 sob MIT. `pako` 1.0.11 sob MIT e Zlib, com avisos em `lib/zlib`. `tslib` 1.14.1 sob 0BSD. |
| Verificação de PDF | `pdfjs-dist` 6.5.438 sob Apache-2.0. Os recursos de `cmaps`, `iccs`, `standard_fonts` e `wasm` têm avisos próprios, incluindo Foxit, Liberation, JBIG2, OpenJPEG, QCMS e QuickJS. |
| Gráficos | `@napi-rs/canvas` 1.2.1 e módulo da plataforma sob MIT. O `LICENSE` do pacote inclui o aviso do Chromium para o ícone de imagem indisponível. Consulte também a [licença do Skia](licenses/LICENSE-skia.txt) e a [revisão de canvas](https://github.com/Brooooooklyn/canvas/tree/040880ce4d72e7353319657d816536878fd478f8). |
| Automação local | `playwright-core` 1.66.1 sob Apache-2.0, incluindo `NOTICE` e `ThirdPartyNotices.txt`. O navegador é fornecido pelo ambiente de uso. |
| Leitura de documentos | `saxes` 6.0.0 sob ISC. O [aviso integral](licenses/LICENSE-saxes-6.0.0.txt) inclui os créditos do projeto sax e a licença MIT de Mathias Bynens, conforme [a revisão publicada](https://github.com/lddubeau/saxes/blob/211fa0ebec9b628affc09219199639887174bfc3/LICENSE). `xmlchars` 2.2.0, `yauzl` 3.4.0 e `pend` 1.2.0 sob MIT. |
| Imagens | `sharp` 0.35.6 e `detect-libc` 2.1.2 sob Apache-2.0, `@img/colour` 1.1.0 sob MIT e `semver` 7.8.6 sob ISC. As bibliotecas nativas têm condições adicionais descritas abaixo. |
| Desenvolvimento e variantes opcionais | `typescript` 5.9.3 sob Apache-2.0. `@types/node` 24.19.5, `@types/yauzl` 3.4.0, `undici-types` 7.24.6 e `@emnapi/runtime` 1.11.3 sob MIT. `tslib` 2.9.1 sob 0BSD. O arquivo de versões inclui variantes para outras plataformas. |

## Componentes dos pacotes para instalação

- **Node.js 24.24.0**. O runtime inclui o aviso integral do Node.js e dos componentes incorporados em `LICENSE-node.txt` no Windows ou `runtime/LICENSE` no Linux e macOS. Consulte a [distribuição e o código-fonte da versão](https://nodejs.org/dist/v24.24.0/).
- **Windows x64**. A montagem usa NSIS 3.13 com compressão zlib. Consulte `LICENSE-NSIS.txt` e as [condições do NSIS](https://nsis.sourceforge.io/License).
- **sharp e libvips**. O aplicativo usa [sharp 0.35.6](https://github.com/lovell/sharp/tree/7fc8ce09e7ec0f57555ab6dec4f47a0a85a4dea7) e [libvips 8.18.8](https://github.com/libvips/libvips/tree/v8.18.8). No Windows, `@img/sharp-win32-x64` 0.35.6 declara Apache-2.0 e LGPL-3.0-or-later. No Linux e macOS, o módulo `@img/sharp-…` 0.35.6 e a biblioteca `@img/sharp-libvips-…` 1.3.5 são fornecidos separadamente. Consulte `versions.json` e `README.md` do pacote da plataforma, os [avisos de terceiros](licenses/NOTICE-sharp-libvips.md), o [manifesto de versões](https://github.com/lovell/sharp-libvips/blob/2f980c03e4bdb18da89c4761bfd9828d6b4dd158/versions.properties) e as [receitas de montagem](https://github.com/lovell/sharp-libvips/tree/2f980c03e4bdb18da89c4761bfd9828d6b4dd158).
- **Bibliotecas compartilhadas**. A distribuição de libvips emprega componentes sob [LGPLv3](licenses/LICENSE-lgpl-3.0.txt), que incorpora termos da [GPLv3](licenses/LICENSE-gpl-3.0.txt). Para o Cairo 1.18.6, o fornecedor declara [MPL 1.1](licenses/LICENSE-mpl-1.1.txt). Consulte ainda as condições das bibliotecas de imagem, texto e compressão na tabela de avisos do fornecedor.

**Beta em código-fonte.** O ZIP desta versão não inclui Node, pnpm, módulos nativos ou instalações pré-compiladas. O iniciador obtém as dependências nos serviços oficiais. Os links identificam os projetos e as revisões de referência. A redistribuição dos binários ainda depende de conferir os avisos de todas as bibliotecas incorporadas, disponibilizar os respectivos códigos-fonte e instruções exigidos pelas licenças e validar a substituição das bibliotecas modificáveis. Este registro não constitui uma oferta de fornecimento de código-fonte.
