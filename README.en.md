<p align="center"><a href="README.md">Português</a> &nbsp; · &nbsp; <strong>English</strong> &nbsp; · &nbsp; <a href="README.es.md">Español</a></p>

<a href="https://luishmcorrea-create.github.io/spectre-sales-studio/?lang=en"><img src="docs/readme/spectre.svg" alt="Spectre Sales Studio · From a sales brief to a PDF pitch deck" width="100%"></a>

<p align="center">
  <a href="https://luishmcorrea-create.github.io/spectre-sales-studio/demo.html?lang=en"><img src="docs/readme/en-demo.svg" width="188" height="48" alt="Try the demo"></a>&nbsp;&nbsp;
  <a href="https://github.com/luishmcorrea-create/spectre-sales-studio/releases/download/v0.1.0-beta.2/spectre-sales-studio-0.1.0-beta.2-source.zip"><img src="docs/readme/en-download.svg" width="188" height="48" alt="Download ZIP · 7.6 MB"></a>&nbsp;&nbsp;
  <a href="https://luishmcorrea-create.github.io/spectre-sales-studio/?lang=en#film"><img src="docs/readme/en-video.svg" width="188" height="48" alt="Watch the video · 50 s"></a>
</p>

<p align="center"><strong>Free · Runs locally · 15 languages · MIT license</strong></p>

# Sales presentations in PDF

**Your client likes the proposal and forwards it to management. Who makes the case now?**

Spectre Sales Studio helps you build a presentation for the person making the decision. Using eight answers about your business and the materials you approve, Spectre works with your chosen AI to prepare **a sales analysis, a page-by-page outline and art direction tailored to your brand**.

Check the sources, approve the story and edit the proposal in the preview. The working documents stay in your project. Export a portrait PDF for phones or a landscape version for meetings.

Explore samples without an account or a key. For your own proposals, bring your AI account. Your provider may charge for usage.

