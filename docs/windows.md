# Abrir no Windows x64

1. Confira a origem do ZIP do Spectre. Clique com o botão direito no arquivo, escolha **Extrair Tudo** e abra a pasta extraída.
2. Dê dois cliques em **Abrir Spectre.cmd**. Na primeira vez, leia o aviso e pressione **S** para permitir os downloads ou **N** para sair. Aguarde a preparação das telas.
3. Deixe a janela aberta. Se o navegador não abrir, copie o endereço iniciado por `http://127.0.0.1` que aparecer nela. Escolha **Explorar exemplo**. Para sair, use **Ajuda → Encerrar servidor local**.

**Você precisa** de Windows x64 com os utilitários padrão `curl.exe`, `tar.exe`, Windows PowerShell e `choice.exe`, espaço livre para os arquivos temporários e internet na primeira abertura. Para gerar PDFs, use Edge, Chrome ou Chromium já instalado. Não é preciso ser administrador, instalar ferramentas globais ou ter conta de IA.

O atalho baixa [Node.js 24.24.0](https://nodejs.org/dist/v24.24.0/SHASUMS256.txt) de `nodejs.org` e [pnpm 11.25.0](https://registry.npmjs.org/pnpm/11.25.0) e dependências de `registry.npmjs.org`. Ele confere as somas dos arquivos e usa a [lista de versões fixada](../pnpm-lock.yaml), com os scripts de instalação desativados. Esses servidores recebem as solicitações de download. A preparação dispensa o envio de projetos e credenciais.

**Para reabrir**, use o mesmo atalho. Ele confere os arquivos locais e reaproveita a preparação sem novos downloads. Uma nova edição pode pedir permissão para baixar componentes outra vez.

**Se houver erro**, mantenha as proteções ativas. Se a rede ou a empresa bloquear a execução, use a [demonstração offline](demo.html). Se a conferência falhar, feche o Spectre, confirme a procedência do ZIP e extraia uma cópia nova. Para refazer a instalação, abra `%LOCALAPPDATA%\Spectre` no Explorador e renomeie apenas a pasta `codigo` antes de abrir o atalho novamente.

**Para remover**, encerre o servidor e remova a pasta extraída e `%LOCALAPPDATA%\Spectre\codigo`. Outras cópias do ZIP nessa conta podem usar a mesma preparação. Preserve sua pasta de projetos, indicada em **Ajuda**. Consulte [privacidade](privacidade.md) e [outras formas de instalação](instalacao.md).
