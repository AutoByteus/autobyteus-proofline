# Implementation Handoff — target-dossier (product name: Proofline)

Written 2026-12-02 12:20 CET by the implementation engineer. Code commit tested: `934b96c` on `main` (IR-001); the later crash fix is commit `1acbeb0` (IR-002, `server.js` only) the unknown-target fix is commit `411a0e8` (IR-003) and the junk-word fix is commit `7eda2a2` (IR-004, DEC-2; `src/agent.js`, `src/verify.js`, `src/tools.js`, `src/sources/*`) (public mirror `github.com/ryan-zheng-teki/proofline`, pushed). Later commits add only this handoff, the revision record and evidence.

## Upstream Artifact Package

- Upstream review applicability and handoff-rule result: independent architecture review not selected (task_size Medium, architectural_risk Low); direct route.
- Requirements doc: `/home/autobyteus/workspace/accel-ai-innovate-berlin-hackathon/biomed-agent/tickets/target-dossier/requirements-doc.md` (Approved)
- Investigation notes: `.../tickets/target-dossier/investigation-notes.md`
- Solution revision record: `.../tickets/target-dossier/solution-revision-record.md` (SR-001, SR-002 hosting tunnel + Claude baseline, SR-003 name Proofline + public repo)
- Design spec: `.../tickets/target-dossier/design-spec.md`; project `DESIGN.md` at the repo root
- Supplemental task artifacts: `probes/model-probe.mjs`, `probes/tool-probe.mjs` (feasibility only)
- Design review report / Architecture review revision record: `N/A — not applicable`
- Triggering rework report: N/A (initial round)

## Current Implementation Summary

A zero-dependency Node 22 web app. `POST /api/run {target, disease?}` streams NDJSON events. Nemotron 3 Super plans tool calls (UniProt, Open Targets, PubMed, ClinicalTrials.gov), a second call writes a six-section dossier, and every claim's quote is verified against the fetched source text. The page shows live steps, the "N of M claims verified" score and model, tokens, cost and latency. Four saved real runs open instantly with no model call. A PubMedQA-L harness (7 model settings including the Claude Opus 5.5 baseline) and a 12-target product evaluation feed a public `/eval` page. The UI was redesigned at the user's request (one search bar, document-style dossier, collapsed agent log, deep links `/#kras-pancreatic-cancer`).

- Implementation cycle: `Initial`
- Implementation revision record: `.../tickets/target-dossier/implementation-revision-record.md`
- Current implementation revision ID: `IR-001`
- Related solution revision IDs: SR-001, SR-002, SR-003
- Related architecture-review / code-review / API/E2E / delivery revision IDs: `N/A`
- Triggering finding IDs: `N/A`

## Routing Classification (Mandatory)

- Task size: `Medium`
- Architecture risk: `Low`
- Design classification section / evidence reference: `design-spec.md` → "Classification"
- Classification confirmed or changed: `Confirmed`
- Evidence and rationale for confirmation or change: greenfield, one owner, ~25 source files (largest 175 lines), no existing contract, persistence or ownership boundary. Secrets are server-side only and checked by `scripts/check-secrets.mjs` (IMP-03). Escalation trigger in the design (keys in a third-party service, login or persistence) did not occur: hosting became a tunnel to this host (SR-002), keys stay on this host. The only runtime dependency added is the eval-only `@anthropic-ai/sdk` in `eval/` (app stays dependency-free).
- Selected route: `Direct API/E2E`
- Lightweight implementation self-review completed for the direct route: `Yes` (dead helper and an unneeded export removed; file sizes checked; no compatibility code; see Legacy check)
- New design impact or escalation trigger: `None`

## Reviewed Behavior Implementation Trace

