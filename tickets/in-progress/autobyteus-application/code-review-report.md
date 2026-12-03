# Code Review Report — autobyteus-50 (Proofline as an AutoByteus application)

## Review Round Meta

- Review Entry Point: `Implementation Review`
- Requirements Doc Reviewed As Context: `tickets/in-progress/autobyteus-application/requirements-doc.md` (SR-004; REQ-001..REQ-019, AC-001..AC-015, DEC-001..DEC-008, Scope Guardrail)
- Investigation Notes Reviewed As Context: `investigation-notes.md` (the parts the design cites: BEH-001..BEH-006, the NCBI and Token Factory facts)
- Solution Revision Record Reviewed As Context: `solution-revision-record.md` (SR-001..SR-004)
- Design Spec Reviewed As Context: `design-spec.md` at SR-004 (C1–C6, DS-001..DS-006, ownership map, file mapping, Change Scope)
- Supplemental Task Artifacts Reviewed As Context: `follow-ups.md` (FU-001..FU-004), `evidence/` (IMP-01..IMP-08 logs and all eight screenshots, opened)
- Relevant Solution Revision IDs: SR-004
- Design Review Report Reviewed As Context: `design-review-report.md` (round 2, Pass, AR-007 Low carried; MP-001, MP-002)
- Architecture Review Revision Record Reviewed As Context: `architecture-review-revision-record.md`
- Relevant Architecture Review Revision IDs: ARCH-REV-001, ARCH-REV-002
- Implementation Handoff Reviewed As Context: `implementation-handoff.md` (checks IMP-01..IMP-08, deviations 1–8, known risks)
- Implementation Revision Record Reviewed As Context: `implementation-revision-record.md`
- Relevant Implementation Revision IDs: IR-001, IR-002
- Code Review Revision Record: `tickets/in-progress/autobyteus-application/code-review-revision-record.md`
- Current Code Review Revision ID: `CRR-002`
- Current Review Round: 2
- Review Scope: `Targeted Delta Review`
- Review Scope Evidence (round >1): `git show --stat f881aed`. The 11 changed files are all CR-001's: `agent.js` l.117, `progress.js` l.43, the two `index.html` lines, `main.js` `showStatus`, the new `settings.js` `modelName`, the new `src/page/model-name.js`, `DESIGN.md` (one convention line), and three test files plus the harness. There is no change to the run lifecycle, the route, the commands, the contracts or the workflows. Round-1 evidence for everything else is carried forward.
- Trigger: implementation engineer, IR-002: code commit `f881aed`, handoff/evidence commit `7c322a8` (round 1 was IR-001 `5ccf526`; base `7b6ccdb`; branch `codex/autobyteus-application`, not pushed, REQ-014)
- Prior Review Round Reviewed: 1 (CRR-001, Fail, CR-001)
- Latest Authoritative Round: 2
- Coverage Investigation / Execution Coverage / API/E2E Revision Record / Delivery: N/A (implementation review)
- Failing Scenario IDs / Exact Failing Commands / Failure Evidence Paths: N/A

## Routing Classification Review

- Task size: `Large`
- Architectural risk: `High`
- Selected route: `Implementation Review`
- Independent source review required by the classification: `Yes`
- Classification evidence or correction required: confirmed. The change has a new runtime host (worker backend, WebSocket route, commands), a page rewrite onto the frontend SDK, secrets in the vault, and CI/release. 112 files changed.

## Review Scope

- Changed implementation and behavior reviewed:
  - the backend definition: `index.js`, `dossier-route.js`, `event-sender.js`, `errors.js`, `settings.js`, `commands.js`, `model-client.js`, `agent.js`, `tools.js`, `ask.js`, `fulltext/*`, `sources/ncbi.js`, `lru.js`;
  - the page: `src/frontend/app.js`, `index.html`, and the 13 modules in `src/page/*`;
  - the manifest and config: `application.json`, `autobyteus-app.config.mjs`, `package.json`;
  - CI and release: `.github/workflows/ci.yml`, `release.yml`, `scripts/check-secrets.mjs`;
  - the tests: 19 unit/contract files, `test/page*`, `test/live/*`;
  - the docs: `DESIGN.md`, `TESTING.md`, `RELEASE.md`, `README.md`, `.env.example`, `.gitignore`.
