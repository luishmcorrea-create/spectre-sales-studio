<p align="center"><strong>Português</strong> &nbsp; · &nbsp; <a href="README.en.md">English</a> &nbsp; · &nbsp; <a href="README.es.md">Español</a></p>

<a href="https://luishmcorrea-create.github.io/spectre-sales-studio/?lang=pt"><img src="docs/readme/spectre.svg" alt="Spectre Sales Studio · Do briefing à apresentação comercial em PDF" width="100%"></a>

<p align="center">
  <a href="https://luishmcorrea-create.github.io/spectre-sales-studio/demo.html?lang=pt"><img src="docs/readme/pt-demo.svg" width="188" height="48" alt="Testar a demo"></a>&nbsp;&nbsp;
  <a href="https://github.com/luishmcorrea-create/spectre-sales-studio/releases/download/v0.1.0-beta.2/spectre-sales-studio-0.1.0-beta.2-source.zip"><img src="docs/readme/pt-download.svg" width="188" height="48" alt="Baixar ZIP · 7,6 MB"></a>&nbsp;&nbsp;
  <a href="https://luishmcorrea-create.github.io/spectre-sales-studio/?lang=pt#film"><img src="docs/readme/pt-video.svg" width="188" height="48" alt="Assistir ao vídeo · 50 s"></a>
</p>

<p align="center"><strong>Gratuito · Roda no seu computador · 15 idiomas · Licença MIT</strong></p>

# Apresentações comerciais em PDF

**Seu cliente gostou da proposta e encaminhou o PDF pra diretoria. Quem vai defender a ideia agora?**

O Spectre Sales Studio ajuda você a montar a apresentação pensando em quem vai tomar a decisão. Com oito respostas sobre o seu negócio e os materiais que você autoriza, o estúdio trabalha com a IA que você escolher para preparar **um estudo comercial, um roteiro página a página e uma direção de arte para a sua marca**.

Você confere as fontes, aprova a narrativa e edita a proposta na prévia. O material de apoio fica no projeto. Para o cliente, você exporta o PDF vertical para celular ou horizontal para reunião.

Explore os exemplos sem cadastro ou chave. Em propostas próprias, você pode usar sua conta de IA. O provedor pode cobrar pelo uso.

