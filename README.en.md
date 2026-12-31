<p align="center"><a href="README.md">Português</a> &nbsp; · &nbsp; <strong>English</strong> &nbsp; · &nbsp; <a href="README.es.md">Español</a></p>

<a href="https://luishmcorrea-create.github.io/spectre-sales-studio/?lang=en"><img src="docs/readme/spectre.svg" alt="Spectre Sales Studio · From a sales brief to a PDF pitch deck" width="100%"></a>

<p align="center">
  <a href="https://luishmcorrea-create.github.io/spectre-sales-studio/demo.html?lang=en"><img src="docs/readme/en-demo.svg" width="188" height="48" alt="Try the demo"></a>&nbsp;&nbsp;
  <a href="https://github.com/luishmcorrea-create/spectre-sales-studio/releases/download/v0.1.0-beta.1/spectre-sales-studio-0.1.0-beta.1-source.zip"><img src="docs/readme/en-download.svg" width="188" height="48" alt="Download ZIP · 7.6 MB"></a>&nbsp;&nbsp;
  <a href="https://luishmcorrea-create.github.io/spectre-sales-studio/?lang=en#film"><img src="docs/readme/en-video.svg" width="188" height="48" alt="Watch the video · 50 s"></a>
</p>

<p align="center"><strong>Free · Runs locally · 15 languages · MIT license</strong></p>

# From a sales brief to a PDF pitch deck

Answer eight questions, choose what your AI can read and review each page before sending it. Spectre Sales Studio exports a portrait PDF for phones and a landscape deck for meetings.

Explore samples without an account or a key. For your own proposals, bring your AI account. Your provider may charge for usage.