- Files / areas reviewed: all of the above, line by line for `src/backend/*`, `src/page/*`, the workflows and the scan script; the tests by their scenario names and by reading the AR-001/AR-002/AR-003/AR-005/AR-006/AR-007 tests.
- Explicit exclusions:
  - the moved data files (`examples/*.json`, `eval-*.json`): IMP-03 recorded sha256 identity against `7b6ccdb`;
  - `eval/*` beyond its imports (derived consumer, not run as a test, Change Scope);
  - `slides/`.

## Upstream Behavior And Production-Path Basis Confirmation

- Approved requirements basis understood: yes. A node owner installs Proofline from the released package file, enters the Token Factory key (and optionally a model and an NCBI key) on the setup page, and runs dossiers and questions on the page. The same project runs standalone through the devkit. No agent ever handles the key (DEC-003).
- Design-spec behavior map verified against the implementation: yes, DS-001..DS-006 traced from the page triggers into the backend and back (table below).
- Design review report and round confirmed: round 2 Pass. AR-001..AR-006 were resolved in the design and are now verified in code. AR-007 (link cache bound) is implemented: `ncbi-pmc.js` `MAX_CACHED_LINKS = 3000` over `createLru`.
- Behavior-basis status: `Confirmed`
- Changed or newly discovered behavior, if any: none.
- Remaining material ambiguity, if any: none.

| Behavior ID | Current Status | Current Implementation Path And Lifecycle Evidence | Contradicting Or Newly Discovered Evidence |
| --- | --- | --- | --- |
| BEH-001 (REQ-005, 009, 015, 016, 017) | Confirmed | The trigger is the form submit in `main.js`, which calls `live-run.js` `runLive`. That calls `connectWebSocket('/dossier')`, waits on `ready`, and sends one run frame. Backend: `dossier-route.js` `onMessage` (`started` flag; later frames ignored, AR-003), then `runSession`. `runSession` uses `AbortSignal.any([session.signal, AbortSignal.timeout(HARD_STOP_MS)])` (AR-002). It goes through `parseRunFrame` → `readSettings` → `createModelClient` → `start` → `runAgent` → `done`; the catch uses `toProoflineError(...pageClosed)` and sends no event to a closed page (AR-001); `finally` flushes and then closes 1000. `agent.js` throws `SOURCES_UNREACHABLE` when neither gene database answered (REQ-015). `model-client.js` maps a network error to `MODEL_UNREACHABLE` (REQ-016). The notice is visible at 390×844: opened `IMP-04-standalone-mobile-390x844-home.png` (REQ-017). | — |
| BEH-002 (REQ-006, 016) | Confirmed | The chat form submit in `chat.js` `ask` first calls `ensureFulltext`, then `command('ask', {…, paperIds})`. `commands.js` `createAskCommand(75_000)` calls `validateAsk` (≤ 6 ids, `^PMC\d{1,9}$`) and `runAsk`, then returns `{ok:true,…}`; any failure becomes `failure(...)` with a code, so it never throws (AR-006). When `fullText.found < requested`, the page says "Answered from abstracts; full text is being reloaded." and calls `reloadFulltext()` (AR-005). Screenshots `IMP-05-scripted-chat.png` and `IMP-04-…-chat-nokey.png` opened. | — |
| BEH-003 (REQ-006, 018) | Confirmed | When the dossier is shown (`updateAsk` for live runs; on first use for examples), `ensureFulltext` sends `command('readFullText')` → `readFullText` (20 s budget, LRU 120) → `ncbiPmc({ncbiKey})` (link LRU 3000) → `sources/ncbi.js` (one queue, 110/380 ms gap, 429 retried after 1 s and 2 s). "Read N of M" comes from `statusLine(papers, of)`. | — |
| BEH-004, BEH-005 (REQ-007) | Confirmed | `examples.js` fetches `./examples/*` (relative); `eval-view.js` fetches `./eval-*.json`; `main.js` switches the view by hash. Data is byte identical (IMP-03). Screenshots `…-desktop-example.png` and `…-desktop-eval.png` opened. | — |
| BEH-006 (REQ-002, 003, 010) | Confirmed | `application.json`: manifest 5, three C1 fields with the design's kinds, default, `maxLength` and `pattern`. The devkit config enables only queries, commands and WebSockets. `ci.yml`/`release.yml` (below); standalone start shown in IMP-04. | — |
| REQ-004 (no key leaves the vault path) | Confirmed | The key is resolved only in `dossier-route.js`/`commands.js` and passed straight to `createModelClient`, where it lives in a closure and is used only in the `Authorization` header. The NCBI key goes only into the eutils URL, and NCBI errors are `HTTP <status> from <host>`. Tests assert the fake key is absent from events, results, logs and public requests. | — |

