# API/E2E Coverage Investigation — target-dossier (Proofline)

The plan: what must be proven, how, the decisions about existing tests, and the planned cases. Results, confidence scores and the broader-validation decision are in `api-e2e-execution-coverage-report.md`.

## Investigation Meta

- Requirements Doc: `/home/autobyteus/workspace/accel-ai-innovate-berlin-hackathon/biomed-agent/tickets/target-dossier/requirements-doc.md` (Approved)
- Investigation Notes: `.../tickets/target-dossier/investigation-notes.md`
- Solution Revision Record: `.../tickets/target-dossier/solution-revision-record.md` (SR-001..003)
- Design Spec (required on every route): `.../tickets/target-dossier/design-spec.md`
- Supplemental Task Artifacts: `probes/model-probe.mjs`, `probes/tool-probe.mjs` (feasibility only; not validation coverage)
- Design Review Report: `N/A — not applicable` (direct route)
- Architecture Review Revision Record: `N/A — not applicable`
- Implementation Handoff: `.../tickets/target-dossier/implementation-handoff.md`
- Implementation Revision Record: `.../tickets/target-dossier/implementation-revision-record.md` (IR-001)
- Code Review Report / Revision Record: `N/A — not applicable` (direct route)
- Delivery Revision Record / Relevant Delivery Revision IDs: `N/A`
- API/E2E Revision Record: `.../tickets/target-dossier/api-e2e-revision-record.md`
- Current API/E2E Revision ID: `API-REV-001`
- Current Investigation Round: 1
- Trigger: implementation handoff from `/implementation_engineer`, direct route, 2026-12-02 ~12:15 CET; Solution Designer supplied the public URL at 12:22 CET.
- Prior Investigation Reviewed: `N/A` (first round)
- Latest Authoritative Investigation: this file

## Current Requirement And Design Basis

A zero-dependency Node 22 web app (`server.js`, `src/*`, `public/*`). `POST /api/run {target, disease?}` validates input (REQ-1), reserves a slot (per-IP 3/hour, global 40/day, 4 concurrent; REQ-7), streams NDJSON events `start, step*, sources, status, dossier, metrics, done|error`, while Nemotron 3 Super plans up to 8 tool calls over UniProt, Open Targets, PubMed, ClinicalTrials.gov, writes a six-section dossier, and `src/verify.js` marks every quote ✓/⚠ (REQ-2..5). Four saved examples render without a model call (REQ-6). `/eval` renders saved evaluation results (REQ-9). The public URL is a Cloudflare quick tunnel to the Solution Designer's server on `:8787` (D-5, SR-002); client IP comes from `CF-Connecting-IP`. Product name Proofline (SR-003). Greenfield; no legacy behavior. Code under test: commit `85141a7` (`src/`, `server.js`, `public/` identical to the implementation's tested commit `934b96c`; only docs changed since, per `git diff --name-only 934b96c HEAD`).

Boundaries the implementation did not exercise and I must: the public tunnel (AC-9, NDJSON buffering, real `CF-Connecting-IP`), concurrency, source outages, odd inputs, HTTP-level robustness of the static server.

## Supported Scenarios And Real Usage

- Designer scenarios covered: SC-1 (live dossier), SC-2 (example), SC-3 (limit message), SC-4 (unknown target / failing source), SC-5 (eval results visible; the eval script itself is not re-run: it costs ~$5 and was run by implementation, IMP-14; I recheck the published numbers against the raw file).
- Real-use scenarios added from investigating the implementation, each with its real trigger:
  - A visitor types a lowercase gene (`kras`), an alias (`p53`), an HLA gene with a dash (`HLA-DRB1`) in the form → `POST /api/run`.
  - A visitor enters a disease unrelated to the target, or one with punctuation (`Crohn's disease`, `type 2 diabetes (T2D)`).
  - Several visitors (different IPs, as the tunnel presents them) press the button at the same time on stage (judges at the venue) → concurrency cap and shared PubMed queue.
  - A visitor closes the tab mid-run → slot released, server alive.
  - A public data source is down during a run (PubMed, ClinicalTrials.gov, all four) or Token Factory fails.
  - Anybody (crawler, scanner, mistyped link) requests odd URLs on the public host: `/%`, `//`, `/.env`, `/src/…`, `/runs/…`.
  - A judge opens the public link in an incognito window at 1280×720 and 1920×1080 and on a phone.
