# API/E2E Execution Coverage Report — target-dossier (Proofline)

## Round

- Coverage investigation (the plan; it lists the upstream documents): `/home/autobyteus/workspace/accel-ai-innovate-berlin-hackathon/biomed-agent/tickets/target-dossier/api-e2e-coverage-investigation.md`
- API/E2E revision record and current revision ID: `.../tickets/target-dossier/api-e2e-revision-record.md`, `API-REV-001`
- Test progress log: `.../tickets/target-dossier/api-e2e-test-progress.md`
- Round and trigger: round 1; implementation handoff (direct route, commit `934b96c`, later `85141a7`), 2026-12-02 ~12:15 CET. Three fixes landed during the round, each re-verified here: `1acbeb0` (server crash on malformed URLs, found by this round), `411a0e8` (unknown symbols, AC-10, found by this round), `7eda2a2` (junk words, Solution Designer decision DEC-2). Final build under test: **`7eda2a2`** (docs commit `973f3f8` on top).
- Prior round reviewed: `N/A`
- Deviations from the investigation's plan, and why:
  - API-16 (4th run refused through a real tunnel) ran on `1acbeb0` only; `server.js`, `src/limits.js`, `src/handlers.js`, `src/config.js` are unchanged since (`git diff --name-only 1acbeb0 7eda2a2` lists only `public/index.html` and `src/agent.js|verify.js|sources|tools.js`), so the result still holds. I did not exhaust the public server's per-IP limit (it would lock this host out and use daily budget).
  - API-09 (simultaneous visitors) first attempt on `411a0e8` was killed mid-run when the host's operator restarted the public node (my private instances shared the command line `node server.js`); its files are renamed `API-09x-INVALIDATED-*` and are not proof. It was redone as the four-at-once batches of `API-07f` on the final build.
  - API-10 first pass was partly invalid (harness: the F1 server was not stopped, so F2–F7 hit it); F2–F7 were rerun, F1 is valid; then the whole matrix was repeated on the final build as `API-10b`.
  - API-13 first pass had two client-script timing mistakes (read stale text); fixed and rerun, the files are the second pass.
  - Added cases not in the plan: API-20 (daily cap), API-07s/07f (junk words and alias set, from the AC-10 and DEC-2 findings), API-04b (aggregate verification and cost check).
  - Not run as planned: none.
- Evidence folder: `/home/autobyteus/workspace/accel-ai-innovate-berlin-hackathon/biomed-agent/tickets/target-dossier/evidence/` (files `API-*`; temporary tools in `api-e2e-tools/`). The handoff message gives the commit that holds it.

## Routing Classification

- Task size: `Medium`
- Architectural risk: `Low`
- Input route: `Direct Low-Risk`
- Successful-output route: `Delivery`
- Proportional test-code review decision: `Not Required — direct low-risk route`

## Tested Builds And Environments

| Env ID | Commit Tested | Platform / OS | Runtime, Browser, Or App Build | Other Settings That Matter (data, identity, locale, viewport) |
| --- | --- | --- | --- | --- |
| ENV-1 | `85141a7`/`a7f9a80` (server.js before the fix) | Linux arm64 (linuxkit container), this host | Node v22.23.5, own instance | crash probe only, no model calls |
| ENV-2 | `1acbeb0` clean `git archive` in `/tmp/api-e2e/fixcopy` | same | own instances A :8788 (limits 100/h, 500/day), B :8789 (defaults 3/h, 40/day, header-logging preload), C :8790 (max 2 concurrent); real Token Factory (Nemotron 3 Super) + 4 public APIs | visitors = `CF-Connecting-IP` headers (documentation IPs 198.51.100.x) |
| ENV-3 | `411a0e8` clean archive `/tmp/api-e2e/fix2` | same | same instances | same |
| ENV-4 | `7eda2a2` (final) clean archive `/tmp/api-e2e/fix3` | same | own instances A :8788, B :8789, C :8790, D :8791 (fetch fault-injection preload), E :8792 (1/h), G :8793 (2/day) | same |
| ENV-5 | `1acbeb0` | same + Cloudflare edge (FRA) | my own quick tunnel `retained-auckland-norman-ntsc.trycloudflare.com` → instance B | real `CF-Connecting-IP` |
| ENV-6 | `1acbeb0` (12:21 CET), `411a0e8` (12:31), `7eda2a2` (12:38) | Solution Designer's host process under a restart loop | PUBLIC demo `https://here-function-diploma-rankings.trycloudflare.com`, production limits 3/h per IP, 40/day | used from this host only; ≤ 2 live runs per build |
| ENV-7 | `7eda2a2` and earlier public builds | same host | Chromium 156 headless, fresh profile per session (incognito-equivalent), viewports 1280×720, 1920×1080, 390×844 (mobile emulation) | no cache, cookies or storage |

