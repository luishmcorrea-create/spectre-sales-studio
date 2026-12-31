# Como comunicar um problema de segurança

[Início](README.md) · [Privacidade](docs/privacidade.md) · [Como contribuir](CONTRIBUTING.md)

[Relate uma vulnerabilidade em privado](https://github.com/luishmcorrea-create/spectre-sales-studio/security/advisories/new). Este canal é para situações que possam expor dados ou permitir acesso indevido. Evite publicar detalhes em issues, pull requests ou comentários. A versão beta atual é o foco das correções.

## Quando tratar em privado

- Um trecho marcado como privado apareceu em um pedido, em outro projeto ou no PDF.
- O programa enviou uma consulta, arquivo ou imagem sem a autorização correspondente.
- Uma página externa conseguiu ler ou alterar a biblioteca local.
- Uma chave, um dado de sessão ou uma descrição confidencial apareceu em tela, em um arquivo de diagnóstico ou em uma mensagem de erro.
- Um arquivo importado provocou uma ação inesperada no computador.

Se o problema for apenas de texto, layout ou navegação, use o [gerador offline de relato](docs/relato.html) com um dos exemplos fictícios. O arquivo ajuda a organizar as informações. Nenhum relato é enviado por ele.

## Se houve exposição

1. Interrompa a operação. Use **Ajuda → Encerrar servidor local** ou **Ctrl+C** no terminal. Fechar a aba sozinha não encerra o servidor.
2. Evite repetir o envio. Se uma chave saiu do seu controle, revogue-a no fornecedor e verifique o histórico de uso. **Esquecer chave** remove o acesso guardado pelo Spectre e não revoga a credencial na origem.
3. Se houver dados de uma organização, siga o procedimento interno dela. Não compartilhe o projeto ou a prova para ilustrar o problema.
4. Registre apenas o necessário em local privado. Não tente reproduzir o caso em contas ou máquinas de outras pessoas.

## Como avisar

Use o [formulário privado de segurança](https://github.com/luishmcorrea-create/spectre-sales-studio/security/advisories/new) do repositório oficial. Se estiver indisponível, guarde o relato em local protegido. Ele não deve ser transformado em uma issue pública.

Descreva o resultado esperado, o observado e o impacto. Se já tiver passos para reproduzir com dados fictícios, inclua-os. Diferencie o que observou do que suspeita.

**Não inclua** chaves, cookies, identificadores de conta, endereço da sessão, pastas de projeto, dados comerciais, documentos, solicitações reais, respostas de IA, registros brutos, arquivos de rede ou capturas sem revisão.

## Limites da avaliação

A versão de referência é `0.1.0-beta.2`. Ainda não há política pública de suporte a versões ou atualizações automáticas de segurança. Consulte a [compatibilidade](docs/compatibilidade.md) antes de escolher uma conexão.

O servidor atende ao próprio computador e confere a origem e a sessão das solicitações. A biblioteca permanece legível no disco. Processos, extensões ou pessoas com acesso ao mesmo perfil podem alcançar dados locais. Não exponha o servidor na rede nem encaminhe sua porta. Use uma conta de teste e dados fictícios ao avaliar esta cópia.

## English

[Report a vulnerability privately](https://github.com/luishmcorrea-create/spectre-sales-studio/security/advisories/new). Use fictional data and describe the affected version, the steps and the impact. Do not post sensitive details in public issues. If a key was exposed, revoke it with the provider. Never include real projects, secrets or unfiltered logs.

## Español

[Informa de una vulnerabilidad en privado](https://github.com/luishmcorrea-create/spectre-sales-studio/security/advisories/new). Usa datos ficticios y describe la versión, los pasos y el impacto. No publiques información sensible. Si se ha expuesto una clave, revócala en el servicio correspondiente. Evita incluir proyectos reales, credenciales o registros sin revisar.