| Behavior ID | Approved Change / Preserved Outcome | Implemented Production Path / Key Files | Result / Notes |
| --- | --- | --- | --- |
| REQ-1 / AC-1 | Input validation, no model call on bad input | `src/handlers.js` `validateInput` → 400 before `checkAndReserve` | Pass: IMP-01 (unit), IMP-02, IMP-11 |
| REQ-2 / AC-2 | Nemotron plans and calls ≥3 sources, bounded | `src/agent.js` `plan` (tools in `src/tools.js`, sources in `src/sources/*`), deterministic `fallbackGather` when no usable call; caps in `src/config.js`: 8 tool calls (hard), 45 s planning budget, writer timeout aimed at 90 s with a 110 s hard abort; `TD_RUN_TOKEN_CAP` (60,000) is only a soft guard that stops planning at 30,000 tokens and is NOT a hard per-run token cap (gap against REQ-2, reported to the Solution Designer 12:27; observed max 31,959 tokens per run) | Pass except the token-cap wording: 12 of 12 targets used 4 databases, slowest 27.6 s (IMP-13); no hard per-run token cap |
| REQ-3 | Six sections; claim = text, source id, URL, quote | `src/agent.js` `writerPrompt`, `cleanDossier` (drops claims with unknown source) | Pass: 12 of 12 dossiers filled all six sections |
| REQ-4 / AC-3 | Verified/unverified per claim, header count | `src/verify.js`; `public/app.js` `renderDossier` | Pass: 222 of 236 claims verified (94%), every run ≥80% (IMP-13); unverified claims are shown as such |
| REQ-5 / AC-4 | Live steps; model, tokens, cost, latency; source links | `emit` events in `src/agent.js`; `src/cost.js`; live prices `src/nebius.js getPrices`; `public/app.js` | Pass: streamed metrics identical to saved run record (IMP-04) |
| REQ-6 / AC-5 | ≥3 examples without model call | `public/examples/*.json` (4 real runs from the final pipeline), `showExample` | Pass: one request, no `/api/run` (IMP-12) |
| REQ-7 / AC-6 | Per-IP/global/concurrent caps, per-run cap, keys server-side | `src/limits.js`, `src/handlers.js`; `clientIp` reads `CF-Connecting-IP` else socket (SR-002) | Pass: 4th request → 429 (IMP-02); no key value in repo, history, pages, responses, logs (IMP-03) |
| REQ-8 / AC-7 | Responsible-use notice above the fold | `public/index.html` `.notice`; repeated under every dossier (`.r-notice`) | Pass at 1280×720 and 1920×1080 (IMP-05, IMP-06) |
| REQ-9 / AC-8 | PubMedQA-L eval, ≥3 open models + closed baseline, public `/eval` | `eval/pubmedqa.js`, `eval/dataset.js`, `eval/baseline.js`, `public/eval.*`, `eval/results/` | Pass: 7 settings, Claude Opus 5.5 baseline included (IMP-10, IMP-14) |
| REQ-10 / AC-9 | Public HTTPS URL | `server.js` serves everything on `PORT`; Solution Designer sets the Cloudflare quick tunnel (SR-002) | **Not done by implementation**: public URL, incognito and other-network checks are API/E2E scope |
| SC-4 / AC-10 | Unknown target ends with a readable result | `src/agent.js` `noDataResult` after fallback gather | Pass: `XYZZY1` → "No data found…" (IMP-11) |

- Changes stayed within the requirements doc's Scope Guardrail: `Yes`. Added beyond the written scope at the user's direct request: UI redesign, deep links to examples, 12-target product evaluation.

## Key Files Or Areas

`server.js`, `src/{handlers,agent,tools,nebius,verify,limits,cost,config}.js`, `src/sources/{uniprot,pubmed,trials,opentargets,http}.js`, `public/{index.html,app.js,style.css,eval.html,eval.js,logo.svg}`, `public/examples/*.json`, `public/eval-results.json`, `public/eval-dossiers.json`, `eval/*.js`, `eval/results/*`, `scripts/check-secrets.mjs`, `test/*.test.js`, `README.md`.

Run: `cd biomed-agent && TD_ENV_FILE=<file with NEBIUS_API_KEY> PORT=8787 node server.js` (a `.env` in the repo root also works). A server is currently running from this ticket on `:8787` (pid in `/tmp/td.pid`), using the Lead Radar env file for the key, with production limits.

## Important Assumptions