## Cases

Result values: `Pass` / `Fail` (a `Fail` here is followed by its fixed rerun in the next row of the same case) / `Not Tested`. Evidence paths are inside the evidence folder.

| Case ID | Criteria (AC / Requirement IDs) | Boundary / Surface | Command Or Steps | Env | Result | Evidence Files | Look For | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| API-01 | REQ-1, REQ-4, REQ-7 | unit + http-surface | `npm test` in a clean archive (+ untracked `test/http-surface.test.js`) | ENV-4 | Pass | `API-01-npm-test-7eda2a2.log` (also `-411a0e8`) | `# tests 17`, `# pass 17`, `# fail 0` | 8 original + 3 http-surface + 6 added by implementation for the two fixes |
| API-02 | AC-1, REQ-1 | HTTP API input validation | 23 requests with curl: empty/space/41-char/injection/unicode/object/null target, 61-char and HTML disease, non-JSON, `null`, `[]`, 5,000-byte body, GET/PUT/DELETE/OPTIONS | ENV-3 | Pass | `API-02-input-validation-matrix.log` | `target 41 chars POST -> 400 {"error":"Enter a gene or protein name…`; `GET -> 405 {"error":"Use POST."}`; `run records before=7 after=7` | slot not consumed: `test/http-surface.test.js` test 3 (limit 1/hour, three invalid requests, then run 1 → 200, run 2 → 429) |
| API-03 | AC-1, AC-6, REQ-10 | process / HTTP surface | raw request lines `GET /%`, `/eval%zz`, `/examples/%ff.json`, `/api/run%zz`, `//`, `http://[` to a fresh `node server.js` | ENV-1 | **Fail** (commit `85141a7`) | `API-03-crash-probe.out`, `API-03-crash-probe.mjs`, `API-03a-http-surface-test-on-committed-code-FAILS.log` | `CRASH \| malformed percent escape \| GET /% HTTP/1.1 \| reply: (no response; connection dropped) \| exit 1 URIError: URI malformed`; `# fail 3` | one request kills the public server; reported to Solution Designer 11:2x UTC before any public probe |
| API-03 (rerun) | same | same | same probe + `npm test` on `1acbeb0`; one probe through the public URL after the SD's restart | ENV-2, ENV-6 | Pass | `API-03b-crash-probe-after-fix.out`, `API-03c-npm-test-after-fix.log`, `API-03d-public-post-fix-probe.log` | `ok … GET /% HTTP/1.1 … HTTP/1.1 400 Bad Request` ×7; `# pass 11`; `GET /% -> 400`, `GET // -> 400`, `GET /api/health afterwards -> 200` | fix by implementation engineer, commit `1acbeb0`; new durable test now passes |
| API-04 | AC-2, AC-3, AC-4, REQ-2..5 | live API | `POST /api/run {"target":"KRAS","disease":"pancreatic cancer"}`, own client records each NDJSON line, re-verifies every quote with its own normalization, compares metrics with `runs/<id>.json` | ENV-2; final build in `API-07f-b1-1` | Pass | `API-04-live-run-kras-pancreatic-cancer.log` (`1acbeb0`), `API-07f-b1-1-KRAS.log` (`7eda2a2`) | `"sixSectionsInOrder": true`, `"claims": 19, "flaggedVerified": 18, "independentVerified": 18, "flagDisagreements": 0`, `"recordMatchesStream": true`; final build 24 of 24 in 29.3 s | 4 source families retrieved; event order `start > step > sources > status > dossier > metrics > done` |
| API-04b | AC-3, AC-4 | all run records | script over 53 dossier run records of this round | ENV-2..4 | Pass | `API-04b-aggregate-verification-and-cost-check.txt` | `"claims":1021,"verified":985,"verifiedPct":96.5`, `"runsBelow80pct":[]`, `"costNotEqualTokensTimesPrice":0` | cost = prompt×in + completion×out at the live prices for every run; REQ-3 quote length: 67 of 1,021 quotes (6.6%) are outside 5–40 words (3 to 139 words), see Observations |
| API-05 | AC-2, AC-3 | live API, two more targets | BRAF + melanoma; HLA-DRB1 | ENV-2, ENV-4 | Pass | `API-05a-…braf-melanoma.log`, `API-05b-…hla-drb1.log`, `API-07f-b6-4-BRAF.log`, `API-07f-b2-3-HLA_DRB1.log` | final build: BRAF 12 of 13 verified, 24.6 s; HLA-DRB1 14 of 17 (82%), 31.5 s | all ≤ 90 s, ≥ 80% verified, 4 families |
| API-06 | AC-2, SC-4 | live API, odd real inputs | lowercase `kras`, `p53`, `her-2`, `pdl1`, `hla-drb1`, `NEU`, `albumin`, KRAS + `migraine`, TP53 + `Crohn's disease` | ENV-2, ENV-4 | Pass | `API-06c-final-kras-migraine.log`, `API-06d-final-tp53-crohns-apostrophe.log`, `API-07f-b3-*`, `API-07f-b4-*` | every run `terminal: done`, none no-data; KRAS+migraine states "No direct evidence links KRAS inhibition to migraine" in Risks | unrelated disease handled honestly; apostrophe accepted |
| API-07 | AC-10, SC-4 | live API, unknown targets | 1st build: `XYZZY1`, `QWERTYU9`, `BLORPT3` several times | ENV-2 | **Fail** (`1acbeb0`) | `API-16-tunnel-run2-xyzzy1.log`, `API-07-unknown-target-*.log` | `"noData":false,"claims":18,"flaggedVerified":18` for XYZZY1 and QWERTYU9 (papers on bacteria-based cancer therapy, herbicide resistance…) | 3 of 6 completed unknown-target runs returned a confident dossier from unrelated PubMed hits; reported to implementation 11:30 UTC; fixed `411a0e8` |
| API-07 (rerun 1) | AC-10 | same | XYZZY1 ×4, QWERTYU9 ×2, BLORPT3, `12345` | ENV-3 | Pass for fake symbols, **Fail** for `12345` | `API-07r-u1-*`, `API-07r-u2-*`, `API-07s-junk-word-*.log` | 7 of 7 `No data found for "XYZZY1": UniProt, Open Targets, PubMed and ClinicalTrials.gov returned nothing…`; `12345` → dossier (UniProt TMEM184B + unrelated papers); `test` → Testisin dossier, `hello`, `asdf`, `cancer` → dossiers | ordinary junk words still produced confident dossiers; Solution Designer decision DEC-2 → `7eda2a2` |
| API-07 (final) | AC-10, SC-4 | live API on the final build | junk: `test`, `hello`, `asdf`, `cancer`, `12345`, `XYZZY1`, `KRSA`, `hello` + `pancreatic cancer`; aliases: KRAS, HER2, PD-L1, p53, VEGF, PD1, HLA-DRB1, insulin, TREM2, `her-2`, `pdl1`, `hla-drb1`, `NEU`, `albumin`, `kras` | ENV-4 | Pass | `API-07f-final-build-alias-and-junk-matrix.log` and `API-07f-b1-1 … b6-4` | 8 of 8 junk `"nodata":true` with `No data found for "hello": UniProt and Open Targets know no gene or protein by that name. Enter a gene symbol such as KRAS and check the spelling.`; 17 of 17 real names `"nodata":false`, `"flagDisagreements":0` | no false no-data. `KRSA` (literature-only token) is no-data by design (DEC-2). Cost of a no-data run $0.0003–$0.0018 |
| API-08 | AC-6, REQ-7 | concurrency cap | instance with 2 slots: run1 (aborted at 6 s), run2 full, run3 at +1.5 s, run4 at +9 s | ENV-3 | Pass | `API-08-concurrency-cap-and-slot-release.log`, `API-08-run3-busy.log` | run3 `"http":429 … "The demo is busy right now…"` (36 ms); run4 `"http":200,"terminal":"done"`; server log `run … failed: This operation was aborted` | also 2 of 6 simultaneous runs refused on the 4-slot instance (API-07 batch) |
| API-09 | AC-2, REQ-2 | simultaneous visitors | batches of 4 simultaneous runs with distinct visitor IPs (b1…b6 of `API-07f`) | ENV-4 | Pass | `API-07f-final-build-alias-and-junk-matrix.log` | slowest `kras` 45.3 s with 4 at once; all 17 dossiers `terminal: done`, `independentVerified` = `flaggedVerified` | first attempt invalidated (see Round); the shared PubMed queue serializes calls, so latency grows with concurrency but stays ≤ 90 s |
| API-10 | SC-4, AC-10 | source and model outages | `fault.mjs` preload: PubMed 503; trials network error; Open Targets hang; all four sources 503; Token Factory unreachable / 503 / invalid key | ENV-3 | Pass (no crash, always a terminal event) | `API-10-source-and-model-outage-matrix.log`, `API-10-F1…F7-*.log` | `completed` with remaining sources for single outages; `"error":"Model service returned HTTP 401."` for the invalid key; server alive after each | observations O-3, O-4 below |
| API-10b | SC-4, AC-10 | same, final build | UniProt+Open Targets down; all four down; UniProt only; Open Targets hang; PubMed+trials down | ENV-4 | Pass with observation | `API-10b-outage-matrix-final-build.log`, `API-10b-G1…G5-*.log` | G3, G4, G5 → dossiers from the remaining sources; G1, G2 → `No data found for "KRAS": UniProt and Open Targets know no gene or protein by that name…` | O-3: the no-data message blames the spelling when the databases were unreachable |
| API-11 | AC-6, REQ-7 | secrets | `node scripts/check-secrets.mjs --keys <Nebius env>,<Claude baseline key> --also <93 captured files + 11 public URLs>` | ENV-4, ENV-6 | Pass | `API-11-key-leak-check.log` | `checked 3 secret value(s) against 210 repo files, git history and 104 extra target(s)` / `no secret values found` / `exit 0`; planted-key control `LEAK in: /tmp/api-e2e/plant/planted.txt` | covers pages, JS, JSON, a 400 body, server stderr of all my instances, `runs/*.json`; the baseline key printed in the implementation session is not in any file (implementation handoff, Known Risks) |
| API-12 | AC-5, REQ-6 | examples | click each of 4 chips at 3 viewports, list requests after each click; open `/#kras-pancreatic-cancer` as the first navigation | ENV-6, ENV-7 | Pass | `API-13-public-browser-journeys.log` | `"chip":"KRAS · pancreatic cancer","score":"✓ 21 of 21 claims verified","headerMatchesMarks":true,"requests":["GET /examples/kras-pancreatic-cancer.json"],"modelCall":false` (12 of 12) | header count = rendered ✓/! marks in every example |
| API-13 | AC-7, AC-9, REQ-8, REQ-10 | browser, public URL | fresh Chromium profile at 1280×720, 1920×1080, 390×844: landing, examples, deep link, `/eval`; console and exceptions recorded | ENV-6, ENV-7 | Pass | `API-13-public-browser-journeys.log`, `API-13-public-{1280x720,1920x1080,mobile390x844}-*.png` | `"noticeAboveFold":true,"formAboveFold":true,"horizontalOverflow":false` at both desktop sizes; `"rows":7`; `"consoleMsgs":[],"exceptions":[]` | at 390×844 the notice starts at y=843 (`"noticeAboveFold":false`), O-5 |
| API-13b | AC-2, AC-4, AC-9 | browser live run, public URL | type KRAS + pancreatic cancer in the form, submit, sample the page every second | ENV-6, ENV-7 | Pass | `API-13b-public-live-run-browser.log`, `API-13-public-1280x720-live-midrun.png`, `…-live-final.png` | `"score":"✓ 23 of 23 claims verified"`, `"elapsedMs":25372`, steps shown at 3047 ms (6 shown, 3 done) → 5 done at 6140 ms → 6 done at 9157 ms; `"btn":"Build dossier","stepsOpen":false` | metrics line `nemotron-3-super-120b-a12b/25.0 s/$0.0099/13,866 in · 6,372 out tokens/6 tool calls/26 sources` |
| API-14 | AC-9, REQ-10 | public URL HTTP | curl with browser UA: `/`, `/eval`, `/api/health`, JSON, JS, CSS, 404s | ENV-6 | Pass | `API-14-public-url-http-surface.log`, `API-14b-public-url-final-build.log` | `GET / -> 200 text/html … ssl_verify=0`; `GET /.env -> 404`; `GET /% (raw) -> 400`; placeholder `Gene symbol, e.g. KRAS`; AI-crawler UA `-> 403` | HTTPS valid, HTTP/2, CSP, nosniff, no-referrer headers present; 403 for AI-crawler UAs is Cloudflare's, expected per Solution Designer |
| API-15 | AC-9, REQ-5 | stream through Cloudflare | client records arrival time of each NDJSON line through my own tunnel and through the public URL | ENV-5, ENV-6 | Pass | `API-15-streaming-through-cloudflare-tunnel-kras.log`, `API-15b-streaming-through-public-url-her2.log` | tunnel: `+2370ms` six `step … start`, `+2479ms … +6395ms` steps done one by one, `+7776ms` sources, dossier `+22802ms`; public: `+2177ms … +7599ms` steps, `+10016ms` status, dossier `+21931ms` | not buffered |
| API-16 | AC-6, REQ-7 | real `CF-Connecting-IP` | own tunnel → instance with defaults: runs 1–3 from this host, run 4 | ENV-5 | Pass | `API-16-tunnel-run4-refused.log`, `API-16b-header-seen-by-server-through-tunnel.log` | `"http":429 … Live-run limit reached (3 per hour per visitor). The example dossiers below are always available.`; server saw `cf-connecting-ip=<non-loopback, masked> socket=::1` for every request | refusal on the public server itself not exercised on purpose (see Round) |
| API-17 | REQ-7 | lifecycle | client aborts at 6 s; slot released; server alive | ENV-3 | Pass | `API-08-concurrency-cap-and-slot-release.log`, `API-17-run1-aborted-mid-run.log`, `API-17-run4-after-release.log` | `run4 … "http":200,"terminal":"done"` after the abort | no key or request data in the aborted-run log line |
| API-18 | AC-8, REQ-9 | `/eval` data | recompute accuracy, correct, failures, Wilson 95% interval, cost per 1,000, quote-verified rate, label distribution from `eval/results/raw-*.json`; page shows 7 model rows + 12 dossier rows | ENV-4, ENV-6 | Pass | `API-18-eval-numbers-recompute.log` | e.g. `nemotron-super-think … correct 78/78 … CI 0.689,0.850/0.689,0.850 cost/1000 0.492/0.492`, `claude-opus-5-5 … correct 76/76 … match=true` | latency medians follow the code's lower-median convention, within 1–3% of my first average-median pass; the eval itself was not rerun (~$5) |
| API-19 | SC-3, REQ-7 | browser UI states | invalid target in the form; `hello`; second run with 1/hour limit; example after the message | ENV-4, ENV-7 | Pass | `API-19-ui-error-states.log`, `API-19-ui-invalid-input-message.png`, `API-19-ui-no-data-hello.png`, `API-19-ui-limit-message.png` | `"error":"Live-run limit reached (1 per hour per visitor). The example dossiers below are always available."`; `"score":"No data found"`; example opens after (`19 of 21 claims verified`) | wording nit O-6: "below" but the chips are above |
| API-20 | AC-6, REQ-7 | global daily cap | instance with 2/day: three visitors | ENV-4 | Pass | `API-20-global-daily-cap.log` | `"http":429 … The daily live-run budget of this demo is used up. The example dossiers below are always available.` | |
| API-21 | REQ-9 / SC-5 | eval script re-run | not run | — | Not Tested | — | — | costs ~$5 and 30 min, implementation ran it (IMP-14); numbers recomputed instead (API-18) |
| API-22 | AC-9 | other network (phone on mobile data), other browsers | not run | — | Not Tested | — | — | no second network or Safari/Firefox on this host; Ryan opens the link on his phone (Solution Designer) |

