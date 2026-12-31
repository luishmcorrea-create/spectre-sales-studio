![Spectre Sales Studio](docs/img/capa.png)

# Spectre Sales Studio

[Português](README.md) · **English** · [Español](README.es.md)

Build a sales presentation your buyer can forward and explain. Spectre starts with eight questions, shows the evidence behind each point and helps you review the proposal before you export a PDF.

This free, community project runs on your computer. You can try it without an account, an API key or AI. External services may charge for usage.

**[Try the demo](https://luishmcorrea-create.github.io/spectre-sales-studio/demo.html)** · **[Download for Windows x64](https://github.com/luishmcorrea-create/spectre-sales-studio/releases/download/v0.1.0-beta.1/spectre-sales-studio-0.1.0-beta.1-source.zip)** · [Watch the video](https://luishmcorrea-create.github.io/spectre-sales-studio/) · [PDF](docs/Casa-de-Junho.pdf) · [GitHub Releases](https://github.com/luishmcorrea-create/spectre-sales-studio/releases/tag/v0.1.0-beta.1)

## Install with one command

With **Node.js 24 and npm**, paste this line into a local terminal, including one used by Claude Code or Codex.

```sh
npx --yes --ignore-scripts https://github.com/luishmcorrea-create/spectre-sales-studio/releases/download/v0.1.0-beta.1/spectre.tgz
```

In Windows PowerShell use `npx.cmd` instead of `npx`. The [launcher](packaging/start.mjs) verifies the ZIP, installs dependencies and opens the app. Keep your terminal open. Repeat to relaunch. The installation lives in `.spectre-sales-studio` in your home folder. On Windows x64 without Node.js, extract the ZIP and open `Abrir Spectre.cmd`.

## The question a buyer needs to answer

A team wants to spend two nights at Casa de Junho, a fictional inn in Brazil. The person organising the trip needs to tell management what it will cost per guest. Compare two edits of page 8.

| Before · How do we split the rooms? | After · How much per guest? |
| --- | --- |
| ![Page 8 in Portuguese showing room assignments for three group sizes](docs/img/antes.png) | ![Page 8 in Portuguese showing the two-night total and the cost per guest](docs/img/depois.png) |
| The room plan helps the organiser assign beds. They still have to calculate the cost. | The whole house costs **R$6,600 for both nights**. With 6 guests, each pays R$1,100. With 8, each pays R$825. Only a group of 12 pays R$550 each. |

The [demo](https://luishmcorrea-create.github.io/spectre-sales-studio/demo.html) walks through this change. If you have the full repository locally, open `docs/demo.html` in a browser. Use the app to edit and export. The screenshots and sample PDF are in Portuguese.

## Make your first PDF without AI

Once you’ve [opened Spectre](docs/instalacao.md), try this offline exercise. The gallery contains three fictional proposals. Browsing them leaves your project library unchanged.

[Linha de Barro · 5 pages](docs/Linha-de-Barro.pdf) · [Casa de Junho · 10 pages](docs/Casa-de-Junho.pdf) · [Chave 15 · 8 pages](docs/Chave-15.pdf)

1. Select **Explore example → Casa de Junho → Create a copy**. Read the eight answers, the current offer sheet and the outdated private note.
2. Choose **Prepare analysis → View analysis → View outline**. Check the price conditions on page 8. Continue with **Approve outline → Approve design → View sample pages**.
3. In **Review**, open page 8 and select **Edit text**. The gallery copy already includes all three amounts. Try “How much per guest?” as the title and “The house costs R$ 6.600 for both nights. The cost per guest depends on group size.” as the body. Keep the Brazilian number format used on the offer sheet so the price check can match it. Choose **Save new version**. Use **Versions** to compare the two or restore the original.
4. Pick **Message** for a portrait 4:5 PDF or **Meeting** for a landscape 16:9 PDF. Under **Approve the PDF**, pick a version, check the warnings and choose **Generate proof → Open proof**.
5. Check prices, terms, contact details and links. Resolve critical issues and confirm your review before choosing **Export PDF**. Share only `07-delivery/apresentacao.pdf`. The project folder contains private working material.

[Home screen](docs/img/inicio.png) · [Gallery](docs/img/galeria.png) · [Review](docs/img/revisao.png) · [Narrow screen](docs/img/mobile.png)

## Work on your own proposal

Choose **Create presentation** and select how to connect to AI. You can change the connection at the top of the screen. The globe offers 15 languages. The interface, questions and PDF can use different languages. Some translations are machine-assisted.

| Mode | How it works | What to check |
| --- | --- | --- |
| [Automatic](docs/img/terminal.png) | Uses a separately installed official client. Options include Codex, Claude Code, Grok Build and Antigravity CLI. | Check the sign-in method and billing. Detecting a client only confirms local prerequisites. |
| [Via chat](docs/img/chat.png) | Copy the instructions into ChatGPT, Claude, Grok or Gemini. Import the full JSON reply. No terminal or API key needed. | You decide what to paste. The service receives what you send. |
| [API key](docs/img/api.png) | Connect your own OpenAI, Anthropic, xAI or Google key. | Your chat plan may be billed separately. The final bill can differ from the local estimate. |

Terminals and APIs require an approved one-word test before you send project data. The test is optional for Codex with ChatGPT sign-in. Testing can use quota. Each project request needs its own approval. This evaluation detected Codex on Windows and simulated AI replies. Check [test coverage and potential costs](docs/compatibilidade.md).

Answer eight questions and decide which excerpts the AI may use and which may appear in the PDF. Review the proposed searches and destinations before allowing web research, or choose **Use only my materials**. Check the sources, strategy, outline and design. The analysis recommends a page count based on the offer. Edit the copy and compare versions before exporting.

## Run locally

On Windows x64, extract the [official ZIP](https://github.com/luishmcorrea-create/spectre-sales-studio/releases/download/v0.1.0-beta.1/spectre-sales-studio-0.1.0-beta.1-source.zip) and open **Abrir Spectre.cmd**. The first launch needs internet to download dependencies. Keep Windows protections enabled. On macOS and Linux, use the source commands below. Native installers are still under evaluation.

To run from this source copy, use Node.js 24, pnpm 11 and an installed copy of Chrome or Edge. Open a terminal in the folder containing `package.json`. The first dependency installation requires internet access.

```sh
pnpm install --frozen-lockfile
pnpm build
pnpm start
```

Leave the terminal open. If your browser doesn’t open, use the address shown in the terminal. Closing a tab leaves the server running. Use **Help → Stop local server** or press **Ctrl+C** in the terminal to end the session for all tabs.

## Privacy and contributions

Local project files are readable on disk. See [what stays on your device and what can leave it](docs/privacidade.md#english). Use fictional data in the [offline issue report tool](docs/relato.html). The tool doesn’t submit your report. Follow the [security guide](SECURITY.md) for potential exposures.

[Contributing and starter tasks](CONTRIBUTING.md) · [License status](LICENSE.md) · [Third-party notices](THIRD_PARTY_NOTICES.md)

Created by [Luis Henrique Correa](https://github.com/luishmcorrea-create). Original code, documentation and examples are available under the [MIT license](LICENSE.md). See [how official releases are decided](GOVERNANCE.md#english).
