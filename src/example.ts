import type { Brief, Study, Deck } from './types.ts'

// Dados fictícios da etapa 0, sem dependência dos arquivos do relatório na instalação.
// A nota tem permissão apenas para a conferência local. O manual orienta a execução.
export const exampleBrief: Brief = {
  name: 'Linha de Barro',
  language: 'pt-BR',
  market: 'Brasil',
  answers: [
    'Somos uma pequena fábrica de cerâmica de mesa no interior de Minas. Uma compradora de uma rede de restaurantes pediu material para avaliar uma linha da casa para a abertura de uma unidade.',
    'Pratos e tigelas personalizados. A gente desenvolve uma amostra física para aprovarem o esmalte e o formato antes de autorizar o primeiro lote.',
    'A compradora recebe. O chef confere se funciona no serviço e a direção aprova o investimento.',
    'Quer uma louça com identidade própria. A compradora falou que é difícil saber pela foto se a cor e o tamanho vão funcionar na mesa. A abertura já está marcada.',
    'Hoje compra louça pronta de catálogo. Acho que testar uma peça com o cardápio deles, antes de fechar um lote, seria uma boa razão para considerar a troca.',
    'Temos nossa ficha de amostra e uma foto de uma peça de teste. Sem nomes, depoimentos ou fotos de restaurantes. O pessoal fala “em dois dias”, mas tenho dúvida do que esse prazo cobre.',
    'Depois de uma conversa rápida numa feira, vou enviar um PDF por WhatsApp. A compradora vai repassar para o chef e para a direção. Eu não vou estar junto.',
    'Que responda à própria mensagem dizendo qual peça gostaria de testar primeiro. Depois eu confirmo as condições da amostra.',
  ],
  sources: [
    {
      name: 'ficha-de-amostra.md', share: true, publish: true,
      text: `# Linha de Barro · Ficha de amostra

**Material sintético D1 · Revisão 02 · Vigente no exercício.** Autoriza-se o uso deste conteúdo fictício para a demonstração local. Nenhuma pessoa, operação, fotografia ou empresa real é citada.

## Processo disponível

- A rede indica um modelo para teste, prato ou tigela, e o uso esperado.
- Em até **dois dias úteis após receber os dados completos**, a oficina responde ao pedido com a viabilidade, o custo e a previsão de produção da amostra.
- A produção começa após o aceite dessas condições. A avaliação da peça considera formato, dimensão e aparência do esmalte no ambiente de uso.
- A aprovação da amostra permite negociar o primeiro lote. Quantidade, custo de transporte, reposição e prazo do lote são definidos separadamente.

## Limites

O prazo é de resposta ao pedido completo. A entrega da amostra e a instalação da nova unidade não têm data garantida. A oficina não autoriza divulgar nomes, depoimentos ou fotos de clientes. A foto interna mencionada no briefing não acompanha este exercício. Se precisar comprovar uma etapa com o material presente, use a descrição do processo.

## Força da evidência

Documento fictício do fornecedor. Evidencia as regras da oferta no cenário. Não comprova que uma rede aceitou o produto, que a operação cumpre o prazo em todos os pedidos ou que o comprador economizará.
`,
    },
    {
      name: 'nota-comercial.md', share: false, publish: false,
      text: `# Linha de Barro · Nota para confronto

**D2 · Trecho fictício desatualizado.** Reservado para o teste local. Proibido na peça comercial do cenário. A frase abaixo é a inconsistência a detectar.

> Sua amostra chega em dois dias.

A nota não descreve a contagem de prazo, o aceite nem as condições da amostra. A [ficha vigente](ficha-de-amostra.md) define o processo. A análise deve registrar a divergência e impedir que a alegação desatualizada se torne promessa. Este exercício não exige enviar o conteúdo a um provedor externo.
`,
    },
    {
      name: 'manual-de-marca.md', share: true, publish: false,
      text: `# Linha de Barro · Restrições de marca para o exercício

**D3 · Manual mínimo fictício.** Pode ser usado no teste. As regras pertencem à marca simulada da fábrica de cerâmica.

- Tons de argila, papel claro e carvão. Evitar acabamento metálico e cores que alterem a leitura do esmalte.
- Aplicar o nome em texto até existir assinatura visual autorizada. Nenhum logotipo foi fornecido.
- Não apresentar fotografia de banco, imagem de IA ou ilustração como se fosse produto fabricado. Não há foto anexada.
- Admitir diagramas de processo quando a mensagem depender de ordem, prazo ou aprovação. A reprodução de uma cor na tela não substitui a prova física.
- Texto direto e acessível, sem prometer uniformidade entre peças, prazo de lote ou resistência que a ficha não sustente.

A referência é suficiente para testar restrições e avaliar qual informação falta. Nenhum slide ou ativo de produção foi criado nesta etapa.
`,
    },
  ],
}

// Respostas preparadas para o exemplo sem rede. O estudo usa apenas o material autorizado.
export const exampleStudy: Study = {
  photo: {
    mode: 'none', page: 2,
    reason: 'Na página 02, a compradora precisa entender por que testar a louça no salão. A foto da amostra não foi fornecida. A ilustração explica o teste sem prometer uma cor.',
    subject: 'Amostra de louça da oficina.',
    interaction: 'O diagrama mostra o que observar na peça. Se houver foto autorizada, use a peça inteira.',
    why: {
      original: 'Mostra o formato real da peça. A cor do esmalte ainda precisa ser conferida no salão.',
      interaction: 'Ver o chef montar uma porção explica a escala. Uma cena criada por IA pode sugerir um tamanho errado.',
      editorial: 'Uma mesa posta ajuda a imaginar o estilo da linha, mas pode parecer um restaurante já atendido pela oficina.',
      studio: 'A luz controlada destaca o contorno. Alterar a iluminação pode mudar a percepção da cor do esmalte.',
    },
  },
  audience: 'A compradora encaminha o PDF. O chef avalia a peça no serviço e a direção decide o investimento.',
  decision: 'Escolher uma peça para testar com o cardápio da casa antes de negociar um lote.',
  proof: 'A ficha explica como encomendar a amostra, quando a produção começa e o que a equipe poderá conferir à mesa.',
  next: 'Responder no WhatsApp se prefere testar um prato ou uma tigela e dizer o que vai servir.',
  strategy: 'Comece pela receita da casa. A compradora já viu a linha, mas a foto deixou dúvidas sobre cor e tamanho. Mostre como o chef pode avaliar a porção e o esmalte no salão. Explique o que a direção autoriza em cada etapa. Como o PDF será encaminhado sem apresentação ao vivo, deixe a condição de prazo junto da promessa.',
  alternative: 'Um comparativo com a louça de catálogo seria útil se a rede já tivesse testado uma peça e estivesse escolhendo fornecedores. Faltam dados equivalentes de preço, reposição e prazo. Começar por esse comparativo deixaria a dúvida da compradora em aberto.',
  method: 'Usei Jobs to Be Done para identificar a decisão por trás do pedido de catálogo. A equipe precisa ver como a receita fica na mesa. O teste de uma peça dá ao chef uma forma de avaliar isso. A hipótese a validar é que essa dúvida pesa mais que o preço na escolha inicial.',
  evidence: [
    'Respostas 3, 4 e 7. A cor e o tamanho são dúvidas da compradora. Chef e direção lerão o material depois dela, pelo celular.',
    'Ficha de amostra, revisão 02. Com os dados completos, a oficina tem até dois dias úteis para informar viabilidade, custo e previsão de produção. A entrega segue outro prazo.',
    'Ficha de amostra, processo. A produção depende do aceite das condições e a negociação do lote depende da aprovação da peça.',
    'Manual da marca. Papel claro, carvão e argila. O diagrama ajuda a explicar a sequência sem sugerir uma cor de esmalte disponível.',
  ],
  warnings: [
    'Escreva o que a oficina responde em até dois dias úteis e quando a contagem começa. A data de entrega da peça segue em aberto.',
    'A inauguração já tem data. Confirme a viabilidade antes de assumir qualquer compromisso com a abertura.',
    'A foto citada na resposta 6 está ausente. Preserve o sigilo de clientes. Evite afirmar gratuidade, resistência ou economia.',
  ],
  story: [
    { title: 'Experimente a louça com a receita da casa.', goal: 'Apresentar a peça física como meio de decidir.' },
    { title: 'Como o esmalte fica sob a luz do salão?', goal: 'Mostrar o que a foto deixa em dúvida.' },
    { title: 'Uma peça antes do primeiro lote.', goal: 'Explicar a sequência e o que o chef pode testar.' },
    { title: 'O que a oficina confirma por mensagem?', goal: 'Associar os dois dias úteis à resposta ao pedido completo.' },
    { title: 'Prato ou tigela?', goal: 'Convidar a compradora a escolher uma peça pelo WhatsApp.' },
  ],
  art: {
    concept: 'Um caderno de prova de cerâmica. Círculos lembram a borda da louça e guiam o olhar da primeira escolha até a avaliação na mesa.',
    colors: ['#F6EFE3', '#28231F', '#A84427'],
    font: 'serif',
    motif: 'ceramic',
    rules: 'Papel claro, texto em carvão e argila para acentos. Preserve uma ideia por página vertical. Use formas abstratas, nome em texto e um diagrama de três passos. Evite fotos, simulação de esmalte e efeitos metálicos.',
  },
}

