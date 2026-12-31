<p align="center"><a href="README.md">Português</a> &nbsp; · &nbsp; <a href="README.en.md">English</a> &nbsp; · &nbsp; <strong>Español</strong></p>

<a href="https://luishmcorrea-create.github.io/spectre-sales-studio/?lang=es"><img src="docs/readme/spectre.svg" alt="Spectre Sales Studio · Del briefing a una presentación comercial en PDF" width="100%"></a>

<p align="center">
  <a href="https://luishmcorrea-create.github.io/spectre-sales-studio/demo.html?lang=es"><img src="docs/readme/es-demo.svg" width="188" height="48" alt="Probar la demo"></a>&nbsp;&nbsp;
  <a href="https://github.com/luishmcorrea-create/spectre-sales-studio/releases/download/v0.1.0-beta.2/spectre-sales-studio-0.1.0-beta.2-source.zip"><img src="docs/readme/es-download.svg" width="188" height="48" alt="Descargar ZIP · 7,6 MB"></a>&nbsp;&nbsp;
  <a href="https://luishmcorrea-create.github.io/spectre-sales-studio/?lang=es#film"><img src="docs/readme/es-video.svg" width="188" height="48" alt="Ver el vídeo · 50 s"></a>
</p>

<p align="center"><strong>Gratis · Funciona en tu equipo · 15 idiomas · Licencia MIT</strong></p>

# Presentaciones comerciales en PDF

**A tu cliente le gusta la propuesta y reenvía el PDF a la dirección. ¿Quién va a defender la idea ahora?**

Spectre Sales Studio te ayuda a preparar la presentación pensando en quien va a tomar la decisión. A partir de ocho respuestas sobre tu negocio y de los materiales que autorices, el estudio trabaja con la IA que elijas para preparar **un análisis comercial, un guion página por página y una dirección de arte acorde con tu marca**.

Comprueba las fuentes, aprueba el hilo narrativo y edita la propuesta en la vista previa. Los documentos de trabajo se quedan en el proyecto. Para el cliente, exporta un PDF vertical para el móvil u horizontal para reuniones.

Explora los ejemplos sin cuenta ni clave. Para propuestas propias puedes usar tu cuenta de IA. El proveedor puede cobrar por el uso.

