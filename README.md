# Proofline

**Drug-target diligence in a minute — every claim with checked proof.**

Type a gene symbol or protein name such as `KRAS` (and optionally a disease). An **NVIDIA Nemotron** agent on **Nebius Token Factory** plans its own research over four public databases — UniProt, Open Targets, PubMed and ClinicalTrials.gov — then writes a dossier. Every claim carries a source link and a verbatim quote, and Proofline **checks each quote against the fetched source text**: ✓ verified or ⚠ unverified, with an "N of M claims verified" count.

> A research aid, not medical advice. Public data only; do not enter patient data. AI output can be wrong: check the quotes.

Proofline is an **AutoByteus application**: you install it into your own AutoByteus node, enter your Token Factory key once on its setup page, and the key stays in your node's vault. It also runs standalone from this repository.

## Install

Proofline 0.3.0 needs AutoByteus v1.5.16-beta.9 or later with frontend contract 7.
If you installed Proofline from the listing, choose **Update 0.3.0** in **Applications** when offered.
Do not remove it first: updating keeps your model choice and saved keys. A separate file install is not a listing update.

1. Download `proofline-<version>.tar.gz` and `proofline-<version>.tar.gz.sha256` from the [releases](https://github.com/AutoByteus/autobyteus-proofline/releases) of this repository, and check the file: `sha256sum -c proofline-<version>.tar.gz.sha256`.
2. In AutoByteus open **Applications → Install from file or folder → From a file** and choose the `.tar.gz`. AutoByteus warns that it has not checked where the file came from, then runs its package checks.
3. Open **Proofline** in the Applications list. If Proofline is in the signed applications list, it installs from there too.

## Set it up

Open Proofline's setup page (its settings in the Applications list):

| Setting | What |
| --- | --- |
| **Nebius Token Factory API key** (required) | Create one at [tokenfactory.nebius.com](https://tokenfactory.nebius.com). It is kept in your node's vault and used only to call the model. Without it a live run says so; the saved examples and the evaluation view still work. |
| **Model** | A Token Factory model id. Default `nvidia/nemotron-3-super-120b-a12b`. |
| **NCBI API key** (optional) | Lets full-text reading fetch 10 papers per second instead of 3. |

Proofline has no other secret and no account of its own. It reads UniProt, Open Targets, PubMed, ClinicalTrials.gov, PubMed Central and Europe PMC (public data) and calls Token Factory with your key.

## Use it

Enter a target (and a disease) and choose **Build dossier**: the page shows the research steps live, then six sections of claims, each with its quote, source and ✓/!. A source's title is its link; inside AutoByteus it opens in your browser after AutoByteus asks. **Ask about this dossier** answers a question from the dossier's own sources and the open-access full text of up to 6 of its PubMed papers (NCBI PubMed Central first, Europe PMC as a fallback); every claim in an answer is checked the same way, and "Not in the retrieved sources." is the answer when they do not hold it. The four saved example dossiers open without a model call.

## Run it standalone

Requires Node ≥ 22 and an AutoByteus installation (an extracted Linux AppImage, or the desktop app) for the engine.

```
npm ci --include=dev                      # --include=dev matters where NODE_ENV=production
npm run build                             # autobyteus-app pack → dist/importable-package
AUTOBYTEUS_INSTALLATION=<path> npm start  # prints the page's URL
```

`npm run dev` rebuilds when a file under `src/frontend` or `src/backend`, `application.json` or the config changes. It does not watch `src/page` or `src/shared`, which the page and the backend import: after editing them, save any file under `src/frontend` (for example `touch src/frontend/app.js`) and it rebuilds everything. A standalone host has no setup page yet: its configuration is saved with the devkit's configuration command once it is released (autobyteus-39). Until then a standalone run answers that no key is set, and the saved examples and the evaluation view work.

## Measured, not claimed

`node eval/pubmedqa.js` runs 100 expert-labeled PubMedQA-L questions through six open models on Token Factory (seven settings: Nemotron 3 Super at two reasoning settings) and a closed baseline (Claude Opus 5.5) with an identical prompt, and writes accuracy with 95% intervals, the share of verified quotes, cost per 1,000 answers, latency and failures to `eval/results/` and to the page's evaluation view. The raw per-question answers are in `eval/results/raw-*.json`. `node eval/dossiers.js` runs the real agent on 12 targets and reports how many claim quotes are found in their sources. The harness reads its keys from the environment or `.env` (see `.env.example`); the application does not. It needs `npm install --prefix eval` for the Anthropic SDK, an eval-only dependency, and a baseline key file at `BASELINE_ENV_FILE`; without it the baseline is skipped.

## Develop

```
npm test               # unit, backend-contract and rendered-page tests: no network, fake keys, no cost
npm run test:live      # gated: PROOFLINE_LIVE=1 PROOFLINE_LIVE_URL=<page of a configured Proofline>
node scripts/check-secrets.mjs --tree
```

The project's rules live in [DESIGN.md](DESIGN.md) (architecture and conventions), [TESTING.md](TESTING.md) (test layers, live checks, credentials) and [RELEASE.md](RELEASE.md) (versions, tags, the package file). Licence: [Apache-2.0](LICENSE).

## Layout

```
application.json, autobyteus-app.config.mjs   the application's manifest (settings) and the devkit's build settings
src/backend/index.js          the backend's composition: the /dossier route, the ask and readFullText commands, the status query
src/backend/dossier-route.js  one run per WebSocket connection: first-frame rule, hard stop, events and errors
src/backend/commands.js       ask, readFullText, status
src/backend/settings.js       the configuration: model and keys (resolved at use)
src/backend/model-client.js   the only Token Factory caller (chat, JSON retry, prices, embeddings)
src/backend/agent.js          tool loop, fallback, grounding check, synthesis
src/backend/sources/*.js      one public database each; ncbi.js is the one NCBI queue
src/backend/fulltext/*        open-access full text: providers, passages, the paper cache
src/backend/verify.js         quote verification and the target grounding rule
src/frontend/                 the page's HTML, style, logo, 4 saved example dossiers from real runs, the evaluation data
src/page/*.js                 the page's logic, bundled into the page by the devkit
src/shared/model-name.js      the default model id and how a text names the model; bundled into both the backend and the page
eval/                         PubMedQA harness, 12-target dossier evaluation, closed-baseline client, results
test/                         unit, backend-contract and rendered-page tests (node:test); test/live/ is gated
scripts/                      check-secrets.mjs (key-leak scan)
```

## History

Proofline began as a hackathon entry, built on 2026-12-02 at Accel AI Innovate Berlin, as a small server with a web page. That version is kept as it was submitted: the tags `live-at-cutoff` and `live-pre-ui-polish` mark it, and the pitch is in `slides/`. The AutoByteus application starts from that code and history.