## Supported Product Scenario And Reachability Gate (Mandatory)

| Scenario ID | Related Behavior / Contract IDs | Kind | Actor / Initiator | Coherent Goal Or Governing Event | Supported Entry Surface / Event | Scenario Shape | Forward Production Path / Lifecycle | Expected Outcome / Consequence | Independent Evidence | Scenario Validity | Review Use |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| SCN-002 | BEH-001, REQ-005 | User | Node owner | Build a dossier | Page: Build dossier | Normal | DS-001 (above) | Steps, dossier, metrics; errors by code | requirements SCN-002 | Supported Normal Scenario | Use |
| SCN-002-M | BEH-001, REQ-003, DEC-002, DEC-005 | User | Node owner who set the C1 `model` to another Token Factory model | Run a dossier on the chosen model | Setup page `model` field, then page: Build dossier | Normal | `readSettings` → `createModelClient({model})` → `start{model}` → `runAgent` → `status` | The run uses that model; the page states what is happening | DEC-002 "The model stays changeable (a setting: any Token Factory model)"; REQ-003 field; C1 `model` | Supported Normal Scenario | Use |
| SCN-003 | BEH-002, BEH-003 | User | Node owner | Ask about a dossier | Chat panel | Normal | DS-002/DS-003 | Verified answer; full text when read | requirements | Supported Normal Scenario | Use |
| SCN-001/005 | BEH-006 | Operational | Owner / maintainer | Install, configure, release | Package file; setup page; `v*` tag | Normal | C6, workflows | Valid package; release with checksum | REQ-002, REQ-010, REQ-012 | Supported Normal Scenario | Use |
| MP-001 / MP-002 | AR-001, AR-003 | User | Owner closing the tab / a page sending a second frame | Design-review premises | Tab close; frame | Explicit Edge | `session.signal` abort; `started` flag | No crash, no event; later frames ignored | design-review-report MP-001, MP-002 | Supported Explicit Edge Scenario | Use |

### Candidate Finding And Mechanism Gate

