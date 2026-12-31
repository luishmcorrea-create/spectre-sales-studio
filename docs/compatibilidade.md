# Conexões e compatibilidade

**0.1.0-beta.1 · 30 de dezembro de 2026** · [Instalação](instalacao.md) · [Privacidade](privacidade.md)

O exemplo e a edição manual funcionam sem conexão. A pessoa escolhe quando transmitir dados. Pesquisa na web e criação de imagens exigem autorização separada. A criação do PDF roda no computador, com Chrome, Edge ou Chromium compatível.

## Conta e acesso

| Família | Terminal oficial | API com cobrança própria | Teste desta versão |
| --- | --- | --- | --- |
| ChatGPT | [Codex](https://learn.chatgpt.com/docs/non-interactive-mode) | [OpenAI Responses](https://developers.openai.com/api/docs/guides/structured-outputs/) · `gpt-5.4-mini` | Detecção verificada no Windows x64. Respostas simuladas. |
| Claude | [Claude Code](https://code.claude.com/docs/en/headless) | [Anthropic Messages](https://platform.claude.com/docs/en/build-with-claude/structured-outputs) · `claude-sonnet-5-6` | Terminal e API simulados. |
| Grok | [Grok Build](https://docs.grok.com/build/cli/headless-scripting) | [xAI Responses](https://docs.grok.com/developers/model-capabilities/text/structured-outputs) · `grok-4.3` | Terminal e API simulados. |
| Gemini | [Antigravity CLI](https://antigravity.google/docs/cli/headless/) | [Google generateContent](https://aistudio.google.com/docs/structured-output) · `gemini-3.5-flash-lite` | Terminal e API simulados. |

Em **Pelo chat**, o Spectre prepara a instrução e confere a resposta que a pessoa traz de volta. Esse modo foi exercitado com texto fictício nos quatro caminhos. Um terminal detectado pode estar sem cota. O teste com uma palavra só comprova aquela resposta naquela sessão. Ele é opcional para Codex com login ChatGPT. Nos demais acessos automáticos, confirme o teste antes do primeiro envio. Versão ou método de acesso alterado pode exigir nova verificação. Confirme o titular diretamente no cliente oficial.

| Recurso | Resultado |
| --- | --- |
| Estudo, criação e revisão | Estrutura, fontes autorizadas, correção de resposta e retomada passaram com respostas controladas. Nenhuma chamada de inferência nesta rodada. |
| Limites | Até 250 kB de instrução nos terminais e 550 kB por requisição às APIs de texto. Essas tarefas pedem até 8.192 tokens de saída na API. A janela de contexto e o saldo dependem da conta. Não há limite fixo de páginas. |
| Pesquisa, citações e fotos | O estúdio reúne fontes e registra evidências em fluxo próprio. As rotas de texto não recebem ferramentas para navegar ou gerar imagens. A disponibilidade de criação de fotos deve ser verificada separadamente. |
| Falha ou cancelamento | A tentativa pode contar no orçamento. O projeto local preserva a etapa salva. Verifique o consumo antes de repetir ou continuar pelo chat. |
| Idiomas | As três demonstrações têm 15 idiomas. Português, inglês e espanhol receberam validação complementar. Há traduções assistidas. O árabe foi ensaiado como idioma de saída, inclusive em PDF. |

### Tarifas de referência

Valores em dólares por milhão de tokens, entrada de texto sem cache e saída. O cálculo local é aproximado e pode divergir da cobrança. Antes de autorizar, confira a página do provedor e o plano da conta.

| Serviço | Entrada | Saída |
| --- | ---: | ---: |
| [OpenAI](https://openai.com/api/pricing/) | 0,75 | 4,50 |
| [Anthropic](https://platform.claude.com/docs/en/about-claude/pricing) | 2,00 | 10,00 |
| [Grok](https://docs.grok.com/developers/pricing) | 1,25 | 2,50 |
| [Google](https://aistudio.google.com/docs/pricing) | 0,30 | 2,50 |

O Grok pode ter tarifa distinta em contexto longo. No nível gratuito do Google, o conteúdo pode ser utilizado para aprimorar produtos. Verifique as condições da conta antes de enviar material confidencial. O estúdio não confirma disponibilidade por região ou assinatura.

## Sistemas

Windows x64 foi exercitado em perfil temporário. Os pacotes macOS arm64 e x64 e Linux arm64 e x64 têm inspeção estática e testes de instalação simulada. A validação nativa nesses quatro ambientes continua pendente. O ZIP oficial contém o código e um iniciador para Windows. A beta não oferece instaladores binários assinados.

**English.** Offline samples and editing work without an AI account. Provider responses were simulated. Local CLI detection was tested on Windows. Windows x64 was exercised in a temporary profile. Native macOS and Linux tests and signing are pending.

**Español.** Los ejemplos y la edición local funcionan sin una cuenta de IA. Las respuestas se simularon. Se probó la detección local del terminal en Windows. Windows x64 se probó con un perfil temporal. Quedan pendientes las pruebas nativas en macOS y Linux y la firma.

