const one=s=>document.querySelector(s)
const all=s=>document.querySelectorAll(s)
const text={
 en:{
  examples:'Examples',open:'Get started',case:'Fictional example',h1:'The house costs R$ 6,600.',h2:'What does each guest pay?',lead:'The headcount is still open. Compare two versions of the page the team will share.',before:'Before',after:'After',caption:'Page 8 of 10 · PDF in Portuguese',expand:'Enlarge',brief:'Request',source:'Evidence',decision:'Decision',guests:'Guests',person:'each · two nights',pdf:'See the full PDF',try:'Make my own version',local:'Offline demo with saved examples. No uploads or AI calls.',gallery:'These PDFs are in Portuguese. All three examples are available in 15 languages in the studio.',barro:'Ceramics · 5 pages',casa:'Accommodation · 10 pages',chave:'Residential buildings · 8 pages',report:'Report a problem',step1:'Open the local app and choose Explore example, then Casa de Junho. Browsing an example does not create a project.',step2:'Create a copy. Open the ready-made study, approve the outline and art direction, then edit the text on page 8 during review.',step3:'Check the total and how many people share the cost. Open a PDF proof before you confirm export. Share only the approved PDF with the buyer.',step4:'The example is free and works offline. When you create your own project, a terminal, chat or API may consume credits. Every automatic submission needs your approval.',install:'Local installation guide'
 },
 es:{
  examples:'Ejemplos',open:'Cómo empezar',case:'Caso ficticio',h1:'La casa cuesta R$ 6.600.',h2:'¿Cuánto paga cada uno?',lead:'El equipo aún no sabe cuántas personas viajarán. Compara dos versiones de la página que circulará en el grupo.',before:'Antes',after:'Después',caption:'Página 8 de 10 · PDF en portugués',expand:'Ampliar',brief:'Pedido',source:'Fuente',decision:'Decisión',guests:'Huéspedes',person:'por persona · dos noches',pdf:'Ver el PDF completo',try:'Crear mi versión',local:'Demostración sin conexión con contenido guardado. No envía datos ni usa IA.',gallery:'Abre los PDF en portugués. En el estudio, los tres ejemplos están disponibles en 15 idiomas.',barro:'Cerámica · 5 páginas',casa:'Alojamiento · 10 páginas',chave:'Condominios · 8 páginas',report:'Informar de un problema',step1:'Con el estudio abierto en tu equipo, selecciona Explorar ejemplo y elige Casa de Junho. Puedes hojear las páginas sin crear un proyecto.',step2:'Crea una copia. Avanza por el estudio preparado, aprueba el guion y la dirección de arte. En la revisión, selecciona la página 8 y edita el texto.',step3:'Comprueba el precio total y el número de personas. Abre una prueba del PDF antes de confirmar la exportación. Comparte solo el PDF aprobado.',step4:'El ejemplo es gratuito y funciona sin conexión. En los proyectos propios, el terminal, el chat o la API pueden consumir créditos de tu cuenta. Cada envío automático necesita autorización.',install:'Guía de instalación local'
 },
 pt:Object.fromEntries([...all('[data-l]')].map(el=>[el.dataset.l,el.textContent]))
}
const steps={
 pt:['“Somos até 12, mas ainda não sei quem topa dividir quarto.” O rascunho mostra como distribuir as seis suítes. Falta saber o que muda no orçamento.','A ficha da pousada confirma R$ 6.600 pela casa toda, de segunda a quarta. A diária individual não está à venda. A conta de R$ 550 só vale para 12 pessoas.','A versão final mantém a divisão dos quartos e mostra a conta por pessoa. O total da estadia continua igual.'],
 en:['“There may be 12 of us, but I’m not sure who will share a room.” The draft explains how six suites can fit the group. What about the budget?','The property sheet quotes R$ 6,600 for the whole house from Monday to Wednesday. R$ 550 per person applies only to a group of 12.','The final page keeps the room arrangements and adds the cost per person. The total price remains the same.'],
 es:['“Somos hasta 12, pero aún no sé quién puede compartir habitación”. El borrador explica cómo repartir las seis suites. Falta el presupuesto.','La ficha confirma R$ 6.600 por la casa completa de lunes a miércoles. R$ 550 por persona solo se aplica a un grupo de 12.','La página final conserva el reparto de las habitaciones y añade el precio por persona. El coste total no cambia.']
}
const descriptions={
 pt:['Distribuição de seis suítes para 6, 8 ou 12 hóspedes.','Duas noites por R$ 6.600. Cada pessoa paga R$ 1.100 com 6 hóspedes, R$ 825 com 8 ou R$ 550 com 12.'],
 en:['Six suites for 6, 8 or 12 guests.','Two nights for R$ 6,600 total. Guests pay R$ 1,100 each for 6 people, R$ 825 for 8 and R$ 550 for 12.'],
 es:['Seis suites para 6, 8 o 12 huéspedes.','Dos noches por R$ 6.600. Cada persona paga R$ 1.100 si son 6, R$ 825 si son 8 o R$ 550 si son 12.']
}
const preferred=(new URLSearchParams(location.search).get('lang')||navigator.language||'pt').slice(0,2)
let lang=['es','en'].includes(preferred)?preferred:'pt',stage=2,n=8
function choose(attr,value){for(const el of all('[data-'+attr+']'))el.setAttribute('aria-pressed',String(el.dataset[attr]===String(value)))}
function paint(){
 document.documentElement.lang=lang==='pt'?'pt-BR':lang
 one('#lang').value=lang
 for(const el of all('[data-l]'))el.textContent=text[lang][el.dataset.l]
 const view=stage<2?'antes':'depois'
 choose('view',view)
 choose('n',n)
 choose('step',stage)
 one('#detail').textContent=steps[lang][stage]
 const page=one('#page')
 page.src='img/'+view+'.png'
 page.alt=descriptions[lang][Number(stage===2)]
 one('#zoom').setAttribute('aria-label',text[lang].expand+' · '+page.alt)
 one('#price').textContent='R$ '+(6600/n).toLocaleString(lang==='en'?'en-US':'pt-BR')
}
for(const b of all('[data-view]'))b.onclick=()=>{stage=b.dataset.view==='antes'?0:2;paint()}
for(const b of all('[data-step]'))b.onclick=()=>{stage=Number(b.dataset.step);paint()}
for(const b of all('[data-n]'))b.onclick=()=>{stage=2;n=Number(b.dataset.n);paint()}
for(const b of all('.guide'))b.onclick=()=>one('#guide').showModal()
one('#zoom').onclick=one('#enlarge').onclick=()=>{
 const img=one('#photo img')
 img.alt=one('#page').alt
 img.src=one('#page').src
 one('#photo').showModal()
}
for(const d of all('dialog')){
 d.querySelector('.x').onclick=()=>d.close()
 d.addEventListener('click',e=>{
   const r=d.getBoundingClientRect()
   if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)d.close()
 })
}
one('#lang').onchange=e=>{lang=e.target.value;paint()}
paint()


if(location.protocol==='https:')one('[data-l=install]').href='https://github.com/luishmcorrea-create/spectre-sales-studio/blob/main/docs/instalacao.md'