| Candidate ID | Observation Or Mechanism | Scenario / Contract ID | Independent Trigger | Forward Path / Lifecycle / Consequence | Evidence | Disposition | Scope | Reason / Proportionate Response |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| C-01 | The run's status texts name Nemotron whatever model is configured: `progress.js` l.43 `'Nemotron is planning the research…'` on `start`, and `agent.js` l.117 `'Nemotron is writing the dossier from N sources…'`. The page also states the running model as a fact in the trust strip (`index.html` l.39, "NVIDIA Nemotron on Nebius Token Factory") and the footer (l.156, "Nemotron 3 Super on Nebius Token Factory"). | SCN-002-M; REQ-003; DEC-002 | Owner sets C1 `model` to e.g. another Token Factory model and builds a dossier | `start{model}` already carries the real id and `client.model` is in `runAgent`, but the page says Nemotron plans and writes. The metrics line then shows the other id: the page contradicts itself about which model produced the dossier, the one fact a model setting exists to control. | Code lines cited; `dossier-route.js` l.32 emits `model: client.model`; the `status` query returns `model`; recorded by implementation as FU-004 | Promote | This ticket | The model setting is this ticket's (REQ-003, C1), and so are these texts as run state. Deferring leaves the delivered setting describing itself wrongly, so FU-004 moves into the ticket as CR-001. The Change Scope freezes only the evaluation numbers and wording (design l.72-76), not run-status text. The fix is a few lines and needs no product decision (below). |
| C-02 | `ncbi-pmc.js` `linkFor` caches `null` for a requested PMID that is absent from the elink response, so a transient elink oddity could pin "no PMC" for that PMID until eviction | SCN-003 | — | Only if eutils returned 200 without the id's linkset | Live elink probe: every `id=` got its own linkset, a miss looks like `{"dbfrom":"pubmed","ids":["1"]}`, and a rate limit is HTTP 429 (handled by retry). No 200-with-error body was observed. | Reject | — | No supported trigger. The cache is the AR-007 design and is bounded (3000). |
| C-03 | `model-client.js` `prices()` takes no caller signal (15 s × 3 attempts) | SCN-002 | — | The run's hard stop (110 s) and the ask deadline (75 s) still end the run, and the result is cached per base URL for 1 h | Code | Reject | — | Bounded by the owning deadlines; no stuck state. |
| C-04 | In `runAsk`, a failed passage lookup (embedding error) gives `passages []` and `found 0`, so the page shows "Answered from abstracts; full text is being reloaded." and reads again | SCN-003 | Embedding service error | The answer comes from abstracts; one harmless extra read | Code | Reject | — | Degrades exactly as the C3 contract says ("never throws"); the extra read is cheap and the next answer recovers. |
| C-05 | With no key, the chat answer says "…to run a dossier." (the KEY_NOT_SET message), and the full-text strip says "Full text could not be read right now…" | REQ-003 | Ask with no key | Screenshot `IMP-04-…-chat-nokey.png` | Screenshot opened | Reject | — | REQ-003 asks for a message "that says where to enter it", and it does. The wording is acceptable and not misleading enough to promote. |
| C-06 | `settings.js` `snapshot.secrets?.nebiusApiKey ?? 'NOT_SET'` | REQ-003 | — | A defensive default for a declared field | Code | Reject | — | Harmless and one line. A missing secret state means "not set". |
| C-07 | `setChatOpen` and `showExample` are exported but only used in their own modules | Engineering contract (no dead code) | — | The functions are used; only the `export` keyword is extra | grep | Reject | — | Not dead code; no consumer confusion. |
| C-08 | `--tree` key scan pattern vs the real Nebius key format | REQ-004, REQ-012 | CI key scan | Must catch a real `v1.<b64url>.<b64url>` key | Real hack-day env file matched by count only (1, value never printed); synthetic keys matched in bare, `KEY=` and quoted forms; `test-key-not-real` did not | Reject (verified good) | — | — |
| C-10 | CR-001 recheck: run status, trust strip and footer with a non-default model | SCN-002-M | Owner sets C1 `model` | `start{model}` → `progress.js` names it; `client.model` → `agent.js` status; `status` query → `main.js` `showStatus` sets the two `[data-model-line]` lines; the default model keeps the shipped markup | Diff `f881aed`. Route test with `meta-llama/Llama-3.3-70B-Instruct` and an exact default-text test. Page subtest `othermodel` (default lines as shipped, then the progress line, strip and footer; no "Nemotron" in `#view-app`/`#foot-app`). Screenshots `IMP-05-scripted-run-othermodel.png` and `IMP-05-scripted-home-othermodel.png` opened: "Llama-3.3-70B-Instruct is planning the research…", and the strip and footer both read "Llama-3.3-70B-Instruct on Nebius Token Factory". Implementer reverted the old text and saw both tests fail. | Reject (resolved) | — | CR-001 resolved behaviorally |
| C-11 | The model-naming rule and the default id now have two owners. `src/backend/settings.js` `DEFAULT_MODEL` + `modelName` and `src/page/model-name.js` `DEFAULT_MODEL` + `modelName` are byte-equal copies, kept equal only by `test/model-name.test.js`. And `agent.js`, a domain module, now imports `modelName` from `settings.js`, the configuration owner. | Engineering contract: `DESIGN.md` l.16 "Dependencies point one way: domain modules (`agent`, …) import no SDK and no configuration; they get a `client` and plain parameters"; Core Principle 15 (one concept, one name/owner) | The change itself (f881aed) | A later change to the naming rule (e.g. another default, a display-name table) has to be made in two files and its test. `agent.js` is the only domain module that imports `settings.js` (grep), the first break of the stated one-way rule. | `grep` of importers of `settings.js`. Devkit `package/frontend-builder.js` and `backend-builder.js` both bundle with esbuild (`bundle: true`), and the page already imports outside `src/frontend` (`app.js` → `../page/main.js`). So one pure module can serve both sides; "the page cannot import the backend" is true of `settings.js` (it imports `errors.js`, a backend owner), not of a shared pure file. | Promote | This ticket | CR-002 (Low): one pure module owns `DEFAULT_MODEL` and `modelName`. It is imported by `settings.js`, `agent.js` and the page, which removes the copy, the copy-equality test and the domain → configuration import. A few lines. The implementer asked whether a different shape was wanted. |
| C-09 | CI `gh release download v1.5.15-beta.8 --pattern '*linux-x64*.AppImage'` from another repository with `github.token` | REQ-012 | Every push | Asset must exist and be downloadable | `gh release view`: `AutoByteus_personal_linux-x64-1.5.15-beta.8.AppImage` exists, and the glob excludes the `.release.json` files; `AutoByteus/autobyteus-workspace` and `AutoByteus/autobyteus-proofline` are both PUBLIC. The devkit `--autobyteus` takes the extracted folder (`autobyteus-installation.js` refuses a packed AppImage), and that is what CI passes. | Reject (verified good) | — | The first real run is still a known risk (Residual Risks). |