- Designer scenarios recorded as `Technically Possible but Unsupported/Contrived` (not tested): direct access to `:8787` with a forged `CF-Connecting-IP` (the design states the tunnel is the only ingress; recorded as a known risk in the implementation handoff, not tested as a failure). One person racing the same endpoint in two tabs is not used as a concurrency case; concurrency uses distinct visitor IPs.

## Changed Behavior Summary

| Behavior ID / Boundary | Change Type | Upstream Evidence | Coverage Consequence |
| --- | --- | --- | --- |
| REQ-1 / AC-1 input validation | Added | handlers.js `validateInput`; IMP-01/02/11 | Unit tests exist; add HTTP-level matrix proving no slot reserved / no model call (API-02) |
| REQ-2..5 / AC-2..4 live run | Added | agent.js; IMP-04, IMP-13 | Independent live runs on 3 targets plus odd targets (API-04..06); compare stream to the saved record |
| REQ-6 / AC-5 examples | Added | IMP-12 | Recheck no `/api/run` call and header counts match (API-12) |
| REQ-7 / AC-6 limits, key secrecy | Added | limits.js; IMP-02/03 | Re-prove through a real tunnel on my own instance (API-16), concurrency (API-08, API-09), leak check on every captured artifact (API-11) |
| REQ-8 / AC-7 notice | Added | index.html | Check above the fold in local and public browsers (API-13) |
| REQ-9 / AC-8 `/eval` | Added | IMP-10/14 | Public page loads; numbers recomputed from raw results (API-19) |
| REQ-10 / AC-9 public URL | Added | SR-002 | API-13, API-14, API-15; other-network check pending Ryan's phone |
| SC-4 / AC-10 unknown target, source outage | Added | agent.js `noDataResult`, `fallbackGather` | API-07, API-10 |
| Static server (HTTP surface) | Added | server.js | API-03 (HTTP robustness) — not covered by implementation checks |

## Changed Surface And Boundary Classification

| Surface / Boundary | Affected? | Actual Changed Boundary | Repository Evidence Available | Material Risk Not Exercised By That Evidence | Candidate Broader Validation Mode |
| --- | --- | --- | --- | --- | --- |
| Domain / backend logic | Yes | verify, cost, agent loop, limits | 8 unit tests (`npm test`) | Real model + real sources behavior beyond the 12-target run | Live API |
| API / transport / contract | Yes | NDJSON stream, status codes, static serving | none at HTTP level | Malformed URLs, method handling, stream order | Live API + durable HTTP test |
| Frontend component / state | Yes | `public/app.js` stream reader, render | none | Error/limit message display, interrupted stream | Browser |
| Browser integration / user journey | Yes | form → stream → dossier; example chips; deep links | IMP-05..12 screenshots, one Chromium | Public URL, incognito, two viewports, mobile viewport | Browser |
| Authentication / session / permissions | No | no accounts | — | — | — |
| Desktop renderer / shell | No | web app | — | — | — |
| Process / lifecycle | Yes | long-running node process behind cloudflared | none | Crash on bad request, tab close mid-run, slot release | Lifecycle probe |
| Persisted-data transition | No | `runs/` is a write-only log | — | — | — |
| Worker / queue / distributed coordination | Yes (minor) | serialized PubMed queue, concurrency cap | none | 3–4 simultaneous visitors | Live API |
| External integration | Yes | Token Factory, UniProt, Open Targets, PubMed, ClinicalTrials.gov, Cloudflare | IMP-04/13/14 | Outage behavior, Cloudflare buffering and header | Live API + fault injection + tunnel |

## Project Execution Discovery

- Assigned task worktree / workspace: `/home/autobyteus/workspace/accel-ai-innovate-berlin-hackathon/biomed-agent` (git `main`, no ticket branch; not a worktree)
- Project type and runtime stack: Node 22 (v22.23.5, Linux arm64), zero npm dependencies; `eval/` has its own package.json (Anthropic SDK, eval-only)
- Project testing guideline path(s): `None found`. I create `TESTING.md` at the repository root before handoff (`Created: biomed-agent/TESTING.md`; recorded in the report).
- Conflicting, missing, or unclear project instructions: no `TESTING.md`; commands from `README.md` and `package.json` (`npm start`, `npm test`); README layout says "3 saved example dossiers" while four exist (docs nit, not a behavior defect).
- Changed build-input paths: `None` (no build step, no CI or release pipeline) → fresh-start build proof not applicable.
- Required environment variables or secrets available: `Yes` (Nebius key file at `TD_ENV_FILE` supplied by the implementation handoff; never printed).

