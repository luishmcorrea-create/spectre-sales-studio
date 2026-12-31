'use strict'
// Português no HTML. A troca de idioma não grava preferências nem usa serviços externos.
const labels = {
 title:['Sales presentations in PDF','Presentaciones comerciales en PDF'],
 meta:['Plan your pitch with the AI you choose, edit each page and export a PDF on your computer. Try the Casa de Junho demo without installing anything.','Prepara el guion con la IA que elijas, revisa cada página y exporta el PDF en tu equipo. Prueba la demo de Casa de Junho sin instalar nada.'],
 alt:['Reviewing the page about the suites at Casa de Junho','Revisión de la página sobre las suites de Casa de Junho'],
 skip:['Skip to content','Ir al contenido'],
 examples:['Examples','Ejemplos'],
 studio:['The studio','El estudio'],
 questions:['FAQ','Preguntas'],
 down:['Download','Descargar'],
 category:['Sales presentations','Presentaciones comerciales'],
 start:['From brief','Del briefing'],
 end:['to proposal.','a la propuesta.'],
 lead:['Answer eight questions, build an outline with the AI of your choice and review each page before exporting the PDF.','Responde a ocho preguntas, prepara el guion con la IA que elijas y revisa cada página antes de exportar el PDF.'],
 try:['Try the demo','Probar la demo'],
 film:['Watch video','Ver vídeo'],
 note:['Explore Casa de Junho without installing anything or using AI credits.','Conoce Casa de Junho sin instalar nada ni gastar créditos de IA.'],
 three:['Three proposals','Tres propuestas'],
 pdf:['in PDF.','en PDF.'],
 fiction:['These businesses are fictional. The PDFs are in Portuguese. All three examples are available in 15 languages in the studio.','Los negocios son ficticios. Los PDF están en portugués. En el estudio puedes ver los tres ejemplos en 15 idiomas.'],
 house:['Team retreats · 10 pages','Alojamiento para equipos · 10 páginas'],
 clay:['Ceramics for restaurants · 5 pages','Cerámica para restaurantes · 5 páginas'],
 bike:['Mobile bike repair · 8 pages','Taller móvil de bicicletas · 8 páginas'],
 revise:['Review before','Revisa antes'],
 send:['you send.','de enviar.'],
 process:['Decide what the AI can read and what can appear in the PDF. Approve the outline, fine-tune the colors and edit the text as you review.','Decide qué puede leer la IA y qué puede aparecer en el PDF. Aprueba el guion, ajusta los colores y edita el texto durante la revisión.'],
 formats:['Choose a 4:5 portrait layout to share by message or a 16:9 landscape layout to present in a meeting.','Elige el formato vertical 4:5 para enviar por mensaje o el horizontal 16:9 para presentar en una reunión.'],
 compare:['Compare before and after','Comparar el antes y el después'],
 expand:['Enlarge review screen','Ampliar pantalla de revisión'],
 watch:['Short film · 50 seconds','Vídeo · 50 segundos'],
 project:['From my project','De mi proyecto'],
 yours:['to yours.','al tuyo.'],
 scenario:['How do you explain a first visit to a skincare clinic? This staged demo uses the fictional Vitta clinic. The result is illustrative.','¿Cómo presentar la primera consulta de una clínica de estética? La demostración recrea el caso de Vitta, una clínica ficticia. El resultado es ilustrativo.'],
 description:['Read the video description','Leer la descripción del vídeo'],
 synopsis:['Over electronic music, I tell the story of how needing a presentation led me to build Spectre. On screen, the clinic chooses an AI, answers eight questions, selects what can appear in the PDF and reviews the outline. The team then adjusts the design and text and exports the presentation. A phone and a laptop show the layouts for messaging and presenting.','Con música electrónica de fondo, cuento cómo la necesidad de crear una presentación me llevó a desarrollar Spectre. En pantalla, la clínica elige una IA, responde a ocho preguntas, decide qué materiales pueden aparecer en el PDF y revisa el guion. Luego ajusta el diseño y el texto y exporta la presentación. Un teléfono y un portátil muestran los formatos para enviar y presentar.'],
 disclosure:['This staged demo condenses the process and uses AI-generated photos and pages created for the film. The result is illustrative. On-screen text is in Portuguese. There is no narration.','La demostración recrea y resume el proceso con fotos generadas por IA y páginas creadas para el vídeo. El resultado es ilustrativo. Los textos están en portugués y no hay narración.'],
 original:['Download original · MP4, 83 MB','Descargar original · MP4, 83 MB'],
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