## Acceptance-Criteria Proof

| Acceptance-Criteria ID | Critical (`Yes`/`No`) | Proven By Case IDs | Result | For A User-Only Or Accepted-Risk Part: What You Tried And Why It Could Not Be Proven Here |
| --- | --- | --- | --- | --- |
| AC-1 invalid/empty target → readable error, no model call | Yes | API-02, API-03, API-19, API-01 | Proven | — |
| AC-2 three targets complete ≤ 90 s, six sections, ≥ 3 sources, steps visible | Yes | API-04, API-05, API-06, API-09, API-13b, API-15 | Proven | slowest run of the round 45.3 s (4 at once); all 4 source families used in the target runs |
| AC-3 every claim verified/unverified, ≥ 80%, header matches | Yes | API-04, API-04b, API-05, API-12 | Proven | 985 of 1,021 claims (96.5%) over 53 runs, no run below 80%; my independent verifier disagrees with the server's flag in 0 claims; header count equals the rendered marks in 12 of 12 example renderings |
| AC-4 cost, tokens, latency, model shown and equal the run record | Yes | API-04, API-04b, API-13b | Proven | `recordMatchesStream: true` in every checked run; cost = tokens × live price in 53 of 53 |
| AC-5 examples render without a Token Factory call | Yes | API-12 | Proven | only `GET /examples/<file>.json` after each click, 12 of 12 |
| AC-6 4th run refused; keys absent from pages, responses, logs, repo | Yes | API-16, API-08, API-20, API-11 | Proven | 4th-run refusal proven through a real tunnel on my own instance (the public server's counter was kept intact on purpose); REQ-2's restated bound (no hard token cap; time, tool-call and output-token bounds plus the caps above) judged as the Solution Designer wrote it |
| AC-7 responsible-use notice above the fold | No | API-13 | Proven | at 1280×720 and 1920×1080; not above the fold at 390×844 (O-5, not an AC viewport) |
| AC-8 eval table + JSON for ≥ 3 open models, public `/eval` | No | API-18, API-13 | Proven | 6 open settings + Claude Opus 5.5 baseline; numbers recomputed from raw results; page renders 7 + 12 rows publicly |
| AC-9 public URL in incognito, 1280×720 and 1920×1080, other network | Yes | API-13, API-13b, API-14, API-15 | Proven for incognito-equivalent and both viewports; `Only The User Can Check` for the other-network part | tried: fresh Chromium profiles on the public URL, curl through the tunnel, my own tunnel; AI-crawler fetchers get 403 from Cloudflare, so a remote fetch tool is no independent vantage point. A phone on mobile data needs Ryan; the Solution Designer asked him |
| AC-10 unknown target → "no data found" or readable error, no crash | Yes | API-07 (final), API-10b | Proven on `7eda2a2` | earlier builds failed (API-07 rows); outage message caveat in O-3 |

## Validation Confidence Scorecard (Mandatory)

| Confidence Category | Post-Repository Score | Final Score | What Supports It (Case IDs) | Residual Uncertainty | What Could Improve It |
| --- | --- | --- | --- | --- | --- |
| Requirement and acceptance-criteria proof | 80% | 97% | all ACs directly proven apart from the user-only other-network part (scored outside, per the gate) | AC-6 refusal not repeated on the public server's own counter; REQ-3 quote length not enforced (O-2) | Ryan's phone check |
| Changed-boundary execution directness | 78% | 96% | API-04..09, API-13b (real model, real sources, real browser, real tunnel) | none material | — |
| Cross-boundary integration realism and mock gap | 75% | 94% | real Token Factory, 4 public APIs, Cloudflare; outages emulated by fetch fault injection (API-10, 10b) | real outages or 429s from UniProt/NCBI/Token Factory not observed; NCBI limits under many visitors | observing a real rate limit |
| Environment, configuration, identity, and fixture fidelity | 80% | 93% | public server tested directly (API-13/14/15), same code on private instances; visitors on private instances are header-simulated | stage computer's browser and network unknown; `CF-Connecting-IP` forgeable if the port is reachable directly (known risk) | check from the stage machine |
| Failure, edge-case, lifecycle, and recovery evidence | 55% | 92% | API-03, 07, 08, 10, 10b, 17, 20 | outage messages: O-3, O-4; long uptime and the restart loop not soaked; real daily-cap exhaustion on the public server not exercised | fix O-3 and rerun G1/G2 |
| User-surface, browser, and desktop-shell confidence | 70% | 92% | API-12, 13, 13b, 19 with screenshots at three viewports, console clean | Chromium only (Safari/Firefox untested); phone untested; O-5, O-6 | phone/Safari check by Ryan |
| Durable regression coverage quality and relevance | 70% | 92% | 17 unit and HTTP tests incl. `test/http-surface.test.js` (fails on the old server.js, 3 of 3) and implementation's agent tests (fail on the old agent.js) | live-model behavior (AC-2/3/10 on real sources) is only in evidence, not in `npm test`, because it spends money and depends on the public APIs; temporary tools are kept in `evidence/api-e2e-tools/` | a gated live suite (`TD_LIVE=1`) if the project continues |

- Overall post-repository confidence: 73%
- Overall final confidence: **94%**
- Calculation method: simple average of the seven final category scores ((97+96+94+93+92+92+92)/7 = 93.7%). The user-only other-network part of AC-9 is scored outside, per the gate.
- Every critical acceptance criterion directly proven, apart from parts only the user can check or accepted as unverified risk: `Yes`
- Any final applicable category below `90%`: `No`
- Default final confidence target of `95%` met: `No` (94%). The remaining gap is bounded and named: outage wording (O-3), browsers/networks this host cannot provide, and live-model checks that live outside `npm test`. None blocks a stage demo with real gene symbols.
- Confidence-limiting residual risks: O-3 (outage reported as "check the spelling"), only Chromium tested, phone untested, public server's in-memory limits are shared by every visitor and reset on restart, spoofable `CF-Connecting-IP` when the port is reached directly.

## Broader Validation Decision (Mandatory)

- Decision: `Required` — executed
- Execution mode: `Browser` + `Live API` + `Lifecycle` (fault injection) + public tunnel
- Confidence gap or residual risk it addresses, and the expected gain: repository tests (8 unit) exercised neither the HTTP surface, the live model, real sources, Cloudflare nor the page; gain realised: two product defects found (process crash on malformed URLs; confident dossiers for unknown or junk targets) and fixed during the round.
- Browser validation needed, and why or why not: needed; streaming, rendering, viewports and error states are page behavior.
- If `Not Required`: N/A
- If `Blocked`: N/A

## Desktop Application Validation

Not Applicable (web app).

## Persisted-Data Transition Checks

Not Applicable: no persisted data model (`runs/` is a write-only log).

## Compatibility / Legacy Scope Check

- Reviewed requirements/design introduce, tolerate, or ambiguously describe backward compatibility in scope: `No`
- Compatibility-only or legacy-retention behavior observed in implementation: `No`
- Durable coverage added or retained only for compatibility-only behavior: `No`
- If compatibility-related invalid scope was observed, reroute classification used: N/A
- Upstream recipient notified: N/A

## Durable Coverage Changed In The Codebase

- Repository-resident durable coverage added, updated, or removed this round: `Yes`

| Path / Test | Change | Case IDs | For A Removal |
| --- | --- | --- | --- |
| `test/http-surface.test.js` | Added | API-02, API-03 | — |
| `TESTING.md` (repository root, project guideline) | Added | all | — |

- Added or updated paths attached for proportional test-code review: `Not Applicable` (direct low-risk route: `Not Required`)
- Diff or repository evidence supplied for removed paths: none removed.
- Tests added by the implementation engineer for the two fixes (`test/grounding.test.js`, `test/agent-unknown-target.test.js`) were checked to fail on the old code (implementation reports; the http-surface test I verified myself on the old `server.js`: `API-03a`).

## Dependencies Mocked Or Emulated

| Dependency | Method | Why Real Dependency Was Not Used | Confidence Limitation |
| --- | --- | --- | --- |
| UniProt, Open Targets, PubMed, ClinicalTrials.gov outages | `fault.mjs` fetch wrapper (503, network error, hang) | cannot make the real services fail on demand | real outage shapes (429 with Retry-After, partial JSON) not covered |
| Token Factory outage | same wrapper; invalid key against the real API (real 401) | same | — |
| Model endpoint in `test/http-surface.test.js` | `NEBIUS_BASE_URL` → closed local port | durable test must cost nothing and need no network | proves the stream and error path only |
| Visitor identity on private instances | `CF-Connecting-IP` header | one host, one egress IP | real identity proven separately through my own tunnel (API-16) |
| A second network | none | not available | pending Ryan |

## Temporary Methods And Cleanup

| Item | Owned By This Run | Cleanup Action | Result |
| --- | --- | --- | --- |
| private servers A, B, C, D, E, G, own instances in `/tmp/api-e2e/{headcopy,fixcopy,fix2,fix3}` | Yes | processes killed, directories left under `/tmp` | done at the end of the round |
| own cloudflared quick tunnel (pid 22573) to :8789 | Yes | killed | done |
| Chromium profiles | Yes | deleted by `cdp.mjs close()` | done |
| `/tmp/api-e2e/*` tools | Yes | copied into `evidence/api-e2e-tools/` | kept as evidence |
| public demo server (pid 34454) and its cloudflared | No (Solution Designer) | untouched; I sent 2 live runs, the page journeys and read-only requests; one earlier post-fix probe | its in-memory counters were reset by their restart and then used for 2 of my 3 per-IP runs |
| run records in `runs/` of my instances | Yes | in `/tmp/api-e2e/*/runs`, not in the repo | none in the repository tree |

## Observations (not blocking; recommended owner)

- O-1 (resolved in round) crash on malformed URLs; AC-10 unknown symbols; junk words — see API-03, API-07.
- O-2 REQ-3 asks for quotes of 5–40 words; this is a prompt instruction, not enforced: 67 of 1,021 quotes (6.6%) are outside the range (3 to 139 words, most 41–54). Verification still holds (all are checked against the source). Owner: implementation engineer (clip or flag), or Solution Designer to relax REQ-3.
- O-3 When UniProt and Open Targets are both unreachable (or all four sources fail), the run ends with `No data found for "KRAS": UniProt and Open Targets know no gene or protein by that name. Enter a gene symbol… check the spelling` (API-10b G1, G2). The page shows per-step `!` marks, but the sentence blames the visitor. Suggested: if every lookup failed with an error (not zero results), say the databases could not be reached and to retry. Owner: implementation engineer, `Local Fix`.
- O-4 Token Factory unreachable shows `fetch failed` as the error text (API-10 F5); HTTP errors show `Model service returned HTTP 503.`. Readable enough, no leak. Owner: implementation engineer, cosmetic.
- O-5 At 390×844 the responsible-use notice starts at y=843, below the fold of a phone (AC-7 viewports are desktop). Owner: implementation engineer, cosmetic.
- O-6 The limit message says "The example dossiers below are always available" but the chips are above the message (API-19 screenshot). Cosmetic.
- O-7 Operational: a restart of the public node by `pkill -f "node server.js"` also kills any other `node server.js` on the host (it killed my instances at 12:38 CET), and a restart drops in-flight visitor runs and resets limits.
- O-8 Per-IP limit trusts `CF-Connecting-IP`; the port listens on all interfaces (`*:8787`), so a client that can reach it directly can forge the header (known risk in the implementation handoff; not tested as a failure, design says the tunnel is the only ingress).

## Preliminary Classification (On `Fail`)

Round result is `Pass`; the failed cases inside the round (API-03 on `85141a7`, API-07 on `1acbeb0` and `411a0e8`) were `Local Fix` items, fixed by `1acbeb0`, `411a0e8`, `7eda2a2` and re-verified.

## Latest Authoritative Result

- Result: `Pass`
- Criteria not proven, parts only the user can check, or accepted as unverified risk (IDs, with `DEC-*`): AC-9 other-network part (`Only The User Can Check`, Ryan's phone); no `DEC-*` accepted risk. Not tested: API-21 (eval re-run), API-22 (other browsers/networks).
- Evidence decisions requested (criterion, date sent, `DEC-*` once decided): `None` (DEC-1 and DEC-2 are the Solution Designer's own decisions on REQ-2 wording and the junk-word guard, both applied).
- Preliminary classification and recommended owner (on `Fail`): N/A
- Next recipient from `get_handoff_rules` (`Blocked`: none): `/delivery_engineer` (direct route, Medium + Low, no durable test-code review required by policy)
- Notes: public demo on `7eda2a2` at the time of validation; docs-only commits since do not change behavior.