| Instruction / Configuration Path | Authority / Purpose | Commands, Setup, Or Constraints Learned |
| --- | --- | --- |
| `README.md` | run and test commands | `PORT=… TD_ENV_FILE=… node server.js`; `npm test` (node:test); `node scripts/check-secrets.mjs --keys <files> --also <targets>` |
| `package.json` | scripts | `start`, `test`, `eval` (`eval` re-spends ~$5: not run) |
| `src/config.js` | env knobs | `TD_RATE_PER_IP_HOUR` (3), `TD_GLOBAL_PER_DAY` (40), `TD_MAX_CONCURRENT` (4), `TD_RUN_TOKEN_CAP`, `NEBIUS_API_KEY` (process env wins over file), `TD_MODEL` |
| `.../implementation-handoff.md` | scenarios, risks | public server is owned by the Solution Designer; own instances only for destructive/limit tests |
| Solution Designer message 12:22 CET | public URL, ownership | `https://here-function-diploma-rankings.trycloudflare.com` → `:8787` (pid 20399, cloudflared pid 20448); do not kill or restart; every IP shares the global cap of 40/day; AI-crawler UAs get 403 from Cloudflare (expected) |

| Component / Dependency | Working Directory | Start / Setup Command | Runtime / Resource Notes | Readiness Check | Stop / Cleanup Method |
| --- | --- | --- | --- | --- | --- |
| Own instance A (functional, high limits) | `biomed-agent` | `TD_ENV_FILE=<lead-radar .env> PORT=8788 TD_RATE_PER_IP_HOUR=100 TD_GLOBAL_PER_DAY=500 node server.js` | real Token Factory + public APIs | `GET /api/health` | kill own pid (`/tmp/api-e2e/*.pid`) |
| Own instance B (production limits) | same | same with default limits, `PORT=8789` | limit tests | `GET /api/health` | kill own pid |
| Own instance C (concurrency) | same | `TD_MAX_CONCURRENT=2 PORT=8790` | busy refusal | health | kill own pid |
| Own fault-injected instance | same | `node --import /tmp/api-e2e/fault.mjs server.js` with `FAULT_HOSTS` | wraps global `fetch` to fail chosen hosts | health | kill own pid |
| Own quick tunnel | `/home/autobyteus/workspace/accel-ai-innovate-berlin-hackathon/tools` | `./cloudflared tunnel --no-autoupdate --url http://localhost:8789` | separate trycloudflare URL; same Cloudflare edge as the demo | HTTPS `/api/health` | kill own pid |
| Public demo (not mine) | — | — | read-mostly: pages, health, ≤ 1 live run through it | `/api/health` 200 | never stopped by me |
| Chromium | `/usr/bin/chromium` (headless) and the browser tool | `--headless --window-size=…` | incognito = fresh profile | page screenshots | temp profile dirs deleted |

| Data / Fixture / Identity Need | Existing Project Mechanism Or Creation Method | Environment / Data-Safety Notes | Cleanup / Retention |
| --- | --- | --- | --- |
| Distinct visitor IPs | `CF-Connecting-IP` header on direct requests to own instances | only on own instances; the public server only sees Cloudflare-set values | none |
| Example dossiers | `public/examples/*.json` (shipped) | read-only | none |
| Run records | `runs/*.json` written by the server (gitignored) | my runs add files to `runs/`; contain no key (checked in API-11) | leave; gitignored |
| Fault injection | temp preload `/tmp/api-e2e/fault.mjs` (outside the repo) | no repo change | deleted after the run, copy kept in evidence |

## Persisted Data Transition Coverage Basis

Not Applicable: no persisted data model (`runs/` is write-only logs).

## Existing Durable Coverage Inventory

| Path / Test | Current Assertion Or Intent | Related Requirement / Acceptance Criteria / Design | Validity Decision | Evidence | Action |
| --- | --- | --- | --- | --- | --- |
| `test/limits-and-input.test.js` | input regex, per-IP limit, CF-Connecting-IP vs socket | REQ-1, REQ-7, AC-1, AC-6 | Still Valid | IMP-01; rerun in API-01 | none |
| `test/verify.test.js` | verified/unverified quote logic | REQ-4, AC-3 | Still Valid | IMP-01 | none |
| `test/pubmed.test.js` | PubMed XML parsing | REQ-2 | Still Valid | IMP-01 | none |
| `scripts/check-secrets.mjs` | key-leak scan (not a test file; a project check) | REQ-7, AC-6 | Still Valid | IMP-03 | reused in API-11 |
| (none) | HTTP surface of `server.js` (static serving, malformed URLs, methods, no-reserve on invalid input) | AC-1, AC-6, REQ-10 | gap | crash found in probe | Add Durable Coverage: `test/http-surface.test.js` |

