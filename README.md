# Proofline

**Drug-target diligence in a minute — every claim with checked proof.**

Type a gene symbol or protein name such as `KRAS` (and optionally a disease). An **NVIDIA Nemotron** agent on **Nebius Token Factory** plans its own research over four public databases — UniProt, Open Targets, PubMed and ClinicalTrials.gov — then writes a dossier. Every claim carries a source link and a verbatim quote, and Proofline **checks each quote against the fetched source text**: ✓ verified or ⚠ unverified, with an "N of M claims verified" count.

> A research aid, not medical advice. Public data only; do not enter patient data. AI output can be wrong: check the quotes.

## How it works

1. `src/agent.js` — Nemotron 3 Super (OpenAI-style tool calls) chooses and runs up to 8 tool calls (`uniprot_lookup`, `opentargets_target`, `pubmed_search`, `trials_search`). If the model makes no usable call, a deterministic gather runs, so a run never ends empty.
   A target only counts when the UniProt or Open Targets record that was retrieved is known by that name (gene symbol, synonym or protein name, ignoring case and dashes: `HER2` finds ERBB2). Anything else (`XYZZY1`, `hello`, `cancer`) ends in "No data found", with no dossier written from unrelated papers.
2. The same model writes a six-section dossier as JSON from the numbered sources it retrieved.
3. `src/verify.js` normalizes case, punctuation and whitespace and checks each quote against its source text.
4. The page streams every step (tool, query, result count) and shows model, tokens, cost (live Token Factory prices) and latency.

Spend and abuse limits (`src/limits.js`, in memory, reset on restart): by default 3 live runs per visitor per hour, 40 per day and 4 at a time; the environment variables `TD_RATE_PER_IP_HOUR`, `TD_GLOBAL_PER_DAY` and `TD_MAX_CONCURRENT` change them, and `/api/health` shows the values in force. Per run, the limits are on tool calls (8), time (45 s planning, 110 s hard stop) and output tokens per model call (4,000 planner, 8,000 writer); spend is bounded by the per-visitor, daily and concurrency caps. API keys exist only on the server.

## Ask about this dossier (optional)

With `TD_ASK=1` a chat box appears under a finished dossier (live or saved example). `POST /api/ask` sends the question, the target and the dossier's own retrieved sources, plus up to 4 earlier question and answer pairs; one Nemotron call at low reasoning answers only from those sources, every claim carries a quote that is checked against its source text (✓ / !), and "Not in the retrieved sources." is the answer when they do not contain it. Earlier turns only help to understand a follow-up; they are never evidence. No new database calls. At most 10 questions per dossier per page view (client), 20 per network per hour and 300 per day (server, separate counters from live runs). Without the flag the route answers 404, `/api/health` reports `ask:false` and the page shows no box.

## Full text for the chat (optional)

With `TD_ASK=1` and `TD_FULLTEXT=1` the chat also reads the open-access full text of up to 6 of the dossier's PubMed papers (NCBI PubMed Central first, Europe PMC as a fallback), splits it into passages of about 800 characters, and answers a question from the abstracts, the records and the passages closest to it. A passage quote is verified against the passage text and links to the paper in PMC; the licence of each paper is shown. Providers are small modules in `src/fulltext/providers/` (see DESIGN.md).

## Measured, not claimed

`node eval/pubmedqa.js` runs 100 expert-labeled PubMedQA-L questions through six open models on Token Factory (seven settings: Nemotron 3 Super at two reasoning settings) and a closed baseline (Claude Opus 5.5) with an identical prompt, and writes accuracy with 95% intervals, the share of verified quotes, cost per 1,000 answers, latency and failures to `eval/results/` and the public `/eval` page. See the results there; the raw per-question answers are in `eval/results/raw-*.json`. `node eval/dossiers.js` runs the real agent on 12 targets and reports how many claim quotes are found in their sources.

## Run it

Requires Node ≥ 22. The app has no npm dependencies.

```
cp .env.example .env     # set NEBIUS_API_KEY (or point TD_ENV_FILE at a file that has it)
npm start                # http://localhost:8787  (PORT to change)
npm test                 # unit and HTTP-surface tests (no network, no cost)
```

The project's rules live in [DESIGN.md](DESIGN.md) (architecture and conventions), [TESTING.md](TESTING.md) (test layers, live checks, credentials) and [RELEASE.md](RELEASE.md) (finalizing, publishing and running the public demo).

Evaluation (needs `npm install --prefix eval` for the Anthropic SDK, an eval-only dependency, and a baseline key file at `BASELINE_ENV_FILE`; without it the baseline is skipped):

```
npm install --prefix eval
node eval/pubmedqa.js --n 100 --seed 7
```

Before publishing, `node scripts/check-secrets.mjs --keys <key files>` fails if any key value appears in the repository, its git history or extra files.

## Layout

```
server.js            static pages + /api/run (NDJSON stream) + /api/health; malformed URLs answer 400
src/handlers.js      validation, limits, streaming
src/limits.js        per-visitor, daily and concurrent-run caps
src/agent.js         tool loop, fallback, grounding check, synthesis
src/nebius.js        the only Token Factory caller (tools, JSON retry, live prices)
src/sources/*.js     one public database each (match.js: name matching)
src/verify.js        quote verification and the target grounding rule
public/              page, /eval page, 4 saved example dossiers from real runs
eval/                PubMedQA harness, 12-target dossier evaluation, closed-baseline client, results
test/                unit and HTTP-surface tests (node:test)
scripts/             check-secrets.mjs (key-leak scan)
```

Built on 2026-12-02 at Accel AI Innovate Berlin. All code in this repository was written that day.