- Model decisions measured today (not assumed): Nemotron 3 Super at default reasoning planning works; at default/medium/high reasoning the dossier-writing call used all 8,000 tokens thinking and returned nothing, so the writing call uses `reasoning_effort: low` (`src/nebius.js`).
- A reflection round (read results, call follow-ups) was tried and removed: the model only thought longer (11k completion tokens) and made no follow-up calls. The planner prompt instead asks for 5–6 first-turn calls from different angles.
- Claude Opus 5.5 baseline: `claude-opus-5-5`, effort low, no temperature, $4/$20 per 1M tokens from the provider's price page (read 2026-12-02), disclosed in the results.
- PubMed has no API key (3 requests/s): PubMed calls are serialized with a gap, shared by all visitors.

## Known Risks

- In-memory limits reset on restart; per-IP limit depends on `CF-Connecting-IP`, which is only trustworthy while the tunnel is the sole ingress (a direct request to the port can spoof it). The global daily and concurrent caps still bound spend.
- 94% of claims verified is a measured rate, not a guarantee: 14 of 236 quotes in the 12-target run were paraphrases and are shown as unverified.
- PubMedQA accuracy intervals are wide (n=100): Nemotron 3 Super (default reasoning) 78% (69–85) vs Claude Opus 5.5 76% (67–83) is a tie, not a win; the cost ratio (9.4×) is the clear difference. Claude is faster per answer (1.2 s vs 2.2 s median).
- Token-cap failures: Ultra 2 and Kimi 2 of 100 answers hit their caps (a first Ultra run at 3,000 tokens lost 8 and was rerun at 8,000; the truncated raw run is kept as evidence).
- A key exposure: the Claude baseline key was printed into the implementation engineer's session transcript at ~11:47 (redaction sed did not match a bare-key file). Never written to a file or commit; reported to the Solution Designer; recommend rotating after the event.

## Task Design Health Assessment Implementation Check

- Reviewed change posture: greenfield build
- Reviewed root-cause classification: N/A (new capability)
- Reviewed refactor decision: `No Refactor Needed`
- Implementation matched the reviewed assessment: `Yes`
- If challenged, routed as `Design Impact`: `N/A`
- Evidence / notes: structure matches the design file list; one change from the design: Vercel adapter (`api/`, `vercel.json`) dropped by SR-002.

## Legacy / Compatibility Removal Check

- Backward-compatibility mechanisms introduced: `None`
- Legacy old-behavior retained in scope: `No`
- Dead code in the touched files and modules removed (Core Principle 7): `Yes` (`costOf`, an unused export, the Vercel-only config switches)
- Dead code found elsewhere, added to `follow-ups.md`: None
- Shared structures remain tight: `Yes`
- Canonical shared design guidance was reapplied during implementation: `Yes`
- Deviations from a design principle decided during implementation: `None`. Choices recorded: `eval/` has its own `package.json` for the Anthropic SDK (SR-002); examples are copies of real saved runs.
- Changed source implementation files stayed within size guardrails: `Yes` (largest `public/app.js` 175 lines, `src/agent.js` 118, `eval/pubmedqa.js` 106)
- Notes: none.

## Persisted Data Transition Check (When Applicable)

Not Applicable: no persisted data model; run records under `runs/` are write-only logs (gitignored).

## Environment Or Dependency Notes

- Node v22.23.5 on Linux arm64; app has zero npm dependencies; `eval/` depends on `@anthropic-ai/sdk ^1.16.0` (eval-only, `eval/package-lock.json`).
- Keys: Nebius from `TD_ENV_FILE` (this host: the Lead Radar `.env`); Claude baseline from `/home/autobyteus/workspace/accel-ai-innovate-berlin-hackathon/.env.baseline` (bare key, mode 600). Neither is in the repo.
- The project has no `TESTING.md`; commands came from `README.md` and `package.json` scripts (`npm test`).

## Checks Run

Evidence files are in `tickets/target-dossier/evidence/`.