## Planned Cases

| Case ID | Criteria | Boundary / Surface | Kind | Planned Command Or Steps | Why |
| --- | --- | --- | --- | --- | --- |
| API-01 | REQ-1, REQ-4, REQ-7 | domain unit | Existing Test | `npm test` | rerun on `85141a7`; code unchanged since IMP-01 but cheap |
| API-02 | AC-1, REQ-1 | HTTP API | Journey | direct HTTP matrix to own instance with `TD_RATE_PER_IP_HOUR=1`: empty, spaces, 41 chars, bad characters, non-JSON, JSON array, oversize body, GET/PUT; then one valid run still allowed (invalid requests reserved no slot) | proves "no model call" through the slot counter |
| API-03 | AC-1, AC-6, REQ-10 | HTTP surface / process | Durable + Journey | `test/http-surface.test.js` (starts server on a free port, no key, no spend) plus raw-socket probe `/tmp/api-e2e/crash-probe.mjs`; static exposure of `/.env`, `/src/*`, `/runs/*`, traversal | process must survive and answer 4xx |
| API-04 | AC-2, AC-3, AC-4, REQ-2..5 | live API, own instance A | Journey | `POST /api/run {"target":"KRAS","disease":"pancreatic cancer"}`; parse events; check order, six sections, ≥3 source families, verified share, header count, latency, metrics = `runs/<id>.json` | direct AC proof |
| API-05 | AC-2, AC-3 | live API | Journey | two other targets: BRAF + melanoma; HLA-DRB1 (no disease) | AC-2 asks for 2 more targets |
| API-06 | AC-2, SC-4 | live API | Journey | lowercase `kras` + disease; `p53`; unrelated disease (KRAS + `migraine`); punctuated disease (`Crohn's disease`) | odd real inputs |
| API-07 | AC-10, SC-4 | live API | Journey | `XYZZY1`, and a digits-only `12345`; expect `noData` dossier + `done` | independent rerun |
| API-08 | AC-6, REQ-7 | limits | Journey | own instance B (defaults): 3 runs OK from IP A, 4th → 429 limit text, IP B still 200; instance C (`TD_MAX_CONCURRENT=2`): third simultaneous run → 429 busy; client disconnect mid-run frees the slot | real limits |
| API-09 | AC-2, REQ-2 | live API concurrency | Journey | 4 simultaneous runs (distinct IPs, different targets) on instance A; all finish ≤ 90 s, none corrupt | stage scenario |
| API-10 | SC-4, AC-10 | source outage | Journey | fault preload: PubMed down; ClinicalTrials.gov down; all four sources down; Token Factory down (host blocked) and invalid key; expect completed or readable `error`, no crash, no key in output | dependency failure |
| API-11 | AC-6, REQ-7 | secrets | Journey | `node scripts/check-secrets.mjs --keys <nebius env>,<baseline key> --also <all captured responses, server logs, runs/*.json, public pages via the public URL>` | proves no key reaches responses or logs |
| API-12 | AC-5, REQ-6 | examples | Journey | browser: open each of the four examples and the deep link, record resource requests; offline check of the JSON counts against rendered header | no model call |
| API-13 | AC-7, AC-9, REQ-8, REQ-10 | browser, public URL | Journey | fresh incognito-like Chromium profile at 1280×720 and 1920×1080 against the public URL: notice above the fold, form works, example opens, `/eval` renders; plus 390 px mobile viewport; one real live run in the browser through the public URL | AC-9 |
| API-14 | AC-9, REQ-10 | public URL, HTTP | Journey | curl with browser UA through the public URL: `/`, `/eval`, `/api/health`, `/examples/index.json`, HTTPS certificate, headers; AI-crawler UA 403 recorded as expected | public surface |
| API-15 | AC-9, REQ-5 | streaming through Cloudflare | Journey | `curl -N` with per-line timestamps through my own tunnel (and, once, the public URL) for a live run: step events must spread over time, not arrive in one burst | buffering |
| API-16 | AC-6 | real `CF-Connecting-IP` | Journey | own tunnel → instance B: 4 runs from this host; confirm 4th refused and that the server saw a non-loopback `cf-connecting-ip` (log from a header-logging preload) | real tunnel identity |
| API-17 | REQ-7 | lifecycle | Journey | abort the client mid-run, then check slot freed and server alive (instance with `TD_MAX_CONCURRENT=1`) | tab close |
| API-18 | REQ-9, AC-8 | eval page / data | Journey | `/eval` on the public URL; recompute accuracy and cost per 1,000 from `eval/results/raw-*.json` for Nemotron 3 Super and Claude and compare with the page JSON | published numbers |
| API-19 | SC-3, REQ-7 | browser UI error states | Journey | browser against instance B after exhausting the limit: page shows the limit message and examples; invalid input message | UI path |