[★ Se o Spectre te ajudou, deixe uma estrela no GitHub.](https://github.com/luishmcorrea-create/spectre-sales-studio) &nbsp; · &nbsp; [Quero contribuir](#community) &nbsp; · &nbsp; [v0.1.0-beta.2](https://github.com/luishmcorrea-create/spectre-sales-studio/releases/tag/v0.1.0-beta.2)

## Instale com um comando

Com **Node.js 24 e npm**, cole no terminal local do Claude Code, Codex ou outro assistente. Funciona também em um terminal comum.

```sh
npx --yes --ignore-scripts https://github.com/luishmcorrea-create/spectre-sales-studio/releases/download/v0.1.0-beta.2/spectre.tgz
```

No PowerShell do Windows, use `npx.cmd` no lugar de `npx`. O comando baixa o ZIP oficial, confere a integridade, instala as dependências e abre o navegador. Mantenha o terminal aberto. Repita o comando para reabrir. [Ver o iniciador](packaging/start.mjs) · [Onde fica instalado e como remover](docs/instalacao.md).

**Sem Node.js no Windows x64?** Extraia o [ZIP](https://github.com/luishmcorrea-create/spectre-sales-studio/releases/download/v0.1.0-beta.2/spectre-sales-studio-0.1.0-beta.2-source.zip) e abra `Abrir Spectre.cmd`. Na primeira abertura, confirme os downloads.

## Por que a última página pergunta “Prato ou tigela?”

Uma compradora de uma rede de restaurantes quer conhecer a louça da **Linha de Barro**. O chef precisa saber se a porção cabe no prato e como a cor do esmalte fica sob a luz do salão. Uma foto deixa as duas dúvidas em aberto.

Veja como essa informação do briefing muda as cinco páginas do [exemplo fictício](https://luishmcorrea-create.github.io/spectre-sales-studio/Linha-de-Barro.pdf).

| O que o Spectre prepara | Como isso muda a proposta |
| --- | --- |
| [Estudo comercial](src/tasks.ts) | **Jobs to Be Done** ajuda a identificar o que o chef precisa fazer. O estudo recomenda oferecer uma amostra. A comparação entre fornecedores pode esperar até o restaurante testar a peça. |
| [Mapa de evidências](src/evidence.ts) | A ficha da oficina diz que ela **responde** em até dois dias úteis após receber os dados completos. A página 4 mantém o prazo junto do verbo para evitar que pareça uma promessa de entrega. |
| [Roteiro](src/narrative.ts) | A capa convida o chef a testar a louça com a receita da casa. A última página pede uma escolha que a compradora pode fazer pelo WhatsApp. **Prato ou tigela?** |
| [Direção de arte](src/design.ts) | O manual da marca orienta os tons de papel, carvão e argila. Um diagrama explica o teste em três passos. O chef avalia a cor do esmalte na peça real. |

**Como o Spectre escolhe o método?** As [instruções de pesquisa](src/tasks.ts) orientam a IA a comparar duas estratégias, explicar o que descartou e usar um framework só quando ele mudar uma decisão. SPIN ajuda a mostrar uma consequência comprovável. Value Selling faz sentido quando há dados para demonstrar a economia. Você confere as fontes, as hipóteses e o que ainda precisa validar.

## O que você pode mudar antes de enviar

- **Narrativa e páginas.** Reveja a função de cada página, edite o argumento e a transição, mude a ordem ou retire páginas intermediárias. A extensão depende do que a venda precisa explicar.
- **Direção de arte.** Em **Quero refinar**, escreva “Quero mais respiro, fundo claro e sem fotos” e clique em **Testar na amostra**. Veja como a mudança afeta a capa, uma página de conteúdo e a que exige mais cuidado. Confira as prévias para celular e computador.
- **Prévia e versões.** Edite o texto ao lado da página sem usar IA. Com **Alterar só a arte**, preserve o texto aprovado e teste outro visual.
- **Revisão com IA.** Em **Orientação geral**, peça para incluir, dividir, juntar ou retirar páginas. Compare as versões. Se a sequência mudar, você aprova ou descarta a proposta inteira. Com a mesma sequência, pode escolher trecho por trecho.

## Uma página que muda a decisão

Uma equipe está cotando duas noites na Casa de Junho, uma pousada fictícia. Quem organiza a viagem precisa mostrar à diretoria quanto cada pessoa vai pagar. Veja duas edições da página 8.

| Antes · Como ficam os quartos? | Depois · Quanto fica por pessoa? |
| --- | --- |
| ![Página 8 com a divisão das seis suítes para três tamanhos de grupo](docs/img/antes.png) | ![Página 8 com o preço total das duas noites e o valor por pessoa para cada grupo](docs/img/depois.png) |
| A distribuição das camas ajuda a organizar a equipe. Ainda falta fazer a conta. | A casa custa **R$ 6.600 pelas duas noites**. Para 6 pessoas, são R$ 1.100 por pessoa. Para 8, R$ 825. Só com 12 o valor cai para R$ 550. |

A [demonstração](https://luishmcorrea-create.github.io/spectre-sales-studio/demo.html?lang=pt) mostra essa mudança. Se tiver o repositório completo no computador, abra `docs/demo.html` no navegador. Para editar e exportar, use o aplicativo.

## Veja o que chega ao cliente

Abra um PDF completo. Os três negócios são fictícios.

| **Linha de Barro** | **Casa de Junho** | **Chave 15** |
| :---: | :---: | :---: |
| [![Linha de Barro](docs/img/Linha-de-Barro.png)](https://luishmcorrea-create.github.io/spectre-sales-studio/Linha-de-Barro.pdf) | [![Casa de Junho](docs/img/Casa-de-Junho.png)](https://luishmcorrea-create.github.io/spectre-sales-studio/Casa-de-Junho.pdf) | [![Chave 15](docs/img/Chave-15.png)](https://luishmcorrea-create.github.io/spectre-sales-studio/Chave-15.pdf) |
| Cerâmica para restaurantes<br>[PDF · 5 páginas](https://luishmcorrea-create.github.io/spectre-sales-studio/Linha-de-Barro.pdf) | Hospedagem para equipes<br>[PDF · 10 páginas](https://luishmcorrea-create.github.io/spectre-sales-studio/Casa-de-Junho.pdf) | Oficina de bicicletas<br>[PDF · 8 páginas](https://luishmcorrea-create.github.io/spectre-sales-studio/Chave-15.pdf) |

## As 12 páginas que deram origem ao Spectre

Eu precisava montar uma apresentação de vendas pra um projeto meu. Testei ferramentas de apresentação, fiz pedidos direto ao Claude e usei o GPT pelo Codex. Mesmo explicando o que eu queria, não conseguia chegar à qualidade que eu tinha em mente.

Eu queria que cada página tivesse um motivo pra estar ali. Por que abrir com esse argumento? O que eu tinha pra sustentar aquela promessa? O que uma foto ajudaria o cliente a entender?

Pra responder a essas perguntas, tive que explicar o negócio várias vezes, pedir estudos, conferir as referências e testar diferentes formas de contar a história. Refiz o roteiro e a direção de arte até os dois funcionarem juntos. **A versão final tinha 12 páginas. O que mais me custou tempo foi descobrir como chegar nelas.**

Quando terminei, percebi que podia reaproveitar o que tinha aprendido. Os argumentos e o visual eram daquele negócio. Mas o jeito de pesquisar, escolher o método de venda e decidir o que cada página precisava mostrar podia ajudar outras pessoas.

Foi assim que nasceu o Spectre, meu primeiro projeto open source. Reuni nele as perguntas e os critérios de criação e revisão que eu queria ter encontrado lá no começo, pra você poder partir do seu negócio e poupar boa parte desse tempo de tentativa e erro.

<a id="community"></a>

## Um jeito de contribuir hoje

Se você trabalha com vendas, design, produto ou desenvolvimento, queria muito saber qual página você mudaria e por quê.

| Se você gosta de… | Experimente |
| --- | --- |
| Vendas e design | [Abra a página 8](https://luishmcorrea-create.github.io/spectre-sales-studio/demo.html?lang=pt). Está claro quanto cada pessoa paga? Conte o que faltou. |
| Idiomas | Abra a Chave 15 em outro idioma. A diferença entre o preço da revisão e o das peças continua clara? Sugira uma frase melhor. |
| Código | [Acrescente um teste de revisão](tests/revisions.test.ts) que proteja o preço ao editar o texto de outra página. |

**[Sugerir uma melhoria](https://github.com/luishmcorrea-create/spectre-sales-studio/issues/new?template=improvement.yml)** · [Relatar um problema](https://github.com/luishmcorrea-create/spectre-sales-studio/issues/new?template=bug.yml) · [Enviar uma contribuição](CONTRIBUTING.md)

Use exemplos fictícios. Se encontrar um problema de segurança, [avise em privado](SECURITY.md).

## Para começar

<details>
<summary><strong>Gere seu primeiro PDF sem IA</strong></summary>

Depois de [abrir o Spectre](docs/instalacao.md), siga este roteiro offline. A galeria traz três propostas fictícias. Folhear e voltar não cria um projeto.

1. Em **Explorar exemplo**, escolha **Casa de Junho → Criar uma cópia**. Confira as oito respostas, a ficha vigente e a nota antiga marcada como privada.
2. Clique em **Preparar estudo → Ver estudo pronto → Ver roteiro**. Confira as condições de preço na página 8. Siga com **Aprovar sequência → Aprovar direção → Ver páginas prontas**.
3. Em **Revisão**, abra a página 8 e escolha **Editar texto**. A cópia da galeria já traz os três valores. Troque o título por “Quanto fica por pessoa?” e use o texto “A casa custa R$ 6.600 pelas duas noites. O valor por pessoa depende do tamanho do grupo.” Mantenha a grafia do preço da ficha. Clique em **Salvar nova versão**. Compare em **Versões** ou recupere a redação anterior.
4. Escolha **Mensagem** para o PDF vertical 4:5 ou **Reunião** para o horizontal 16:9. Em **Liberar o PDF**, selecione a versão, confira os avisos e use **Gerar prova → Abrir prova**.
5. Confira preços, condições, contatos e links. Resolva os problemas críticos e confirme a conferência antes de clicar em **Exportar PDF**. Compartilhe apenas `07-delivery/apresentacao.pdf`. A pasta do projeto contém material privado.

[Ver a abertura](docs/img/inicio.png) · [Galeria](docs/img/galeria.png) · [Revisão](docs/img/revisao.png) · [Tela estreita](docs/img/mobile.png)

</details>

<details>
<summary><strong>Crie uma proposta sua</strong></summary>

Escolha **Criar apresentação** e como quer usar a IA. Você pode trocar a conexão no topo da tela. O globo permite escolher entre 15 idiomas. O idioma da interface, o das perguntas e o do PDF podem ser diferentes. Parte das traduções é assistida.

| Modo | Como funciona | O que conferir |
| --- | --- | --- |
| [Automático](docs/img/terminal.png) | Usa um terminal oficial instalado por você. As opções são Codex, Claude Code, Grok Build e Antigravity CLI. | Confirme o tipo de acesso e a cobrança. Detectar o cliente não comprova que ele respondeu. |
| [Pelo chat](docs/img/chat.png) | Copie a instrução para ChatGPT, Claude, Grok ou Gemini e importe a resposta inteira em JSON. Dispensa terminal e chave de API. | Você escolhe o que colar. O serviço recebe o conteúdo enviado por você. |
| [Chave de API](docs/img/api.png) | Conecte uma chave própria da OpenAI, Anthropic, xAI ou Google. | A cobrança pode ser separada da assinatura do chat. A estimativa local pode diferir da fatura. |

Antes de enviar o projeto, os terminais e APIs exigem um teste autorizado com uma palavra fictícia. Com login do ChatGPT no Codex, o teste é opcional. O teste pode consumir cota. Cada pedido do projeto exige nova confirmação. Nesta avaliação, a detecção do Codex ocorreu no Windows e as respostas das IAs foram simuladas. Veja [testes e custos por conexão](docs/compatibilidade.md).

Responda às perguntas e escolha quais trechos podem entrar na IA e no PDF. Revise as buscas e seus destinos antes de autorizar a pesquisa pública ou escolha **Usar só meus materiais**. Confira fontes, estratégia, sequência e arte antes de criar as páginas. O estudo propõe a extensão da apresentação conforme a oferta. A revisão permite ajustar o texto e comparar versões.

</details>

<details>
<summary><strong>Execução local</strong></summary>

No Windows x64, extraia o [ZIP oficial](https://github.com/luishmcorrea-create/spectre-sales-studio/releases/download/v0.1.0-beta.2/spectre-sales-studio-0.1.0-beta.2-source.zip) e abra **Abrir Spectre.cmd**. A primeira abertura precisa de internet para preparar as dependências. Confira o [passo a passo](docs/windows.md). Mantenha as proteções do Windows ativas. No macOS ou Linux, use os comandos abaixo. A beta inclui o código-fonte. Os instaladores nativos continuam em avaliação.

Com o código desta cópia, Node.js 24, pnpm 11 e Chrome ou Edge instalado, abra um terminal na pasta que contém `package.json`. A instalação das dependências precisa de internet na primeira vez.

```sh
pnpm install --frozen-lockfile
pnpm build
pnpm start
```

Mantenha o terminal aberto. Se o navegador não abrir, use o endereço exibido. Para encerrar a sessão em todas as abas, use **Ajuda → Encerrar servidor local** ou pressione **Ctrl+C** no terminal. Fechar a aba deixa o servidor ativo.

</details>

## Seus dados e a licença

Os projetos são legíveis no disco. Confira [o que fica no computador e o que pode sair](docs/privacidade.md). Para relatar uma falha comum, use o [gerador offline de relato](docs/relato.html) com um exemplo fictício. Ele não envia o relato. Para problemas com exposição de dados, siga o [guia de segurança](SECURITY.md).

[Como contribuir e por onde começar](CONTRIBUTING.md) · [Situação da licença](LICENSE.md) · [Créditos e componentes de terceiros](THIRD_PARTY_NOTICES.md)

Criado por [Luis Henrique Correa](https://github.com/luishmcorrea-create). [Licença MIT](LICENSE.md) para o código, a documentação e os exemplos próprios. Veja [como são decididas as versões oficiais](GOVERNANCE.md).