| Check ID | Command Or Steps | Commit Tested | Environment | Code It Exercises | Behavior / Criteria IDs | Result | Evidence Files | Look For |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| IMP-01 | `npm test` | 934b96c | Linux arm64, Node 22.23.5 | `src/verify.js`, `src/limits.js`, `src/handlers.js validateInput`, `src/sources/pubmed.js parseArticles` | REQ-1, REQ-4, REQ-7 | Pass | `IMP-01-unit-tests.log` | `# pass 8`, `# fail 0` |
| IMP-02 | local server with default limits; 4 × `POST /api/run {"target":"XYZZY1"}`; invalid input; second IP via `CF-Connecting-IP` | 934b96c | same | `src/limits.js`, `src/handlers.js`, `server.js` | REQ-1, REQ-7, AC-1, AC-6 | Pass | `IMP-02-limits-and-validation.log` | `run 4 -> HTTP 429`; invalid → `HTTP 400`; other IP → `HTTP 200` |
| IMP-03 | `node scripts/check-secrets.mjs --keys <2 key files> --also <pages, log, 429 body, example/eval JSON, /api/health>`; also proven to catch a planted key | 934b96c | same | repo files, git history, served pages and responses | REQ-7, AC-6 | Pass | `IMP-03-key-leak-check.log` | `no secret values found`, `exit 0` |
| IMP-04 | live `POST /api/run` KRAS + pancreatic cancer; compare streamed metrics with `runs/<id>.json` | 934b96c | same, real Token Factory + 4 public APIs | whole run path | REQ-2..5, AC-2, AC-4 | Pass | `IMP-04-live-run-kras.log` | `metrics identical to streamed: true`; `claims verified 21 of 21`; 27.4 s |
| IMP-05..06 | headless Chromium screenshots of `/` at 1280×720 and 1920×1080 | 934b96c | same | `public/index.html`, `style.css` | REQ-8, AC-7 | Pass | `IMP-05-landing-1280x720.png`, `IMP-06-landing-1920x1080.png` | notice visible with the form, no scrolling |
| IMP-07..09 | screenshots of an example dossier (1280), mobile landing and mobile dossier (390 px) | 934b96c | same | `public/app.js`, `style.css` | REQ-4, REQ-5 | Pass | `IMP-07-…`, `IMP-08-…`, `IMP-09-…` | green ✓ and amber ! claim markers; no overflow |
| IMP-10 | screenshot of `/eval` | 934b96c | same | `public/eval.*` | REQ-9, AC-8 | Pass | `IMP-10-eval-page-1280.png` | table with 7 rows, closed baseline tag, dossier-quality table |
| IMP-11 | `XYZZY1`, empty and injection-like targets through the server | 934b96c | same | `src/agent.js noDataResult`, `validateInput` | AC-1, AC-10, SC-4 | Pass | `IMP-11-unknown-and-invalid-input.log` | `"sources":[]` then a dossier event and `done`; two `HTTP 400` |
| IMP-12 | real browser: click an example chip, list resource requests | 934b96c | Chromium via browser tool | `public/app.js showExample` | AC-5 | Pass | `IMP-12-example-no-model-call.log` | only `/examples/egfr-non-small-cell-lung-cancer.json` requested |
| IMP-13 | `node eval/dossiers.js` (12 targets, real agent) | 1ae5f7a (code unchanged since) | same | `src/agent.js` and all sources | AC-2, AC-3, REQ-2..4 | Pass | `eval/results/dossiers-*.json`, `public/eval-dossiers.json`, `eval/results/dossier-runs/*.json` | `"claims":236,"verified":222`, `runsAtLeast80PctVerified":12`, `maxLatencyMs":27593` |
| IMP-14 | `node eval/pubmedqa.js --n 100 --seed 7` (7 model settings) | 934b96c | same | `eval/*.js` | REQ-9, AC-8 | Pass | `eval/results/<stamp>.json` + `.md`, `eval/results/raw-*.json` | Super default reasoning `78% (69–85)`, Claude Opus 5.5 `76% (67–83)`, costs `$0.49` vs `$4.63` per 1,000 |
| IMP-15 | raw-socket requests with malformed lines (`/%`, `/eval%zz`, `/examples/%ff.json`, `/api/run%zz`, `http://[`, `//`, traversal, NUL) against a private instance; API/E2E probe; `node --test test/http-surface.test.js` | 1acbeb0 | same | `server.js` | REQ-10, robustness (IR-002) | Pass | `IMP-15-malformed-requests.log` | six malformed lines and `//` → `HTTP/1.1 400 Bad Request`; `alive after all: HTTP/1.1 200 OK`; server log has no exception |
| IMP-16 | real `runAgent` on unknown and known targets (19 in parallel) and one unknown target alone; `npm test` incl. a stubbed-network regression test | 411a0e8 | same | `src/verify.js targetIsGrounded`, `src/agent.js` | AC-10, SC-4 (IR-003) | Pass | `IMP-16-unknown-target-no-data.log`, `test/agent-unknown-target.test.js`, `test/grounding.test.js` | 11 lines `NO-DATA` for XYZZY1/QWERTYU9/BLORPT3; dossiers for KRAS, HLA-DRB1, p53, HER2, PD-L1, VEGF, TREM2; `# pass 15` |
| IMP-17 | real `runAgent` on 6 junk words and 9 real targets, aliases and a protein name (15 in parallel); `npm test` incl. matcher and stubbed-network tests | 7eda2a2 | same | `src/verify.js`, `src/sources/{match,uniprot,opentargets}.js`, `src/tools.js`, `src/agent.js` | AC-10, SC-4 (IR-004, DEC-2) | Pass | `IMP-17-junk-words-no-data.log`, `test/grounding.test.js`, `test/agent-unknown-target.test.js` | 6 lines `NO-DATA` (test, hello, asdf, cancer, 12345, XYZZY1); 9 dossiers (KRAS, HER2, PD-L1, p53, VEGF, PD1, HLA-DRB1, insulin, TREM2); `# pass 17` |

