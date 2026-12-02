# Handoff Summary — target-dossier (Proofline)

Written by the delivery engineer, 2026-12-02 ~13:10 CET, on the integrated state `origin/main` = `92b4fa2` (nothing newer on the remote; integration method: already current).

## What Was Delivered

Proofline, a zero-dependency Node 22 web app (`server.js`, `src/`, `public/`). A visitor types a gene symbol or protein name (and optionally a disease). An NVIDIA Nemotron 3 Super agent on Nebius Token Factory plans up to 8 tool calls over UniProt, Open Targets, PubMed and ClinicalTrials.gov, then writes a six-section dossier. Each claim carries a source link and a quote that the server checks against the fetched source text (✓ verified / ⚠ unverified, "N of M claims verified"). The page streams every step and shows model, tokens, cost (live prices) and latency. Four saved example dossiers open without a model call. A public `/eval` page shows a PubMedQA-L comparison of seven model settings (Nemotron open models and a Claude Opus 5.5 baseline) and a 12-target dossier evaluation. Input that is not a known gene or protein ends in "No data found".

- `task_size`: Medium · `architectural_risk`: Low · route: direct low-risk (no architecture or code review; API/E2E and delivery only).
- Code state delivered: `7eda2a2` (last behavior change); later commits are documents, evidence and tests. Public repository: `https://github.com/ryan-zheng-teki/proofline`, branch `main`.
- Public demo (owned by the Solution Designer): `https://here-function-diploma-rankings.trycloudflare.com`, `node server.js` behind a Cloudflare quick tunnel, deployed limits 10 live runs per visitor per hour and 60 per day since 12:53 CET (code defaults 3 and 40).

## How To Run And Test

- `cp .env.example .env` (set `NEBIUS_API_KEY`, or `TD_ENV_FILE=<file>`), `npm start` → `http://localhost:8787`; `npm test` → 17 tests, no network, no cost.
- Project rules: `DESIGN.md`, `TESTING.md`, `RELEASE.md` (created in this delivery).

## Evidence And Verification

- API/E2E result: `Pass`, final confidence 94% (target 95% not met; no category below 90%). Report: `api-e2e-execution-coverage-report.md`; evidence in `evidence/` (files `API-*`, `IMP-*`, and `DEL-01-…` added by delivery).
- Verification from evidence by the delivery engineer: `Sufficient` (judgement and per-criterion table in `release-deployment-report.md`).
- Key numbers (final build): 17 of 17 real names and aliases give dossiers, 8 of 8 junk inputs give "No data found"; 985 of 1,021 claims verified (96.5%) over 53 dossier runs, none below 80%; slowest run 45.3 s with four at once; cost equals tokens × live price in every run.
- Delivery's own checks: `npm test` 17 of 17 on the integrated state; key scan on 225 files and the whole git history, no hits; public URL (`/`, `/eval`, `/api/health`) answered HTTP 200 in 24 probe results from 21 distinct check-host.net nodes on other networks in other countries (`evidence/DEL-01-other-networks-public-url-check-host.log`).

## Known Risks And Limits

- Chromium only (Safari/Firefox untested); a phone on mobile data was not tested by a person (the Solution Designer asked Ryan; reachability from other networks is proven by DEL-01, rendering by Chromium at 390×844).
- Per-visitor, daily and concurrent limits are in memory, shared by all visitors and reset on restart; `CF-Connecting-IP` is forgeable if port 8787 is reachable directly (FU-007).
- 3.5% of claims are shown as unverified (paraphrased quotes); 6.6% of quotes are outside the 5–40 word range (FU-002); a double outage of UniProt and Open Targets shows spelling advice (FU-001).
- PubMedQA results have wide intervals (n=100): Nemotron 3 Super 78% (69–85) vs Claude Opus 5.5 76% (67–83) is a tie on accuracy; the clear difference is cost (about 9×).
- The Claude baseline key was printed once into the implementation session transcript (never into a file or commit; implementation handoff, Known Risks): rotate it after the event.

## Follow-Ups

`follow-ups.md`: FU-001 … FU-009, none urgent, none blocks the delivered behavior.

## Where Things Are

Ticket archive: `tickets/done/target-dossier/` (requirements, investigation, design, revision records, implementation and API/E2E reports, evidence, docs sync report, this summary, release/deployment report, `delivery-revision-record.md`, `follow-ups.md`). No release notes: no release was made.