## Structural / Design Checks

| Check | Result | Evidence | Required Action |
| --- | --- | --- | --- |
| Task design health assessment is present, evidence-backed, and preserved | Pass | The design's spine (route owns run lifecycle; commands own request/response; settings the only configuration reader; model client the only Token Factory caller) is the code's layout; `DESIGN.md` states it | — |
| Implementation matches approved behavior-defining supplemental artifacts | Pass | C1 fields, C2 event order and codes, C3 `paperIds`/`fullText`, C4 output, C5 status: all match field by field. Deviations 1–8 in the handoff checked. Each is a narrower reading of the design with a reason that holds (e.g. `JSON.stringify` guard in the sender; `found` counted from the cache) | — |
| Data-flow spine inventory clarity and preservation | Pass | DS-001: page → `/dossier` → `runSession` → `runAgent` → events. DS-002/003: page → commands → `runAsk`/`readFullText`. One owner per hop, no side channels | — |
| Ownership boundary preservation and clarity | Fail | Round 2: the model-naming policy and the default id have two owners (`settings.js`, `src/page/model-name.js`) held equal by a test (C-11). Everything else as round 1: the route owns the run signal and hard stop, the sender owns ordering, `errors.js` owns codes | CR-002 |
| Off-spine concern clarity | Pass | LRU, price table, NCBI queue and link cache are module-level owners listed in `DESIGN.md` "State that outlives a run" with their bounds | — |
| Existing capability/subsystem reuse check | Pass | Uses `defineApplication`, `resolveSecret`, `connectWebSocket` and the devkit instead of a custom server. Removed `server.js`, `handlers.js`, `config.js`, `limits.js` | — |
| Reusable owned structures check | Fail | `DEFAULT_MODEL` + `modelName` copied in two files (C-11); otherwise one `createLru`, one `urlLine`/`copyButton` | CR-002 |
| Shared-structure/data-model tightness check | Pass | Event and result shapes are each built in one place (`events.emit` calls in the route and agent, `failure()` in commands). No parallel shapes | — |
| Repeated coordination ownership check | Pass | Key resolution and error mapping are each done once, through `readSettings` and `toProoflineError`, by both the route and the commands | — |
| Empty indirection check | Pass | `commands.js` adds validation, deadline and error mapping, so it is not a pass-through. `index.js` is the required definition entry | — |
| Scope-appropriate separation of concerns and file responsibility clarity | Pass | The 388-line `public/app.js` became 13 page modules, each one concern (state, live run, progress, chat, full text, links, …) | — |
| Ownership-driven dependency check | Fail | Round 2: `agent.js` → `settings.js` (new in f881aed) breaks `DESIGN.md` l.16 "domain modules … import no configuration" (C-11). There are no cycles | CR-002 |
| Visible dependencies check | Pass | The model client, key and signal are passed into `runAgent`/`runAsk`/`readFullText`. Providers are a parameter (`providerList`). Module-level state is declared and documented | — |
| Authoritative Boundary Rule check | Pass | The page uses only `state.backend.{command, query, connectWebSocket}`. Commands call `runAsk`/`readFullText`, not their providers. The route calls `runAgent`, not tools | — |
| File placement check | Pass | `src/backend/*` (worker), `src/page/*` (page logic), `src/frontend/*` (served files), as the file mapping says | — |
| Flat-vs-over-split layout judgment | Pass | Small single-purpose files; none trivially thin except `event-sender.js` (13 lines, a real owner) | — |
| Interface/API/query/command/service-method boundary clarity | Pass | One route, two commands, one query, each one subject; explicit input validation (`parseRunFrame`, `validateAsk`) | — |
| Naming quality and naming-to-responsibility alignment | Pass | Names match their roles: `runSession`, `readSettings`, `resolveKey`, `geneDatabaseAnswered`, `passageSources`, `reloadFulltext` | — |
| No unjustified duplication | Fail | Two copies of the naming rule and the default id (C-11) | CR-002 |
| Patch-on-patch complexity control | Pass | First round; no layered fixes | — |
| Dead code removed in the touched files and modules | Pass | Demo server, limits, NDJSON handlers, `public/eval.html`, env config removed; no `/api/*` callers left (grep) | — |
| Relevant test scenarios and assertions are clear and requirement-aligned | Pass | Test names carry AR/FU/REQ IDs. The AR-001 test closes the page during a real in-flight tool call and checks for no event, no rejection and no key in logs. The AR-002 test checks both the timeout and the page-close-is-not-a-timeout case | — |
| Test fixtures/helpers are reasonably reusable and test structure coherent | Pass | `test/helpers/fetch.js` (fake session, context, network) shared by route/commands; `browser.js` for page tests | — |
| No stale, duplicated, or compatibility-only tests | Pass | Server/limits tests removed with their code | — |
| API/E2E readiness | Pass | Fake-network suite is green (IMP-01 92/92). The live suite is gated (REQ-019). The standalone host runs (IMP-04). Contract shapes are documented in `DESIGN.md` | — |