- Not run, and why: public URL, incognito and other-network checks (AC-9) need the tunnel set up by the Solution Designer, left to API/E2E; load or multi-visitor tests; any browser other than Chromium; live-run UI streaming screenshots exist only as an unsaved observation (a live run was watched in the browser, state read back by script: `18 of 18 claims verified`, steps collapsed after completion).

## Frontend Rendered-Result Check (When Applicable)

- Affected surfaces / journeys: landing + form, live run progress, dossier view (verified and unverified claims, no-data), agent-steps log, sources list, saved examples, `/eval`, mobile layout.
- Approved UI/UX references: none supplied; the user asked directly for a "world-class, very clean, simplified" UI (12:00 CET message).
- Existing design system reviewed: none (greenfield); one stylesheet `public/style.css`, system font stack, one accent colour.
- Testing guideline or preview surface used: no `TESTING.md`; local server at `http://localhost:8787` rendered in headless Chromium and a real Chromium tab.
- States, layouts, viewports inspected: landing 1280×720 and 1920×1080; mobile 390 px (landing, dossier); dossier with unverified claims; running state with spinner; collapsed and open agent log; `/eval` desktop.
- Visual or interaction issues found and corrected: text overflowing the summary card (grid `minmax(0,1fr)`), crushed model column and clipped "Failed" column on `/eval`, metrics wrapping mid-value, step log left open on saved examples, long silence before the dossier appears (status line added).
- Check IDs: IMP-05..IMP-10, IMP-12. Remaining unverified: Safari/Firefox; 1920×1080 `/eval` and live-run mid-run screenshots are not saved as files.

## Downstream Coverage Hints / Suggested Scenarios

- Through the public tunnel URL: AC-9 (incognito, mobile data, 1280×720 and 1920×1080); confirm the NDJSON stream is not buffered by Cloudflare (steps should appear one by one); confirm the 4th run in an hour is refused using the real `CF-Connecting-IP`.
- 3+ simultaneous visitors (PubMed queue, concurrency cap of 4 returns "busy").
- Targets with odd names (`HLA-DRB1`, lowercase `kras`, a protein name such as `p53`), a disease with punctuation, and a disease unrelated to the target.
- A source outage: the run should still complete with the remaining sources and say what was missing.
- Page behaviour when the visitor closes the tab mid-run (slot released: checked once manually).

## API / E2E / Executable Coverage Investigation And Execution Still Required

All of it beyond the implementation checks above: AC-9 on the public URL, independent end-to-end runs, spend and key-leak checks on the deployed instance, and API/E2E's own coverage decisions. Not claimed: any API/E2E sign-off.