[★ Si Spectre te ha servido, dale una estrella en GitHub.](https://github.com/luishmcorrea-create/spectre-sales-studio) &nbsp; · &nbsp; [Cómo contribuir](#community) &nbsp; · &nbsp; [v0.1.0-beta.2](https://github.com/luishmcorrea-create/spectre-sales-studio/releases/tag/v0.1.0-beta.2)

## Instala con un comando

Con **Node.js 24 y npm**, pega esta línea en una terminal local, incluso si usas Claude Code o Codex.

```sh
npx --yes --ignore-scripts https://github.com/luishmcorrea-create/spectre-sales-studio/releases/download/v0.1.0-beta.2/spectre.tgz
```

En PowerShell de Windows usa `npx.cmd` en lugar de `npx`. El [iniciador](packaging/start.mjs) comprueba el ZIP, instala las dependencias y abre el navegador. Mantén la terminal abierta. Repite el comando para volver a abrirlo. La instalación se guarda en `.spectre-sales-studio` en tu carpeta de usuario. En Windows x64 sin Node.js, extrae el ZIP y abre `Abrir Spectre.cmd`.

## La última pregunta es «¿Plato o cuenco?»

La responsable de compras de una cadena de restaurantes pide a **Linha de Barro** que le presente su vajilla. El chef necesita ver si la ración cabe en el plato y cómo se ve el esmalte bajo la luz del comedor. Una foto deja ambas dudas abiertas.

Descubre cómo ese detalle del encargo influye en las cinco páginas de este [ejemplo ficticio en portugués](https://luishmcorrea-create.github.io/spectre-sales-studio/Linha-de-Barro.pdf).

| Qué prepara Spectre | Cómo cambia la propuesta |
| --- | --- |
| [Análisis comercial](src/tasks.ts) | **Jobs to Be Done** ayuda a identificar lo que necesita hacer el chef. El análisis recomienda ofrecer una muestra. La comparación de proveedores puede esperar hasta que el restaurante pruebe la pieza. |
| [Mapa de evidencias](src/evidence.ts) | La ficha del taller indica que **responde** en un máximo de dos días hábiles tras recibir todos los datos. La página 4 mantiene el plazo junto al verbo para evitar que se interprete como una fecha de entrega. |
| [Guion](src/narrative.ts) | La portada invita al chef a probar la vajilla con una receta de la casa. La última página plantea una pregunta que la compradora puede responder por WhatsApp. **¿Plato o cuenco?** |
| [Dirección de arte](src/design.ts) | El manual de marca define los tonos de papel, carbón y arcilla. Un diagrama explica la prueba en tres pasos. El chef evalúa el color del esmalte en la pieza real. |

**¿Cómo elige Spectre el método?** Las [instrucciones de investigación](src/tasks.ts) piden a la IA que compare dos estrategias, explique qué descartó y aplique un marco de ventas solo si influye en una decisión. SPIN ayuda a explicar una consecuencia comprobable. Value Selling es útil cuando hay datos para demostrar el ahorro. Puedes revisar las fuentes, las hipótesis y lo que falta por confirmar.

## Qué puedes cambiar antes de enviar la propuesta

- **Narrativa y páginas.** Revisa la función de cada página, edita el argumento y la transición, cambia el orden o elimina páginas intermedias. La extensión depende de lo que necesite entender el cliente.
- **Dirección de arte.** En **Ajustar el diseño**, escribe «Quiero más espacio, fondo claro y sin fotos» y pulsa **Probar en la vista previa**. Revisa la portada, una página de contenido y la que requiere más atención. Compara las vistas para móvil y ordenador.
- **Vista previa y versiones.** Edita el texto junto a la página sin usar IA. Elige **Cambiar solo el diseño** para probar otro estilo conservando el texto aprobado.
- **Revisión con IA.** En **Indicaciones generales**, pide a la IA que añada, divida, combine o elimine páginas. Compara las versiones. Si cambia la secuencia, aprueba o descarta la revisión completa. Si se mantiene, puedes elegir los cambios por separado.

## Una página que ayuda a decidir

Un equipo quiere pasar dos noches en Casa de Junho, un alojamiento ficticio en Brasil. Quien organiza el viaje necesita explicar a la dirección cuánto pagará cada persona. Compara dos versiones de la página 8.

| Antes · ¿Cómo repartimos las habitaciones? | Después · ¿Cuánto cuesta por persona? |
| --- | --- |
| ![Página 8 en portugués con el reparto de habitaciones para tres tamaños de grupo](docs/img/antes.png) | ![Página 8 en portugués con el precio de las dos noches y el coste por persona](docs/img/depois.png) |
| El reparto de las camas ayuda a organizar al equipo. Falta hacer las cuentas. | La casa entera cuesta **R$ 6600 por las dos noches**. Si van 6 personas, cada una paga R$ 1100. Si van 8, paga R$ 825. Solo con 12 huéspedes el precio baja a R$ 550 por persona. |

La [demostración](https://luishmcorrea-create.github.io/spectre-sales-studio/demo.html?lang=es) muestra este cambio. Si tienes el repositorio completo en tu equipo, abre `docs/demo.html` en el navegador. Para editar y exportar, usa la aplicación. Las capturas y el PDF de muestra están en portugués.

## Mira lo que recibe tu cliente

Abre un PDF completo. Los tres negocios son ficticios. Las muestras están en portugués.

| **Linha de Barro** | **Casa de Junho** | **Chave 15** |
| :---: | :---: | :---: |
| [![Linha de Barro](docs/img/Linha-de-Barro.png)](https://luishmcorrea-create.github.io/spectre-sales-studio/Linha-de-Barro.pdf) | [![Casa de Junho](docs/img/Casa-de-Junho.png)](https://luishmcorrea-create.github.io/spectre-sales-studio/Casa-de-Junho.pdf) | [![Chave 15](docs/img/Chave-15.png)](https://luishmcorrea-create.github.io/spectre-sales-studio/Chave-15.pdf) |
| Cerámica para restaurantes<br>[PDF · 5 páginas](https://luishmcorrea-create.github.io/spectre-sales-studio/Linha-de-Barro.pdf) | Alojamiento para equipos<br>[PDF · 10 páginas](https://luishmcorrea-create.github.io/spectre-sales-studio/Casa-de-Junho.pdf) | Taller de bicicletas<br>[PDF · 8 páginas](https://luishmcorrea-create.github.io/spectre-sales-studio/Chave-15.pdf) |

## Las 12 páginas que dieron origen a Spectre

Necesitaba preparar una presentación de ventas para un proyecto propio. Probé herramientas de presentaciones, se lo pedí directamente a Claude y usé GPT a través de Codex. Por mucho que explicara lo que buscaba, no conseguía la calidad que tenía en mente.

Quería que cada página tuviera una razón de ser. ¿Por qué empezar con este argumento? ¿Qué pruebas tenía para respaldar esa promesa? ¿Qué entendería mejor el cliente al ver una foto?

Tuve que explicar el negocio una y otra vez, pedir estudios, comprobar las referencias y probar distintas formas de contar la historia. Rehice el guion y la dirección de arte hasta que funcionaron juntos. **La versión final tenía 12 páginas. Lo que más tiempo me llevó fue descubrir cómo llegar a ellas.**

Al terminar, me di cuenta de que podía aprovechar lo aprendido. Los argumentos y el diseño eran propios de aquel negocio. La forma de investigar, elegir el método de venta y decidir qué debía mostrar cada página podía ayudar a otras personas.

Así nació Spectre, mi primer proyecto de código abierto. Reuní las preguntas y los criterios de creación y revisión que me habría gustado encontrar al empezar para que puedas aplicarlos a tu negocio y ahorrarte muchos intentos fallidos.

<a id="community"></a>

## Haz tu primera contribución

Si trabajas en ventas, diseño, producto o desarrollo, me encantaría saber qué página cambiarías y por qué.

- **Ventas y diseño** · [Prueba la página 8](https://luishmcorrea-create.github.io/spectre-sales-studio/demo.html?lang=es). ¿Se entiende cuánto paga cada huésped?
- **Idiomas** · Abre Chave 15 en otro idioma. ¿Queda claro qué piezas se cobran aparte?
- **Código** · [Añade una prueba de revisión](tests/revisions.test.ts) que proteja el precio al editar otra página.

**[Sugerir una mejora](https://github.com/luishmcorrea-create/spectre-sales-studio/issues/new?template=improvement.yml)** · [Informar de un problema](https://github.com/luishmcorrea-create/spectre-sales-studio/issues/new?template=bug.yml) · [Contribuir](CONTRIBUTING.md)

Usa datos ficticios. [Comunica los problemas de seguridad en privado](SECURITY.md).

## Primeros pasos

<details>
<summary><strong>Genera tu primer PDF sin IA</strong></summary>

Una vez que hayas [abierto Spectre](docs/instalacao.md), prueba este recorrido sin conexión. La galería incluye tres propuestas ficticias. Puedes hojearlas sin crear un proyecto.

1. Elige **Explorar ejemplo → Casa de Junho → Crear una copia**. Revisa las ocho respuestas, la ficha vigente y la nota antigua marcada como privada.
2. Sigue **Preparar análisis → Ver análisis → Ver guion**. Comprueba las condiciones del precio en la página 8. Continúa con **Aprobar secuencia → Aprobar diseño → Ver páginas listas**.
3. En **Revisión**, abre la página 8 y pulsa **Editar texto**. La copia de la galería ya incluye los tres importes. Prueba el título «¿Cuánto cuesta por persona?» y el texto «La casa cuesta R$ 6.600 por las dos noches. El precio por persona depende del tamaño del grupo». Conserva el formato brasileño de la ficha para que la aplicación pueda verificar el precio. Pulsa **Guardar nueva versión**. En **Versiones** puedes comparar los cambios o recuperar el texto anterior.
4. Elige **Mensaje** para un PDF vertical 4:5 o **Reunión** para uno horizontal 16:9. En **Aprobar el PDF**, selecciona la versión, revisa los avisos y pulsa **Generar prueba → Abrir prueba**.
5. Comprueba precios, condiciones, datos de contacto y enlaces. Resuelve los problemas críticos y confirma la revisión antes de pulsar **Exportar PDF**. Comparte solo `07-delivery/apresentacao.pdf`. La carpeta del proyecto contiene material privado.

[Inicio](docs/img/inicio.png) · [Galería](docs/img/galeria.png) · [Revisión](docs/img/revisao.png) · [Pantalla estrecha](docs/img/mobile.png)

</details>

<details>
<summary><strong>Crea tu propia propuesta</strong></summary>

Pulsa **Crear presentación** y elige cómo conectar la IA. Puedes cambiar la conexión en la parte superior de la pantalla. El icono del globo permite elegir entre 15 idiomas. La interfaz, las preguntas y el PDF pueden estar en idiomas distintos. Parte de la traducción se hizo con asistencia automática.

| Modo | Cómo funciona | Qué debes comprobar |
| --- | --- | --- |
| [Automático](docs/img/terminal.png) | Usa un programa oficial instalado por tu cuenta. Las opciones son Codex, Claude Code, Grok Build y Antigravity CLI. | Comprueba el tipo de acceso y la facturación. La detección del programa solo confirma los requisitos locales. |
| [Por chat](docs/img/chat.png) | Copia la instrucción en ChatGPT, Claude, Grok o Gemini e importa la respuesta completa en JSON. No necesitas terminal ni clave de API. | Tú eliges qué pegar. El servicio recibe lo que envías. |
| [Clave de API](docs/img/api.png) | Conecta tu propia clave de OpenAI, Anthropic, xAI o Google. | El uso puede facturarse aparte de la suscripción al chat. El importe final puede diferir de la estimación local. |

Antes de enviar datos del proyecto, los terminales y las API requieren una prueba autorizada con una palabra ficticia. Con acceso a Codex mediante ChatGPT, la prueba es opcional. Puede consumir cuota. Cada solicitud del proyecto requiere una confirmación aparte. En esta evaluación se detectó Codex en Windows y se simularon las respuestas de las IA. Consulta las [pruebas y los posibles costes de cada conexión](docs/compatibilidade.md).

Responde a las preguntas y elige qué fragmentos puede usar la IA y cuáles pueden aparecer en el PDF. Revisa las búsquedas y sus destinos antes de autorizar la consulta en internet o elige **Usar solo mis materiales**. Comprueba las fuentes, la estrategia, el guion y el diseño. El análisis propone una extensión según la oferta. Edita el texto y compara versiones antes de exportar.

</details>

<details>
<summary><strong>Ejecución local</strong></summary>

En Windows x64 extrae el [ZIP oficial](https://github.com/luishmcorrea-create/spectre-sales-studio/releases/download/v0.1.0-beta.2/spectre-sales-studio-0.1.0-beta.2-source.zip) y abre **Abrir Spectre.cmd**. El primer inicio requiere internet para descargar las dependencias. Mantén activas las protecciones de Windows. En macOS y Linux usa los comandos siguientes. Los instaladores nativos siguen en evaluación.

Para usar esta copia del código necesitas Node.js 24, pnpm 11 y Chrome o Edge instalado. Abre una terminal en la carpeta que contiene `package.json`. La primera instalación de dependencias requiere conexión a internet.

```sh
pnpm install --frozen-lockfile
pnpm build
pnpm start
```

Deja la terminal abierta. Si el navegador no se abre, usa la dirección que aparece en la terminal. Cerrar la pestaña deja el servidor activo. Usa **Ayuda → Detener servidor local** o pulsa **Ctrl+C** en la terminal para cerrar la sesión en todas las pestañas.

</details>

## Tus datos y la licencia

Los archivos del proyecto se pueden leer en el disco. Consulta [qué datos se quedan en tu equipo y cuáles pueden salir](docs/privacidade.md#español). Usa datos ficticios en el [generador de informes sin conexión](docs/relato.html). La herramienta no envía el informe. Si hay riesgo de exposición de datos, sigue la [guía de seguridad](SECURITY.md).

[Cómo contribuir y por dónde empezar](CONTRIBUTING.md) · [Estado de la licencia](LICENSE.md) · [Componentes y créditos de terceros](THIRD_PARTY_NOTICES.md)

Creado por [Luis Henrique Correa](https://github.com/luishmcorrea-create). El código, la documentación y los ejemplos originales se ofrecen bajo la [licencia MIT](LICENSE.md). Consulta [cómo se decide qué se publica](GOVERNANCE.md#español).
