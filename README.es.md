![Spectre Sales Studio](docs/img/capa.png)

# Spectre Sales Studio

[Português](README.md) · [English](README.en.md) · **Español**

Prepara una presentación comercial que tu cliente pueda reenviar y explicar. Spectre parte de ocho preguntas, muestra en qué se basa cada argumento y te ayuda a revisar la propuesta antes de exportarla a PDF.

Es un proyecto comunitario y gratuito que funciona en tu equipo. Puedes probarlo sin cuenta, sin clave y sin usar IA. Los servicios externos pueden cobrar por el uso.

**[Probar la demo](https://luishmcorrea-create.github.io/spectre-sales-studio/demo.html)** · **[Descargar para Windows x64](https://github.com/luishmcorrea-create/spectre-sales-studio/releases/download/v0.1.0-beta.1/spectre-sales-studio-0.1.0-beta.1-source.zip)** · [Ver el vídeo](https://luishmcorrea-create.github.io/spectre-sales-studio/) · [PDF](docs/Casa-de-Junho.pdf) · [GitHub Releases](https://github.com/luishmcorrea-create/spectre-sales-studio/releases/tag/v0.1.0-beta.1)

## Instala con un comando

Con **Node.js 24 y npm**, pega esta línea en una terminal local, incluso si usas Claude Code o Codex.

```sh
npx --yes --ignore-scripts https://github.com/luishmcorrea-create/spectre-sales-studio/releases/download/v0.1.0-beta.1/spectre.tgz
```

En PowerShell de Windows usa `npx.cmd` en lugar de `npx`. El [iniciador](packaging/start.mjs) comprueba el ZIP, instala las dependencias y abre el navegador. Mantén la terminal abierta. Repite el comando para volver a abrirlo. La instalación se guarda en `.spectre-sales-studio` en tu carpeta de usuario. En Windows x64 sin Node.js, extrae el ZIP y abre `Abrir Spectre.cmd`.

## Una página que ayuda a decidir

Un equipo quiere pasar dos noches en Casa de Junho, un alojamiento ficticio en Brasil. Quien organiza el viaje necesita explicar a la dirección cuánto pagará cada persona. Compara dos versiones de la página 8.

| Antes · ¿Cómo repartimos las habitaciones? | Después · ¿Cuánto cuesta por persona? |
| --- | --- |
| ![Página 8 en portugués con el reparto de habitaciones para tres tamaños de grupo](docs/img/antes.png) | ![Página 8 en portugués con el precio de las dos noches y el coste por persona](docs/img/depois.png) |
| El reparto de las camas ayuda a organizar al equipo. Falta hacer las cuentas. | La casa entera cuesta **R$ 6600 por las dos noches**. Si van 6 personas, cada una paga R$ 1100. Si van 8, paga R$ 825. Solo con 12 huéspedes el precio baja a R$ 550 por persona. |

La [demostración](https://luishmcorrea-create.github.io/spectre-sales-studio/demo.html) muestra este cambio. Si tienes el repositorio completo en tu equipo, abre `docs/demo.html` en el navegador. Para editar y exportar, usa la aplicación. Las capturas y el PDF de muestra están en portugués.

## Genera tu primer PDF sin IA

Una vez que hayas [abierto Spectre](docs/instalacao.md), prueba este recorrido sin conexión. La galería incluye tres propuestas ficticias. Puedes hojearlas sin crear un proyecto.

[Linha de Barro · 5 páginas](docs/Linha-de-Barro.pdf) · [Casa de Junho · 10 páginas](docs/Casa-de-Junho.pdf) · [Chave 15 · 8 páginas](docs/Chave-15.pdf)

1. Elige **Explorar ejemplo → Casa de Junho → Crear una copia**. Revisa las ocho respuestas, la ficha vigente y la nota antigua marcada como privada.
2. Sigue **Preparar análisis → Ver análisis → Ver guion**. Comprueba las condiciones del precio en la página 8. Continúa con **Aprobar secuencia → Aprobar diseño → Ver páginas listas**.
3. En **Revisión**, abre la página 8 y pulsa **Editar texto**. La copia de la galería ya incluye los tres importes. Prueba el título «¿Cuánto cuesta por persona?» y el texto «La casa cuesta R$ 6.600 por las dos noches. El precio por persona depende del tamaño del grupo». Conserva el formato brasileño de la ficha para que la aplicación pueda verificar el precio. Pulsa **Guardar nueva versión**. En **Versiones** puedes comparar los cambios o recuperar el texto anterior.
4. Elige **Mensaje** para un PDF vertical 4:5 o **Reunión** para uno horizontal 16:9. En **Aprobar el PDF**, selecciona la versión, revisa los avisos y pulsa **Generar prueba → Abrir prueba**.
5. Comprueba precios, condiciones, datos de contacto y enlaces. Resuelve los problemas críticos y confirma la revisión antes de pulsar **Exportar PDF**. Comparte solo `07-delivery/apresentacao.pdf`. La carpeta del proyecto contiene material privado.

[Inicio](docs/img/inicio.png) · [Galería](docs/img/galeria.png) · [Revisión](docs/img/revisao.png) · [Pantalla estrecha](docs/img/mobile.png)

## Crea tu propia propuesta

Pulsa **Crear presentación** y elige cómo conectar la IA. Puedes cambiar la conexión en la parte superior de la pantalla. El icono del globo permite elegir entre 15 idiomas. La interfaz, las preguntas y el PDF pueden estar en idiomas distintos. Parte de la traducción se hizo con asistencia automática.

| Modo | Cómo funciona | Qué debes comprobar |
| --- | --- | --- |
| [Automático](docs/img/terminal.png) | Usa un programa oficial instalado por tu cuenta. Las opciones son Codex, Claude Code, Grok Build y Antigravity CLI. | Comprueba el tipo de acceso y la facturación. La detección del programa solo confirma los requisitos locales. |
| [Por chat](docs/img/chat.png) | Copia la instrucción en ChatGPT, Claude, Grok o Gemini e importa la respuesta completa en JSON. No necesitas terminal ni clave de API. | Tú eliges qué pegar. El servicio recibe lo que envías. |
| [Clave de API](docs/img/api.png) | Conecta tu propia clave de OpenAI, Anthropic, xAI o Google. | El uso puede facturarse aparte de la suscripción al chat. El importe final puede diferir de la estimación local. |

Antes de enviar datos del proyecto, los terminales y las API requieren una prueba autorizada con una palabra ficticia. Con acceso a Codex mediante ChatGPT, la prueba es opcional. Puede consumir cuota. Cada solicitud del proyecto requiere una confirmación aparte. En esta evaluación se detectó Codex en Windows y se simularon las respuestas de las IA. Consulta las [pruebas y los posibles costes de cada conexión](docs/compatibilidade.md).

Responde a las preguntas y elige qué fragmentos puede usar la IA y cuáles pueden aparecer en el PDF. Revisa las búsquedas y sus destinos antes de autorizar la consulta en internet o elige **Usar solo mis materiales**. Comprueba las fuentes, la estrategia, el guion y el diseño. El análisis propone una extensión según la oferta. Edita el texto y compara versiones antes de exportar.

## Ejecución local

En Windows x64 extrae el [ZIP oficial](https://github.com/luishmcorrea-create/spectre-sales-studio/releases/download/v0.1.0-beta.1/spectre-sales-studio-0.1.0-beta.1-source.zip) y abre **Abrir Spectre.cmd**. El primer inicio requiere internet para descargar las dependencias. Mantén activas las protecciones de Windows. En macOS y Linux usa los comandos siguientes. Los instaladores nativos siguen en evaluación.

Para usar esta copia del código necesitas Node.js 24, pnpm 11 y Chrome o Edge instalado. Abre una terminal en la carpeta que contiene `package.json`. La primera instalación de dependencias requiere conexión a internet.

```sh
pnpm install --frozen-lockfile
pnpm build
pnpm start
```

Deja la terminal abierta. Si el navegador no se abre, usa la dirección que aparece en la terminal. Cerrar la pestaña deja el servidor activo. Usa **Ayuda → Detener servidor local** o pulsa **Ctrl+C** en la terminal para cerrar la sesión en todas las pestañas.

## Privacidad y colaboración

Los archivos del proyecto se pueden leer en el disco. Consulta [qué datos se quedan en tu equipo y cuáles pueden salir](docs/privacidade.md#español). Usa datos ficticios en el [generador de informes sin conexión](docs/relato.html). La herramienta no envía el informe. Si hay riesgo de exposición de datos, sigue la [guía de seguridad](SECURITY.md).

[Cómo contribuir y por dónde empezar](CONTRIBUTING.md) · [Estado de la licencia](LICENSE.md) · [Componentes y créditos de terceros](THIRD_PARTY_NOTICES.md)

Creado por [Luis Henrique Correa](https://github.com/luishmcorrea-create). El código, la documentación y los ejemplos originales se ofrecen bajo la [licencia MIT](LICENSE.md). Consulta [cómo se decide qué se publica](GOVERNANCE.md#español).
