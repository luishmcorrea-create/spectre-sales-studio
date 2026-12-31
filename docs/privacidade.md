# Privacidade no Spectre Sales Studio

[Início](../README.md) · [English](#english) · [Español](#español) · [Comunicar uma falha](../SECURITY.md)

**Para experimentar sem enviar uma proposta a terceiros**, abra a galeria, crie uma cópia de um exemplo e siga com o estudo e as páginas prontos. A edição de texto, a prova e a exportação funcionam localmente. Para esse percurso, dispense a conexão de IA, a pesquisa pública, a verificação online de links e a edição externa de fotos.

O Spectre não exige cadastro, não tem telemetria própria e não mantém um servidor central com os projetos. A instalação das dependências usa internet. O navegador, o sistema, os serviços de sincronização e os aplicativos de IA que você usa têm configurações próprias.

## Primeiro uso e conexões

O download não inclui uma sessão de IA, uma chave compartilhada nem os projetos de outra pessoa. A primeira execução em Windows pode buscar o Node em `nodejs.org` e as dependências em `registry.npmjs.org`. O site e os downloads são hospedados pelo GitHub. Uma visita ou um download disponibiliza ao serviço os dados técnicos normais de uma requisição web.

Em **Automático**, o Spectre pode consultar a versão e o estado de login da ferramenta disponível na sua própria conta do sistema. A ferramenta pode verificar a sessão com seu provedor. A detecção é separada da autorização para enviar o conteúdo de um projeto. Em computadores compartilhados, use um perfil individual e verifique qual conta está conectada antes de prosseguir.

## O que fica no computador

| Material | Onde conferir | Cuidado |
| --- | --- | --- |
| Biblioteca | Por padrão, na pasta `Projetos Spectre` em Documentos. Uma instalação existente pode reaproveitar a biblioteca anterior. A configuração `SPECTRE_HOME` pode indicar outra pasta. | Os arquivos são legíveis no disco. Confira quem tem acesso e se a pasta sincroniza com a nuvem. |
| Projeto | Respostas, trechos, origens, autorizações, pesquisas, estudo, roteiro, orientações, anotações, versões e provas. | Edições antigas e arquivos de trabalho podem continuar no disco depois de uma alteração. |
| Marca e imagens | Arquivos originais dos recursos visuais adicionados, prévias, descrições e variações escolhidas. | Um arquivo pode continuar na biblioteca mesmo depois de sair da composição. |
| Entrega | `07-delivery/apresentacao.pdf` dentro do projeto. | Confira a versão liberada. Editar a apresentação não atualiza por si só um PDF já entregue. |
| Preferências | A biblioteca guarda a preferência de idioma. A aba pode lembrar a escolha da IA. | A escolha da conexão não autoriza o envio de uma tarefa. |

O servidor local escuta apenas no próprio computador. A sessão continua se você fechar uma aba. Use **Ajuda → Encerrar servidor local** ou **Ctrl+C** no terminal para encerrar o acesso das abas. Isso preserva os projetos.

## O que pode sair e quando

### Materiais e pesquisa pública

**Usar na IA** permite incluir um trecho e sua origem na instrução. **Usar no PDF** permite usar a informação na proposta. A segunda opção, sozinha, mantém o trecho fora do pedido à IA. Nenhuma opção insere o conteúdo automaticamente na entrega. Confira também o que digitou nas respostas, nos títulos, nas descrições e nos pedidos de revisão.

Antes de pesquisar, confira os termos e os destinos. O Spectre envia as consultas de texto autorizadas a OpenAlex, Crossref e Banco Mundial. Para consultar uma página ou um PDF público, o programa solicita o endereço ao site correspondente. O destino recebe o IP da conexão e os dados necessários à requisição. Os termos e os próprios endereços podem revelar uma empresa ou um projeto.

Evite nomes confidenciais, links com códigos privados e identificadores de clientes. A busca pública não depende da conexão com uma IA. Escolha **Usar só meus materiais** para dispensar essa pesquisa. Depois de pesquisar, decida separadamente quais trechos entram na análise e quais podem aparecer no PDF.

### Conexões de texto

| Ação | Dados e destino |
| --- | --- |
| Detectar um terminal | O programa oficial consulta instalação, versão e tipo de acesso. Pode falar com o fornecedor para verificar a sessão ou listar modelos. A detecção não inclui o briefing. |
| Testar uma conexão | Com sua autorização, o cliente ou a API recebe um pedido fictício para devolver a palavra “cerâmica” em JSON. O teste pode consumir saldo. |
| Usar o chat | O texto copiado fica na área de transferência. Você decide se vai colá-lo no serviço. Confira também os arquivos baixados, o histórico do chat e a sincronização da área de transferência. |
| Autorizar uma tarefa automática | O terminal ou a API recebe a instrução da tarefa e o formato esperado. O conteúdo pode incluir respostas, trechos autorizados, links, regras da marca, descrições de fotos, textos aprovados e pedidos de alteração. Confira o pedido inteiro, mesmo se quiser alterar só um título. |
| Cancelar | O estúdio interrompe a espera ou o processo local. Um pedido já recebido pelo fornecedor pode ser processado e cobrado. O cancelamento não apaga dados remotos. |

Os terminais usam o acesso configurado no cliente oficial. Um cliente pode guardar histórico, aplicar regras administrativas e usar uma conta com cobrança por consumo. Uma troca entre duas contas com o mesmo método de acesso pode não ser identificada. Verifique a conta no cliente antes de confirmar.

Confirme as regras de retenção e uso de dados do fornecedor e da sua organização. A estimativa local e o limite de solicitações ajudam a acompanhar o uso. O valor cobrado depende do serviço. O [quadro de compatibilidade](compatibilidade.md) separa testes simulados de verificações reais.

### Fotos, marca e links

A criação de texto pode usar descrições de imagens e trechos autorizados do manual. Os pedidos de texto não levam as fotos em si. Uma cor aplicada a partir de uma referência pode aparecer nas regras de design.

Para editar uma foto externamente, confira a instrução e as imagens selecionadas. Pelo chat, você anexa as referências. Na rota experimental do Codex ou pela API de imagens da OpenAI, o pedido autorizado inclui os arquivos necessários à edição. Essa operação pode ter cobrança própria. Confira se a imagem resultante preserva o produto e se você pode publicá-la.

Autorizar um link no PDF permite que o leitor abra o destino. **Testar o link** faz uma consulta pela internet e exige uma decisão separada. Confira o endereço completo, inclusive os parâmetros. Um link pode revelar informações mesmo sem anexos.

## Chaves e contas

- Cole uma chave somente no campo reservado ao fornecedor correspondente. Nunca inclua segredos no briefing, em exemplos de texto ou em anexos.
- Por padrão, as chaves de API de texto ficam na memória do servidor local até a desconexão ou o encerramento. Fechar a aba não limpa essa memória.
- Quando disponível no Windows, a opção de lembrar a chave usa proteção do perfil do sistema, fora dos projetos. Outros programas no mesmo perfil podem ter acesso. Em macOS e Linux, o estúdio usa apenas a sessão.
- **Esquecer chave** remove a chave local daquela API e encerra a conexão nas abas do servidor. Para revogar o acesso no fornecedor, use os controles da conta dele. A chave informada para edição de imagem vale para aquele pedido.
- O histórico do chat e o login de um terminal são administrados no serviço ou programa correspondente.

## Compartilhar, limpar ou relatar

1. Abra a prova da edição escolhida. Confira dados pessoais, preços, condições, nomes, contatos e links. As verificações automáticas podem deixar passar problemas.
2. Compartilhe somente o PDF conferido. Não envie a pasta do projeto, o estudo, as instruções de IA ou arquivos de diagnóstico.
3. Antes de remover dados locais, encerre o servidor e confirme o projeto e o destino corretos. Verifique também cópias baixadas, lixeira, sincronização e backups. Desinstalar o aplicativo ou retirar permissões de um trecho não apaga cópias antigas nem envios anteriores.
4. Para relatar um erro comum, reproduza-o com uma proposta fictícia e abra o [gerador offline](relato.html). O gerador não envia o relato. Se houver exposição de dados, consulte [Segurança](../SECURITY.md).

Referência técnica da cópia `0.1.0-beta.2`, revista em 30 de dezembro de 2026. Consulte o código de [armazenamento](../src/storage.ts), [conexões](../src/connections.ts), [chaves](../src/vault.ts), [busca](../src/web-search.ts), [imagens](../src/imagery.ts) e [entrega](../src/release.ts).

## English

You can browse the examples, edit a copy and export a PDF offline. Project files are readable on disk. Backups and synced folders may retain older copies. Share only the reviewed `07-delivery/apresentacao.pdf`.

You control AI use and PDF inclusion separately. Approved searches send terms to OpenAlex, Crossref and the World Bank. Checking a link contacts its destination. An official terminal may contact its provider during detection. A connection test sends a fictional prompt and can use quota. Review the full text of each AI request. External photo editing can also send selected images. In chat mode, you choose what to paste or upload.

Text API keys stay in server memory by default. Optional storage on Windows uses the current user profile. Closing a tab leaves the server running. Choose **Help → Stop local server**. **Forget key** removes the local key. Revoke exposed keys with the provider. Cancelling a request may not prevent billing or retention by the provider. See [security guidance](../SECURITY.md#english) for private reporting.

## Español

Puedes explorar los ejemplos, editar una copia y exportar un PDF sin conexión. Los archivos del proyecto se pueden leer en el disco. Las copias de seguridad y las carpetas sincronizadas pueden conservar versiones anteriores. Comparte solo el archivo revisado `07-delivery/apresentacao.pdf`.

El uso en la IA y la inclusión en el PDF se autorizan por separado. Las búsquedas aprobadas envían los términos a OpenAlex, Crossref y el Banco Mundial. Comprobar un enlace contacta con el sitio de destino. Al detectar un programa oficial, este puede consultar al proveedor. Probar una conexión envía una solicitud ficticia y puede consumir cuota. Revisa el texto íntegro de cada solicitud. La edición externa de fotos también puede enviar las imágenes elegidas. En el chat decides qué pegar o adjuntar.

Por defecto, las claves de las API de texto se mantienen en la memoria del servidor. En Windows puedes optar por guardarlas con la protección del perfil. Cerrar una pestaña deja el servidor activo. Usa **Ayuda → Detener servidor local**. **Olvidar clave** elimina la clave local. Revoca las claves expuestas con el proveedor. Cancelar una solicitud no garantiza que el proveedor deje de cobrarla o de conservarla. Consulta [Seguridad](../SECURITY.md#español) para comunicar problemas en privado.
