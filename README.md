# Proofline

**Drug-target diligence in a minute — every claim with checked proof.**

Type a gene or protein (and optionally a disease). An **NVIDIA Nemotron** agent on **Nebius Token Factory** plans its own research over four public databases — UniProt, Open Targets, PubMed and ClinicalTrials.gov — then writes a dossier. Every claim carries a source link and a verbatim quote, and Proofline **checks each quote against the fetched source text**: ✓ verified or ⚠ unverified, with an "N of M claims verified" count.

> A research aid, not medical advice. Public data only; do not enter patient data. AI output can be wrong: check the quotes.

## How it works

1. `src/agent.js` — Nemotron 3 Super (OpenAI-style tool calls) chooses and runs up to 8 tool calls (`uniprot_lookup`, `opentargets_target`, `pubmed_search`, `trials_search`). If the model makes no usable call, a deterministic gather runs, so a run never ends empty.
2. The same model writes a six-section dossier as JSON from the numbered sources it retrieved.
3. `src/verify.js` normalizes case, punctuation and whitespace and checks each quote against its source text.
4. The page streams every step (tool, query, result count) and shows model, tokens, cost (live Token Factory prices) and latency.

Spend and abuse limits: 3 live runs per visitor per hour, 40 per day, 4 at a time (`src/limits.js`); per run at most 8 tool calls, a 45 s planning budget and a 110 s hard stop, and bounded model output (`src/config.js`, `src/agent.js`). `TD_RUN_TOKEN_CAP` is a soft guard on planning only, not a hard per-run token cap. API keys exist only on the server.

## Measured, not claimed

`node eval/pubmedqa.js` runs 100 expert-labeled PubMedQA-L questions through five open models on Token Factory (Nemotron 3 Super at two reasoning settings) and a closed baseline (Claude Opus 5.5) with an identical prompt, and writes accuracy with 95% intervals, the share of verified quotes, cost per 1,000 answers, latency and failures to `eval/results/` and the public `/eval` page. See the results there; the raw per-question answers are in `eval/results/raw-*.json`. `node eval/dossiers.js` runs the real agent on 12 targets and reports how many claim quotes are found in their sources.

## Run it

Requires Node ≥ 22. The app has no npm dependencies.

```
cp .env.example .env     # set NEBIUS_API_KEY (or point TD_ENV_FILE at a file that has it)
npm start                # http://localhost:8787  (PORT to change)
npm test                 # unit tests
```

Evaluation (needs `npm install --prefix eval` for the Anthropic SDK, an eval-only dependency, and a baseline key file at `BASELINE_ENV_FILE`; without it the baseline is skipped):

```
npm install --prefix eval
node eval/pubmedqa.js --n 100 --seed 7
```

Before publishing, `node scripts/check-secrets.mjs --keys <key files>` fails if any key value appears in the repository, its git history or extra files.

## Layout

```
server.js            static pages + /api/run (NDJSON stream) + /api/health
src/handlers.js      validation, limits, streaming
src/agent.js         tool loop, fallback, synthesis
src/nebius.js        the only Token Factory caller (tools, JSON retry, live prices)
src/sources/*.js     one public database each
src/verify.js        quote verification
public/              page, /eval page, 3 saved example dossiers from real runs
eval/                PubMedQA harness, closed-baseline client, results
```

Built on 2026-12-02 at Accel AI Innovate Berlin. All code in this repository was written that day.