- Test progress log needed: `Yes`

## Durable Coverage To Add

| Case ID | Planned Test Path | Why Durable Coverage Is Needed |
| --- | --- | --- |
| API-03 | `test/http-surface.test.js` | The static server crashes on `GET /%`; no durable test covers the HTTP surface. Starts `server.js` on a free port with a dummy key, no network; asserts 4xx instead of process death for malformed URLs, 404 for non-public paths, 405/400 for bad methods/bodies, and that invalid input reserves no slot. |

## Durable Coverage To Update

None.

## Durable Coverage To Remove

None.

## Live Environment And Fixture Plan

- Startup order and commands: own instances A/B/C, fault instance, own tunnel (table above).
- Environment choices that materially affect the run: instance A uses raised limits (100/hour, 500/day) so my own runs do not consume production limits; instance B uses production defaults. Keys via `TD_ENV_FILE` (Lead Radar `.env`); the invalid-key case sets `NEBIUS_API_KEY=invalid-key-for-testing` in the process env.
- Health / readiness checks: `GET /api/health` on each instance.
- Seed data / fixtures: none beyond shipped examples.
- Test identities, authentication, permissions, or session state: none; visitor identity = `CF-Connecting-IP` header (own instances) or Cloudflare's real client IP (tunnel).
- Requirement-linked journeys or scenarios: API-04..API-19.
- Evidence to capture: NDJSON event logs with arrival timestamps, status lines, server stderr, screenshots at two viewports, resource request lists.
- Owned processes and temporary state to clean up: own node servers, own cloudflared, `/tmp/api-e2e/*`, temp browser profiles. The public demo and its cloudflared are not mine.
- Live spend: roughly 15 live runs on my instances ≈ $0.15 plus ≤ 1–3 runs on the public instance (each ≈ $0.01 and one of its 40).

## Not Tested / Infeasible / Deferred

| Behavior / Boundary | Reason | Risk | Only The User Can Check? | Required Follow-Up Or Escalation |
| --- | --- | --- | --- | --- |
| Public URL from a different network (phone on mobile data) | no second network reachable from this host; the Solution Designer asked Ryan to open the link on his phone | low: same Cloudflare edge answers all clients; I add an independent-egress proxy check if one is reachable | Yes | recorded as pending Ryan |
| Safari / Firefox | only Chromium installed | low-medium: vanilla JS, no framework | Yes (stage browser unknown) | note in report |
| Re-running `node eval/pubmedqa.js` | ~$5 spend and ~30 min; implementation ran it (IMP-14); I recompute from raw results instead | low | No | none |
| Forged `CF-Connecting-IP` direct to the port | Unsupported/Contrived by the design (tunnel only ingress); the port listens on all interfaces | medium if the host is reachable on the LAN | No | recorded in the report as residual risk |

## Ambiguities Or Reroute Triggers

| Issue | Classification | Evidence | Recommended Owner |
| --- | --- | --- | --- |
| `GET /%`, `GET //`, `GET /eval%zz` crash the server process | `Local Fix` (preliminary) | `/tmp/api-e2e/crash-probe.out` → `evidence/API-03-…` | implementation engineer (after code reviewer's failure-origin review) |

## Investigation Decision

- Proceed To API/E2E Execution: `Yes`
- Repository-Resident Durable Coverage Will Be Added / Updated / Removed: `Yes` (adds `test/http-surface.test.js`; `TESTING.md` at repo root)
- Reroute Required Before Validation Execution: `No` (the crash is a finding of the run; remaining cases continue)
- Recommended Owner If Reroute Required: N/A
- Notes: Hard cutoff 15:00 CET; public-URL checks first. Update after execution: `TESTING.md` created at the repository root; case numbering API-01..API-22 as in the execution report (some planned rows merged, API-12 covered by the browser journeys, added API-04b, API-07f, API-10b, API-20); see the report Round section for deviations.