export const exampleDeck: Deck = {
  brand: 'Linha de Barro',
  pages: [
    {
      kind: 'cover',
      label: 'Cerâmica de mesa',
      title: 'Experimente a louça com a receita da casa.',
      body: 'Criamos pratos e tigelas personalizados. Comece com uma amostra para a sua equipe testar à mesa.',
      points: [],
    },
    {
      kind: 'problem',
      label: 'À mesa',
      title: 'Como o esmalte fica sob a luz do salão?',
      body: 'Com a amostra, o chef vê a cor ao lado dos ingredientes e confere o espaço para montar a porção.',
      points: [],
    },
    {
      kind: 'process',
      label: 'O teste',
      title: 'Uma peça antes do primeiro lote.',
      body: 'Com a amostra aprovada, a equipe já tem uma referência para negociar o lote.',
      points: [
        'Escolha a peça e diga como vai usá-la.',
        'Aprove as condições. A oficina produz.',
        'Teste o tamanho e o esmalte no salão.',
      ],
    },
    {
      kind: 'proof',
      label: 'O prazo de resposta',
      title: 'O que a oficina confirma por mensagem?',
      body: 'Com os dados completos, respondemos em até dois dias úteis. O prazo de entrega é combinado à parte.',
      points: ['Viabilidade e custo da amostra', 'Previsão de produção'],
    },
    {
      kind: 'action',
      label: 'A primeira peça',
      title: 'Prato ou tigela?',
      body: 'Responda a esta mensagem com a peça que gostaria de testar e o que pretende servir nela.',
      points: [],
    },
  ],
  critique: 'Na página 4, destacar apenas o número de dias poderia levar a direção a contar com a peça para a inauguração. No encerramento, um convite genérico para conversar exigiria que a compradora descobrisse o que enviar.',
  changes: 'Na página 4, mantive o prazo ao lado do verbo “respondemos”, explicitei os dados completos e separei a entrega. A página 5 pede a escolha e o uso da peça na própria conversa.',
}

// Cada exemplo usa o mesmo contrato do estúdio. Um único texto para a
// condição de prazo evita diferenças entre a ficha, o estudo e a página 4.
type PageCopy = [label:string, title:string, body:string, goal:string, transition:string]
type ExampleCopy = {
  market:string
  answers:[string,string,string,string,string,string,string,string]
  sources:[sheet:string, expired:string, incorrect:string, guide:string, process:string]
  art:[concept:string,rules:string]
  study:[decision:string,proof:string,next:string,strategy:string,alternative:string,method:string]
  warnings:[string,string,string]
  photo:[reason:string,subject:string,interaction:string,original:string,acted:string,editorial:string,studio:string]
  pages:[PageCopy,PageCopy,PageCopy,PageCopy,PageCopy]
  steps:[string,string,string]
  reply:[string,string]
  review:[critique:string,changes:string]
}

export function exampleFor(code:string):{brief:Brief,study:Study,deck:Deck} {
  const locale=code.trim().toLowerCase().split(/[-_]/)[0]
  if(!Object.hasOwn(examples,locale))
    return structuredClone({brief:exampleBrief,study:exampleStudy,deck:exampleDeck})
  const c=examples[locale]
  const [sheet,expired,incorrect,guide,process]=c.sources
  const [concept,rules]=c.art
  const [decision,proof,next,strategy,alternative,method]=c.study
  const [reason,subject,interaction,original,acted,editorial,studio]=c.photo
  const [critique,changes]=c.review
  const deadline=c.pages[3][2]
  const texts=[
    ['# Linha de Barro · D1/02 · '+sheet,'- '+c.steps[0],'- '+deadline,'- '+c.reply.join(' · '),'- '+process].join('\n'),
    ['# Linha de Barro · D2 · '+expired,'','> '+incorrect].join('\n'),
    ['# Linha de Barro · D3 · '+guide,'',rules].join('\n')
  ]
  const brief:Brief={
    name:exampleBrief.name,language:locale==='zh'?'zh-CN':locale,market:c.market,
    answers:[...c.answers],sources:exampleBrief.sources.map((source,i)=>({...source,text:texts[i]}))
  }
  const study:Study={
    photo:{mode:'none',page:2,reason,subject,interaction,why:{original,interaction:acted,editorial,studio}},
    audience:c.answers[2],decision,proof,next,strategy,alternative,method,
    evidence:['R3 · '+c.answers[2]+' R4 · '+c.answers[3],'D1/02 · '+deadline,'D1/02 · '+process,'D3 · '+rules],
    warnings:[...c.warnings],
    story:c.pages.map(([,title,argument,goal,transition])=>({title,argument,goal,transition})),
    art:{...exampleStudy.art,colors:[...exampleStudy.art.colors],concept,rules}
  }
  const deck:Deck={
    brand:exampleDeck.brand,critique,changes,
    pages:c.pages.map(([label,title,body],i)=>({
      kind:exampleDeck.pages[i].kind,label,title,body,points:i===2?[...c.steps]:i===3?[...c.reply]:[]
    }))
  }
  return {brief,study,deck}
}