[★ If Spectre helped you, give it a star on GitHub.](https://github.com/luishmcorrea-create/spectre-sales-studio) &nbsp; · &nbsp; [How to contribute](#community) &nbsp; · &nbsp; [v0.1.0-beta.1](https://github.com/luishmcorrea-create/spectre-sales-studio/releases/tag/v0.1.0-beta.1)

## Install with one command

With **Node.js 24 and npm**, paste this line into a local terminal, including one used by Claude Code or Codex.

```sh
npx --yes --ignore-scripts https://github.com/luishmcorrea-create/spectre-sales-studio/releases/download/v0.1.0-beta.1/spectre.tgz
```

In Windows PowerShell use `npx.cmd` instead of `npx`. The [launcher](packaging/start.mjs) verifies the ZIP, installs dependencies and opens the app. Keep your terminal open. Repeat to relaunch. The installation lives in `.spectre-sales-studio` in your home folder. On Windows x64 without Node.js, extract the ZIP and open `Abrir Spectre.cmd`.

## See what your buyer gets

Open a complete PDF. All three businesses are fictional. The samples below are in Portuguese.

| **Linha de Barro** | **Casa de Junho** | **Chave 15** |
| :---: | :---: | :---: |
| [![Linha de Barro](docs/img/Linha-de-Barro.png)](https://luishmcorrea-create.github.io/spectre-sales-studio/Linha-de-Barro.pdf) | [![Casa de Junho](docs/img/Casa-de-Junho.png)](https://luishmcorrea-create.github.io/spectre-sales-studio/Casa-de-Junho.pdf) | [![Chave 15](docs/img/Chave-15.png)](https://luishmcorrea-create.github.io/spectre-sales-studio/Chave-15.pdf) |
| Restaurant ceramics<br>[PDF · 5 pages](https://luishmcorrea-create.github.io/spectre-sales-studio/Linha-de-Barro.pdf) | Team retreats<br>[PDF · 10 pages](https://luishmcorrea-create.github.io/spectre-sales-studio/Casa-de-Junho.pdf) | Bicycle tune-ups<br>[PDF · 8 pages](https://luishmcorrea-create.github.io/spectre-sales-studio/Chave-15.pdf) |

<a id="community"></a>

## Make your first contribution

I built Spectre because I needed a sales deck for a project of my own. This is my first open-source project. I’d love to hear which page you would change and why.

- **Sales and design** · [Try page eight](https://luishmcorrea-create.github.io/spectre-sales-studio/demo.html?lang=en). Can you tell what each guest pays?
- **Languages** · Switch Chave 15 to a language you know. Is it clear which parts cost extra?
- **Code** · [Add a revision test](tests/revisions.test.ts) that protects a price while editing a different page.

**[Suggest an improvement](https://github.com/luishmcorrea-create/spectre-sales-studio/issues/new?template=improvement.yml)** · [Report a bug](https://github.com/luishmcorrea-create/spectre-sales-studio/issues/new?template=bug.yml) · [Contribute](CONTRIBUTING.md)

Use fictional data. [Report security issues privately](SECURITY.md).

## The question a buyer needs to answer

A team wants to spend two nights at Casa de Junho, a fictional inn in Brazil. The person organising the trip needs to tell management what it will cost per guest. Compare two edits of page 8.

| Before · How do we split the rooms? | After · How much per guest? |
| --- | --- |
| ![Page 8 in Portuguese showing room assignments for three group sizes](docs/img/antes.png) | ![Page 8 in Portuguese showing the two-night total and the cost per guest](docs/img/depois.png) |
| The room plan helps the organiser assign beds. They still have to calculate the cost. | The whole house costs **R$6,600 for both nights**. With 6 guests, each pays R$1,100. With 8, each pays R$825. Only a group of 12 pays R$550 each. |

The [demo](https://luishmcorrea-create.github.io/spectre-sales-studio/demo.html?lang=en) walks through this change. If you have the full repository locally, open `docs/demo.html` in a browser. Use the app to edit and export. The screenshots and sample PDF are in Portuguese.

## Getting started

<details>
<summary><strong>Make your first PDF without AI</strong></summary>

Once you’ve [opened Spectre](docs/instalacao.md), try this offline exercise. The gallery contains three fictional proposals. Browsing them leaves your project library unchanged.

1. Select **Explore example → Casa de Junho → Create a copy**. Read the eight answers, the current offer sheet and the outdated private note.
2. Choose **Prepare analysis → View analysis → View outline**. Check the price conditions on page 8. Continue with **Approve outline → Approve design → View sample pages**.
3. In **Review**, open page 8 and select **Edit text**. The gallery copy already includes all three amounts. Try “How much per guest?” as the title and “The house costs R$ 6.600 for both nights. The cost per guest depends on group size.” as the body. Keep the Brazilian number format used on the offer sheet so the price check can match it. Choose **Save new version**. Use **Versions** to compare the two or restore the original.
4. Pick **Message** for a portrait 4:5 PDF or **Meeting** for a landscape 16:9 PDF. Under **Approve the PDF**, pick a version, check the warnings and choose **Generate proof → Open proof**.
5. Check prices, terms, contact details and links. Resolve critical issues and confirm your review before choosing **Export PDF**. Share only `07-delivery/apresentacao.pdf`. The project folder contains private working material.

[Home screen](docs/img/inicio.png) · [Gallery](docs/img/galeria.png) · [Review](docs/img/revisao.png) · [Narrow screen](docs/img/mobile.png)

</details>

<details>
<summary><strong>Work on your own proposal</strong></summary>

Choose **Create presentation** and select how to connect to AI. You can change the connection at the top of the screen. The globe offers 15 languages. The interface, questions and PDF can use different languages. Some translations are machine-assisted.

| Mode | How it works | What to check |
| --- | --- | --- |
| [Automatic](docs/img/terminal.png) | Uses a separately installed official client. Options include Codex, Claude Code, Grok Build and Antigravity CLI. | Check the sign-in method and billing. Detecting a client only confirms local prerequisites. |
| [Via chat](docs/img/chat.png) | Copy the instructions into ChatGPT, Claude, Grok or Gemini. Import the full JSON reply. No terminal or API key needed. | You decide what to paste. The service receives what you send. |
| [API key](docs/img/api.png) | Connect your own OpenAI, Anthropic, xAI or Google key. | Your chat plan may be billed separately. The final bill can differ from the local estimate. |

Terminals and APIs require an approved one-word test before you send project data. The test is optional for Codex with ChatGPT sign-in. Testing can use quota. Each project request needs its own approval. This evaluation detected Codex on Windows and simulated AI replies. Check [test coverage and potential costs](docs/compatibilidade.md).

Answer eight questions and decide which excerpts the AI may use and which may appear in the PDF. Review the proposed searches and destinations before allowing web research, or choose **Use only my materials**. Check the sources, strategy, outline and design. The analysis recommends a page count based on the offer. Edit the copy and compare versions before exporting.

</details>

<details>
<summary><strong>Run locally</strong></summary>

On Windows x64, extract the [official ZIP](https://github.com/luishmcorrea-create/spectre-sales-studio/releases/download/v0.1.0-beta.1/spectre-sales-studio-0.1.0-beta.1-source.zip) and open **Abrir Spectre.cmd**. The first launch needs internet to download dependencies. Keep Windows protections enabled. On macOS and Linux, use the source commands below. Native installers are still under evaluation.

To run from this source copy, use Node.js 24, pnpm 11 and an installed copy of Chrome or Edge. Open a terminal in the folder containing `package.json`. The first dependency installation requires internet access.

```sh
pnpm install --frozen-lockfile
pnpm build
pnpm start
```

Leave the terminal open. If your browser doesn’t open, use the address shown in the terminal. Closing a tab leaves the server running. Use **Help → Stop local server** or press **Ctrl+C** in the terminal to end the session for all tabs.

</details>

## Your data and the license

Local project files are readable on disk. See [what stays on your device and what can leave it](docs/privacidade.md#english). Use fictional data in the [offline issue report tool](docs/relato.html). The tool doesn’t submit your report. Follow the [security guide](SECURITY.md) for potential exposures.

[Contributing and starter tasks](CONTRIBUTING.md) · [License status](LICENSE.md) · [Third-party notices](THIRD_PARTY_NOTICES.md)

Created by [Luis Henrique Correa](https://github.com/luishmcorrea-create). Original code, documentation and examples are available under the [MIT license](LICENSE.md). See [how official releases are decided](GOVERNANCE.md#english).