[★ If Spectre helped you, give it a star on GitHub.](https://github.com/luishmcorrea-create/spectre-sales-studio) &nbsp; · &nbsp; [How to contribute](#community) &nbsp; · &nbsp; [v0.1.0-beta.2](https://github.com/luishmcorrea-create/spectre-sales-studio/releases/tag/v0.1.0-beta.2)

## Install with one command

With **Node.js 24 and npm**, paste this line into a local terminal, including one used by Claude Code or Codex.

```sh
npx --yes --ignore-scripts https://github.com/luishmcorrea-create/spectre-sales-studio/releases/download/v0.1.0-beta.2/spectre.tgz
```

In Windows PowerShell use `npx.cmd` instead of `npx`. The [launcher](packaging/start.mjs) verifies the ZIP, installs dependencies and opens the app. Keep your terminal open. Repeat to relaunch. The installation lives in `.spectre-sales-studio` in your home folder. On Windows x64 without Node.js, extract the ZIP and open `Abrir Spectre.cmd`.

## Why does the last page ask “Plate or bowl?”

A restaurant buyer asks **Linha de Barro**, a pottery studio, to present its tableware. The chef needs to see how a serving fits on the plate and how the glaze looks under the dining room lights. A photo leaves both questions open.

See how that detail from the brief shapes the five pages of this [fictional example in Portuguese](https://luishmcorrea-create.github.io/spectre-sales-studio/Linha-de-Barro.pdf).

| What Spectre prepares | How it shapes the proposal |
| --- | --- |
| [Sales analysis](src/tasks.ts) | **Jobs to Be Done** helps identify what the chef needs to do. The analysis recommends offering a sample. Comparing suppliers can wait until the team has tried the piece. |
| [Evidence map](src/evidence.ts) | The studio’s terms say it will **reply** within two business days of receiving all the details. Page 4 keeps the deadline next to that verb and makes it clear that delivery is arranged separately. |
| [Outline](src/narrative.ts) | The cover invites the chef to try the restaurant’s own recipe on a sample. The last page asks a question the buyer can answer on WhatsApp. **Plate or bowl?** |
| [Art direction](src/design.ts) | The brand guide calls for paper, charcoal and clay tones. A diagram explains the trial in three steps. The chef judges the glaze colour on the actual sample. |

**How does Spectre choose a sales framework?** The [research instructions](src/tasks.ts) ask the AI to compare two strategies, explain what it ruled out and use a framework only when it changes a decision. SPIN helps explain a consequence the evidence supports. Value Selling is useful when you have the numbers to demonstrate savings. You can check the sources, assumptions and open questions.

## What you can change before sending

- **Story and pages.** Review the purpose of each page, edit the argument and transition, rearrange or remove interior pages. The length depends on what the buyer needs to understand.
- **Art direction.** Under **Fine-tune the design**, type “I’d like more space, a light background and no photos” and choose **Try in preview**. Check the cover, a content page and the page that needs the closest attention in phone and desktop views.
- **Preview and versions.** Edit text alongside the page without using AI. Choose **Change design only** to try a new look while keeping the approved copy.
- **Review with AI.** Use **Overall feedback** to ask the AI to add, split, combine or remove pages. Compare versions. If the sequence changes, accept or reject the whole revision. If it stays the same, choose individual edits.

## The question a buyer needs to answer

A team wants to spend two nights at Casa de Junho, a fictional inn in Brazil. The person organising the trip needs to tell management what it will cost per guest. Compare two edits of page 8.

| Before · How do we split the rooms? | After · How much per guest? |
| --- | --- |
| ![Page 8 in Portuguese showing room assignments for three group sizes](docs/img/antes.png) | ![Page 8 in Portuguese showing the two-night total and the cost per guest](docs/img/depois.png) |
| The room plan helps the organiser assign beds. They still have to calculate the cost. | The whole house costs **R$6,600 for both nights**. With 6 guests, each pays R$1,100. With 8, each pays R$825. Only a group of 12 pays R$550 each. |

The [demo](https://luishmcorrea-create.github.io/spectre-sales-studio/demo.html?lang=en) walks through this change. If you have the full repository locally, open `docs/demo.html` in a browser. Use the app to edit and export. The screenshots and sample PDF are in Portuguese.

## See what your buyer gets

Open a complete PDF. All three businesses are fictional. The samples below are in Portuguese.

| **Linha de Barro** | **Casa de Junho** | **Chave 15** |
| :---: | :---: | :---: |
| [![Linha de Barro](docs/img/Linha-de-Barro.png)](https://luishmcorrea-create.github.io/spectre-sales-studio/Linha-de-Barro.pdf) | [![Casa de Junho](docs/img/Casa-de-Junho.png)](https://luishmcorrea-create.github.io/spectre-sales-studio/Casa-de-Junho.pdf) | [![Chave 15](docs/img/Chave-15.png)](https://luishmcorrea-create.github.io/spectre-sales-studio/Chave-15.pdf) |
| Restaurant ceramics<br>[PDF · 5 pages](https://luishmcorrea-create.github.io/spectre-sales-studio/Linha-de-Barro.pdf) | Team retreats<br>[PDF · 10 pages](https://luishmcorrea-create.github.io/spectre-sales-studio/Casa-de-Junho.pdf) | Bicycle tune-ups<br>[PDF · 8 pages](https://luishmcorrea-create.github.io/spectre-sales-studio/Chave-15.pdf) |

## The 12 pages that led me to build Spectre

I needed a sales deck for a project of my own. I tried presentation tools, asked Claude directly and used GPT through Codex. Even after explaining what I wanted, I couldn’t get the quality I was looking for.

I wanted every page to earn its place. Why open with this argument? What evidence did I have for that promise? What would a photo help the buyer understand?

I had to explain the business over and over, ask for research, check references and try different ways to tell the story. I kept revising the outline and the art direction until they worked together. **The final deck was 12 pages long. Figuring out how to get there took most of my time.**

When I finished, I realised I could reuse what I’d learned. The arguments and the design belonged to that business. The way I researched the sale, chose a framework and decided what each page should show could help other people too.

That’s how Spectre became my first open-source project. I built in the questions and the steps for creating and reviewing a deck that I wish I’d had at the start. You can bring your own business to the process and skip much of the trial and error.

<a id="community"></a>

## Make your first contribution

If you work in sales, design, product or development, I’d love to hear which page you’d change and why.

- **Sales and design** · [Try page eight](https://luishmcorrea-create.github.io/spectre-sales-studio/demo.html?lang=en). Can you tell what each guest pays?
- **Languages** · Switch Chave 15 to a language you know. Is it clear which parts cost extra?
- **Code** · [Add a revision test](tests/revisions.test.ts) that protects a price while editing a different page.

**[Suggest an improvement](https://github.com/luishmcorrea-create/spectre-sales-studio/issues/new?template=improvement.yml)** · [Report a bug](https://github.com/luishmcorrea-create/spectre-sales-studio/issues/new?template=bug.yml) · [Contribute](CONTRIBUTING.md)

Use fictional data. [Report security issues privately](SECURITY.md).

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

On Windows x64, extract the [official ZIP](https://github.com/luishmcorrea-create/spectre-sales-studio/releases/download/v0.1.0-beta.2/spectre-sales-studio-0.1.0-beta.2-source.zip) and open **Abrir Spectre.cmd**. The first launch needs internet to download dependencies. Keep Windows protections enabled. On macOS and Linux, use the source commands below. Native installers are still under evaluation.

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
