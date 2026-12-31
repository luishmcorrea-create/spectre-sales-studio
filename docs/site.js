'use strict'
// Português no HTML. A troca de idioma não grava preferências nem usa serviços externos.
const labels = {
 title:['Sales presentations in PDF','Presentaciones comerciales en PDF'],
 meta:['Turn eight answers about your business into a sales analysis, outline and art direction. Edit your proposal in the preview and export a PDF with Spectre.','Convierte ocho respuestas sobre tu negocio en un análisis comercial, un guion y una dirección de arte. Edita la propuesta en la vista previa y exporta el PDF.'],
 alt:['Reviewing the page about the suites at Casa de Junho','Revisión de la página sobre las suites de Casa de Junho'],
 skip:['Skip to content','Ir al contenido'],
 method:['The method','El método'],
 whyLast:['Why end with','La última pregunta es'],
 choice:['“Plate or bowl?”','«¿Plato o cuenco?»'],
 situation:['In the fictional Linha de Barro example, a restaurant buyer asks the pottery studio to present its tableware. The chef wants to know how a serving will fit on the plate and how the glaze will look under the dining room lights. A photo alone leaves room for doubt.','En el ejemplo ficticio de Linha de Barro, una compradora pide al taller que le presente su vajilla. El chef quiere saber si la ración cabe en el plato y cómo se ve el esmalte bajo la luz del comedor. Es difícil decidir solo con una foto.'],
 caseLink:['Explore all three proposals','Ver las tres propuestas de ejemplo'],
 brief:['Eight answers about your business','Ocho respuestas sobre tu negocio'],
 inputs:['Describe what you sell, who decides and what’s still unclear. Choose what the AI can read, whether to use outside research and what can go in the PDF.','Explica qué vendes, quién decide y qué dudas quedan. Elige qué puede leer la IA, si quieres consultar fuentes externas y qué puede aparecer en el PDF.'],
 analysis:['Sales analysis','Análisis comercial'],
 recommendation:['The analysis compares strategies and links claims to sources. For Linha de Barro, Jobs to Be Done helps identify the next step. The chef needs to try a sample with the restaurant’s own recipe.','El análisis compara estrategias y relaciona los argumentos con sus fuentes. En el caso de Linha de Barro, Jobs to Be Done ayuda a identificar el siguiente paso. El chef necesita probar una pieza con una receta de la casa.'],
 script:['A page-by-page outline','Guion página por página'],
 storyline:['The cover invites the chef to try a sample. The last page asks the buyer to choose one on WhatsApp. Edit the order, arguments and transitions before approving the outline.','La portada invita al chef a probar una muestra. La última página pide que elijan una pieza por WhatsApp. Puedes cambiar el orden, los argumentos y las transiciones antes de aprobar el guion.'],
 art:['Art direction for your brand','Dirección de arte para tu marca'],
 visual:['Spectre suggests colours, type, layouts and images based on your brand and the purpose of each page. Here, a three-step diagram explains the trial without guessing the colour of the glaze.','Spectre propone colores, tipografía, composición e imágenes según tu marca y la función de cada página. Aquí, un diagrama explica la prueba en tres pasos sin simular el color del esmalte.'],
 toolkit:['How does Spectre choose a framework?','¿Cómo elige Spectre el método?'],
 selection:['Spectre asks the AI to use a framework when it changes a sales decision. Jobs to Be Done clarifies what the buyer wants to accomplish. SPIN explores the consequences of a problem. Value Selling helps demonstrate savings when the figures support them.','Spectre pide a la IA que aplique un método cuando influya en una decisión de venta. Jobs to Be Done aclara qué quiere conseguir el cliente. SPIN explora las consecuencias de un problema. Value Selling ayuda a demostrar el ahorro cuando hay cifras para calcularlo.'],
 evidence:['Inspect the recommendation, the alternative, the passages supporting each claim and the assumptions still to check. The working documents stay in your project for review.','Puedes consultar la recomendación, la alternativa, los fragmentos que respaldan las afirmaciones y las hipótesis pendientes. Estos documentos quedan en el proyecto para que puedas revisarlos.'],
 pageEight:['At Casa de Junho, the R$550 price per person assumes 12 guests. With eight, it’s R$825 each. Page 8 lets the person approving the trip check both scenarios.','En Casa de Junho, el precio de R$ 550 por persona solo se aplica a grupos de 12. Si van ocho, cada persona paga R$ 825. En la página 8, quien aprueba el viaje puede comprobar ambos casos.'],
 origin:['I needed a sales deck for a project of my own. I tried presentation tools, asked Claude directly and used GPT through Codex. I still couldn’t get the quality I was looking for.','Necesitaba una presentación de ventas para un proyecto propio. Probé herramientas de presentaciones, se lo pedí directamente a Claude y usé GPT a través de Codex. Seguía sin conseguir la calidad que buscaba.'],
 founderQuestion:['What does the buyer need to understand on this page before moving on?','¿Qué necesita entender el cliente en esta página para pasar a la siguiente?'],
 effort:['That question made me rethink the entire deck. I explained the business over and over, asked for research, checked references and reworked the outline and the art direction until they fit together. Those 12 pages took a lot of trial and error.','Esa pregunta me hizo replantear toda la presentación. Expliqué el negocio una y otra vez, pedí estudios, comprobé las referencias y rehice el guion y la dirección de arte hasta que encajaron. Llegar a esas 12 páginas me llevó muchos intentos.'],
 purpose:['That’s how I found the method I wish I’d had at the start. I turned it into Spectre, my first open-source project, so you can adapt what I learned to your business and save the time I spent trying different approaches.','Así encontré el método que me habría gustado tener al empezar. Lo convertí en Spectre, mi primer proyecto de código abierto, para que puedas aplicar lo aprendido a tu negocio y ahorrarte el tiempo que dediqué a probar distintos caminos.'],
 examples:['Examples','Ejemplos'],
 studio:['The studio','El estudio'],
 questions:['FAQ','Preguntas'],
 down:['Download','Descargar'],
 category:['Sales presentations','Presentaciones comerciales'],
 start:['From brief','Del briefing'],
 end:['to proposal.','a la propuesta.'],
 lead:['Spectre brings sales strategy, storytelling and art direction together in a proposal your client can present even when you’re not in the room.','Spectre combina métodos de venta, narrativa y dirección de arte para crear una propuesta que tu cliente pueda defender aunque no estés en la reunión.'],
 try:['Try the demo','Probar la demo'],
 film:['Watch video','Ver vídeo'],
 note:['Explore Casa de Junho without installing anything or using AI credits.','Conoce Casa de Junho sin instalar nada ni gastar créditos de IA.'],
 three:['Three proposals','Tres propuestas'],
 pdf:['in PDF.','en PDF.'],
 fiction:['These businesses are fictional. The PDFs are in Portuguese. All three examples are available in 15 languages in the studio.','Los negocios son ficticios. Los PDF están en portugués. En el estudio puedes ver los tres ejemplos en 15 idiomas.'],
 house:['Team retreats · 10 pages','Alojamiento para equipos · 10 páginas'],
 clay:['Ceramics for restaurants · 5 pages','Cerámica para restaurantes · 5 páginas'],
 bike:['Mobile bike repair · 8 pages','Taller móvil de bicicletas · 8 páginas'],
 revise:['Edit with the page','Edita con la página'],
 send:['in view.','a la vista.'],
 process:['In the studio, edit text beside the preview without using AI. Change the design while keeping the copy. If a condition needs more room, ask the AI to split the page in two. Compare versions and choose what to keep.','En el estudio, edita el texto junto a la vista previa sin usar IA. Cambia el diseño conservando el texto. Si necesitas más espacio para explicar una condición, pide a la IA que divida la página en dos. Compara las versiones y elige qué conservar.'],
 refine:['How can I try a different design?','¿Cómo pruebo otra dirección de arte?'],
 instruct:['In Art direction, open Fine-tune the design. Type “I’d like more space, a light background and no photos” and choose Try in preview. Check the cover, a content page and the page that needs the closest attention. Compare phone and desktop views before approving.','En Dirección de arte, abre Ajustar el diseño. Escribe «Quiero más espacio, fondo claro y sin fotos» y pulsa Probar en la vista previa. Revisa la portada, una página de contenido y la que requiere más atención. Compara las vistas para móvil y ordenador antes de aprobar.'],
 formats:['Export a 4:5 PDF for phones or a 16:9 version for meetings.','Exporta el PDF en 4:5 para el móvil o en 16:9 para reuniones.'],
 compare:['Compare both versions of page 8','Compara las dos versiones de la página 8'],
 expand:['Enlarge review screen','Ampliar pantalla de revisión'],
 watch:['The story behind Spectre','La historia de Spectre'],
 project:['It started with','Todo empezó con'],
 yours:['12 pages.','12 páginas.'],
 scenario:['What happens at a first appointment? In 50 seconds, see how Vitta, a fictional clinic, turns Clara’s question into a sales presentation.','¿Cómo es la primera consulta? En 50 segundos, descubre cómo Vitta, una clínica ficticia, convierte la pregunta de Clara en una presentación de ventas.'],
 description:['Read the video description','Leer la descripción del vídeo'],
 synopsis:['Clara sends a message asking what happens at a first appointment and how long it takes. The clinic chooses an AI, enters the 50-minute duration and lets the AI read a PDF. Spectre suggests explaining the appointment before inviting Clara to book. The team approves the outline, reviews the art direction, edits the text in the preview and exports the PDF. Back in the chat, the clinic sends the file and Clara asks about availability on Friday.','Clara pregunta por mensaje en qué consiste la primera consulta y cuánto dura. La clínica elige una IA, indica que la consulta dura 50 minutos y autoriza la lectura de un PDF. Spectre sugiere explicar la consulta antes de invitar a Clara a reservar. El equipo aprueba el guion, revisa la dirección de arte, edita el texto en la vista previa y exporta el PDF. De vuelta en el chat, la clínica envía el archivo y Clara pregunta si hay disponibilidad el viernes.'],
 disclosure:['This staged demo uses condensed steps, AI-generated photos and pages created for the film. The file is sent through a messaging app. Electronic music, sound effects and on-screen text in Portuguese. No narration.','Demostración con escenas recreadas, pasos resumidos, fotos generadas por IA y páginas creadas para el vídeo. El envío se realiza en una aplicación de mensajería. Música electrónica, efectos de sonido y textos en portugués, sin narración.'],
 original:['Download in high resolution · MP4, 14.7 MB','Descargar en alta resolución · MP4, 14,7 MB'],
 fallback:['Open MP4 video','Abrir vídeo MP4'],
 beta:['Pre-release','Versión preliminar'],
 get:['Get','Descarga'],
 free:['The studio is free and runs on your computer. To create your own proposal, use your AI account. Your provider may charge for usage.','El estudio es gratuito y se ejecuta en tu equipo. Para crear tu propia propuesta, usa tu cuenta de IA. El proveedor puede cobrar por el uso.'],
 zip:['Download source code · ZIP','Descargar código fuente · ZIP'],
 guide:['Installation guide on GitHub','Guía de instalación en GitHub'],
 quick:['Install with one command','Instala con un comando'],
 tool:['Have Node.js 24 and npm? Paste this into a local terminal, including Claude Code or Codex. Keep it open. Repeat to relaunch.','¿Tienes Node.js 24 y npm? Pega el comando en una terminal local, incluso si usas Claude Code o Codex. Mantenla abierta. Repite para volver a abrir.'],
 copy:['Copy command','Copiar comando'],
 powershell:['In Windows PowerShell replace npx with npx.cmd.','En PowerShell de Windows cambia npx por npx.cmd.'],
 how:['Prefer the ZIP?','¿Prefieres el ZIP?'],
 check:['Extract the entire ZIP file.','Extrae todo el ZIP.'],
 requirements:['Keep the files together. You need Chrome or Edge to generate PDFs.','Mantén los archivos juntos. Para generar PDF necesitas Chrome o Edge.'],
 windows:['Open the file below. The first time, confirm the download of Node.js and the dependencies. This step requires an internet connection.','Abre el archivo indicado. La primera vez, confirma la descarga de Node.js y las dependencias. Necesitas conexión a internet para este paso.'],
 terminal:['Use the source code with Node.js 24 and pnpm 11. Run these commands in the extracted folder. Keep the terminal open while using the studio.','Usa el código fuente con Node.js 24 y pnpm 11. Ejecuta estos comandos en la carpeta extraída. Mantén el terminal abierto mientras usas el estudio.'],
 answers:['Before you','Antes de'],
 begin:['start.','empezar.'],
 ai:['Do I need AI to try Spectre?','¿Necesito IA para probar Spectre?'],
 account:['The demo and built-in examples work without AI. For your own proposals, copy a prompt into a chat and paste the answer back, or connect a compatible command-line tool or API key.','La demo y los ejemplos incluidos funcionan sin IA. Para tus propuestas puedes copiar la solicitud en un chat y pegar la respuesta en el estudio, o conectar una herramienta de terminal compatible o una clave de API.'],
 privacy:['Where is my data stored?','¿Dónde se guardan mis datos?'],
 files:['Projects are stored as readable files on your computer. Check folder permissions and cloud sync settings. When using AI or external research, review what data the service will receive.','Los proyectos se guardan en archivos legibles en tu equipo. Revisa los permisos de la carpeta y la sincronización con la nube. Si usas IA o búsquedas externas, comprueba qué datos recibirá el servicio.'],
 read:['Read the privacy guide','Leer la guía de privacidad'],
 cost:['What might I be charged for?','¿Qué puede tener un coste?'],
 credits:['Spectre requires no signup or subscription. Chat, command-line tools and image generation may count toward your account limits. API usage may be billed separately. Check the request and your provider’s terms before authorizing it.','Spectre no requiere registro ni suscripción. El chat, el terminal y la generación de imágenes pueden consumir la cuota de tu cuenta. La API puede tener una tarifa aparte. Revisa la solicitud y las condiciones del proveedor antes de autorizar el envío.'],
 help:['How can I contribute?','¿Cómo puedo contribuir?'],
 contribute:['Try a fictional proposal, review a translation or report an issue with steps to reproduce it. Leave client data, keys and project files out of your report.','Prueba una propuesta ficticia, revisa una traducción o describe un problema con los pasos para reproducirlo. Evita incluir datos de clientes, claves o archivos de proyecto en el informe.'],
 guideHelp:['Contribution guide','Guía de contribución'],
 report:['Report an issue','Informar de un problema'],
 license:['Original content is licensed under MIT. The brand and third-party materials have separate terms.','El contenido original tiene licencia MIT. La marca y los materiales de terceros tienen condiciones propias.']
}
const pick = document.querySelector('#language')
const description = document.querySelector('meta[name="description"]')
const screenImage = document.querySelector('.screen img')
const originalText = new Map(Array.from(document.querySelectorAll('[data-t]'), node=>[node,node.textContent]))
const pt = {title:document.title,meta:description.content,alt:screenImage.alt}
function translate(code){
 const i = ['en','es'].indexOf(code)
 document.querySelector('#copied').textContent=''
 pick.value = i < 0 ? 'pt' : code
 document.documentElement.lang = i < 0 ? 'pt-BR' : code
 for(const el of document.querySelectorAll('a[href^="demo.html"]')){
  el.dataset.targetLang=pick.value
  el.href='demo.html?lang='+encodeURIComponent(pick.value)
 }
 document.title = i < 0 ? pt.title : 'Spectre Sales Studio · ' + labels.title[i]
 description.content = i < 0 ? pt.meta : labels.meta[i]
 screenImage.alt = i < 0 ? pt.alt : labels.alt[i]
 for(const [node,text] of originalText) node.textContent = labels[node.dataset.t]?.[i] ?? text
}
pick.addEventListener('change',()=>translate(pick.value))
const requested = new URLSearchParams(location.search).get('lang')
translate(requested || navigator.language.slice(0,2))
document.querySelector('#original').hidden = location.protocol !== 'https:' || location.hostname !== 'luishmcorrea-create.github.io'

document.querySelector('#copy').addEventListener('click',async()=>{
 const node=document.querySelector('#command')
 const target=document.querySelector('#copied')
 const i=['pt','en','es'].indexOf(pick.value)
 try{
  await navigator.clipboard.writeText(node.textContent)
  target.textContent=['Copiado','Copied','Copiado'][i]
 }catch{
  const selection=window.getSelection()
  selection.selectAllChildren(node)
  target.textContent=['Use a opção Copiar','Select Copy','Usa Copiar'][i]
 }
})
