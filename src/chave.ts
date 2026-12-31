import {localeOf,tag,type Locale} from './languages.ts'
import type {Brief,Study,Deck} from './types.ts'

const name='Chave 15'
type Pair=[string,string]
type Trio=[string,string,string]
type Page=[label:string,title:string,body:string,goal:string]
type Copy={
  market:string
  answers:[string,string,string,string,string,string,string,string]
  sources:[sheet:string,privateNote:string,obsolete:string,manual:string]
  art:[concept:string,rules:string]
  strategy:[decision:string,proof:string,approach:string,alternative:string,method:string]
  warnings:Pair
  photo:[reason:string,subject:string,interaction:string,original:string,acted:string,editorial:string,studio:string]
  pages:[Page,Page,Page,Page,Page,Page,Page,Page]
  free:string
  service:Trio
  payment:Pair
  signup:Pair
  steps:Trio
  review:Pair
}
const kinds:Deck['pages'][number]['kind'][]=['cover','problem','process','proof','mechanism','process','proof','action']

export function chaveFor(code:string):{brief:Brief,study:Study,deck:Deck}{
  const locale=localeOf(code)??'pt'
  const c=translations[locale]
  const [sheet,privateNote,obsolete,manual]=c.sources
  const [concept,rules]=c.art
  const [decision,proof,strategy,alternative,method]=c.strategy
  const [reason,subject,interaction,original,acted,editorial,studio]=c.photo
  const [critique,changes]=c.review
  const points:Record<number,string[]>={2:[c.free],3:c.service,4:c.payment,5:c.signup,6:c.steps}
  const deck:Deck={brand:name,critique,changes,
    pages:c.pages.map(([label,title,body],i)=>({kind:kinds[i],label,title,body,points:[...(points[i+1]??[])]}))}
  // A ficha e as páginas compartilham preço, escopo, prazo e local.
  // O anúncio da página 7 acompanha o link real, enviado separadamente.
  const facts=deck.pages.map(({title,body,points})=>['## '+title,body,...points.map(p=>'- '+p)].join('\n'))
  const brief:Brief={name,language:tag(locale),market:c.market,answers:[...c.answers],sources:[
    {name:'chave-15-oficina-no-condominio.md',share:true,publish:true,text:['# '+name+' · D1 · '+sheet,...facts].join('\n\n')},
    {name:'nota-comercial.md',share:false,publish:false,text:'# '+name+' · D2 · '+privateNote+'\n\n> '+obsolete},
    {name:'manual-de-marca.md',share:true,publish:false,text:['# '+name+' · D3 · '+manual,concept,rules].join('\n\n')},
  ]}
  const study:Study={
    audience:c.answers[2],decision,proof,next:c.answers[7],strategy,alternative,method,
    photo:{mode:'none',page:2,reason,subject,interaction,why:{original,interaction:acted,editorial,studio}},
    evidence:['R3 · '+c.answers[2],'D1 · '+c.free,'D1 · '+deck.pages[3].title+' · '+c.payment.join(' '),
      'D1 · '+deck.pages[4].body+' '+c.signup[1],'D3 · '+rules],
    warnings:[...c.warnings],
    story:c.pages.map(([,title,argument,goal],i)=>({title,argument,goal,transition:c.pages[i+1]?.[3]??c.answers[7]})),
    art:{font:'sans',motif:'geometry',colors:['#FDE790','#12297A','#12297A'],style:'poster',
      spacing:'normal',images:'auto',background:'rhythm',concept,rules}
  }
  return {brief,study,deck}
}