## Source File Size And Structure Audit (If Applicable)

Effective non-empty lines. "new" means no base file; the page modules replace `public/app.js` (388).

| Source File | Before (base) | After | `>500` | `>220` Delta | SoC / Ownership | Placement | Preliminary Classification | Required Action |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `src/backend/agent.js` | 106 (`src/agent.js`) | 118 | Pass | Pass | see round-2 row | Pass | see round-2 row | — (CR-001 resolved) |
| `src/backend/model-client.js` | (`src/nebius.js`) | 99 | Pass | Pass | Pass | Pass | Pass | — |
| `src/backend/ask.js` | 72 | 76 | Pass | Pass | Pass | Pass | Pass | — |
| `src/backend/fulltext/index.js` | 57 | 60 | Pass | Pass | Pass | Pass | Pass | — |
| `src/backend/fulltext/providers/ncbi-pmc.js` | 26 | 43 | Pass | Pass | Pass | Pass | Pass | — |
| `src/backend/tools.js` | 54 | 59 | Pass | Pass | Pass | Pass | Pass | — |
| `src/backend/dossier-route.js` | new | 52 | Pass | Pass | Pass | Pass | Pass | — |
| `src/backend/commands.js` | new | 47 | Pass | Pass | Pass | Pass | Pass | — |
| `src/backend/settings.js`, `errors.js`, `event-sender.js`, `lru.js`, `sources/ncbi.js` | new | 31, 28, 13, 21, 27 | Pass | Pass | Pass | Pass | Pass | — |
| `src/page/main.js` | 388 (`public/app.js`) | 45 | Pass | Pass | Pass | Pass | Pass | — |
| `src/page/chat.js` | new (from `public/app.js`) | 122 | Pass | Pass | Pass | Pass | Pass | — |
| `src/page/progress.js` | new | 55 | Pass | Pass | Pass | Pass | Pass | — (CR-001 resolved) |
| `src/page/model-name.js` (round 2) | new | 4 | Pass | Pass | Fail: second owner of the naming rule | Pass | Local Fix | CR-002 |
| `src/page/main.js`, `src/backend/settings.js`, `agent.js` (round 2) | 45, 31, 117 | 50, 34, 118 | Pass | Pass | `agent.js` import of `settings.js` (C-11) | Pass | Local Fix | CR-002 |
| `src/page/live-run.js`, `fulltext.js`, `links.js`, others | new | ≤ 103 each | Pass | Pass | Pass | Pass | Pass | — |
| `scripts/check-secrets.mjs` | 34 | 53 | Pass | Pass | Pass | Pass | Pass | — |

