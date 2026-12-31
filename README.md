![Spectre Sales Studio](docs/img/capa.png)

# Spectre Sales Studio

**Português** · [English](README.en.md) · [Español](README.es.md)

Monte uma apresentação de vendas que o comprador consiga encaminhar e explicar. O Spectre parte de oito perguntas, mostra o que sustenta cada argumento e ajuda a revisar a proposta antes de gerar o PDF.

É um projeto comunitário, gratuito e local. Você pode experimentar sem conta, sem chave e sem usar IA. Serviços externos podem cobrar pelo uso.

**[Ver a demonstração](https://luishmcorrea-create.github.io/spectre-sales-studio/demo.html)** · **[Baixar para Windows x64](https://github.com/luishmcorrea-create/spectre-sales-studio/releases/download/v0.1.0-beta.1/spectre-sales-studio-0.1.0-beta.1-source.zip)** · [Assistir ao vídeo](https://luishmcorrea-create.github.io/spectre-sales-studio/) · [PDF](docs/Casa-de-Junho.pdf) · [GitHub Releases](https://github.com/luishmcorrea-create/spectre-sales-studio/releases/tag/v0.1.0-beta.1)

## Instale com um comando

Com **Node.js 24 e npm**, cole no terminal local do Claude Code, Codex ou outro assistente. Funciona também em um terminal comum.

```sh
npx --yes --ignore-scripts https://github.com/luishmcorrea-create/spectre-sales-studio/releases/download/v0.1.0-beta.1/spectre.tgz
```

No PowerShell do Windows, use `npx.cmd` no lugar de `npx`. O comando baixa o ZIP oficial, confere a integridade, instala as dependências e abre o navegador. Mantenha o terminal aberto. Repita o comando para reabrir. [Ver o iniciador](packaging/start.mjs) · [Onde fica instalado e como remover](docs/instalacao.md).

**Sem Node.js no Windows x64?** Extraia o ZIP e abra `Abrir Spectre.cmd`. Na primeira abertura, confirme os downloads.

## Uma página que muda a decisão

Uma equipe está cotando duas noites na Casa de Junho, uma pousada fictícia. Quem organiza a viagem precisa mostrar à diretoria quanto cada pessoa vai pagar. Veja duas edições da página 8.

| Antes · Como ficam os quartos? | Depois · Quanto fica por pessoa? |
| --- | --- |
| ![Página 8 com a divisão das seis suítes para três tamanhos de grupo](docs/img/antes.png) | ![Página 8 com o preço total das duas noites e o valor por pessoa para cada grupo](docs/img/depois.png) |
| A distribuição das camas ajuda a organizar a equipe. Ainda falta fazer a conta. | A casa custa **R$ 6.600 pelas duas noites**. Para 6 pessoas, são R$ 1.100 por pessoa. Para 8, R$ 825. Só com 12 o valor cai para R$ 550. |

A [demonstração](https://luishmcorrea-create.github.io/spectre-sales-studio/demo.html) mostra essa mudança. Se tiver o repositório completo no computador, abra `docs/demo.html` no navegador. Para editar e exportar, use o aplicativo.

## Gere seu primeiro PDF sem IA

Depois de [abrir o Spectre](docs/instalacao.md), siga este roteiro offline. A galeria traz três propostas fictícias. Folhear e voltar não cria um projeto.

[Linha de Barro · 5 páginas](docs/Linha-de-Barro.pdf) · [Casa de Junho · 10 páginas](docs/Casa-de-Junho.pdf) · [Chave 15 · 8 páginas](docs/Chave-15.pdf)

1. Em **Explorar exemplo**, escolha **Casa de Junho → Criar uma cópia**. Confira as oito respostas, a ficha vigente e a nota antiga marcada como privada.
2. Clique em **Preparar estudo → Ver estudo pronto → Ver roteiro**. Confira as condições de preço na página 8. Siga com **Aprovar sequência → Aprovar direção → Ver páginas prontas**.
3. Em **Revisão**, abra a página 8 e escolha **Editar texto**. A cópia da galeria já traz os três valores. Troque o título por “Quanto fica por pessoa?” e use o texto “A casa custa R$ 6.600 pelas duas noites. O valor por pessoa depende do tamanho do grupo.” Mantenha a grafia do preço da ficha. Clique em **Salvar nova versão**. Compare em **Versões** ou recupere a redação anterior.
4. Escolha **Mensagem** para o PDF vertical 4:5 ou **Reunião** para o horizontal 16:9. Em **Liberar o PDF**, selecione a versão, confira os avisos e use **Gerar prova → Abrir prova**.
5. Confira preços, condições, contatos e links. Resolva os problemas críticos e confirme a conferência antes de clicar em **Exportar PDF**. Compartilhe apenas `07-delivery/apresentacao.pdf`. A pasta do projeto contém material privado.

[Ver a abertura](docs/img/inicio.png) · [Galeria](docs/img/galeria.png) · [Revisão](docs/img/revisao.png) · [Tela estreita](docs/img/mobile.png)

## Crie uma proposta sua

Escolha **Criar apresentação** e como quer usar a IA. Você pode trocar a conexão no topo da tela. O globo permite escolher entre 15 idiomas. O idioma da interface, o das perguntas e o do PDF podem ser diferentes. Parte das traduções é assistida.

| Modo | Como funciona | O que conferir |
| --- | --- | --- |
| [Automático](docs/img/terminal.png) | Usa um terminal oficial instalado por você. As opções são Codex, Claude Code, Grok Build e Antigravity CLI. | Confirme o tipo de acesso e a cobrança. Detectar o cliente não comprova que ele respondeu. |
| [Pelo chat](docs/img/chat.png) | Copie a instrução para ChatGPT, Claude, Grok ou Gemini e importe a resposta inteira em JSON. Dispensa terminal e chave de API. | Você escolhe o que colar. O serviço recebe o conteúdo enviado por você. |
| [Chave de API](docs/img/api.png) | Conecte uma chave própria da OpenAI, Anthropic, xAI ou Google. | A cobrança pode ser separada da assinatura do chat. A estimativa local pode diferir da fatura. |

Antes de enviar o projeto, os terminais e APIs exigem um teste autorizado com uma palavra fictícia. Com login do ChatGPT no Codex, o teste é opcional. O teste pode consumir cota. Cada pedido do projeto exige nova confirmação. Nesta avaliação, a detecção do Codex ocorreu no Windows e as respostas das IAs foram simuladas. Veja [testes e custos por conexão](docs/compatibilidade.md).

Responda às perguntas e escolha quais trechos podem entrar na IA e no PDF. Revise as buscas e seus destinos antes de autorizar a pesquisa pública ou escolha **Usar só meus materiais**. Confira fontes, estratégia, sequência e arte antes de criar as páginas. O estudo propõe a extensão da apresentação conforme a oferta. A revisão permite ajustar o texto e comparar versões.

## Execução local

No Windows x64, extraia o [ZIP oficial](https://github.com/luishmcorrea-create/spectre-sales-studio/releases/download/v0.1.0-beta.1/spectre-sales-studio-0.1.0-beta.1-source.zip) e abra **Abrir Spectre.cmd**. A primeira abertura precisa de internet para preparar as dependências. Confira o [passo a passo](docs/windows.md). Mantenha as proteções do Windows ativas. No macOS ou Linux, use os comandos abaixo. A beta inclui o código-fonte. Os instaladores nativos continuam em avaliação.

Com o código desta cópia, Node.js 24, pnpm 11 e Chrome ou Edge instalado, abra um terminal na pasta que contém `package.json`. A instalação das dependências precisa de internet na primeira vez.

```sh
pnpm install --frozen-lockfile
pnpm build
pnpm start
```

Mantenha o terminal aberto. Se o navegador não abrir, use o endereço exibido. Para encerrar a sessão em todas as abas, use **Ajuda → Encerrar servidor local** ou pressione **Ctrl+C** no terminal. Fechar a aba deixa o servidor ativo.

## Privacidade e colaboração

Os projetos são legíveis no disco. Confira [o que fica no computador e o que pode sair](docs/privacidade.md). Para relatar uma falha comum, use o [gerador offline de relato](docs/relato.html) com um exemplo fictício. Ele não envia o relato. Para problemas com exposição de dados, siga o [guia de segurança](SECURITY.md).

[Como contribuir e por onde começar](CONTRIBUTING.md) · [Situação da licença](LICENSE.md) · [Créditos e componentes de terceiros](THIRD_PARTY_NOTICES.md)

Criado por [Luis Henrique Correa](https://github.com/luishmcorrea-create). [Licença MIT](LICENSE.md) para o código, a documentação e os exemplos próprios. Veja [como são decididas as versões oficiais](GOVERNANCE.md).