const translations:Record<Locale,Copy>={
  pt:{
    market:"Serviços de bicicleta em condomínios residenciais no Brasil",
    answers:[
      "A Chave 15 é uma oficina móvel de bicicletas. Quero apresentar a ideia a um síndico que pediu pra entender como seria receber a oficina na garagem do prédio num sábado.",
      "A gente leva a bancada e as ferramentas, organiza os horários e deixa tudo limpo. A revisão básica sai por R$ 85 por bike. A gente regula os freios e as marchas, lubrifica a corrente e calibra os pneus.",
      "O síndico recebe primeiro e vê se o prédio pode ceder uma vaga coberta. Quem decide fazer a revisão é o morador. Ele mesmo escolhe o horário e paga direto pra gente.",
      "O síndico quer oferecer a oficina sem ter que montar uma lista de horários ou cobrar dos vizinhos. Também quer saber o que acontece se pouca gente se inscrever.",
      "Hoje cada um leva a bicicleta à oficina por conta própria. Imagino que seja mais fácil escolher um horário pelo celular e descer com a bike no sábado.",
      "Pode abrir o preço e a lista do que a gente faz na revisão. O condomínio não paga nada. Cada morador paga por Pix ou cartão. Peças são cobradas à parte e dependem da aprovação dele. Só confirmamos a visita com seis bicicletas inscritas até quinta às 18h.",
      "Vou mandar o PDF pro síndico pelo WhatsApp antes de escolhermos o sábado. Depois que eu conferir a agenda, mando o convite com o link pra ele encaminhar no grupo dos moradores.",
      "Quero que o síndico responda com o bairro do condomínio e duas opções de sábado. A gente atende das 9h às 13h. Se até quinta às 18h não fechar o mínimo de seis inscrições, combinamos outra data."
    ],
    sources:['Oficina no condomínio · Ficha fictícia vigente','Nota privada desatualizada','O preço de R$ 85 já inclui as peças.','Manual da oficina fictícia'],
    art:['Um cartaz de garagem ilustrado com ferramentas e uma bomba de bicicleta como mascote.','Fundo amarelo, letras azuis sem serifa. Deixe preço, mínimo e horários fáceis de localizar. As ilustrações não comprovam o serviço.'],
    strategy:[
      'Decidir se o prédio pode ceder uma vaga e consultar as datas disponíveis.',
      'A ficha separa o que o prédio cede, o que a oficina faz e o que o morador paga.',
      'Resolva primeiro as dúvidas do síndico sobre espaço, cobrança e agenda. Depois dê a ele um convite que possa encaminhar junto com o link.',
      'Abrir pelo preço pode funcionar com os moradores. Para o síndico, a primeira dúvida é quem vai organizar a visita.',
      'Separe duas decisões. O síndico libera a vaga e o morador escolhe se quer pagar pela revisão.'
    ],
    warnings:['Peças à parte e só com autorização do morador.','Só confirme a visita com seis inscrições até quinta às 18h. O convite acompanha o link real.'],
    photo:['A ilustração da caixa de ferramentas ajuda a imaginar a oficina na vaga.','Bancada da oficina móvel.','Mostre a bancada dentro da vaga coberta.','Uma foto autorizada mostraria o espaço ocupado.','Evite expor moradores e placas.','Uma cena de garagem dá escala ao serviço.','Uma ferramenta isolada não mostra o espaço necessário.'],
    pages:[
      ['Oficina móvel',name,'Oficina de bicicletas no seu condomínio','Apresentar a oficina ao síndico.'],
      ['O espaço','Uma vaga coberta','O prédio cede o espaço. A gente leva a bancada e as ferramentas, cuida dos horários e deixa tudo limpo.','Mostrar o que cabe ao prédio.'],
      ['Na bancada','Revisão básica','Na sua vez, a gente confere a bike e faz estes ajustes.','Detalhar os serviços da revisão.'],
      ['O valor','R$ 85 por bike','Cada morador decide se quer fazer a revisão.','Separar a revisão do custo das peças.'],
      ['Para confirmar a visita','6 bicicletas','Se a gente não atingir o mínimo de seis inscrições até quinta às 18h, combinamos outra data.','Explicar o mínimo e o prazo para confirmar a visita.'],
      ['Na garagem','No dia da oficina','Com a visita confirmada, cada morador desce com a bike no horário que escolheu.','Mostrar como funciona o atendimento no sábado.'],
      ['No grupo dos moradores','Pessoal, quem vai?','Revisão na garagem sábado, das 9h às 13h. R$ 85 por bike, peças à parte. Escolha seu horário pelo link. Precisamos de 6 inscrições até quinta às 18h.','Preparar o convite para encaminhar junto com o link.'],
      ['Chave 15','Qual sábado?','Mande o bairro do condomínio e duas opções de sábado. A gente confere a agenda e te manda o convite com o link de inscrição para o grupo dos moradores.','Pedir o bairro e duas opções de sábado.']
    ],
    free:'O condomínio não paga nada.',
    service:['Regulagem dos freios e das marchas.','Lubrificação da corrente.','Calibragem dos pneus.'],
    payment:['Cada morador paga direto à oficina por Pix ou cartão.','Peças à parte, só com a aprovação do morador.'],
    signup:['Cada morador escolhe um horário pelo link.','Sábado, das 9h às 13h.'],
    steps:['A gente monta a bancada na vaga coberta.','Cada bike é atendida no horário marcado.','A gente recolhe tudo e deixa a vaga limpa.'],
    review:["A visita depende de seis agendamentos. Cada morador paga pela própria revisão e decide se quer comprar peças.","Separei o espaço cedido pelo condomínio do preço individual e destaquei o prazo para fechar o mínimo."]
  },
  en:{
    market:'Bike maintenance in residential buildings in Brazil',
    answers:[
      'We run a mobile bike shop. A building manager wants to know how a Saturday visit would work.',
      'We bring a workbench and tools. A basic tune-up costs R$ 85 per bike.',
      'The building manager approves the space. Each resident decides whether to book and pays us directly.',
      'The manager wants to avoid collecting money or scheduling neighbors and needs to know what happens if too few sign up.',
      'People take their bikes to a shop now. I think coming downstairs at a set time would be easier.',
      'Use the service sheet. Parts cost extra and need approval. The building pays nothing.',
      'I’ll send the PDF on WhatsApp before we pick a date. The invitation and booking link come later.',
      'Reply with the neighborhood and two possible Saturdays.'
    ],
    sources:['Mobile bike shop · Fictional service sheet','Outdated private note','The R$ 85 fee includes parts.','Fictional brand guide'],
    art:['A garage poster with a bike pump mascot.','Blue sans serif on yellow. Highlight the price and cutoff. Illustrations only.'],
    strategy:['Check space and dates.','The sheet lists services, fees and booking terms.','Address the manager’s workload first. Then give residents a message they can use.','Leading with the price suits residents but leaves the manager’s role unclear.','Separate permission to use a space from a decision to book.'],
    warnings:['Parts require separate approval.','Wait for six bookings before confirming. Send the actual link with the invitation.'],
    photo:['The toolbox illustrates the setup.','Mobile workbench.','Show the bench inside a parking space.','A real photo would show size.','Keep residents out of view.','A garage scene gives scale.','A single tool cannot show the space needed.'],
    pages:[
      ['Mobile workshop',name,'Bike service right in your building','Introduce the workshop.'],
      ['The space','One covered parking spot','You provide the spot. We bring the bench and tools, handle bookings and clean up.','Explain the building’s part.'],
      ['At the bench','Basic tune-up','Here’s what we do for each bike.','List the work included.'],
      ['Price','R$ 85 per bike','Each resident decides whether to book.','Separate parts from labor.'],
      ['To confirm the visit','6 bikes','If fewer than six bikes are booked by Thursday at 6 pm, we’ll find another date.','State the cutoff and minimum.'],
      ['In the garage','On repair day','Once the visit is confirmed, bring your bike down at your chosen time.','Show how the day works.'],
      ['Residents’ group','Who’s bringing a bike?','Saturday in the garage, 9 am to 1 pm. R$ 85 per bike, parts extra. Pick a time using the link. We need 6 bookings by Thursday at 6 pm.','Give the manager a message to forward.'],
      ['Chave 15','Which Saturday?','Send your neighborhood and two possible Saturdays. We’ll check our calendar and send an invitation with the booking link for your group.','Ask for the location and two dates.']
    ],
    free:'No charge to the building.',
    service:['Adjust brakes and gears.','Lubricate the chain.','Check and adjust tire pressure.'],
    payment:['Pay the shop directly by Pix or card.','Parts cost extra and need your approval.'],
    signup:['Each rider picks a time via the link.','Saturday, 9 am to 1 pm.'],
    steps:['We set up in the covered spot.','Each bike has its own time slot.','We pack up and clean the spot.'],
    review:['The fee could sound like a charge to the building.','The individual fee and the six-bike minimum are now separate.']
  },
  es:{
    market:'Mantenimiento de bicicletas en comunidades residenciales de Brasil',
    answers:[
      'Tenemos un taller móvil de bicicletas. Un administrador quiere saber cómo sería una visita el sábado.',
      'Llevamos banco y herramientas. La revisión básica cuesta R$ 85 por bicicleta.',
      'El administrador autoriza el espacio. Cada vecino decide si reserva y paga al taller.',
      'Quiere saber quién organiza los turnos y qué pasa si se apunta poca gente.',
      'Ahora llevan la bici al taller. Creo que sería más fácil bajar al garaje a la hora elegida.',
      'Usa la ficha. Las piezas se cobran aparte y requieren autorización. La comunidad no paga.',
      'Enviaré el PDF por WhatsApp antes de fijar fecha. Después llegará la invitación con el enlace.',
      'Responder con el barrio y dos sábados posibles.'
    ],
    sources:['Taller móvil · Ficha ficticia','Nota privada antigua','Los R$ 85 incluyen las piezas.','Manual de marca ficticio'],
    art:['Un cartel de garaje con una bomba de bici como mascota.','Letras azules sin remates sobre amarillo. Destacar precio y plazo. Dibujos ilustrativos.'],
    strategy:['Ver si hay espacio y consultar fechas.','La ficha recoge servicios, precios y condiciones.','Primero aclarar quién organiza. Después facilitar un mensaje para los vecinos.','Abrir con el precio sirve para los vecinos, pero deja dudas al administrador.','Separar la cesión del espacio de la reserva individual.'],
    warnings:['Las piezas requieren aprobación aparte.','Confirmar solo con seis reservas. Enviar el enlace real junto al anuncio.'],
    photo:['La caja de herramientas ilustra el montaje.','Banco de trabajo.','Mostrarlo en una plaza cubierta.','Una foto real mostraría el tamaño.','Evitar mostrar vecinos.','El garaje da escala.','Una herramienta aislada no explica el espacio.'],
    pages:[
      ['Taller móvil',name,'Taller de bicicletas en tu edificio','Presentar el taller.'],
      ['El espacio','Una plaza cubierta','El edificio cede la plaza. Llevamos el banco y las herramientas, damos los turnos y dejamos todo limpio.','Aclarar qué aporta la comunidad.'],
      ['En el taller','Revisión básica','Esto hacemos en cada bici.','Detallar los ajustes.'],
      ['Precio','R$ 85 por bici','Cada vecino decide si quiere la revisión.','Distinguir las piezas del servicio.'],
      ['Para confirmar','6 bicicletas','Si el jueves a las 18 h no tenemos seis reservas, acordamos otra fecha.','Explicar el mínimo y el plazo.'],
      ['En el garaje','El día del taller','Una vez confirmada la visita, baja con tu bici a la hora elegida.','Explicar la jornada.'],
      ['Grupo de vecinos','¿Quién trae la bici?','Revisión en el garaje el sábado de 9 a 13 h. R$ 85 por bici, piezas aparte. Elige hora en el enlace. Hacen falta 6 reservas antes del jueves a las 18 h.','Preparar un mensaje para el grupo.'],
      ['Chave 15','¿Qué sábado?','Dinos el barrio y dos sábados posibles. Revisamos la agenda y te mandamos la invitación con el enlace de reserva para el grupo.','Pedir el barrio y dos fechas.']
    ],
    free:'La comunidad no paga nada.',
    service:['Ajustamos los frenos y las marchas.','Lubricamos la cadena.','Ajustamos la presión de los neumáticos.'],
    payment:['Cada vecino paga al taller por Pix o tarjeta.','Piezas aparte, solo con tu aprobación.'],
    signup:['Cada vecino elige hora en el enlace.','Sábado de 9 a 13 h.'],
    steps:['Montamos el banco en la plaza cubierta.','Atendemos cada bici a su hora.','Recogemos y dejamos todo limpio.'],
    review:['El precio podía parecer un gasto comunitario.','Separé el cobro individual del mínimo de reservas.']
  },
  de:{
    market:'Fahrradservice für Wohnanlagen in Brasilien',
    answers:[
      'Wir haben eine mobile Fahrradwerkstatt. Eine Hausverwaltung fragt, wie ein Termin am Samstag abläuft.',
      'Wir bringen Werkbank und Werkzeug mit. Der Basischeck kostet R$ 85 pro Rad.',
      'Die Hausverwaltung gibt den Platz frei. Wer einen Termin bucht, zahlt selbst.',
      'Die Verwaltung will weder Geld einsammeln noch Termine vergeben. Was passiert bei zu wenigen Anmeldungen?',
      'Bisher bringen alle ihr Rad zur Werkstatt. Ich denke, der kurze Weg in die Garage ist bequemer.',
      'Das Leistungsblatt ist freigegeben. Teile kosten extra und müssen genehmigt werden. Die Hausverwaltung zahlt nichts.',
      'Das PDF geht per WhatsApp an die Verwaltung. Die Einladung mit dem Buchungslink folgt später.',
      'Stadtviertel und zwei mögliche Samstage nennen.'
    ],
    sources:['Mobile Werkstatt · Fiktives Angebot','Veraltete interne Notiz','Ersatzteile sind im Preis von R$ 85 enthalten.','Fiktive Markenrichtlinien'],
    art:['Garagenplakat mit einer Fahrradpumpe als Maskottchen.','Blaue serifenlose Schrift auf Gelb. Preis und Frist hervorheben. Illustrationen sind keine Nachweise.'],
    strategy:['Platz und Termine prüfen.','Das Angebot nennt Leistungen, Kosten und Buchungsregeln.','Erst die Aufgaben der Verwaltung klären, dann die Nachricht für die Hausgruppe liefern.','Der Preis interessiert die Bewohner. Die Verwaltung fragt zuerst nach dem Aufwand.','Freigabe des Stellplatzes und Buchung getrennt betrachten.'],
    warnings:['Teile brauchen eine eigene Freigabe.','Erst mit sechs Anmeldungen bestätigen. Den echten Link mitsenden.'],
    photo:['Der Werkzeugkasten zeigt die mobile Ausstattung.','Werkbank.','Werkbank auf einem Stellplatz zeigen.','Ein Foto zeigt die Größe.','Bewohner nicht abbilden.','Eine Garage gibt den Maßstab.','Ein Werkzeug allein zeigt keinen Platzbedarf.'],
    pages:[
      ['Mobile Werkstatt',name,'Fahrradservice direkt in Ihrer Wohnanlage','Den Service vorstellen.'],
      ['Der Platz','Ein überdachter Stellplatz','Sie stellen den Platz. Wir bringen Werkbank und Werkzeug, vergeben Termine und räumen auf.','Den Beitrag der Hausverwaltung klären.'],
      ['An der Werkbank','Basischeck','Das gehört bei jedem Rad dazu.','Die Arbeiten nennen.'],
      ['Preis','R$ 85 pro Rad','Jeder entscheidet selbst, ob er den Check buchen möchte.','Teile und Service trennen.'],
      ['Für die Zusage','6 Fahrräder','Sind bis Donnerstag um 18 Uhr weniger als sechs Räder angemeldet, vereinbaren wir einen neuen Termin.','Frist und Mindestzahl nennen.'],
      ['In der Garage','Am Werkstatttag','Nach der Bestätigung bringen Sie Ihr Rad zur gebuchten Zeit in die Garage.','Den Ablauf erklären.'],
      ['Hausgruppe','Wer bringt sein Rad mit?','Samstag, 9 bis 13 Uhr in der Garage. R$ 85 pro Rad, Teile extra. Zeit per Link buchen. Wir brauchen 6 Anmeldungen bis Donnerstag, 18 Uhr.','Eine Nachricht zum Weiterleiten anbieten.'],
      ['Chave 15','Welcher Samstag passt?','Nennen Sie uns Ihr Viertel und zwei mögliche Samstage. Wir prüfen die Termine und schicken die Einladung mit Buchungslink für Ihre Hausgruppe.','Viertel und zwei Termine erfragen.']
    ],
    free:'Für die Hausverwaltung ist der Besuch kostenlos.',
    service:['Bremsen und Schaltung einstellen.','Kette schmieren.','Reifendruck anpassen.'],
    payment:['Direkt per Pix oder Karte an die Werkstatt zahlen.','Teile kosten extra und brauchen Ihre Zustimmung.'],
    signup:['Termin einfach über den Link wählen.','Samstag, 9 bis 13 Uhr.'],
    steps:['Wir bauen die Werkbank auf.','Jedes Rad kommt zur gebuchten Zeit dran.','Wir räumen auf und hinterlassen den Platz sauber.'],
    review:['Die Kosten für das Haus waren unklar.','Preis pro Rad und Mindestzahl stehen getrennt.']
  },
  ja:{
    market:'ブラジルの集合住宅向け自転車整備',
    answers:[
      '自転車の出張整備をしています。管理人さんから土曜の訪問について問い合わせがありました。',
      '作業台と工具を持参します。基本整備は1台 R$ 85 です。',
      '管理人さんが場所を確保し、住民が各自で予約して支払います。',
      '管理人さんは集金や予約管理をせずに済むか、人数が足りないとどうなるかを知りたいそうです。',
      '今は各自で店に持ち込んでいます。駐車場で済めば便利だと思います。',
      '整備内容を掲載できます。部品は別料金で本人の了承が必要です。管理側の負担はありません。',
      '日程を決める前にWhatsAppでPDFを送ります。予約リンクは後で案内します。',
      '地区名と候補の土曜日を2つ返信してほしいです。'
    ],
    sources:['出張整備・架空のサービス案内','古い非公開メモ','R$ 85 には部品代も含まれます。','架空のブランドガイド'],
    art:['空気入れをマスコットにした整備ポスター。','黄色の地に青いゴシック体。料金と締切を強調。イラストはイメージです。'],
    strategy:['場所と候補日を確認する。','案内に作業内容と料金、予約条件を明記。','管理人の負担を先に説明し、住民用の案内文を渡す。','料金から始めると管理側の疑問が残る。','場所の許可と個別予約を分ける。'],
    warnings:['部品は別途承認が必要。','6台集まるまで確定しない。案内には実際のリンクを添える。'],
    photo:['工具箱の絵で設営を説明する。','出張用作業台。','駐車区画に収めて見せる。','実写なら大きさがわかる。','住民の顔を写さない。','駐車場の様子が広さを伝える。','工具単体では広さはわからない。'],
    pages:[
      ['出張整備',name,'お住まいのマンションに自転車整備店がやってきます','サービスを紹介する。'],
      ['必要な場所','屋根付きの駐車場1台分','管理側には場所をご用意いただきます。作業台と工具の持参、予約管理、片付けは当店が担当します。','管理側の役割を示す。'],
      ['整備内容','基本整備','1台ずつ、次の作業を行います。','作業の範囲を示す。'],
      ['料金','1台 R$ 85','ご希望の方だけお申し込みください。','部品代と整備料金を分ける。'],
      ['訪問確定の条件','自転車6台','木曜18時までに6台分の予約が集まらない場合は、別の日を相談します。','最低台数と締切を伝える。'],
      ['駐車場で','当日の流れ','訪問が決まりましたら、予約時間に自転車をお持ちください。','当日の流れを説明する。'],
      ['住民の皆さまへ','自転車を整備しませんか？','土曜9時〜13時に駐車場で整備します。1台 R$ 85、部品代は別です。リンクからご予約ください。木曜18時までに6台集まれば開催です。','住民に転送できる案内を用意する。'],
      ['Chave 15','ご希望の土曜日は？','地区名と土曜日の候補日を2つお知らせください。日程を確認し、予約リンク付きの案内をお送りします。','地区と候補日を聞く。']
    ],
    free:'管理組合の費用負担はありません。',
    service:['ブレーキと変速機の調整。','チェーンへの注油。','タイヤの空気圧調整。'],
    payment:['各自で当店にPixかカードでお支払いください。','部品は別料金で、ご本人の了承が必要です。'],
    signup:['リンクから時間を選択。','土曜9時〜13時。'],
    steps:['屋根付きの区画に作業台を設置。','予約時間に合わせて整備。','撤収して清掃。'],
    review:['管理組合の費用が不明瞭だった。','1台分の料金と最低予約台数を分けた。']
  },
  fr:{
    market:'Entretien de vélos en copropriété au Brésil',
    answers:[
      'Nous avons un atelier vélo mobile. Un syndic veut savoir comment se passe une visite le samedi.',
      'On apporte l’établi et les outils. La révision de base coûte R$ 85 par vélo.',
      'Le syndic autorise la place. Chaque résident réserve et paie directement.',
      'Le syndic veut éviter les encaissements et la gestion des créneaux. Il se demande si le samedi sera maintenu.',
      'Les résidents vont en boutique. Je pense qu’il serait plus simple de descendre au garage.',
      'Utiliser la fiche. Les pièces sont en supplément avec accord. La copropriété ne paie rien.',
      'Je vais envoyer le PDF par WhatsApp avant de choisir la date. L’invitation avec le lien suivra.',
      'Indiquer le quartier et deux samedis possibles.'
    ],
    sources:['Atelier mobile · Fiche fictive','Ancienne note privée','Les pièces sont comprises dans les R$ 85.','Charte fictive'],
    art:['Une affiche de garage avec une pompe à vélo comme mascotte.','Caractères bleus sans empattement sur fond jaune. Souligner le prix et la date limite. Dessins illustratifs.'],
    strategy:['Vérifier la place et les dates.','La fiche détaille les prestations et les tarifs.','Répondre au syndic puis proposer un message à partager.','Le tarif intéresse les résidents, mais le syndic doit connaître son rôle.','Distinguer l’accord du syndic des réservations individuelles.'],
    warnings:['Les pièces demandent un accord séparé.','Attendre six réservations et joindre le vrai lien à l’invitation.'],
    photo:['La caisse à outils illustre l’installation.','Établi mobile.','Montrer l’établi sur une place.','Une photo montrerait les dimensions.','Éviter les visages.','Le garage donne l’échelle.','Un outil isolé ne montre pas l’espace.'],
    pages:[
      ['Atelier mobile',name,'L’atelier vélo dans votre résidence','Présenter l’atelier.'],
      ['L’espace','Une place couverte','Vous prêtez la place. On apporte l’établi et les outils, on gère les créneaux et on nettoie.','Définir le rôle du syndic.'],
      ['À l’atelier','Révision de base','Pour chaque vélo, voici les travaux prévus.','Détailler la révision.'],
      ['Tarif','R$ 85 par vélo','Chaque résident choisit de réserver ou non.','Distinguer les pièces du service.'],
      ['Pour confirmer','6 vélos','Si nous avons moins de six réservations jeudi à 18 h, nous fixons une autre date.','Préciser le seuil et le délai.'],
      ['Au garage','Le jour de l’atelier','Une fois la visite confirmée, descendez avec votre vélo à l’heure choisie.','Expliquer la journée.'],
      ['Groupe des résidents','Qui vient avec son vélo ?','Révision au garage samedi de 9 h à 13 h. R$ 85 par vélo, pièces en plus. Réservez via le lien. Il faut 6 inscriptions d’ici jeudi à 18 h.','Faciliter le partage du message.'],
      ['Chave 15','Quel samedi ?','Indiquez votre quartier et deux samedis possibles. On vérifie le calendrier et on vous envoie l’invitation avec le lien pour les résidents.','Demander le quartier et deux dates.']
    ],
    free:'La copropriété ne paie rien.',
    service:['Réglage des freins et des vitesses.','Lubrification de la chaîne.','Gonflage des pneus à la bonne pression.'],
    payment:['Chacun paie l’atelier par Pix ou carte.','Pièces en supplément, avec votre accord.'],
    signup:['Chacun choisit son créneau via le lien.','Samedi de 9 h à 13 h.'],
    steps:['On installe l’établi sur la place.','On reçoit chaque vélo sur son créneau.','On range et on nettoie.'],
    review:['Le tarif pouvait sembler collectif.','Le prix par vélo et le seuil sont séparés.']
  },
  ru:{
    market:'Обслуживание велосипедов в жилых комплексах Бразилии',
    answers:[
      'У нас выездная веломастерская. Управляющий домом спрашивает, как проходит выезд в субботу.',
      'Мы привозим верстак и инструменты. Базовое обслуживание стоит R$ 85 за велосипед.',
      'Управляющий выделяет место. Каждый житель сам записывается и платит.',
      'Управляющий не хочет собирать деньги и вести запись. Ему важно знать, что будет, если заявок мало.',
      'Сейчас жители ездят в мастерскую. Думаю, им будет удобнее спуститься в гараж.',
      'Можно использовать условия из памятки. Детали оплачиваются отдельно с согласия владельца. Для дома всё бесплатно.',
      'Сначала отправлю PDF в WhatsApp. После выбора даты пришлю приглашение со ссылкой.',
      'Прислать название района и две подходящие субботы.'
    ],
    sources:['Выездная мастерская · Вымышленное предложение','Устаревшая внутренняя заметка','В цену R$ 85 включены запчасти.','Условный стиль мастерской'],
    art:['Гаражный плакат с талисманом в виде насоса.','Синий шрифт без засечек на жёлтом фоне. Выделить цену и срок. Рисунки служат иллюстрацией.'],
    strategy:['Согласовать место и даты.','Памятка описывает работу, цену и условия записи.','Сначала объяснить роль управляющего, затем дать текст для чата.','Если начать с цены, управляющий не поймёт, что от него требуется.','Разделить разрешение на выезд и личную запись.'],
    warnings:['На запчасти нужно отдельное согласие.','Выезд возможен при шести заявках. К приглашению приложить действующую ссылку.'],
    photo:['Ящик с инструментами показывает оснащение.','Переносной верстак.','Показать верстак на одном месте.','Снимок покажет размер.','Не показывать жителей.','Гараж задаёт масштаб.','Один инструмент не показывает размер зоны.'],
    pages:[
      ['Мастерская на выезде',name,'Веломастерская в вашем доме','Представить услугу.'],
      ['Место','Одно крытое машино-место','Дом выделяет место. Мы привозим верстак и инструменты, ведём запись и убираем за собой.','Показать роль управляющего.'],
      ['У верстака','Базовое обслуживание','Вот что входит в обслуживание каждого велосипеда.','Перечислить работы.'],
      ['Цена','R$ 85 за велосипед','Каждый житель сам решает, записываться ли на обслуживание.','Отделить запчасти от работы.'],
      ['Для подтверждения','6 велосипедов','Если к 18:00 четверга не будет шести заявок, договоримся о другой дате.','Уточнить минимум и срок.'],
      ['В гараже','В день выезда','После подтверждения выезда спуститесь с велосипедом к выбранному времени.','Описать порядок работы.'],
      ['В домовой чат','Кто с велосипедом?','Суббота, с 9:00 до 13:00 в гараже. R$ 85 за велосипед, запчасти отдельно. Выберите время по ссылке. Нужно 6 заявок к 18:00 четверга.','Дать текст для общего чата.'],
      ['Chave 15','Какая суббота подойдёт?','Пришлите название района и две подходящие субботы. Мы сверимся с расписанием и отправим приглашение со ссылкой для записи.','Запросить район и даты.']
    ],
    free:'Дом ничего не платит.',
    service:['Настройка тормозов и переключателей.','Смазка цепи.','Регулировка давления в шинах.'],
    payment:['Оплата мастерской через Pix или картой.','Запчасти отдельно, только с вашего согласия.'],
    signup:['Каждый выбирает время по ссылке.','Суббота, с 9:00 до 13:00.'],
    steps:['Ставим верстак под крышей.','Принимаем велосипеды по записи.','Собираем инструменты и убираем за собой.'],
    review:['Было неясно, кто платит за выезд.','Цена за велосипед и минимум заявок указаны отдельно.']
  },
  it:{
    market:'Manutenzione di biciclette nei condomini in Brasile',
    answers:[
      'Abbiamo un’officina mobile per bici. Un amministratore ci chiede come funziona la visita del sabato.',
      'Portiamo banco e attrezzi. La revisione di base costa R$ 85 a bici.',
      'L’amministratore concede lo spazio. Ogni residente prenota e paga per sé.',
      'Vuole evitare di raccogliere soldi e gestire gli orari. Chiede cosa succede se si prenotano in pochi.',
      'Oggi tutti vanno in officina. Penso sia più comodo scendere in garage.',
      'La scheda è pubblica. Ricambi a parte, previa conferma. Il condominio non paga.',
      'Invierò il PDF su WhatsApp prima di fissare il giorno. L’invito con il link arriverà dopo.',
      'Rispondere con il quartiere e due sabati possibili.'
    ],
    sources:['Officina mobile · Scheda fittizia','Vecchia nota privata','I ricambi sono inclusi negli R$ 85.','Guida del marchio fittizio'],
    art:['Un manifesto da garage con una pompa da bici come mascotte.','Testo blu senza grazie su fondo giallo. Evidenziare prezzo e scadenza. Disegni illustrativi.'],
    strategy:['Verificare spazio e date.','La scheda elenca interventi e costi.','Chiarire il ruolo dell’amministratore e preparare il messaggio per i residenti.','Aprire col prezzo trascura i dubbi sulla gestione.','Separare il permesso per il posto auto dalla prenotazione personale.'],
    warnings:['I ricambi richiedono il consenso del cliente.','Confermare solo con sei prenotazioni. Allegare il link reale.'],
    photo:['La cassetta illustra l’allestimento.','Banco mobile.','Mostrare il banco nel posto auto.','La foto rende le dimensioni.','Evitare volti.','Il garage dà la scala.','Un attrezzo da solo non indica lo spazio.'],
    pages:[
      ['Officina mobile',name,'L’officina per bici nel tuo condominio','Presentare il servizio.'],
      ['Lo spazio','Un posto auto coperto','Il condominio mette a disposizione il posto. Noi portiamo banco e attrezzi, gestiamo gli orari e puliamo.','Definire il ruolo del condominio.'],
      ['Al banco','Revisione di base','Per ogni bici eseguiamo questi interventi.','Elencare i lavori.'],
      ['Prezzo','R$ 85 a bici','Ogni residente decide se prenotare.','Distinguere ricambi e servizio.'],
      ['Per confermare','6 biciclette','Se entro giovedì alle 18 non arrivano sei prenotazioni, concordiamo una nuova data.','Chiarire il minimo e la scadenza.'],
      ['In garage','Il giorno del servizio','Dopo la conferma, scendi con la bici all’ora che hai scelto.','Spiegare il sabato in garage.'],
      ['Gruppo dei residenti','Chi porta la bici?','Revisione in garage sabato dalle 9 alle 13. R$ 85 a bici, ricambi a parte. Scegli l’ora dal link. Servono 6 prenotazioni entro giovedì alle 18.','Preparare un invito da inoltrare.'],
      ['Chave 15','Quale sabato?','Scrivici il quartiere e due sabati possibili. Controlliamo l’agenda e ti mandiamo l’invito con il link per il gruppo.','Chiedere quartiere e date.']
    ],
    free:'Il condominio non paga nulla.',
    service:['Regolazione dei freni e del cambio.','Lubrificazione della catena.','Regolazione della pressione delle gomme.'],
    payment:['Ognuno paga l’officina con Pix o carta.','Ricambi a parte, solo con il tuo consenso.'],
    signup:['Ognuno sceglie l’orario dal link.','Sabato dalle 9 alle 13.'],
    steps:['Montiamo il banco al coperto.','Lavoriamo sulle bici su appuntamento.','Ritiriamo tutto e puliamo.'],
    review:['Non era chiaro chi pagasse.','Ho separato la tariffa dal minimo di prenotazioni.']
  },
  nl:{
    market:'Fietsonderhoud in wooncomplexen in Brazilië',
    answers:[
      'Wij hebben een mobiele fietsenwerkplaats. Een beheerder vraagt hoe een bezoek op zaterdag werkt.',
      'We nemen een werkbank en gereedschap mee. Een basisbeurt kost R$ 85 per fiets.',
      'De beheerder geeft toestemming voor de plek. Elke bewoner boekt en betaalt zelf.',
      'Hij wil geen geld innen of afspraken plannen. Wat als er te weinig aanmeldingen zijn?',
      'Nu gaat iedereen naar de fietsenmaker. Even naar de garage lopen lijkt me makkelijker.',
      'Gebruik het dienstenblad. Onderdelen kosten extra en vereisen toestemming. Het gebouw betaalt niets.',
      'Ik stuur de pdf via WhatsApp voordat we een datum kiezen. Later volgt de uitnodiging met de link.',
      'Stuur de wijk en twee mogelijke zaterdagen door.'
    ],
    sources:['Mobiele werkplaats · Fictief aanbod','Verouderde interne notitie','De R$ 85 is inclusief onderdelen.','Fictieve huisstijlgids'],
    art:['Een garageposter met een fietspomp als mascotte.','Blauwe schreefloze letters op geel. Laat prijs en deadline opvallen. De tekeningen zijn illustratief.'],
    strategy:['Plek en data controleren.','Het blad vermeldt werk, kosten en afspraken.','Leg eerst de rol van de beheerder uit en geef daarna een deelbaar bericht.','De prijs is nuttig voor bewoners, maar zegt weinig over de organisatie.','Houd toestemming en boeking apart.'],
    warnings:['Voor onderdelen is apart akkoord nodig.','Pas bevestigen bij zes boekingen. Stuur de echte link mee.'],
    photo:['De gereedschapskist toont de uitrusting.','Mobiele werkbank.','Toon de bank op een parkeerplek.','Een foto laat de afmetingen zien.','Vermijd herkenbare bewoners.','De garage geeft schaal.','Los gereedschap toont de ruimte niet.'],
    pages:[
      ['Mobiele werkplaats',name,'De fietsenmaker in je eigen gebouw','De dienst introduceren.'],
      ['De ruimte','Eén overdekte parkeerplek','Het gebouw stelt de plek beschikbaar. Wij brengen een werkbank en gereedschap mee, plannen afspraken en ruimen op.','Uitleggen wat het gebouw regelt.'],
      ['Aan de werkbank','Basisbeurt','Dit doen we voor elke fiets.','De werkzaamheden noemen.'],
      ['Prijs','R$ 85 per fiets','Elke bewoner beslist zelf of die een beurt boekt.','Onderdelen apart benoemen.'],
      ['Voor bevestiging','6 fietsen','Zijn er donderdag om 18.00 uur minder dan zes aanmeldingen? Dan kiezen we een andere datum.','Minimum en deadline noemen.'],
      ['In de garage','Op de dag zelf','Breng je fiets na bevestiging op het gekozen tijdstip naar de garage.','De dag beschrijven.'],
      ['Bewonersgroep','Wie neemt de fiets mee?','Zaterdag van 9 tot 13 uur in de garage. R$ 85 per fiets, onderdelen apart. Kies je tijd via de link. We hebben donderdag om 18.00 uur 6 aanmeldingen nodig.','Een bericht voor de groep maken.'],
      ['Chave 15','Welke zaterdag past?','Stuur je wijk en twee mogelijke zaterdagen. We kijken in de agenda en sturen je de uitnodiging met de boekingslink voor de bewoners.','Wijk en twee data vragen.']
    ],
    free:'Het kost de vereniging niets.',
    service:['Remmen en versnellingen afstellen.','Ketting smeren.','Banden op spanning brengen.'],
    payment:['Betaal de werkplaats via Pix of met je kaart.','Onderdelen kosten extra, alleen met je akkoord.'],
    signup:['Iedereen kiest een tijd via de link.','Zaterdag van 9 tot 13 uur.'],
    steps:['We zetten de werkbank onder het dak.','Elke fiets is op de geboekte tijd aan de beurt.','We pakken in en laten de plek schoon achter.'],
    review:['De kosten voor het gebouw waren onduidelijk.','Prijs per fiets en minimum staan nu apart.']
  },
  pl:{
    market:'Serwis rowerowy na osiedlach w Brazylii',
    answers:[
      'Prowadzimy mobilny serwis rowerowy. Zarządca pyta, jak wygląda wizyta w sobotę.',
      'Przywozimy stół i narzędzia. Podstawowy przegląd kosztuje R$ 85 za rower.',
      'Zarządca udostępnia miejsce. Każdy mieszkaniec sam się zapisuje i płaci.',
      'Zarządca nie chce zbierać pieniędzy ani prowadzić zapisów. Pyta, co będzie przy małej liczbie zgłoszeń.',
      'Dziś mieszkańcy jeżdżą do serwisu. Myślę, że wygodniej byłoby zejść do garażu.',
      'Można pokazać kartę usługi. Części są płatne osobno i wymagają zgody. Wspólnota nic nie płaci.',
      'Wyślę PDF przez WhatsApp przed wyborem dnia. Zaproszenie z linkiem wyślę później.',
      'Podać dzielnicę i dwie możliwe soboty.'
    ],
    sources:['Serwis mobilny · Przykładowa oferta','Nieaktualna notatka prywatna','Cena R$ 85 obejmuje części.','Przykładowa księga marki'],
    art:['Plakat garażowy z pompką rowerową jako maskotką.','Niebieskie litery bezszeryfowe na żółtym tle. Wyróżnić cenę i termin. Rysunki są poglądowe.'],
    strategy:['Sprawdzić miejsce i terminy.','Karta podaje zakres i koszt prac.','Najpierw wyjaśnić rolę zarządcy, potem podać gotową wiadomość dla mieszkańców.','Cena interesuje mieszkańców, lecz zarządca pyta o organizację.','Oddzielić zgodę na miejsce od zapisów.'],
    warnings:['Zakup części wymaga osobnej zgody.','Potwierdzić dopiero po sześciu zapisach. Dołączyć prawdziwy link.'],
    photo:['Skrzynka pokazuje wyposażenie.','Stół roboczy.','Pokazać stół na miejscu parkingowym.','Zdjęcie odda wielkość stołu.','Nie pokazywać twarzy.','Garaż pomaga ocenić skalę.','Samo narzędzie nie pokazuje miejsca.'],
    pages:[
      ['Serwis mobilny',name,'Serwis rowerowy w Twoim budynku','Przedstawić usługę.'],
      ['Przestrzeń','Jedno zadaszone miejsce','Wspólnota udostępnia miejsce parkingowe. Przywozimy stół i narzędzia, prowadzimy zapisy i sprzątamy.','Określić rolę wspólnoty.'],
      ['Przy stole','Podstawowy przegląd','Przy każdym rowerze wykonujemy te prace.','Podać zakres przeglądu.'],
      ['Cena','R$ 85 za rower','Każdy mieszkaniec sam decyduje, czy chce przegląd.','Oddzielić koszt części od usługi.'],
      ['Warunek wizyty','6 rowerów','Jeśli do czwartku do 18:00 nie zbierzemy sześciu zgłoszeń, ustalimy inny termin.','Podać minimum i termin.'],
      ['W garażu','W dniu serwisu','Po potwierdzeniu wizyty zejdź z rowerem do garażu o wybranej godzinie.','Wyjaśnić przebieg wizyty.'],
      ['Grupa mieszkańców','Kto przyjdzie z rowerem?','Przegląd w garażu w sobotę od 9:00 do 13:00. R$ 85 za rower, części osobno. Wybierz godzinę przez link. Potrzebujemy 6 zapisów do czwartku do 18:00.','Przygotować tekst do przesłania.'],
      ['Chave 15','Która sobota pasuje?','Podaj dzielnicę i dwie możliwe soboty. Sprawdzimy kalendarz i wyślemy zaproszenie z linkiem do zapisów dla mieszkańców.','Poprosić o dzielnicę i daty.']
    ],
    free:'Wspólnota nic nie płaci.',
    service:['Regulacja hamulców i przerzutek.','Smarowanie łańcucha.','Ustawienie ciśnienia w oponach.'],
    payment:['Każdy płaci w serwisie przez Pix lub kartą.','Części płatne osobno, tylko za Twoją zgodą.'],
    signup:['Każdy wybiera godzinę przez link.','Sobota od 9:00 do 13:00.'],
    steps:['Rozstawiamy stół pod dachem.','Obsługujemy rowery o umówionej porze.','Składamy sprzęt i sprzątamy.'],
    review:['Nie było jasne, kto płaci.','Oddzielono cenę od wymaganej liczby zgłoszeń.']
  },
  tr:{
    market:'Brezilya’daki sitelerde bisiklet bakımı',
    answers:[
      'Mobil bisiklet servisiyiz. Bir site yöneticisi cumartesi ziyaretinin nasıl olacağını soruyor.',
      'Tezgâh ve aletleri biz getiriyoruz. Temel bakım bisiklet başına R$ 85.',
      'Yönetici yer ayırıyor. Site sakinleri randevularını kendileri alıp ödemeyi doğrudan bize yapıyor.',
      'Yönetici para toplamak ya da randevu ayarlamak istemiyor. Katılım az olursa ne olacağını merak ediyor.',
      'Şimdi herkes bisikletini servise götürüyor. Garaja inmek daha kolay olur diye düşünüyorum.',
      'Servis bilgisini kullanabiliriz. Parçalar onayla ve ek ücretle alınır. Site ödeme yapmaz.',
      'Günü seçmeden önce PDF’yi WhatsApp’tan göndereceğim. Bağlantılı davet sonra gelecek.',
      'Mahalle adını ve uygun iki cumartesiyi iletmek.'
    ],
    sources:['Mobil servis · Örnek teklif','Eski özel not','R$ 85 tutarına yedek parçalar dahildir.','Örnek marka kılavuzu'],
    art:['Maskotu bisiklet pompası olan bir garaj afişi.','Sarı zemin, mavi tırnaksız yazı. Fiyatı ve son saati vurgula. Çizimler temsilidir.'],
    strategy:['Yer ve tarihleri kontrol etmek.','Servis formu kapsamı ve ücreti açıklar.','Önce yönetimin rolünü açıkla, sonra sakinlere iletilecek mesajı ver.','Fiyatla başlamak yöneticinin sorusunu açıkta bırakır.','Yer izniyle kişisel randevuyu ayır.'],
    warnings:['Parçalar ayrıca onaylanır.','Altı kayıt olmadan kesinleştirme. Davete gerçek bağlantıyı ekle.'],
    photo:['Alet kutusu kurulumu anlatır.','Mobil tezgâh.','Tezgâhı tek araçlık yerde göster.','Fotoğraf boyutu gösterir.','Yüzleri gösterme.','Garaj ölçek verir.','Tek alet alanı göstermez.'],
    pages:[
      ['Mobil servis',name,'Sitenizde bisiklet servisi','Servisi tanıt.'],
      ['Gereken alan','Bir kapalı park yeri','Site yer ayırır. Tezgâhı ve aletleri getirir, randevuları düzenler, alanı temiz bırakırız.','Sitenin görevini belirt.'],
      ['Tezgâhta','Temel bakım','Her bisiklette şu işlemleri yapıyoruz.','İşlemleri sırala.'],
      ['Ücret','Bisiklet başına R$ 85','Her site sakini bakım yaptırıp yaptırmayacağına kendi karar verir.','Parça bedelini ayır.'],
      ['Ziyaret için','6 bisiklet','Perşembe saat 18.00’e kadar altı kayıt olmazsa başka bir gün belirleriz.','Kayıt sayısını ve süreyi açıkla.'],
      ['Garajda','Servis günü','Ziyaret kesinleşince seçtiğiniz saatte bisikletinizle garaja inin.','Günün akışını anlat.'],
      ['Site grubu','Kim bisikletini getiriyor?','Cumartesi 09.00–13.00 arası garajda bakım. Bisiklet başına R$ 85, parçalar ayrı. Bağlantıdan saatinizi seçin. Perşembe 18.00’e kadar 6 kayıt gerekli.','Gruba hazır mesaj ver.'],
      ['Chave 15','Hangi cumartesi?','Mahallenizi ve uygun iki cumartesiyi yazın. Takvimi kontrol edip grubunuz için kayıt bağlantısını içeren daveti gönderelim.','Mahalle ve iki tarih iste.']
    ],
    free:'Site hiçbir ücret ödemez.',
    service:['Fren ve vites ayarı.','Zincir yağlama.','Lastik basıncı ayarı.'],
    payment:['Servise Pix veya kartla ödeme yapın.','Parçalar onayınızla ayrıca ücretlendirilir.'],
    signup:['Herkes bağlantıdan saatini seçer.','Cumartesi 09.00–13.00.'],
    steps:['Tezgâhı kapalı alana kurarız.','Her bisiklete randevu saatinde bakarız.','Toparlanıp alanı temizleriz.'],
    review:['Ücreti kimin ödediği belirsizdi.','Kişisel ücreti kayıt sayısından ayırdım.']
  },
  id:{
    market:'Perawatan sepeda di apartemen di Brasil',
    answers:[
      'Kami mengelola bengkel sepeda keliling. Pengelola apartemen menanyakan cara kerja kunjungan Sabtu.',
      'Kami membawa meja kerja dan alat. Servis dasar R$ 85 per sepeda.',
      'Pengelola mengizinkan tempatnya. Setiap penghuni memesan dan membayar sendiri.',
      'Pengelola tidak mau mengurus uang atau jadwal. Ia ingin tahu bagaimana jika pendaftar kurang.',
      'Sekarang orang membawa sepeda ke bengkel. Menurut saya, turun ke garasi lebih praktis.',
      'Gunakan lembar layanan. Suku cadang dikenakan biaya tambahan setelah disetujui. Pengelola tidak membayar.',
      'Saya akan mengirim PDF lewat WhatsApp sebelum memilih tanggal. Undangan dan tautan menyusul.',
      'Balas dengan nama kawasan dan dua pilihan hari Sabtu.'
    ],
    sources:['Bengkel keliling · Lembar contoh','Catatan pribadi lama','Biaya R$ 85 sudah termasuk suku cadang.','Panduan merek fiktif'],
    art:['Poster garasi dengan maskot pompa sepeda.','Huruf biru tanpa kait di atas warna kuning. Tonjolkan harga dan batas waktu. Gambar hanya ilustrasi.'],
    strategy:['Periksa tempat dan tanggal.','Lembar layanan merinci pekerjaan dan biaya.','Jelaskan tugas pengelola lalu berikan pesan siap kirim.','Harga menarik perhatian penghuni tetapi belum menjawab pertanyaan pengelola.','Pisahkan izin tempat dan keputusan tiap penghuni.'],
    warnings:['Suku cadang perlu persetujuan tersendiri.','Tunggu enam pendaftaran. Sertakan tautan asli bersama undangan.'],
    photo:['Kotak alat menunjukkan perlengkapan.','Meja kerja keliling.','Tampilkan meja di satu petak parkir.','Foto menunjukkan ukuran.','Hindari wajah penghuni.','Garasi memberi gambaran skala.','Satu alat tidak menjelaskan luas tempat.'],
    pages:[
      ['Bengkel keliling',name,'Bengkel sepeda di apartemen Anda','Kenalkan layanan.'],
      ['Tempat','Satu petak parkir beratap','Pengelola menyediakan tempat. Kami membawa meja dan alat, mengatur jadwal, lalu membersihkan area.','Jelaskan peran pengelola.'],
      ['Di bengkel','Servis dasar','Ini yang kami kerjakan untuk setiap sepeda.','Rinci pekerjaan.'],
      ['Biaya','R$ 85 per sepeda','Setiap penghuni bebas memutuskan apakah ingin mendaftar.','Pisahkan biaya suku cadang.'],
      ['Syarat kunjungan','6 sepeda','Jika hingga Kamis pukul 18.00 belum ada enam pendaftaran, kita sepakati tanggal lain.','Jelaskan jumlah minimum dan batas waktu.'],
      ['Di garasi','Pada hari servis','Setelah kunjungan dikonfirmasi, bawa sepeda ke garasi pada waktu yang Anda pilih.','Jelaskan alur hari Sabtu.'],
      ['Grup penghuni','Siapa yang bawa sepeda?','Servis di garasi Sabtu pukul 09.00–13.00. R$ 85 per sepeda, suku cadang terpisah. Pilih waktu lewat tautan. Perlu 6 pendaftaran paling lambat Kamis pukul 18.00.','Siapkan pesan untuk grup.'],
      ['Chave 15','Sabtu yang mana?','Kirim nama kawasan dan dua pilihan hari Sabtu. Kami akan mengecek jadwal lalu mengirim undangan beserta tautan pendaftaran untuk grup penghuni.','Minta kawasan dan dua tanggal.']
    ],
    free:'Pengelola tidak dikenai biaya.',
    service:['Setel rem dan pemindah gigi.','Lumasi rantai.','Sesuaikan tekanan ban.'],
    payment:['Bayar langsung ke bengkel lewat Pix atau kartu.','Suku cadang di luar biaya, atas persetujuan Anda.'],
    signup:['Pilih waktu lewat tautan.','Sabtu pukul 09.00–13.00.'],
    steps:['Kami memasang meja di petak parkir.','Sepeda diservis sesuai jadwal.','Kami berkemas dan membersihkan tempat.'],
    review:['Belum jelas siapa yang membayar.','Biaya per sepeda dan jumlah minimal dipisahkan.']
  },
  zh:{
    market:'巴西住宅小区自行车保养服务',
    answers:[
      '我们经营流动自行车维修店。一位物业经理想了解周六上门服务的流程。',
      '我们自带工作台和工具。基础保养每辆 R$ 85。',
      '物业批准使用场地，住户自己预约并直接付款。',
      '物业不想代收费用或安排时间，也想知道报名人数不够怎么办。',
      '现在大家要把车送去店里。我觉得下楼到车库会更方便。',
      '可用服务说明。零件另计，须经住户同意。物业不付费。',
      '选日期前我会用 WhatsApp 发 PDF，之后再发带预约链接的邀请。',
      '回复小区所在街区和两个可选的周六。'
    ],
    sources:['流动维修店 · 虚构服务说明','已过期的私人备注','R$ 85 的费用已包含零件。','虚构品牌指南'],
    art:['车库海报，以自行车打气筒为吉祥物。','黄色背景，蓝色无衬线字体。突出费用和截止时间。插图仅供示意。'],
    strategy:['确认场地和日期。','说明列出服务、费用和预约条件。','先说清物业的职责，再给出可转发的群消息。','以价格开场能吸引住户，但无法回答物业的顾虑。','区分场地许可和住户预约。'],
    warnings:['零件须另外征得同意。','满六辆才能确认。转发邀请时附上真实链接。'],
    photo:['工具箱插图说明现场配置。','移动工作台。','展示工作台放在车位内的样子。','实拍可说明尺寸。','避免拍到住户。','车库能体现比例。','单件工具无法说明所需空间。'],
    pages:[
      ['流动维修店',name,'把自行车维修店搬到你的小区','介绍上门服务。'],
      ['场地','一个有顶棚的车位','物业提供车位。我们带工作台和工具，安排预约，结束后清理现场。','说明物业职责。'],
      ['工作台上','基础保养','每辆自行车都包含以下项目。','列明服务范围。'],
      ['费用','每辆 R$ 85','住户自行决定是否预约。','区分保养费与零件费。'],
      ['上门条件','6 辆自行车','截至周四 18:00，如果预约不足六辆，我们就另约日期。','说明最低数量和截止时间。'],
      ['在车库','维修当天','确认上门后，请按预约时间将自行车带到车库。','说明当天流程。'],
      ['业主群','谁想来保养自行车？','周六 9:00 至 13:00 在车库保养自行车。每辆 R$ 85，零件另计。请通过链接选时间，周四 18:00 前须有 6 辆车预约。','提供可转发的邀请。'],
      ['Chave 15','哪个周六方便？','请发来小区所在街区和两个可选的周六。我们核对日程后会发给你一份带预约链接的邀请，方便转到住户群。','询问街区和两个日期。']
    ],
    free:'物业无需付费。',
    service:['调试刹车和变速器。','润滑链条。','调整胎压。'],
    payment:['住户直接向维修店用 Pix 或银行卡付款。','零件另计，须经本人同意。'],
    signup:['每位住户通过链接选择时间。','周六 9:00 至 13:00。'],
    steps:['我们在车位内架好工作台。','按预约时间保养每辆车。','收好工具，清理场地。'],
    review:['原文没说清谁来付款。','分开列出了单车费用和最低预约量。']
  },
  fa:{
    market:'سرویس دوچرخه در مجتمع‌های مسکونی برزیل',
    answers:[
      'تعمیرگاه سیار دوچرخه داریم. مدیر یک ساختمان دربارهٔ برنامهٔ شنبه پرسیده است.',
      'میز کار و ابزار را می‌آوریم. سرویس پایه برای هر دوچرخه R$ 85 است.',
      'مدیر محل کار را در اختیارمان می‌گذارد. هر ساکن خودش نوبت می‌گیرد و پول می‌دهد.',
      'مدیر نمی‌خواهد پول جمع کند یا نوبت بدهد. می‌پرسد اگر تعداد ثبت‌نام‌ها کم باشد چه می‌شود.',
      'الان هرکس دوچرخه‌اش را به تعمیرگاه می‌برد. فکر می‌کنم آمدن به پارکینگ راحت‌تر باشد.',
      'از برگهٔ خدمات استفاده کنید. قطعات جداگانه و با تأیید صاحب دوچرخه حساب می‌شوند. ساختمان هزینه‌ای ندارد.',
      'پیش از انتخاب روز، PDF را در واتساپ می‌فرستم. دعوت‌نامه و پیوند رزرو بعداً می‌رسد.',
      'نام محله و دو تاریخ مناسب برای شنبه‌ها را بفرستید.'
    ],
    sources:['تعمیرگاه سیار · برگهٔ خدمات فرضی','یادداشت خصوصی قدیمی','هزینهٔ قطعات در مبلغ R$ 85 گنجانده شده است.','راهنمای برند فرضی'],
    art:['پوستر پارکینگ با شخصیت تلمبهٔ دوچرخه.','حروف آبی ساده روی زرد. قیمت و مهلت را برجسته کنید. تصاویر صرفاً نمایشی‌اند.'],
    strategy:['بررسی محل و تاریخ‌ها.','برگه، خدمات و هزینه‌ها را مشخص می‌کند.','اول نقش مدیر را روشن کنید و سپس پیام آمادهٔ گروه را بدهید.','شروع با قیمت، دغدغهٔ مدیر را بی‌پاسخ می‌گذارد.','اجازهٔ استفاده از محل را از رزرو شخصی جدا کنید.'],
    warnings:['قطعات به تأیید جداگانه نیاز دارند.','پیش از شش ثبت‌نام، برنامه را قطعی نکنید. پیوند واقعی را همراه دعوت بفرستید.'],
    photo:['جعبه‌ابزار تجهیزات را نشان می‌دهد.','میز کار سیار.','میز را در جای پارک نشان دهید.','عکس ابعاد را نشان می‌دهد.','چهره‌ها دیده نشوند.','پارکینگ مقیاس را مشخص می‌کند.','یک ابزار به‌تنهایی فضای لازم را نشان نمی‌دهد.'],
    pages:[
      ['تعمیرگاه سیار',name,'تعمیرگاه دوچرخه در مجتمع شما','خدمات را معرفی کنید.'],
      ['محل کار','یک جای پارک سرپوشیده','ساختمان محل را می‌دهد. میز و ابزار را می‌آوریم، نوبت‌ها را تنظیم می‌کنیم و محل را تمیز تحویل می‌دهیم.','نقش ساختمان را توضیح دهید.'],
      ['روی میز کار','سرویس پایه','برای هر دوچرخه این کارها را انجام می‌دهیم.','کارهای سرویس را نام ببرید.'],
      ['هزینه','هر دوچرخه R$ 85','هر ساکن خودش تصمیم می‌گیرد که نوبت بگیرد.','هزینهٔ قطعات را جدا کنید.'],
      ['شرط حضور','۶ دوچرخه','اگر تا ساعت ۱۸ پنجشنبه شش دوچرخه ثبت‌نام نشوند، روز دیگری را هماهنگ می‌کنیم.','حداقل تعداد و مهلت را بگویید.'],
      ['در پارکینگ','روز سرویس','بعد از تأیید برنامه، دوچرخه را در ساعت انتخابی به پارکینگ بیاورید.','برنامهٔ روز را توضیح دهید.'],
      ['گروه ساکنان','چه کسی دوچرخه می‌آورد؟','شنبه از ۹ تا ۱۳ در پارکینگ. هر دوچرخه R$ 85، قطعات جدا. از طریق پیوند نوبت بگیرید. تا ساعت ۱۸ پنجشنبه به ۶ ثبت‌نام نیاز داریم.','پیام آمادهٔ گروه را بدهید.'],
      ['Chave 15','کدام شنبه مناسب است؟','نام محله و دو تاریخ پیشنهادی برای شنبه‌ها را بفرستید. تقویم را بررسی می‌کنیم و دعوت‌نامه و پیوند ثبت‌نام را برای گروه می‌فرستیم.','نام محله و دو تاریخ را بخواهید.']
    ],
    free:'ساختمان هزینه‌ای نمی‌پردازد.',
    service:['تنظیم ترمزها و دنده‌ها.','روغن‌کاری زنجیر.','تنظیم باد لاستیک‌ها.'],
    payment:['پرداخت مستقیم به تعمیرگاه با Pix یا کارت.','قطعات جداگانه و فقط با تأیید شما.'],
    signup:['هر نفر با پیوند نوبت می‌گیرد.','شنبه از ساعت ۹ تا ۱۳.'],
    steps:['میز را در جای پارک می‌گذاریم.','دوچرخه‌ها را سر نوبت سرویس می‌کنیم.','وسایل را جمع و محل را تمیز می‌کنیم.'],
    review:['پرداخت‌کننده مشخص نبود.','هزینهٔ هر دوچرخه و حداقل ثبت‌نام را جدا کردم.']
  },
  cs:{
    market:'Servis kol v bytových domech v Brazílii',
    answers:[
      'Provozujeme mobilní cykloservis. Správce domu se ptal, jak probíhá sobotní návštěva.',
      'Přivezeme pracovní stůl a nářadí. Základní servis stojí R$ 85 za kolo.',
      'Správce poskytne místo. Každý obyvatel si sám zvolí čas a zaplatí.',
      'Správce nechce vybírat peníze ani plánovat časy. Zajímá ho, co se stane při malém zájmu.',
      'Teď lidé vozí kola do servisu. Myslím, že sejít do garáže by bylo snazší.',
      'Můžeme použít přehled služeb. Díly se platí zvlášť po schválení. Dům nic neplatí.',
      'Před výběrem termínu pošlu PDF přes WhatsApp. Pozvánku s odkazem dodám později.',
      'Poslat název čtvrti a dvě možné soboty.'
    ],
    sources:['Mobilní dílna · Ukázková nabídka','Stará soukromá poznámka','Cena R$ 85 zahrnuje náhradní díly.','Ukázkový manuál značky'],
    art:['Plakát do garáže s pumpičkou jako maskotem.','Modré bezpatkové písmo na žluté. Zvýraznit cenu a uzávěrku. Kresby jsou ilustrační.'],
    strategy:['Prověřit místo a termíny.','Nabídka uvádí práce, cenu a pravidla rezervace.','Nejprve vysvětlit roli správce, pak dát zprávu pro obyvatele.','Cena zajímá obyvatele, ale správce řeší organizaci.','Oddělit souhlas správce a rezervaci jednotlivce.'],
    warnings:['Díly vyžadují samostatný souhlas.','Potvrdit až při šesti rezervacích. Přiložit skutečný odkaz.'],
    photo:['Kufřík s nářadím ukazuje vybavení.','Mobilní stůl.','Ukázat stůl na jednom stání.','Fotografie ukáže rozměry.','Nezabírat tváře obyvatel.','Garáž dává měřítko.','Jediný nástroj prostor nevystihne.'],
    pages:[
      ['Mobilní dílna',name,'Cykloservis přímo ve vašem domě','Představit službu.'],
      ['Prostor','Jedno kryté stání','Dům poskytne místo. Přivezeme stůl a nářadí, zařídíme rezervace a uklidíme po sobě.','Vyjasnit úlohu správce.'],
      ['U stolu','Základní servis','U každého kola provedeme tyto úkony.','Vyjmenovat práce.'],
      ['Cena','R$ 85 za kolo','Každý obyvatel se sám rozhodne, zda si servis objedná.','Oddělit díly od ceny práce.'],
      ['Podmínka návštěvy','6 kol','Pokud se do čtvrtka do 18 hodin nepřihlásí šest kol, domluvíme jiný termín.','Uvést minimum a uzávěrku.'],
      ['V garáži','V den servisu','Po potvrzení návštěvy přijďte s kolem do garáže ve zvolený čas.','Popsat průběh soboty.'],
      ['Skupina obyvatel','Kdo přijde s kolem?','Servis v garáži v sobotu od 9 do 13 hodin. R$ 85 za kolo, díly zvlášť. Čas si zvolte přes odkaz. Do čtvrtka do 18 hodin potřebujeme 6 rezervací.','Připravit zprávu k přeposlání.'],
      ['Chave 15','Která sobota se hodí?','Napište nám čtvrť a dvě vhodné soboty. Podíváme se do kalendáře a pošleme pozvánku s odkazem pro obyvatele.','Požádat o čtvrť a dva termíny.']
    ],
    free:'Dům nic neplatí.',
    service:['Seřízení brzd a řazení.','Promazání řetězu.','Úprava tlaku v pneumatikách.'],
    payment:['Každý platí servisu přes Pix nebo kartou.','Díly navíc, jen s vaším souhlasem.'],
    signup:['Každý si zvolí čas přes odkaz.','Sobota od 9 do 13 hodin.'],
    steps:['Postavíme stůl pod střechu.','Kola přijímáme v objednaný čas.','Sbalíme nářadí a uklidíme.'],
    review:['Nebylo jasné, kdo platí.','Cena za kolo a počet rezervací jsou oddělené.']
  },
}