## Legacy / Backward-Compatibility Verdict

| Check | Result | Notes |
| --- | --- | --- |
| No backward-compatibility mechanisms in changed scope | Pass | No env-config fallback in the app. `.env.example` is for `eval/` only and says so |
| No legacy old-behavior retention in changed scope | Pass | `/api/*`, NDJSON, visitor limits removed |
| Dead code removed in the touched files and modules | Pass | — |
| Approved persisted-data transition decision is followed | Pass | No persisted data (D-09: no run log) |
| No version-specific dual reads/writes or request-time old-shape fallback | Pass | C3 takes `paperIds` only; no `fulltext` fallback |
| Approved transition mechanics match the reviewed design | Pass | N/A beyond the above |

## Dead / Obsolete / Legacy Items Requiring Removal (Mandatory If Any Exist)

None.

## Docs-Impact Verdict

- Docs impact: `Yes` (already done in this change)
- Why: new runtime host, configuration and release path.
- Files or areas likely affected: `README.md`, `DESIGN.md`, `TESTING.md` and `RELEASE.md` were written and match the code (contract codes, module state table, budgets, release steps). The CR-001 fix needs no doc change beyond what its implementer finds.

## Additional Material Premise Validation (When Required)

### Upstream Design-Review Material-Premise Decisions

| Premise ID | Current Status | Changed Evidence / Reason |
| --- | --- | --- |
| MP-001 (page closes during a run) | Confirmed | Implemented: `toProoflineError(...pageClosed)` returns null; sender `closed`; `onMessage` `.catch(()=>{})`; AR-001 test |
| MP-002 (second frame) | Confirmed | Implemented: `started` flag; AR-003 test |

No new or reclassified premise. CR-001 rests on SCN-002-M, a supported normal scenario (DEC-002, REQ-003).

## Review Scorecard (Mandatory)

- Overall score: 9.4 / 10 (round 2)
- Score calculation note: simple average of the ten rows, for trend only. The decision follows CR-002.

| Priority | Category | Score | Why This Score | What Is Weak / Holding It Down | What Should Improve |
| --- | --- | --- | --- | --- | --- |
| 1 | Data-Flow Spine Inventory and Clarity | 9.6 | DS-001..DS-003 each have one owner per hop; the run signal is owned by the route. CR-001 reuses existing data (`start.model`, `status.model`, `client.model`) and adds no new hop | — | — |
| 2 | Ownership Clarity and Boundary Encapsulation | 9.1 | Route, sender, settings, model client and errors each own one concern; key stays in one closure | CR-002: the naming rule and default id have two owners; `agent.js` (domain) now imports the configuration owner `settings.js`, against `DESIGN.md` l.16 | One pure module owns `DEFAULT_MODEL` and `modelName` |
| 3 | API / Interface / Query / Command Clarity | 9.5 | C2–C5 unchanged and implemented exactly; the fix uses the fields the contracts already carry | — | — |
| 4 | Separation of Concerns and File Placement | 9.5 | Page modules each one concern; `showStatus` is the one place that applies the status answer | — | — |
| 5 | Shared-Structure / Data-Model Tightness and Reusable Owned Structures | 9.1 | One LRU, one link/copy line, one failure shape | CR-002: two byte-equal copies of a policy held together by a test | Single shared module; the test then checks the manifest default and the naming cases once |
| 6 | Naming Quality and Local Readability | 9.5 | `showStatus`, `data-model-line`, `modelName` read clearly | — | — |
| 7 | API/E2E Readiness | 9.4 | 96 fake-network tests (IMP-01 at f881aed); gated live suite; standalone host proven; scripted `othermodel` scenario | Workflows not yet run on GitHub; no real-key run (DEC-003) | First push/tag shows the workflows; API/E2E owns live evidence |
| 8 | Runtime Correctness And Behavioral Fidelity | 9.5 | CR-001 resolved: the run status, strip and footer name the configured model; the default keeps the shipped text (tests and screenshots) | — | — |
| 9 | No Backward-Compatibility / No Legacy Retention | 9.7 | Demo server, limits, NDJSON and env config removed cleanly | — | — |
| 10 | Cleanup Completeness | 9.4 | Removed files have no callers | `test/model-name.test.js` exists to keep a copy in sync (goes away with CR-002) | — |