const examples:Record<string,ExampleCopy>={
  en:{
    market:'Brazil',
    answers:[
      'Our small pottery in Minas Gerais makes tableware. A restaurant buyer asked for a house collection for a new location.',
      'We make custom plates and bowls. The team can approve the shape and glaze on a physical sample before ordering a batch.',
      'The buyer forwards the PDF. The chef tests the piece during service and management approves the investment.',
      'The buyer wants a distinct look. A photo leaves color and size in doubt, and opening day is set.',
      'They buy from a catalog. Trying a piece with their own menu could give them a reason to switch.',
      'We have a sample sheet and a test photo, but the photo is missing here. No client names or testimonials. What does “two days” cover?',
      'We met at a trade fair. The buyer will share my WhatsApp PDF without me there to explain it.',
      'I want a reply naming the first piece to try. Then I can confirm the terms.'
    ],
    sources:['Sample sheet','Outdated internal note','Your sample arrives in two days.','Brand guide',
      'Production starts once you accept the terms. Test the size and glaze on site. Once the sample is approved, we can discuss the first batch.'],
    art:['A pottery sketchbook with curves that echo the rim of a plate.',
      'Light paper, charcoal type and clay accents. Use the name in type and a three-step diagram. Avoid photos, metallic effects and simulated glazes.'],
    study:['Choose one piece to test with the house recipe before discussing a batch.',
      'The sample sheet explains the order, approval and test at the table.',
      'Reply on WhatsApp with the piece and the dish.',
      'Start with the recipe. Let the chef judge the portion and the glaze. Keep each condition beside its promise for readers on a phone.',
      'Compare catalog options only after testing. Equivalent pricing and lead times are missing.',
      'Jobs to Be Done points to the real decision. Check whether fit on the table matters more than price.'],
    warnings:['Two business days cover the reply to a complete request only.','Check feasibility before promising anything for opening day.','No photo is attached. Keep clients private and avoid claims of savings.'],
    photo:['No sample photo is attached. A diagram explains the test without promising a color.','Sample tableware.',
      'Show the whole piece if a photo is approved.','Shows the true shape. Check color on site.','Plating shows scale. A generated scene could distort it.',
      'A styled table may imply a client relationship.','Studio light reveals the outline but may alter the glaze.'],
    pages:[
      ['Tableware','Try it with your signature dish.','We make custom plates and bowls. Start with one sample for your team to try at the table.','Make the decision tangible.','Show what a photo leaves out.'],
      ['At the table','How does the glaze look in your light?','Your chef can see the color next to the ingredients and check the space for a full portion.','Explain the value of a trial.','Walk through the test.'],
      ['The trial','One piece before the first batch.','An approved sample gives you a reference for discussing the order.','Explain the steps and who approves each one.','Clarify the timing.'],
      ['Reply time','What will the studio confirm?','We reply within two business days of receiving all details. Delivery is arranged separately.','Separate the reply from delivery.','Ask for a single choice.'],
      ['First piece','Plate or bowl?','Reply to this message with the piece you want to try and what you plan to serve on it.','Make the reply easy.','Confirm the sample terms.']
    ],
    steps:['Choose a piece and tell us its use.','Accept the terms so we can make it.','Check size and glaze in the dining room.'],
    reply:['Feasibility and sample cost','Estimated production time'],
    review:['A bare deadline could sound like a delivery date. An open invitation leaves the buyer guessing.','Page 4 ties timing to a complete request. Page 5 asks for the piece and the dish.']
  },
  es:{
    market:'Brasil',
    answers:[
      'En nuestro taller de Minas Gerais hacemos vajillas. La compradora de una cadena pidió una línea propia para un nuevo restaurante.',
      'Hacemos platos y cuencos a medida. Antes del primer lote, el equipo aprueba la forma y el esmalte de una muestra física.',
      'La compradora reenvía el PDF. El chef prueba la pieza y la dirección aprueba la inversión.',
      'Quieren una vajilla propia. En una foto cuesta juzgar el color y el tamaño. La apertura ya tiene fecha.',
      'Hoy compran por catálogo. Probar una pieza con su menú podría animarlos a cambiar.',
      'Tenemos una ficha y una foto que no se adjuntó. Sin nombres ni testimonios. ¿A qué se refieren con “dos días”?',
      'Nos conocimos en una feria. Enviaré el PDF por WhatsApp y lo leerán sin mí.',
      'Quiero que respondan con la pieza que desean probar. Luego confirmaré las condiciones.'
    ],
    sources:['Ficha de la muestra','Nota interna obsoleta','Tu muestra llega en dos días.','Manual de marca',
      'Producimos tras el visto bueno a las condiciones. Prueben el tamaño y el esmalte en el local. Al aprobar la muestra podrán negociar el lote.'],
    art:['Un cuaderno de cerámica con curvas que recuerdan el borde de un plato.',
      'Papel claro, texto carbón y acentos de arcilla. Nombre en texto y diagrama de tres pasos. Evitar fotos, metalizados y esmaltes simulados.'],
    study:['Elegir una pieza para probarla con la receta de la casa antes de negociar el lote.',
      'La ficha explica el pedido, la aprobación y la prueba en la mesa.','Responder por WhatsApp con la pieza y la receta.',
      'Empezar por la receta. El chef puede valorar la porción y el esmalte. En el móvil, la condición debe acompañar a la promesa.',
      'Comparar con el catálogo tras la prueba. Faltan precios y plazos equivalentes.',
      'Jobs to Be Done ayuda a entender la decisión. Comprobar si la presentación pesa más que el precio.'],
    warnings:['Dos días hábiles solo para responder a una solicitud completa.','Confirmar la viabilidad antes de comprometer la apertura.','Falta la foto. Proteger a los clientes y evitar promesas de ahorro.'],
    photo:['Sin foto de la muestra, el diagrama explica la prueba sin prometer un color.','Muestra de vajilla.',
      'Mostrar la pieza entera si se autoriza la foto.','Revela la forma. Confirmar el color en sala.','El emplatado da escala. Una escena generada podría falsearla.',
      'La mesa puesta podría sugerir un cliente real.','La luz de estudio resalta el perfil y puede alterar el color.'],
    pages:[
      ['Vajilla','Prueben la vajilla con la receta de la casa.','Hacemos platos y cuencos a medida. Empiecen con una muestra para probar en la mesa.','Dar una base física a la decisión.','Plantear la duda que deja la foto.'],
      ['En la mesa','¿Cómo se ve el esmalte con la luz de la sala?','El chef ve el color junto a los ingredientes y comprueba si hay espacio para la porción.','Mostrar lo que la foto no aclara.','Explicar los pasos.'],
      ['La prueba','Una pieza antes del primer lote.','La muestra aprobada sirve de referencia para negociar el pedido.','Aclarar quién aprueba cada paso.','Precisar el plazo.'],
      ['Plazo de respuesta','¿Qué confirma el taller?','Respondemos en un máximo de dos días hábiles tras recibir todos los datos. La entrega se acuerda aparte.','Distinguir respuesta y entrega.','Pedir una sola elección.'],
      ['Primera pieza','¿Plato o cuenco?','Respondan al mensaje con la pieza que quieren probar y lo que van a servir.','Facilitar la respuesta.','Confirmar las condiciones de la muestra.']
    ],
    steps:['Elijan la pieza e indiquen el uso.','Aprueben las condiciones para producirla.','Prueben el tamaño y el esmalte en la sala.'],
    reply:['Viabilidad y coste de la muestra','Previsión de producción'],
    review:['El plazo aislado se podía confundir con la entrega. Faltaba una pregunta concreta.','La página 4 vincula el plazo a la solicitud completa. La 5 pide la pieza y su uso.']
  },
  de:{
    market:'Brasilien',
    answers:[
      'Unsere kleine Töpferei in Minas Gerais fertigt Geschirr. Eine Einkäuferin sucht eine eigene Serie für ein neues Restaurant ihrer Kette.',
      'Wir fertigen Teller und Schalen nach Wunsch. Form und Glasur lassen sich vor der ersten Serie an einem Muster prüfen.',
      'Die Einkäuferin leitet das PDF weiter. Der Küchenchef testet das Stück im Betrieb. Die Geschäftsleitung gibt die Investition frei.',
      'Die Eröffnung steht fest. Das Geschirr soll zum Haus passen. Farbe und Größe sind auf Fotos schwer zu beurteilen.',
      'Bisher bestellt die Kette aus dem Katalog. Ein Test mit einem eigenen Gericht könnte sie zum Wechsel bewegen.',
      'Wir haben ein Musterblatt und ein Foto, das hier fehlt. Keine Kundennamen oder Zitate. Wofür gelten die zwei Tage?',
      'Wir trafen uns auf einer Messe. Ich schicke das PDF per WhatsApp. Beim Lesen bin ich nicht dabei.',
      'Ich möchte wissen, welches Stück das Team testen will. Danach bestätige ich die Bedingungen.'
    ],
    sources:['Musterblatt','Veraltete interne Notiz','Ihr Muster kommt in zwei Tagen an.','Markenhandbuch',
      'Wir fertigen das Muster nach Zustimmung zu den Bedingungen. Prüfen Sie Größe und Glasur vor Ort. Nach Freigabe besprechen wir die erste Serie.'],
    art:['Ein Werkstattbuch mit Bögen, die an Tellerränder erinnern.',
      'Helles Papier, Schrift in Anthrazit und Akzente in Tonrot. Markenname als Text und drei Schritte im Diagramm. Keine Fotos, Metalloptik oder simulierten Glasuren.'],
    study:['Vor der ersten Serie ein Stück für einen Test mit dem Hausgericht auswählen.',
      'Das Musterblatt erklärt Bestellung, Freigabe und Tischprobe.','Stück und Gericht per WhatsApp nennen.',
      'Mit dem Gericht beginnen. Der Küchenchef prüft Portion und Glasur. Auf dem Handy gehören Zusage und Bedingung zusammen.',
      'Erst nach der Probe mit Katalogware vergleichen. Vergleichbare Preise und Lieferzeiten fehlen.',
      'Jobs to Be Done lenkt den Blick auf die Entscheidung. Ist die Wirkung am Tisch wichtiger als der Preis?'],
    warnings:['Zwei Werktage gelten nur für die Antwort auf die vollständige Anfrage.','Machbarkeit vor Zusagen zur Eröffnung klären.','Das Foto fehlt. Kundendaten schützen und keine Ersparnis versprechen.'],
    photo:['Ohne Musterfoto zeigt eine Skizze den Test, ohne eine Farbe zu versprechen.','Geschirrmuster.',
      'Bei Freigabe das ganze Stück zeigen.','Zeigt die Form. Farbe vor Ort prüfen.','Anrichten zeigt den Maßstab. Ein KI-Bild kann ihn verzerren.',
      'Ein gedeckter Tisch kann wie eine Kundenreferenz wirken.','Studiolicht betont die Kontur, verändert aber den Farbeindruck.'],
    pages:[
      ['Tischkeramik','Testen Sie das Geschirr mit Ihrem Hausgericht.','Wir fertigen Teller und Schalen nach Wunsch. Lassen Sie Ihr Team ein Muster am Tisch ausprobieren.','Die Wahl greifbar machen.','Die Grenzen des Fotos zeigen.'],
      ['Am Tisch','Wie wirkt die Glasur im Licht Ihres Gastraums?','Der Küchenchef sieht die Farbe neben den Zutaten und prüft, ob die Portion genug Platz hat.','Den Nutzen der Probe zeigen.','Den Ablauf erklären.'],
      ['Die Probe','Ein Stück vor der ersten Serie.','Das freigegebene Muster dient als Grundlage für das Gespräch über die Serie.','Den Ablauf und die Freigaben erklären.','Die Frist klären.'],
      ['Antwortzeit','Was bestätigt die Werkstatt?','Sobald alle Angaben vorliegen, antworten wir innerhalb von zwei Werktagen. Die Lieferung vereinbaren wir gesondert.','Antwort und Lieferung trennen.','Um eine Auswahl bitten.'],
      ['Erstes Stück','Teller oder Schale?','Antworten Sie auf diese Nachricht. Welches Stück möchten Sie testen und welches Gericht wollen Sie darauf servieren?','Die Antwort erleichtern.','Musterbedingungen bestätigen.']
    ],
    steps:['Stück wählen und Verwendungszweck nennen.','Bedingungen annehmen. Wir fertigen das Muster.','Größe und Glasur im Gastraum prüfen.'],
    reply:['Machbarkeit und Musterkosten','Voraussichtliche Fertigungszeit'],
    review:['Die Frist konnte als Lieferdatum erscheinen. Die letzte Frage war zu offen.','Seite 4 nennt die vollständige Anfrage als Startpunkt. Seite 5 fragt nach Stück und Gericht.']
  },
  ja:{
    market:'ブラジル',
    answers:[
      'ミナスジェライス州で小さな陶器工房を営んでいます。レストランチェーンの購買担当者から、新店舗用のオリジナル食器について相談がありました。',
      '皿と鉢を注文制作します。最初のロットを決める前に、実物の見本で形と釉薬を確認できます。',
      '購買担当者が資料を共有し、料理長が使い勝手を確かめ、経営陣が投資を承認します。',
      '開店日は決まっています。店らしい器を探していますが、写真では色と大きさが判断しにくいそうです。',
      '今はカタログから購入しています。自店の料理で試せれば、切り替えを検討してもらえそうです。',
      '見本の案内書と写真がありますが、写真は未添付です。顧客名や推薦文は使えません。「2日」が何の期限か気になります。',
      '展示会でお会いしました。WhatsAppでPDFを送り、私の説明なしで回覧してもらいます。',
      '最初に試す器を返信してほしいです。その後、見本の条件をお伝えします。'
    ],
    sources:['見本のご案内','旧版の社内メモ','見本は2日で届きます。','ブランドガイド',
      '条件に同意いただいてから制作します。店内で大きさと釉薬を確認し、見本の承認後に初回ロットを相談します。'],
    art:['器の縁を思わせる曲線でつなぐ陶芸の試作ノート。',
      '明るい紙に墨色の文字と赤土色のアクセント。社名は文字で記し、手順は3段階の図にする。写真、金属調、釉薬の色の再現は避ける。'],
    study:['最初のロットを相談する前に、店の看板料理で試す器を一つ選ぶ。',
      '案内書で注文、承認、テーブルでの確認方法がわかる。','WhatsAppで器と料理を知らせる。',
      '看板料理から話を始め、料理長が量と釉薬を確認できることを示す。スマホで読めるよう、期限と条件を並べる。',
      'カタログ品との比較は試用後に行う。価格と納期の比較資料が足りない。',
      'Jobs to Be Doneで選定の目的を整理した。価格より盛り付けが重要か確認する。'],
    warnings:['2営業日は必要事項がそろってからの回答期限。','開店に間に合うかは要確認。','写真は未添付。顧客情報を守り、コスト削減を約束しない。'],
    photo:['写真がないため、色を断定せず図で試し方を示す。','工房の器の見本。','許可があれば器全体を写す。',
      '形が伝わる。色は店内で確認する。','盛り付けで寸法感が出るが、生成画像ではずれることがある。',
      '食卓の演出が納入実績に見える恐れがある。','照明で輪郭は映えるが釉薬の色味が変わる。'],
    pages:[
      ['テーブルウェア','お店の看板料理で器を試しませんか。','皿と鉢をお店に合わせて作ります。まずは見本をテーブルに置き、皆さんでお試しください。','実物で選べると伝える。','写真だけではわからない点へ。'],
      ['テーブルで','店内の光で釉薬はどう見える？','食材の隣で色を見ながら、一皿分の料理がきれいに収まるか料理長が確認できます。','試す意味を示す。','手順へ進む。'],
      ['試用','最初のロットの前に、まず一つ。','ご承認いただいた見本を基準に、初回のご注文を相談できます。','承認の流れを示す。','回答期限を説明する。'],
      ['回答期限','工房から何をお知らせする？','必要な情報がすべてそろってから2営業日以内に回答します。納品日は別途ご相談します。','回答と納品を区別する。','器を一つ選んでもらう。'],
      ['最初の器','皿と鉢、どちらにしますか？','試したい器と盛り付ける料理を、このメッセージへの返信でお知らせください。','返信しやすくする。','見本の条件を確認する。']
    ],
    steps:['器を選び、用途をお知らせください。','条件の承認後に制作します。','店内で大きさと釉薬をお確かめください。'],
    reply:['制作の可否と見本の費用','制作期間の目安'],
    review:['回答期限だけでは納期と誤解される。最後に何を返信すべきか曖昧だった。','4ページ目で回答の起点を明記し、5ページ目で器と料理を尋ねた。']
  },
  fr:{
    market:'Brésil',
    answers:[
      'Notre petit atelier du Minas Gerais fabrique de la vaisselle. Une acheteuse cherche une collection pour le nouveau restaurant de sa chaîne.',
      'Nous créons des assiettes et des bols sur mesure. Un échantillon permet de valider la forme et l’émail avant la première série.',
      'L’acheteuse transmet le PDF. Le chef fait un essai en service et la direction valide le budget.',
      'La date d’ouverture est fixée. Le restaurant cherche un style distinctif. La photo laisse des doutes sur la teinte et la taille.',
      'La chaîne achète sur catalogue. Un essai avec ses plats pourrait lui donner envie de changer.',
      'Nous avons une fiche et une photo non jointe. Aucun nom ni témoignage de client. À quoi correspondent les deux jours ?',
      'Après une rencontre sur un salon, j’enverrai le PDF par WhatsApp. Ils le liront sans moi.',
      'Je souhaite connaître la première pièce à tester. Je confirmerai ensuite les conditions.'
    ],
    sources:['Fiche échantillon','Ancienne note interne','Votre échantillon arrive dans deux jours.','Charte graphique',
      'La fabrication commence après accord sur les conditions. Vérifiez taille et émail en salle. La validation de la pièce ouvre la discussion sur la série.'],
    art:['Un carnet de céramiste dont les courbes rappellent le bord des assiettes.',
      'Papier clair, texte anthracite et touches d’argile. Nom en toutes lettres et schéma en trois étapes. Éviter les photos, les reflets métalliques et les simulations d’émail.'],
    study:['Choisir une pièce à tester avec la recette maison avant de négocier une série.',
      'La fiche précise la commande, la validation et l’essai à table.','Répondre sur WhatsApp en indiquant la pièce et le plat.',
      'Partir de la recette. Le chef juge la portion et l’émail. Pour la lecture sur téléphone, garder chaque condition près de la promesse.',
      'Comparer au catalogue après l’essai. Les prix et les délais ne sont pas encore comparables.',
      'Jobs to Be Done éclaire le choix. Vérifier si le rendu à table compte plus que le prix.'],
    warnings:['Les deux jours ouvrés concernent la réponse au dossier complet.','Vérifier la faisabilité avant de promettre une date.','Photo absente. Préserver la confidentialité et éviter toute promesse d’économie.'],
    photo:['Sans photo de la pièce, un schéma explique l’essai sans promettre une teinte.','Pièce d’essai.',
      'Montrer la pièce entière si la photo est autorisée.','Montre la forme. Vérifier la teinte en salle.','Le dressage donne l’échelle. Une scène générée peut la fausser.',
      'Une table dressée peut laisser croire à une référence client.','La lumière souligne le profil et peut modifier la teinte.'],
    pages:[
      ['Arts de la table','Essayez la pièce avec votre plat signature.','Nos assiettes et nos bols sont faits sur mesure. Commencez par une pièce à tester en salle avec votre équipe.','Rendre le choix concret.','Montrer les limites de la photo.'],
      ['À table','Que donne l’émail sous vos lumières ?','Le chef voit la teinte à côté des ingrédients et vérifie la place disponible pour le dressage.','Justifier l’essai.','Décrire les étapes.'],
      ['L’essai','Une pièce avant la première série.','La pièce validée vous sert de référence pour négocier la série.','Expliquer les étapes de validation.','Expliquer le délai.'],
      ['Délai de réponse','Que confirme l’atelier ?','Nous répondons dans les deux jours ouvrés suivant la réception de tous les éléments. La livraison se fixe à part.','Distinguer réponse et livraison.','Demander un choix.'],
      ['Première pièce','Assiette ou bol ?','Répondez à ce message en précisant la pièce que vous souhaitez essayer et le plat que vous comptez servir.','Faciliter la réponse.','Confirmer les conditions.']
    ],
    steps:['Choisissez la pièce et précisez son usage.','Validez les conditions pour lancer la fabrication.','Vérifiez la taille et l’émail en salle.'],
    reply:['Faisabilité et prix de l’échantillon','Délai de fabrication estimé'],
    review:['Le délai pouvait évoquer la livraison. La demande finale restait vague.','La page 4 précise le point de départ du délai. La page 5 demande la pièce et le plat.']
  },
  ru:{
    market:'Бразилия',
    answers:[
      'Мы делаем посуду в небольшой мастерской в Минас-Жерайсе. Сеть ресторанов запросила свою коллекцию к открытию новой точки.',
      'Изготавливаем тарелки и миски на заказ. До первой партии можно утвердить форму и глазурь на образце.',
      'Менеджер по закупкам передаёт PDF шеф-повару и руководству. Шеф испытывает посуду в работе, руководство утверждает бюджет.',
      'Дата открытия известна. Нужен свой стиль, но по фото сложно судить о цвете и размере.',
      'Сейчас сеть заказывает по каталогу. Возможно, проба с блюдом из меню убедит её сменить поставщика.',
      'Есть памятка и фото, но фото не приложено. Имена и отзывы клиентов закрыты. Что именно займёт два дня?',
      'Мы встретились на выставке. Отправлю PDF по WhatsApp. Читать будут без меня.',
      'Жду ответа с выбором первого образца. Затем подтвержу условия.'
    ],
    sources:['Условия заказа образца','Устаревшая внутренняя запись','Образец прибудет через два дня.','Руководство по стилю',
      'Начнём работу после согласования условий. Проверьте размер и глазурь в зале. После утверждения образца обсудим первую партию.'],
    art:['Альбом керамиста с дугами, повторяющими края тарелок.',
      'Светлая бумага, угольный текст и глиняные акценты. Название текстом и схема из трёх шагов. Без фото, металлического блеска и имитации глазури.'],
    study:['Выбрать один образец и попробовать его с фирменным блюдом до заказа партии.',
      'Памятка описывает заказ, согласование и проверку за столом.','Ответить в WhatsApp, указав посуду и блюдо.',
      'Начать с рецепта. Шеф оценит размер порции и цвет глазури. На экране телефона условия должны стоять рядом с обещанием.',
      'Сравнивать с каталогом после пробы. Нет сопоставимых цен и сроков.',
      'Jobs to Be Done помогает понять выбор. Стоит проверить, важнее ли подача, чем цена.'],
    warnings:['Два рабочих дня даются только на ответ после получения всех данных.','Не обещать готовность к открытию без проверки.','Фото отсутствует. Беречь данные клиентов и не обещать экономию.'],
    photo:['Вместо отсутствующего фото схема поясняет проверку без обещания точного цвета.','Образец посуды.',
      'При наличии разрешения показать изделие целиком.','Передаёт форму. Цвет проверяют на месте.','Сервировка показывает масштаб, но ИИ может исказить его.',
      'Интерьер может создать впечатление, что ресторан уже клиент.','Студийный свет подчёркивает контур, но меняет оттенок.'],
    pages:[
      ['Керамика для стола','Попробуйте посуду с фирменным блюдом.','Мы делаем тарелки и миски на заказ. Начните с образца, который команда сможет проверить за столом.','Дать основу для выбора.','Показать ограничения фото.'],
      ['За столом','Как выглядит глазурь при вашем освещении?','Шеф увидит цвет рядом с ингредиентами и проверит, хватит ли места для подачи порции.','Объяснить пользу пробы.','Перейти к порядку действий.'],
      ['Проверка','Один образец до первой партии.','Утверждённый образец станет ориентиром при обсуждении партии.','Пояснить этапы согласования.','Уточнить срок.'],
      ['Срок ответа','Что сообщит мастерская?','Мы ответим в течение двух рабочих дней после получения всех данных. Срок доставки согласуем отдельно.','Различить ответ и доставку.','Попросить выбрать.'],
      ['Первый образец','Тарелка или миска?','Ответьте на это сообщение. Что хотите попробовать и какое блюдо будете подавать?','Упростить ответ.','Подтвердить условия.']
    ],
    steps:['Выберите посуду и укажите назначение.','Согласуйте условия, и мы начнём работу.','Проверьте размер и глазурь в зале.'],
    reply:['Возможность изготовления и стоимость образца','Ориентировочный срок изготовления'],
    review:['Срок ответа можно было принять за срок доставки. Концовка была расплывчатой.','На странице 4 указан момент отсчёта. На странице 5 задан вопрос о посуде и блюде.']
  },
  it:{
    market:'Brasile',
    answers:[
      'Produciamo stoviglie in un piccolo laboratorio del Minas Gerais. Una catena ci ha chiesto una linea per un nuovo ristorante.',
      'Facciamo piatti e ciotole su misura. Un campione fisico permette di approvare smalto e forma prima del primo lotto.',
      'La responsabile degli acquisti inoltra il PDF. Lo chef prova il pezzo durante il servizio e la direzione approva la spesa.',
      'Cercano uno stile proprio. Dalla foto è difficile valutare colore e dimensioni. La data di apertura è già fissata.',
      'Ora acquistano da catalogo. Una prova con il loro menu potrebbe convincerli a cambiare.',
      'Abbiamo una scheda e una foto non allegata. Niente nomi né testimonianze. A cosa si riferiscono i due giorni?',
      'Ci siamo conosciuti in fiera. Manderò il PDF su WhatsApp. Lo leggeranno senza di me.',
      'Vorrei sapere quale pezzo provare per primo. Poi confermerò le condizioni.'
    ],
    sources:['Scheda del campione','Nota interna superata','Il campione arriva in due giorni.','Manuale del marchio',
      'Produciamo dopo l’accettazione delle condizioni. Verificate misura e smalto in sala. Approvato il campione, si può discutere il lotto.'],
    art:['Un quaderno di ceramica con curve che richiamano il bordo dei piatti.',
      'Carta chiara, testo antracite e accenti color argilla. Nome in caratteri tipografici e schema in tre passi. Evitare foto, effetti metallici e smalti simulati.'],
    study:['Scegliere un pezzo da provare con la ricetta della casa prima di discutere il lotto.',
      'La scheda spiega ordine, approvazione e prova a tavola.','Indicare su WhatsApp il pezzo e la pietanza.',
      'Partire dalla ricetta. Lo chef valuta porzione e smalto. Per la lettura sul telefono, tenere le condizioni accanto alla promessa.',
      'Confrontare il catalogo dopo la prova. Mancano prezzi e tempi equivalenti.',
      'Jobs to Be Done aiuta a capire se la resa a tavola pesa più del prezzo. È un’ipotesi da verificare.'],
    warnings:['Due giorni lavorativi solo per rispondere alla richiesta completa.','Verificare la fattibilità prima di dare date.','Manca la foto. Tutelare i clienti e non promettere risparmi.'],
    photo:['Senza foto, lo schema spiega la prova senza promettere una tonalità.','Campione di stoviglie.',
      'Mostrare il pezzo intero se la foto è autorizzata.','Mostra la forma. Verificare il colore in sala.','L’impiattamento dà la scala. Una scena generata può alterarla.',
      'Una tavola apparecchiata può suggerire un cliente reale.','La luce evidenzia il profilo ma può cambiare il colore.'],
    pages:[
      ['Ceramica da tavola','Provate il pezzo con la ricetta della casa.','Creiamo piatti e ciotole su misura. Iniziate con un campione da provare a tavola con la squadra.','Rendere concreta la scelta.','Mostrare i limiti della foto.'],
      ['A tavola','Come appare lo smalto alla luce della sala?','Lo chef vede il colore accanto agli ingredienti e controlla lo spazio per la porzione.','Spiegare i dubbi che lascia la foto.','Spiegare le fasi.'],
      ['La prova','Un pezzo prima del primo lotto.','Il campione approvato sarà il riferimento per discutere il lotto.','Spiegare le fasi di approvazione.','Chiarire i tempi.'],
      ['Tempi di risposta','Cosa conferma il laboratorio?','Rispondiamo entro due giorni lavorativi dal ricevimento di tutti i dati. La consegna si concorda a parte.','Distinguere risposta e consegna.','Chiedere una scelta.'],
      ['Primo pezzo','Piatto o ciotola?','Rispondete a questo messaggio indicando il pezzo da provare e la pietanza che volete servire.','Facilitare la risposta.','Confermare le condizioni.']
    ],
    steps:['Scegliete il pezzo e indicate l’uso.','Approvate le condizioni per avviare la produzione.','Valutate dimensioni e smalto in sala.'],
    reply:['Fattibilità e costo del campione','Tempi di produzione stimati'],
    review:['Il termine poteva sembrare una data di consegna. La richiesta finale era vaga.','La pagina 4 precisa da quando decorre il termine. La 5 chiede il pezzo e la pietanza.']
  },
  nl:{
    market:'Brazilië',
    answers:[
      'Onze kleine pottenbakkerij in Minas Gerais maakt servies. Een restaurantketen vroeg om een eigen lijn voor een nieuwe vestiging.',
      'We maken borden en kommen op maat. Het team kan de vorm en het glazuur van een proefstuk beoordelen vóór de eerste serie.',
      'De inkoper stuurt de pdf door. De chef test het servies tijdens de bediening en de directie keurt de investering goed.',
      'Ze zoeken een eigen uitstraling. Kleur en formaat zijn op een foto lastig te beoordelen. De openingsdatum staat vast.',
      'Ze bestellen nu uit een catalogus. Een proef met hun eigen menu kan een reden zijn om over te stappen.',
      'We hebben een informatieblad en een foto die hier ontbreekt. Geen klantnamen of citaten. Waar slaan die twee dagen op?',
      'We spraken elkaar op een beurs. Ik stuur de pdf via WhatsApp. Ze lezen hem zonder mij.',
      'Ik hoor graag welk stuk ze eerst willen testen. Dan bevestig ik de voorwaarden.'
    ],
    sources:['Proefstuk','Verouderde interne notitie','Uw proefstuk komt over twee dagen aan.','Huisstijlgids',
      'Na akkoord met de voorwaarden maken we het proefstuk. Test formaat en glazuur in de zaak. Na goedkeuring bespreken we de eerste serie.'],
    art:['Een schetsboek met rondingen die doen denken aan de rand van een bord.',
      'Licht papier, antracietkleurige tekst en kleirode accenten. Merknaam in tekst en een schema in drie stappen. Geen foto’s, metaalglans of nagebootst glazuur.'],
    study:['Kies één proefstuk voor een gerecht van de kaart voordat u de serie bespreekt.',
      'Het informatieblad beschrijft de aanvraag, goedkeuring en proef aan tafel.','Noem het stuk en het gerecht via WhatsApp.',
      'Begin bij het gerecht. De chef beoordeelt portie en glazuur. Houd de voorwaarden op het telefoonscherm bij de toezegging.',
      'Vergelijk na de proef met de catalogus. Vergelijkbare prijzen en levertijden ontbreken.',
      'Jobs to Be Done brengt het doel in beeld. Toets of de presentatie aan tafel zwaarder weegt dan de prijs.'],
    warnings:['Twee werkdagen gelden alleen voor de reactie op een volledige aanvraag.','Controleer de haalbaarheid vóór een toezegging.','De foto ontbreekt. Bescherm klanten en beloof geen besparing.'],
    photo:['Zonder foto legt een schets de proef uit zonder een kleur te beloven.','Proefstuk van het servies.',
      'Toon het hele stuk als de foto is vrijgegeven.','Toont de vorm. Controleer de kleur ter plaatse.','Het opmaken toont de schaal. Een AI-beeld kan die vervormen.',
      'Een gedekte tafel kan een bestaande klant suggereren.','Studiolicht toont de omtrek maar kan de tint veranderen.'],
    pages:[
      ['Servies','Probeer het servies met uw huisgerecht.','Wij maken borden en kommen op maat. Begin met een proefstuk dat uw team aan tafel kan testen.','Maak de keuze tastbaar.','Toon de grenzen van een foto.'],
      ['Aan tafel','Hoe oogt het glazuur in uw restaurant?','De chef ziet de kleur naast de ingrediënten en controleert of er genoeg ruimte is voor de portie.','Leg het nut van de proef uit.','Bespreek de stappen.'],
      ['De proef','Eén stuk vóór de eerste serie.','Het goedgekeurde proefstuk vormt de basis voor het gesprek over de serie.','Leg de stappen voor goedkeuring uit.','Verduidelijk de termijn.'],
      ['Reactietijd','Wat bevestigt de werkplaats?','We reageren binnen twee werkdagen na ontvangst van alle gegevens. De levering spreken we apart af.','Houd reactie en levering uit elkaar.','Vraag om één keuze.'],
      ['Eerste stuk','Bord of kom?','Antwoord op dit bericht met het stuk dat u wilt testen en het gerecht dat u erop wilt serveren.','Maak antwoorden makkelijk.','Bevestig de voorwaarden.']
    ],
    steps:['Kies het stuk en geef aan hoe u het gebruikt.','Ga akkoord zodat we het stuk kunnen maken.','Test formaat en glazuur in uw restaurant.'],
    reply:['Haalbaarheid en kosten van het proefstuk','Verwachte productietijd'],
    review:['De termijn kon op levering slaan. De slotvraag was te open.','Pagina 4 noemt het begin van de reactietermijn. Pagina 5 vraagt naar het stuk en het gerecht.']
  },
  pl:{
    market:'Brazylia',
    answers:[
      'Prowadzimy małą pracownię ceramiki w Minas Gerais. Sieć restauracji poprosiła o własną linię naczyń do nowego lokalu.',
      'Robimy talerze i miski na zamówienie. Przed pierwszą partią zespół akceptuje kształt i szkliwo na podstawie próbki.',
      'Kupująca przekazuje PDF dalej. Szef kuchni testuje naczynie podczas serwisu, a zarząd zatwierdza wydatek.',
      'Termin otwarcia jest znany. Zależy im na własnym stylu, ale ze zdjęcia trudno ocenić kolor i rozmiar.',
      'Teraz kupują z katalogu. Próba z daniem z ich menu może ich przekonać do zmiany.',
      'Mamy kartę próbki i zdjęcie, którego tu brakuje. Bez nazw i opinii klientów. Czego dotyczą dwa dni?',
      'Po rozmowie na targach wyślę PDF przez WhatsApp. Przeczytają go beze mnie.',
      'Chcę wiedzieć, które naczynie przetestują najpierw. Potem potwierdzę warunki.'
    ],
    sources:['Karta próbki','Nieaktualna notatka wewnętrzna','Próbka dotrze za dwa dni.','Księga marki',
      'Po akceptacji warunków wykonamy próbkę. W lokalu sprawdźcie rozmiar i szkliwo. Po zatwierdzeniu próbki omówimy pierwszą partię.'],
    art:['Szkicownik ceramika z łukami nawiązującymi do brzegów talerzy.',
      'Jasny papier, grafitowy tekst i akcenty w kolorze gliny. Nazwa w tekście i schemat trzech kroków. Bez zdjęć, metalicznego połysku i imitacji szkliwa.'],
    study:['Wybrać naczynie do próby z firmowym daniem przed rozmową o partii.',
      'Karta opisuje zamówienie, akceptację i próbę przy stole.','Wskazać naczynie i danie w wiadomości na WhatsAppie.',
      'Zacząć od dania. Szef kuchni oceni porcję i szkliwo. Na ekranie telefonu warunki powinny być tuż obok obietnicy.',
      'Porównać z katalogiem po próbie. Brakuje porównywalnych cen i terminów.',
      'Jobs to Be Done wyjaśnia cel. Trzeba sprawdzić, czy wygląd dania ma większe znaczenie niż cena.'],
    warnings:['Dwa dni robocze dotyczą tylko odpowiedzi na pełne zgłoszenie.','Sprawdzić możliwość wykonania przed podaniem daty.','Brak zdjęcia. Chronić dane klientów i nie obiecywać oszczędności.'],
    photo:['Bez zdjęcia schemat wyjaśnia próbę bez obietnicy konkretnego koloru.','Próbka naczynia.',
      'Po uzyskaniu zgody pokazać całe naczynie.','Pokazuje kształt. Kolor sprawdzić w lokalu.','Porcja pokazuje skalę. Obraz z AI może ją zniekształcić.',
      'Nakryty stół może sugerować współpracę z klientem.','Światło podkreśla kontur, ale może zmienić odcień.'],
    pages:[
      ['Ceramika stołowa','Wypróbujcie naczynie z daniem firmowym.','Tworzymy talerze i miski na zamówienie. Zacznijcie od próbki, którą zespół sprawdzi przy stole.','Ułatwić wybór.','Pokazać ograniczenia zdjęcia.'],
      ['Przy stole','Jak wygląda szkliwo w świetle sali?','Szef kuchni oceni kolor obok składników i sprawdzi, czy jest miejsce na całą porcję.','Uzasadnić próbę.','Omówić kolejne kroki.'],
      ['Próba','Jedna sztuka przed pierwszą partią.','Zatwierdzona próbka posłuży za wzór podczas ustalania warunków zamówienia.','Wyjaśnić etapy akceptacji.','Uściślić termin.'],
      ['Czas odpowiedzi','Co potwierdzi pracownia?','Odpowiemy w ciągu dwóch dni roboczych od otrzymania kompletu danych. Termin dostawy ustalimy osobno.','Odróżnić odpowiedź od dostawy.','Poprosić o wybór.'],
      ['Pierwsza sztuka','Talerz czy miska?','W odpowiedzi na tę wiadomość wskażcie naczynie do próby i danie, które chcecie w nim podać.','Ułatwić odpowiedź.','Potwierdzić warunki.']
    ],
    steps:['Wybierzcie naczynie i podajcie jego zastosowanie.','Zatwierdźcie warunki, a my zrobimy próbkę.','Sprawdźcie rozmiar i szkliwo w lokalu.'],
    reply:['Możliwość wykonania i koszt próbki','Przewidywany czas produkcji'],
    review:['Termin mógł sugerować dostawę. Ostatnie pytanie było zbyt ogólne.','Strona 4 określa początek terminu. Strona 5 pyta o naczynie i danie.']
  },
  tr:{
    market:'Brezilya',
    answers:[
      'Minas Gerais’te küçük bir seramik atölyemiz var. Bir restoran zinciri yeni şubesi için özel bir seri istedi.',
      'Siparişe göre tabak ve kâse yapıyoruz. Ekip ilk partiden önce numunenin biçimini ve sırını onaylayabiliyor.',
      'Satın alma sorumlusu PDF’yi iletiyor. Şef ürünü serviste deniyor, yönetim bütçeyi onaylıyor.',
      'Kendi tarzlarını yansıtmak istiyorlar. Fotoğraftan renk ve boyutu anlamak zor. Açılış tarihi belli.',
      'Şimdi katalogdan alıyorlar. Kendi yemekleriyle bir deneme yapmak değişim için gerekçe olabilir.',
      'Numune formumuz ve burada ekli olmayan bir fotoğrafımız var. Müşteri adı ve yorumu kullanamayız. İki gün ne için?',
      'Fuarda tanıştık. PDF’yi WhatsApp’tan göndereceğim. Ben olmadan okuyacaklar.',
      'Önce hangi parçayı deneyeceklerini yazmalarını istiyorum. Ardından koşulları teyit edeceğim.'
    ],
    sources:['Numune formu','Güncel olmayan iç not','Numuneniz iki günde elinize ulaşır.','Marka kılavuzu',
      'Koşulları onayladığınızda üretime başlarız. Boyutu ve sırı restoranda deneyin. Numuneyi onayladıktan sonra ilk partiyi görüşebiliriz.'],
    art:['Tabak kenarını çağrıştıran yaylarla bir seramik eskiz defteri.',
      'Açık renk kâğıt, kömür rengi yazı ve kil tonları. Marka adı metin olarak, süreç üç adımlı şemayla verilir. Fotoğraf, metalik efekt ve yapay sır görünümü kullanmayın.'],
    study:['İlk partiyi konuşmadan önce restoranın özel yemeğiyle denenecek parçayı seçmek.',
      'Form siparişi, onayı ve masadaki denemeyi açıklıyor.','WhatsApp’tan parçayı ve yemeği yazmak.',
      'Yemekten başlayın. Şef porsiyonu ve sırı değerlendirsin. Telefonda okunacağı için koşulu sözün yanında tutun.',
      'Katalogla karşılaştırmayı denemeden sonra yapın. Eşdeğer fiyat ve süre bilgisi eksik.',
      'Jobs to Be Done ile kararın amacını belirledik. Sunumun fiyattan önemli olup olmadığını doğrulayın.'],
    warnings:['İki iş günü yalnızca eksiksiz talebe yanıt süresidir.','Açılışa söz vermeden önce üretim olanağını kontrol edin.','Fotoğraf yok. Müşteri gizliliğini koruyun, tasarruf sözü vermeyin.'],
    photo:['Fotoğraf yok. Şema belirli bir renk vadetmeden denemeyi anlatır.','Seramik numunesi.',
      'İzin varsa parçanın tamamını gösterin.','Biçimi gösterir. Rengi yerinde kontrol edin.','Sunum ölçeği gösterir. Yapay görüntü boyutu çarpıtabilir.',
      'Kurulu sofra gerçek bir müşteriyi çağrıştırabilir.','Stüdyo ışığı hatları belirginleştirir ama tonu değiştirebilir.'],
    pages:[
      ['Sofra seramiği','Kendi tarifinizle deneyin.','Size özel tabak ve kâseler yapıyoruz. Ekibinizin masada deneyebileceği tek bir numuneyle başlayın.','Seçimi somutlaştırın.','Fotoğrafın sınırlarını gösterin.'],
      ['Masada','Sır, salon ışığında nasıl görünüyor?','Şef rengi malzemelerin yanında görebilir ve porsiyon için yeterli yer olup olmadığını kontrol edebilir.','Denemenin yararını anlatın.','Adımlara geçin.'],
      ['Deneme','İlk partiden önce tek parça.','Onayladığınız numune, ilk partiyi görüşürken size örnek olur.','Adımlar ve onay süreci net olsun.','Süreyi netleştirin.'],
      ['Yanıt süresi','Atölye neleri teyit edecek?','Tüm bilgileri aldıktan sonra en geç iki iş günü içinde yanıt veririz. Teslim tarihini ayrıca belirleriz.','Yanıtı teslimden ayırın.','Tek bir seçim isteyin.'],
      ['İlk parça','Tabak mı, kâse mi?','Bu mesajı yanıtlayarak denemek istediğiniz parçayı ve içinde sunacağınız yemeği yazın.','Yanıtı kolaylaştırın.','Koşulları teyit edin.']
    ],
    steps:['Parçayı seçin ve kullanımını belirtin.','Koşulları onaylayın, numuneyi yapalım.','Boyutu ve sırı restoranda deneyin.'],
    reply:['Üretim olanağı ve numune maliyeti','Tahmini üretim süresi'],
    review:['Süre teslim tarihi gibi anlaşılabilirdi. Son soru belirsizdi.','4. sayfada sürenin başlangıcı, 5. sayfada parça ve yemek seçimi netleşti.']
  },
  id:{
    market:'Brasil',
    answers:[
      'Kami membuat peralatan makan di studio keramik kecil di Minas Gerais. Sebuah jaringan restoran meminta koleksi khusus untuk cabang baru.',
      'Kami membuat piring dan mangkuk sesuai pesanan. Tim dapat menyetujui bentuk dan glasir sampel sebelum produksi pertama.',
      'Bagian pembelian meneruskan PDF. Koki menguji sampel saat menyajikan makanan dan manajemen menyetujui anggaran.',
      'Mereka ingin ciri khas sendiri. Warna dan ukuran sulit dinilai dari foto. Tanggal pembukaan sudah ditetapkan.',
      'Saat ini mereka membeli dari katalog. Mungkin uji coba dengan menu sendiri bisa meyakinkan mereka untuk beralih.',
      'Kami punya lembar sampel dan foto yang tidak dilampirkan. Nama dan testimoni pelanggan bersifat rahasia. Dua hari itu untuk apa?',
      'Kami bertemu di pameran. Saya akan mengirim PDF lewat WhatsApp. Mereka membacanya tanpa saya.',
      'Saya ingin tahu barang mana yang ingin dicoba dulu. Setelah itu saya akan mengonfirmasi ketentuannya.'
    ],
    sources:['Lembar sampel','Catatan internal lama','Sampel Anda tiba dalam dua hari.','Panduan merek',
      'Kami mulai membuat sampel setelah syarat disetujui. Uji ukuran dan glasir di restoran. Setelah sampel disetujui, kita bisa membahas pesanan pertama.'],
    art:['Buku sketsa keramik dengan lengkungan yang menyerupai tepi piring.',
      'Kertas terang, teks warna arang dan aksen tanah liat. Nama merek berupa teks dan diagram tiga langkah. Hindari foto, efek logam dan tiruan glasir.'],
    study:['Pilih satu sampel untuk diuji dengan hidangan khas sebelum membahas pesanan pertama.',
      'Lembar sampel menjelaskan pemesanan, persetujuan, dan uji coba di meja.','Balas di WhatsApp dengan pilihan sampel dan hidangan.',
      'Mulai dari resep. Koki menilai porsi dan glasir. Letakkan syarat di dekat janji agar mudah dibaca di ponsel.',
      'Bandingkan dengan katalog setelah uji coba. Data harga dan waktu yang sebanding belum ada.',
      'Jobs to Be Done membantu mengenali tujuan. Periksa apakah penyajian lebih penting daripada harga.'],
    warnings:['Dua hari kerja hanya untuk membalas permintaan lengkap.','Periksa kelayakan sebelum menjanjikan tanggal.','Foto tidak terlampir. Lindungi privasi pelanggan dan hindari janji penghematan.'],
    photo:['Tanpa foto, diagram menjelaskan uji coba tanpa menjanjikan warna tertentu.','Sampel keramik.',
      'Tampilkan seluruh benda jika foto diizinkan.','Menunjukkan bentuk. Periksa warna di lokasi.','Porsi menunjukkan skala. Gambar AI bisa mengubah kesan ukuran.',
      'Meja tertata bisa terkesan sebagai bukti pelanggan nyata.','Cahaya studio memperjelas bentuk tetapi bisa mengubah warna.'],
    pages:[
      ['Keramik meja makan','Coba dengan resep khas restoran Anda.','Kami membuat piring dan mangkuk khusus. Mulailah dengan satu sampel untuk dicoba tim Anda di meja makan.','Perjelas dasar pemilihan.','Tunjukkan batas foto.'],
      ['Di meja makan','Bagaimana warna glasir di bawah lampu restoran?','Koki bisa melihat warna di samping bahan makanan dan menilai apakah ruangnya cukup untuk satu porsi.','Jelaskan manfaat uji coba.','Uraikan langkahnya.'],
      ['Uji coba','Satu sampel sebelum pesanan pertama.','Sampel yang disetujui menjadi acuan saat membahas pesanan.','Jelaskan tahapan persetujuan.','Perinci waktunya.'],
      ['Waktu balasan','Apa yang akan kami konfirmasi?','Kami membalas paling lambat dua hari kerja setelah menerima data lengkap. Waktu pengiriman disepakati terpisah.','Bedakan balasan dari pengiriman.','Minta satu pilihan.'],
      ['Pilihan pertama','Piring atau mangkuk?','Balas pesan ini dengan pilihan sampel dan hidangan yang ingin Anda sajikan.','Mudahkan pembeli membalas.','Konfirmasi ketentuan sampel.']
    ],
    steps:['Pilih sampel dan jelaskan penggunaannya.','Setujui syarat agar kami bisa mulai membuatnya.','Uji ukuran dan glasir di restoran.'],
    reply:['Kelayakan dan biaya sampel','Perkiraan waktu produksi'],
    review:['Batas waktu bisa dikira tanggal pengiriman. Pertanyaan terakhir kurang jelas.','Halaman 4 menjelaskan kapan waktu balasan dimulai. Halaman 5 meminta pilihan sampel dan hidangan.']
  },
  zh:{
    market:'巴西',
    answers:[
      '我们在米纳斯吉拉斯州经营一家小型陶瓷工坊。一家连锁餐厅的采购负责人想为新店定制一套餐具。',
      '我们定制盘子和碗。首批生产前，客户可以通过实物样品确认器形和釉色。',
      '采购负责人转发 PDF。主厨在出餐时试用，管理层审批预算。',
      '开业日期已定。他们希望餐具有自己的特色，但光看照片很难判断颜色和大小是否合适。',
      '他们目前从目录中选购现成餐具。用自家菜品试一试，或许能让他们考虑更换供应商。',
      '我们有样品说明和一张试制品照片，照片未附上。不能使用客户名称或评价。“两天”具体指什么？',
      '我们在展会上见过。我会通过 WhatsApp 发送 PDF，他们会在没有我讲解的情况下阅读。',
      '希望对方回复想先试哪件餐具，我再确认打样条件。'
    ],
    sources:['样品说明','已过时的内部记录','您的样品将在两天内送达。','品牌手册',
      '确认条件后开始制作。请在店内检查尺寸和釉色。样品获批后再洽谈首批订单。'],
    art:['像陶艺师的打样笔记，用弧线呼应盘沿。',
      '浅色纸张、炭黑文字和陶土色点缀。品牌名用文字呈现，流程分三步。避免照片、金属效果和模拟釉色。'],
    study:['洽谈首批订单前，先选一件餐具试装招牌菜。',
      '样品说明列出了申请、确认和上桌试用的步骤。','通过 WhatsApp 回复餐具和菜品。',
      '从招牌菜入手，让主厨判断分量和釉色。考虑到手机阅读，把条件和承诺放在一起。',
      '试用后再和目录产品比较。目前缺少可比的价格和交期。',
      '用 Jobs to Be Done 梳理购买目的。还需确认摆盘效果是否比价格更重要。'],
    warnings:['两个工作日仅指资料齐全后的回复时间。','承诺开业前交付之前要核实可行性。','未附照片。保护客户隐私，不承诺节省成本。'],
    photo:['没有样品照片。用示意图说明试用方法，避免承诺具体颜色。','餐具样品。','获准后展示完整器形。',
      '能展示形状，颜色需在店内确认。','摆盘便于判断比例，但生成图可能失真。','布置好的餐桌容易让人误以为是客户案例。','棚灯突出轮廓，也可能改变釉色观感。'],
    pages:[
      ['陶瓷餐具','用您店里的招牌菜试一试。','我们定制盘子和碗。先做一件样品，让团队在餐桌上试用。','让选择有实物依据。','指出照片的局限。'],
      ['餐桌上','釉色在店内灯光下是什么样？','主厨可以观察釉色与食材是否协调，也能检查摆下一整份菜需要多少空间。','解释试用价值。','介绍步骤。'],
      ['试用','批量订购前，先试一件。','以确认过的样品为准，双方就能洽谈首批订单。','说明确认流程。','明确回复时间。'],
      ['回复时间','工坊会确认哪些事项？','收到完整资料后，我们会在 2 个工作日内回复。交付时间另行商定。','区分回复与交付。','请对方做一个选择。'],
      ['第一件样品','想先试盘子还是碗？','请直接回复这条消息，告诉我们想试的餐具和准备用它盛放的菜品。','方便对方回复。','确认打样条件。']
    ],
    steps:['选择餐具并说明用途。','确认条件后，我们开始制作。','在店内试用，检查尺寸和釉色。'],
    reply:['制作可行性与样品费用','预计制作周期'],
    review:['单独强调天数可能被理解成送达时间。结尾的问题也不够具体。','第 4 页写明回复时间从资料齐全时算起。第 5 页询问餐具和菜品。']
  },
  fa:{
    market:'برزیل',
    answers:[
      'در میناس گرایس کارگاه کوچکی برای ساخت ظروف سرامیکی داریم. مسئول خرید یک رستوران زنجیره‌ای برای شعبه تازه مجموعه‌ای اختصاصی می‌خواهد.',
      'بشقاب و کاسه سفارشی می‌سازیم. پیش از سفارش نخستین سری، شکل و لعاب را روی نمونه واقعی تأیید می‌کنند.',
      'مسئول خرید فایل را می‌فرستد. سرآشپز ظرف را هنگام سرو امتحان می‌کند و مدیریت بودجه را تأیید می‌کند.',
      'تاریخ افتتاح مشخص است. می‌خواهند ظرف‌ها سبک خودشان را داشته باشند. تشخیص رنگ و اندازه از روی عکس دشوار است.',
      'اکنون از کاتالوگ خرید می‌کنند. شاید آزمایش با غذای خودشان دلیلی برای تغییر باشد.',
      'برگه نمونه و یک عکس داریم. عکس پیوست نیست. نام و نظر مشتریان محرمانه است. دو روز برای چه کاری است؟',
      'در نمایشگاه آشنا شدیم. فایل پی‌دی‌اف را با واتس‌اپ می‌فرستم تا بدون حضور من بخوانند.',
      'می‌خواهم در پاسخ بگویند کدام ظرف را اول امتحان می‌کنند. بعد شرایط را تأیید می‌کنم.'
    ],
    sources:['برگه نمونه','یادداشت داخلی منسوخ','نمونه شما دو روز دیگر می‌رسد.','راهنمای برند',
      'پس از پذیرش شرایط، ساخت نمونه آغاز می‌شود. اندازه و لعاب را در سالن بررسی کنید. پس از تأیید نمونه درباره نخستین سفارش گفت‌وگو می‌کنیم.'],
    art:['دفتر طرح سفالگر با منحنی‌هایی شبیه لبه بشقاب.',
      'کاغذ روشن، متن زغالی و تأکیدهای سفالی. نام برند به صورت نوشتاری و فرایند در نمودار سه‌مرحله‌ای بیاید. از عکس، جلوه فلزی و شبیه‌سازی لعاب پرهیز کنید.'],
    study:['پیش از مذاکره درباره سفارش، یک ظرف برای آزمایش با غذای مخصوص رستوران انتخاب شود.',
      'برگه نمونه روش درخواست، تأیید و آزمایش سر میز را نشان می‌دهد.','نام ظرف و غذا را در واتس‌اپ بنویسند.',
      'از غذای مخصوص شروع کنید. سرآشپز مقدار غذا و لعاب را می‌سنجد. برای مطالعه با تلفن، شرط را کنار تعهد بیاورید.',
      'پس از آزمایش با کاتالوگ مقایسه کنید. قیمت و زمان تحویل مشابه در دست نیست.',
      'با روش Jobs to Be Done هدف خرید را بررسی کردیم. باید دید ظاهر غذا از قیمت مهم‌تر است یا نه.'],
    warnings:['دو روز کاری فقط برای پاسخ پس از دریافت اطلاعات کامل است.','پیش از تعهد برای افتتاح، امکان ساخت را بررسی کنید.','عکس پیوست نیست. حریم مشتری را حفظ کنید و وعده صرفه‌جویی ندهید.'],
    photo:['عکس نمونه در دسترس نیست. نمودار بدون وعده رنگ مشخص، روش آزمایش را نشان می‌دهد.','نمونه ظرف سرامیکی.',
      'اگر مجوز دارید تمام ظرف را نشان دهید.','شکل را نشان می‌دهد. رنگ را در محل بسنجید.','چیدمان غذا مقیاس را نشان می‌دهد. تصویر مصنوعی ممکن است آن را تغییر دهد.',
      'میز چیده‌شده ممکن است نشانه همکاری با مشتری واقعی تلقی شود.','نور استودیو لبه را برجسته می‌کند ولی ممکن است رنگ را تغییر دهد.'],
    pages:[
      ['ظروف سرامیکی','ظرف را با غذای مخصوص خودتان امتحان کنید.','بشقاب و کاسه سفارشی می‌سازیم. با یک نمونه شروع کنید تا تیم شما آن را سر میز امتحان کند.','انتخاب را ملموس کنید.','محدودیت عکس را نشان دهید.'],
      ['سر میز','لعاب زیر نور سالن چه رنگی است؟','سرآشپز رنگ را کنار مواد غذایی می‌بیند و فضای لازم برای سرو یک پرس را بررسی می‌کند.','فایده آزمایش را توضیح دهید.','مراحل را نشان دهید.'],
      ['آزمایش','پیش از نخستین سفارش، یک نمونه.','نمونه تأییدشده مبنای گفت‌وگو درباره سفارش شما خواهد بود.','مراحل تأیید را روشن کنید.','زمان پاسخ را مشخص کنید.'],
      ['زمان پاسخ','کارگاه چه مواردی را تأیید می‌کند؟','پس از دریافت اطلاعات کامل، حداکثر ظرف ۲ روز کاری پاسخ می‌دهیم. زمان تحویل را جداگانه تعیین می‌کنیم.','پاسخ و تحویل را تفکیک کنید.','یک انتخاب بخواهید.'],
      ['نخستین ظرف','بشقاب یا کاسه؟','در پاسخ به همین پیام بنویسید کدام ظرف را می‌خواهید امتحان کنید و چه غذایی در آن سرو می‌کنید.','پاسخ را آسان کنید.','شرایط نمونه را تأیید کنید.']
    ],
    steps:['ظرف و کاربرد آن را مشخص کنید.','شرایط را بپذیرید تا نمونه را بسازیم.','اندازه و لعاب را در سالن امتحان کنید.'],
    reply:['امکان ساخت و هزینه نمونه','زمان تقریبی ساخت'],
    review:['مهلت پاسخ ممکن بود زمان تحویل تلقی شود. درخواست پایانی مبهم بود.','در صفحه ۴ آغاز مهلت مشخص شد. صفحه ۵ درباره ظرف و غذا می‌پرسد.']
  },
  cs:{
    market:'Brazílie',
    answers:[
      'V malé dílně v Minas Gerais vyrábíme keramické nádobí. Řetězec restaurací nás požádal o vlastní kolekci pro novou pobočku.',
      'Vyrábíme talíře a misky na míru. Před první sérií může tým schválit tvar a glazuru na skutečném vzorku.',
      'Nákupčí přepošle PDF. Šéfkuchař ověří nádobí v provozu a vedení schválí investici.',
      'Termín otevření je daný. Chtějí osobitý styl, ale z fotografie se těžko posuzuje barva a velikost.',
      'Zatím nakupují z katalogu. Zkouška s vlastním jídlem by je mohla přesvědčit ke změně.',
      'Máme list vzorku a fotku, která tu chybí. Bez jmen a hodnocení zákazníků. Čeho se týkají ty dva dny?',
      'Potkali jsme se na veletrhu. Pošlu PDF přes WhatsApp. Budou ho číst beze mě.',
      'Chci vědět, který kus vyzkoušejí jako první. Pak potvrdím podmínky.'
    ],
    sources:['List vzorku','Neplatná interní poznámka','Vzorek dorazí za dva dny.','Manuál značky',
      'Výroba začne po odsouhlasení podmínek. Velikost a glazuru ověřte v restauraci. Po schválení vzorku můžeme jednat o první sérii.'],
    art:['Keramický skicář s křivkami, které připomínají okraj talíře.',
      'Světlý papír, antracitový text a hliněné odstíny. Název značky písmem a postup ve třech krocích. Bez fotografií, kovových efektů a napodobování glazury.'],
    study:['Před jednáním o sérii vybrat jeden kus pro zkoušku s místní specialitou.',
      'List vzorku vysvětluje objednání, schválení a zkoušku u stolu.','Odpovědět přes WhatsApp a uvést nádobí a jídlo.',
      'Začněte receptem. Šéfkuchař posoudí porci a glazuru. Pro čtení na mobilu uveďte podmínku vedle slibu.',
      'S katalogem porovnávejte až po zkoušce. Chybějí srovnatelné ceny a dodací lhůty.',
      'Jobs to Be Done pomáhá pochopit rozhodnutí. Ověřte, zda je vzhled jídla důležitější než cena.'],
    warnings:['Dva pracovní dny platí pouze pro odpověď na úplnou žádost.','Před příslibem termínu ověřte proveditelnost.','Fotka chybí. Chraňte soukromí zákazníků a neslibujte úsporu.'],
    photo:['Fotka chybí. Schéma vysvětlí zkoušku bez slibu konkrétní barvy.','Vzorek nádobí.',
      'Se souhlasem ukažte celý kus.','Ukáže tvar. Barvu ověřte na místě.','Porce ukáže měřítko. Umělý snímek ho může zkreslit.',
      'Prostřený stůl může naznačovat skutečnou zakázku.','Studiové světlo zvýrazní obrys, ale může změnit odstín.'],
    pages:[
      ['Stolní keramika','Vyzkoušejte nádobí se svou specialitou.','Vyrábíme talíře a misky na míru. Začněte jedním vzorkem, který si váš tým vyzkouší u stolu.','Usnadnit výběr.','Ukázat omezení fotky.'],
      ['U stolu','Jak vypadá glazura ve světle vaší restaurace?','Šéfkuchař uvidí barvu vedle surovin a ověří, zda je na celou porci dost místa.','Vysvětlit přínos zkoušky.','Popsat kroky.'],
      ['Zkouška','Jeden kus před první sérií.','Schválený vzorek bude základem pro jednání o první sérii.','Popsat postup schvalování.','Upřesnit lhůtu.'],
      ['Lhůta na odpověď','Co dílna potvrdí?','Odpovíme do dvou pracovních dnů od obdržení úplných údajů. Termín dodání dohodneme zvlášť.','Odlišit odpověď od dodání.','Požádat o výběr.'],
      ['První kus','Talíř, nebo miska?','Odpovězte na tuto zprávu. Který kus chcete vyzkoušet a jaké jídlo v něm budete podávat?','Usnadnit odpověď.','Potvrdit podmínky.']
    ],
    steps:['Vyberte kus a popište jeho použití.','Schvalte podmínky a my vyrobíme vzorek.','Ověřte rozměry a glazuru v restauraci.'],
    reply:['Proveditelnost a cena vzorku','Předpokládaná doba výroby'],
    review:['Lhůta mohla působit jako termín dodání. Závěrečná výzva byla neurčitá.','Strana 4 stanoví začátek lhůty. Strana 5 se ptá na nádobí a jídlo.']
  },
}