## Findings

### CR-001 — `Local Fix` — Medium — category 8 — the page names Nemotron whatever model is configured

- Status (round 2): **Resolved** in `f881aed` (see CRR-002 and C-10). The start line uses `start.model`, the writer status uses `client.model`, and the strip and footer use `status.model`. The default model keeps the shipped text. The route test, page test and screenshots were checked.

### CR-002 — `Local Fix` — Low — categories 2 and 5 — the model-naming rule has two owners, and a domain module now imports the configuration owner

- Candidate: C-11. Contract: `DESIGN.md` l.16 ("Dependencies point one way: domain modules (`agent`, …) import no SDK and no configuration; they get a `client` and plain parameters"), and one concept, one owner (Core Principle 15).
- Where:
  - `src/backend/settings.js` adds `modelName` beside `DEFAULT_MODEL`;
  - `src/page/model-name.js` repeats both, byte for byte;
  - `test/model-name.test.js` exists to keep the two equal;
  - `src/backend/agent.js` l.5 `import { modelName } from './settings.js'` makes agent the only domain module that imports `settings.js`.
- Problem:
  - Any later change to how the model is named, or to the default, has to be made twice, with a test as the only guard.
  - The new import breaks the one-way dependency rule this ticket wrote into DESIGN.md.
  - The stated reason ("the page cannot import the backend") holds for `settings.js`, which imports `errors.js`. It does not hold for a pure shared file. Both sides are esbuild bundles (devkit `frontend-builder.js` / `backend-builder.js`, `bundle: true`), and the page already imports outside `src/frontend/`.
- Required action:
  - Move `DEFAULT_MODEL` and `modelName` into one pure module with no imports, at a path both sides can use (for example `src/shared/model-name.js`; the location is your call).
  - Import it from `settings.js` (default), `agent.js` (name) and the page (`main.js`, `progress.js`), and delete `src/page/model-name.js` and the copy in `settings.js`.
  - Narrow `test/model-name.test.js` to the manifest default equalling `DEFAULT_MODEL` and the naming cases once.
  - Update the `DESIGN.md` "Naming the model" line. If the shared file lives outside `src/page/`, add it to the isolation test's scanned files.
  - Rerun `npm test` and `build` + `validate`, since the bundle inputs change.

## Follow-ups

- Follow-ups this review added: None (rounds 1 and 2). FU-004 was moved into this ticket as CR-001 and is now resolved.

## Classification

- `Local Fix` (CR-002). CR-001 is resolved.

## Recommended Recipient

- `/implementation_engineer` (Local Fix, per `get_handoff_rules`). After the fix: code review (targeted delta), then API/E2E.

## Residual Risks

- The workflows have not run on GitHub. The commands were run by hand (IMP-02, IMP-06), and the asset name and repository visibility are verified here (C-09). The first push or tag is the real test.
- No real-key dossier has run (DEC-003: no agent holds the key); the gated live suite (REQ-019) is the path for API/E2E with the owner.
- Only Chromium was used; the node's isolation frame has not been seen with real install-from-file (known risk in the handoff).

## Latest Authoritative Result

- Review Decision: `Fail`
- Review Entry Point: `Implementation Review` (round 2, Targeted Delta Review)
- Supported Product Scenario Gate: `Pass`
- Material-Premise Gate: `Pass`
- Score Summary: 9.4 average. Categories 2 and 5 are at 9.1 (CR-002); every other category is ≥ 9.4. CR-001 is resolved (category 8 back to 9.5).
- Failure Origin (when applicable): implementation (CR-002, `Local Fix`)
- Recommended Recipient (when applicable): `/implementation_engineer`
- Notes:
  - Round 2 reused the implementer's IMP-01..IMP-07 reruns at `f881aed`; IMP-08 stands from `5ccf526` because nothing it exercises changed.
  - I opened both new screenshots.
  - Nothing is pushed (REQ-014).
