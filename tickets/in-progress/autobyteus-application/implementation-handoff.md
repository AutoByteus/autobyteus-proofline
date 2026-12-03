# Implementation Handoff — Proofline as an AutoByteus application (autobyteus-50)

Worktree: `/home/autobyteus/workspace/autobyteus-proofline`, branch `codex/autobyteus-application` (from `main` = `22e161b`), finalization target `origin/main`.
Code commits: `5ccf526ad1eac5497b90a58fa4644cbffdac221c` (initial implementation, IR-001), `f881aed303f394716a1a7dcfdf4dcd1a6459120e` (CR-001 fix, IR-002) and `639cc7251af0bdcfcabacdcee99c0c5b2ff881b8` (CR-002 fix, IR-003; current). The documents and evidence of each round are committed on top of the code commit (the last commit of the branch holds only files under `tickets/in-progress/autobyteus-application/`).

## Upstream Artifact Package

- Upstream review applicability and handoff-rule result: independent architecture review was selected (Large / High). ARCH-REV-001 failed (SR-003, 9.0); ARCH-REV-002 on SR-004 passed (9.9/10). `get_handoff_rules` returned `/code_reviewer` for a complete Large / High implementation.
- Requirements doc: `/home/autobyteus/workspace/autobyteus-proofline/tickets/in-progress/autobyteus-application/requirements-doc.md`
- Investigation notes: `/home/autobyteus/workspace/autobyteus-proofline/tickets/in-progress/autobyteus-application/investigation-notes.md`
- Solution revision record: `/home/autobyteus/workspace/autobyteus-proofline/tickets/in-progress/autobyteus-application/solution-revision-record.md`
- Design spec (required on every route): `/home/autobyteus/workspace/autobyteus-proofline/tickets/in-progress/autobyteus-application/design-spec.md` (SR-004)
- Supplemental task artifacts: `follow-ups.md` and `handoff.md` in the same folder (FU-004 was found here and moved into this ticket as CR-001).
- Design review report: `/home/autobyteus/workspace/autobyteus-proofline/tickets/in-progress/autobyteus-application/design-review-report.md`
- Architecture review revision record: `/home/autobyteus/workspace/autobyteus-proofline/tickets/in-progress/autobyteus-application/architecture-review-revision-record.md`
- Triggering rework report, revision record, or evidence, when applicable: `/home/autobyteus/workspace/autobyteus-proofline/tickets/in-progress/autobyteus-application/code-review-report.md` and `code-review-revision-record.md` (CRR-001, Fail, Local Fix CR-001; CRR-002, Fail, Local Fix CR-002, a Low finding on the IR-002 delta). The round-1 inputs stay as they were: the two review documents above had uncommitted round-2 updates, which are in the code commit `5ccf526`.

## Current Implementation Summary

Proofline is now one project that installs as an AutoByteus application and runs standalone with `autobyteus-app start`. The hackathon domain code moved under `src/backend/` with its history (`git mv`), took its settings as explicit parameters instead of a process-wide `config`, and is exposed through `defineApplication` (contract 7): a `status` query, `ask` and `readFullText` commands, and a `/dossier` WebSocket route. The page (`src/page/`, `src/frontend/`) talks to it only through the SDK transport. Release is by tag: `.github/workflows/release.yml` builds `proofline-<version>.tar.gz` and its SHA-256.

- Implementation cycle: `Rework` (IR-002 after CRR-001, IR-003 after CRR-002; IR-001 was the initial implementation)
- Implementation revision record: `/home/autobyteus/workspace/autobyteus-proofline/tickets/in-progress/autobyteus-application/implementation-revision-record.md`
- Current implementation revision ID: `IR-003`
- Related solution revision IDs: `SR-004` (SR-001..SR-003 history)
- Related architecture-review revision IDs: `ARCH-REV-001`, `ARCH-REV-002`
- Related code-review revision IDs: `CRR-001`, `CRR-002`
- Related API/E2E revision IDs: `N/A`
- Related delivery revision IDs: `N/A`
- Triggering finding IDs: `CR-001` (IR-002), `CR-002` (IR-003). For IR-001 there was none: AR-001..AR-006 were resolved in SR-004 and are implemented here; AR-007 is carried, see below.

### What is in the commit

- **Backend (`src/backend/`)**: `index.js` (composition), `settings.js` (reads the configuration once per call: key state, model, NCBI key; maps `NOT_SET` → `KEY_NOT_SET`, anything else → `KEY_UNAVAILABLE`), `dossier-route.js` (first frame only; `onMessage` returns at once and runs `runSession` detached; hard stop at `HARD_STOP_MS` = 110 s; page close ends the run without an error event), `event-sender.js` (`emit` synchronous, sends chained, a failed send closes the channel and drops later events, never rejects), `commands.js` (`ask` with its own 75 s deadline, `readFullText`, `status`; results `{ok:true,...}` or `{ok:false,code,message}`, never an exception), `errors.js` (`ProoflineError`, `toProoflineError` with the order pageClosed → deadline → known error → `FAILED`), `model-client.js` (explicit `{apiKey, baseUrl, model}`; network failure → `MODEL_UNREACHABLE`; HTTP status → `MODEL_ERROR`), `lru.js`, `sources/ncbi.js` (one NCBI queue: key-aware gap, 429 retry 1 s / 2 s), `fulltext/request.js`.
- **Page**: `src/frontend/app.js` (`startApplication` → `startPage`), `src/frontend/index.html` (one `#app-root`, one `<template id="page-template">` cloned in `onBootstrapped`, because the SDK overwrites the root's markup while starting), `src/page/*.js` (each under 125 lines), the evaluation as a second view of the same page, source URLs shown as text with a copy button.
- **Package**: `application.json` (manifest 5; C1 fields), `autobyteus-app.config.mjs`, `package.json` (0.2.0), lockfile, `pnpm-workspace.yaml`, `LICENSE` (Apache-2.0, text unmodified), `.github/workflows/{ci,release}.yml`.
- **Removed**: `server.js`, `src/config.js`, `src/limits.js`, `src/handlers.js`, `probes/`, `public/eval.html`, `public/app.js`, `public/eval.js`, the HTTP-surface and limits tests.
- **Docs**: `README.md`, `DESIGN.md`, `TESTING.md`, `RELEASE.md` rewritten for the application.

### IR-002: CR-001, the page names Nemotron whatever model is configured (Local Fix)

The model is a setting (REQ-003, C1), but the run status and the page's model statements said Nemotron. Now the page and the status name the model that is set; the default model keeps today's text exactly, another model is named by its id without the vendor prefix (`meta-llama/Llama-3.3-70B-Instruct` → `Llama-3.3-70B-Instruct`). Commit `f881aed`; 96 tests pass (4 new).

- `src/backend/agent.js`: the writer status uses `modelName(client.model)` (from `src/shared/model-name.js`, see IR-003).
- `src/page/progress.js`: the first progress line uses the `model` of the `start` event (from `src/shared/model-name.js`).
- `src/frontend/index.html` + `src/page/main.js`: the trust strip and the footer carry `data-model-line`; `showStatus()` (was `showSetupHint`) takes the model from the `status` query and, only when it is not the default, replaces both lines with `<name> on Nebius Token Factory`. With the default, or when the status cannot be read, the markup stays as shipped (checked against the hackathon `public/index.html`, IMP-03).
- Left alone, as the review said: README, the meta description and the evaluation view.
- In IR-002 the default id and the naming rule existed twice (the page cannot import the backend), held equal by a test. CRR-002 (CR-002) asked for one owner: see IR-003.
- Tests: route test with the default model (exact status text) and with another model (status text names it, start event carries it); page test with the scripted client (default: the two lines as shipped; `othermodel`: first progress line, trust strip, footer, and the app view and its footer contain no "Nemotron"). With the old behavior put back, the route test and the page test fail (checked), then restored.
- Docs: `DESIGN.md` Conventions has a "Naming the model" entry. FU-004 stays in `follow-ups.md` marked as moved into this ticket.

### IR-003: CR-002, one owner for the default model and its name (Local Fix)

CRR-002 resolved CR-001 and found one Low problem in its delta: the naming rule and `DEFAULT_MODEL` had two owners (`settings.js` and `src/page/model-name.js`), kept equal only by a test, and `agent.js` imported `settings.js`, the configuration owner, which DESIGN.md says domain modules do not do. Commit `639cc72` (13 files, 28 insertions, 36 deletions); 96 tests pass.

- **New `src/shared/model-name.js`**: `DEFAULT_MODEL` and `modelName`, pure, no imports. The devkit bundles each side with esbuild (`bundle: true`), so both bundles take it in (the built `entry.mjs` and `ui/app.js` each hold one copy of the module and no import of it; IMP-02).
- **Imports**: `settings.js` (the default for an unset model), `commands.js` (the default in the status fallback), `agent.js` (the run status), `main.js` and `progress.js` (the page). `src/page/model-name.js` and the copy in `settings.js` are deleted; `settings.js` no longer exports `DEFAULT_MODEL` or `modelName`.
- **`agent.js` imports no configuration owner again**: the domain modules (`agent`, `ask`, `tools`, `verify`, `input`, `cost`, `model-client`, `sources/*`, `fulltext/*`) import no `settings.js`, no SDK and no `context.configuration`; only `commands.js` and `dossier-route.js` import `settings.js` (grep recorded at the end of `IMP-07-review-findings-tests.log`).
- **Tests**: `test/model-name.test.js` is cut to the naming cases once (default → `Nemotron`; four other shapes). The check that the manifest's default equals `DEFAULT_MODEL` stays where it already was, in `test/manifest.test.js` (now importing the shared module), so it is not written twice. `test/settings.test.js` imports `DEFAULT_MODEL` from the shared module. `test/isolation.test.js` also scans `src/shared/*` (it runs in the page).
- **Docs**: `DESIGN.md` (the one-owner list, the one-way rule, "Naming the model") and `README.md` (layout) name `src/shared/model-name.js`.
- **Found while checking where the shared file sits (FU-005)**: the devkit's `dev` watches only `application.json`, the config, `src/frontend` and `src/backend`; it does not watch `src/page` (so since IR-001) or `src/shared`, which the entries import. I checked with the devkit's own watcher: touching `src/page/main.js` or `src/shared/model-name.js` triggers no rebuild; touching `src/frontend/app.js` or `src/backend/agent.js` does. `README.md` said `npm run dev` rebuilds on change; commit `6dae555` (README only, the code under test stays `639cc72`) now names what is watched and the workaround (save a file under `src/frontend`, e.g. `touch src/frontend/app.js`). The devkit cannot be changed here, so `FU-005` is recorded in `follow-ups.md` (a Proofline-side alternative would be moving `src/page` under `src/frontend`, which the design places in `src/page`). Not run: `autobyteus-app dev` itself.

### AR-007 (Low, carried from ARCH-REV-002): the PubMed → PMC link cache bound

Implemented in `src/backend/fulltext/providers/ncbi-pmc.js`: `MAX_CACHED_LINKS = 3000`, least recently used PMIDs go first, misses are cached too, and a request larger than the bound is answered whole (the answer is built from the fresh and cached maps, not read back from the cache). Test: `AR-007` in `test/ncbi.test.js`. The project's `DESIGN.md` states the bound in its module-level state table.

**Note for the Solution Designer:** the design spec's "Module-level state (AR-005)" table (design-spec.md, line 278) does not yet state this bound. Please add "link cache: LRU 3,000 PMIDs, misses cached" when you next revise the spec. No code change follows from it.

## Routing Classification (Mandatory)

- Task size (`Small`/`Medium`/`Large`): `Large`
- Architecture risk (`Low`/`High`): `High`
- Design classification section / evidence reference: design-spec.md, "Task Size And Architectural Risk (Mandatory)" (SR-004; confirmed by ARCH-REV-002)
- Classification confirmed or changed: `Confirmed`
- Evidence and rationale for confirmation or change: the implementation touches what the design named as the risk: a provider key read from the vault and kept out of the page, prompts, logs, events and the package (tests assert it per path; key scan clean); a new page ↔ backend contract (a WebSocket route, two commands, a query; 96 tests); and a new release pipeline. No new impact was found; nothing in the framework needed a change.
- Selected route (`Direct API/E2E`/`Code Review`/`Solution Designer`): `Code Review` (`/code_reviewer`)
- Lightweight implementation self-review completed for the direct route: `Not Applicable` (Large / High goes to the independent reviewer)
- New design impact or escalation trigger: `None`. The three escalation triggers of the design (a framework change, a frame or body over the limits, a key in any output) did not occur: the `sources` event of the four saved real runs is 31–44 KB (the largest saved run, with its dossier, is 55 KB; eight tool calls bound the sources), against the 1 MiB frame limit, and the route has no size guard of its own, as designed; the ask body is bounded at 150 KB; and the key appears in no event, result, log line or package file.

## Reviewed Behavior Implementation Trace

| Behavior ID | Approved Change / Preserved Outcome | Implemented Production Path / Key Files | Result / Notes |
| --- | --- | --- | --- |
| BEH-001 (REQ-005, 009, 015, 016, 017): run a dossier | Same pipeline, progress steps, per-run budgets (8 tool calls, 45 s loop, 90 s run, 110 s hard stop, 60,000 tokens); no per-visitor limits; outage messages (FU-001, FU-003); notice visible at 390×844 (FU-004) | `src/page/live-run.js` → `connectWebSocket('/dossier')` → `src/backend/dossier-route.js` (`parseRunFrame`, `runSession`) → `settings.js` → `model-client.js` → `agent.js` (`runAgent`) → `tools.js`, `sources/*`, `verify.js`; events through `event-sender.js`; errors through `errors.js`; page: `run-view.js`, `progress.js`, `dossier-view.js` | Implemented. Event order is the C2 order (see Deviations). Scripted-client page and route tests pass. Not exercised: a real dossier with a real key (DEC-003). IMP-01, IMP-04, IMP-05, IMP-07 |
| BEH-002 (REQ-006, 016): ask about a dossier | Answer only from the sources, quotes verified, history of 4 pairs; `paperIds` instead of `fulltext`; 75 s deadline; never an exception | `src/page/chat.js` → `command('ask')` → `src/backend/commands.js` (`createAskCommand(deadlineMs)`) → `ask.js` (`validateAsk`, `runAsk`) → `fulltext/index.js` (`passageSources`) | Implemented. `fullText: {requested, found}` makes a cache miss visible; the page says so and re-reads. IMP-01, IMP-05, IMP-07 |
| BEH-003 (REQ-006, 018): full text | Open-access papers read when the dossier is shown; NCBI key when set; link cache; 429 retry | `src/page/fulltext.js` → `command('readFullText')` → `commands.js` → `fulltext/index.js` (`readFullText`; LRU 120 papers) → `providers/ncbi-pmc.js` (link cache, 3,000), `providers/europepmc.js`, `sources/ncbi.js` (queue), embeddings in `model-client.js` | Implemented. Second read of the same PMIDs makes no elink call (test). IMP-01, IMP-07 |
| BEH-004, BEH-005 (REQ-007): examples and the evaluation view | Same data and wording; raw results stay in the repository, not in the package | `src/frontend/examples/*`, `src/frontend/eval-*.json` (moved, unchanged), `src/page/examples.js`, `src/page/eval-view.js`, view switch in `main.js` | Implemented. Data files are byte identical (sha256 against `7b6ccdb`); `eval-view.js` differs from `eval.js` only in imports, `./` fetch paths and a `loadEval()` wrapper. IMP-03, IMP-04 |
| BEH-006 (REQ-002, 003, 010): install, set up, standalone, release | Manifest 5 with the three C1 fields; package file `proofline-<v>.tar.gz` with `applications/proofline/` and `README.md`; standalone start; CI and release workflows | `application.json`, `autobyteus-app.config.mjs`, `package.json`, `.github/workflows/*`, `README.md`, `RELEASE.md` | Implemented as far as it can be checked without the owner's key and a node with install-from-file: build and `validate` pass on beta.8; archive step reproduced by hand; standalone start works and shows `KEY_NOT_SET`. IMP-02, IMP-04, IMP-06 |
| REQ-004 (key never leaves the vault path) | No key in page, prompt, log, saved run, package, repository | `settings.js` (`resolveKey` only inside the backend call), `model-client.js` (key only in the header), `errors.js` (messages carry no key) | Tests assert the fake key is absent from every event, result, log line and the public-database requests; key scan of the tree and of the built package is clean. IMP-01, IMP-03 |
| REQ-001, 011, 012, 014, 019 | Own repository, history kept, docs, CI, gated live suite | git history (`git mv`; tags `live-at-cutoff`, `live-pre-ui-polish` untouched; `eval/results/*` and `slides/` unchanged), `README.md`, `DESIGN.md`, `TESTING.md`, `RELEASE.md`, `test/live/dossier.live.test.js` | Implemented. Live suite skips with its reason. IMP-03, IMP-08 |

- Changes stayed within the requirements doc's Scope Guardrail: `Yes`

## Key Files Or Areas

Review first (most risk): `src/backend/dossier-route.js`, `event-sender.js`, `errors.js`, `settings.js`, `commands.js`, `model-client.js`, `agent.js` (end of the run: grounding, `SOURCES_UNREACHABLE`, abort checks), `sources/ncbi.js`, `fulltext/providers/ncbi-pmc.js`, `fulltext/index.js`, then `src/page/main.js`, `live-run.js`, `chat.js`, `fulltext.js`, `src/frontend/index.html`, then `application.json`, `autobyteus-app.config.mjs`, `.github/workflows/*`, `scripts/check-secrets.mjs`.

Moved, logic unchanged apart from explicit parameters: `input.js`, `verify.js`, `cost.js`, `sources/{uniprot,opentargets,trials,match,http}.js`, `fulltext/{jats,embed}.js`, `fulltext/providers/europepmc.js`.

Tests: `test/*.test.js`, helpers in `test/helpers/` (fake `fetch`, fake session and context, a CDP driver without npm dependencies), the page harness in `test/page/harness-entry.js`.

## Important Assumptions

- The framework behaves as the design's probes showed (beta.8): `resolveSecret` → `NOT_SET`/value, frames stream incrementally, the page can fetch its own files with relative URLs under `Origin: null`, the worker redacts exact secret values. None of this was re-probed on a real node; the page was run in the standalone host only.
- A cache miss on `paperIds` (restart, eviction, a second worker) is handled by answering from the abstracts and re-reading, not by failing (AR-005).
- The standalone configuration command (autobyteus-39) and install-from-file (autobyteus-46) are not in a release I could use (RSK-001, RSK-003).

## Known Risks

- **`npm run dev` does not rebuild on edits under `src/page` or `src/shared`** (devkit watch list, FU-005); the README gives the workaround.
- **No live dossier, no real key.** I had no Nebius key (DEC-003: Ryan enters it himself). So no real model answer was seen through the page; the run, the chat and the errors were checked with a fake network and a scripted client, and the standalone host with no key. The key-dependent acceptance (AC-003 install, AC-004, AC-005, AC-007 on live traffic, AC-008, AC-015) is for API/E2E and the owner.
- **Workflows have not run on GitHub.** `ci.yml` (AppImage download with `GH_TOKEN`, extract, `validate`) and `release.yml` (`gh release create`) are untested as workflows; the commands inside were run by hand (IMP-02, IMP-06). A first push or tag will show any mistake.
- **The trust strip and footer show the default wording for a moment** when another model is set: they change when the `status` query answers (a few hundred ms in the standalone host). If the status cannot be read they keep the default wording.
- **`scripts/check-secrets.mjs` needs a git checkout** (it lists files with `git`). In a plain copy it ends with a stack trace instead of a message. CI always runs in a checkout; not changed.
- **`npm ci` prints "2 low severity vulnerabilities"** in the dev tree; `npm audit` and `npm audit --omit=dev` report 0 on the same install. The runtime dependencies are the two SDKs, which are bundled.
- **Chromium only** for the rendered checks; no Safari or Firefox.
- The page's model naming for another model was checked with the scripted client; a real node with the model set was not (the owner enters it).
- The `Function ↗` links work in the standalone host but do nothing inside a node page (no popups, FU-002); the source URL beside each is shown as text with a copy button.
- The chat's key message reads "…to run a dossier." also when the question came from the chat (C2 wording reused for `ask`).
- The LICENSE keeps the standard Apache appendix text; no copyright holder is invented.

## Task Design Health Assessment Implementation Check

- Reviewed change posture: port onto a new host (Feature + Refactor)
- Reviewed root-cause classification: a single-process demo assumption (one key, one host, public visitors)
- Reviewed refactor decision (`Refactor Needed Now`/`No Refactor Needed`/`Deferred`): `Refactor Needed Now`
- Implementation matched the reviewed assessment (`Yes`/`No`): `Yes`
- If challenged, routed as `Design Impact` (`Yes`/`No`/`N/A`): `N/A`
- Evidence / notes: no module reads a process-wide config any more (`grep -rn "process.env" src` finds none); settings are read once per call by `settings.js` and passed down; `config.js` and `limits.js` are gone; the per-run budgets are constants of `agent.js`.

## Legacy / Compatibility Removal Check

- Backward-compatibility mechanisms introduced: `None`
- Legacy old-behavior retained in scope: `No`
- Dead code in the touched files and modules removed (Core Principle 7): `Yes` (unused exports `cacheEntry`, `MAX_CACHED_PAPERS`, `EMBEDDING_MODEL` made private or removed; the old `fulltext` request field, `eval.html`, the demo server and its limits are removed)
- Dead code found elsewhere, added to `follow-ups.md`: None
- Shared structures remain tight (no one-for-all base or overlapping parallel shapes introduced): `Yes` (`ProoflineError` has one shape; commands return one of two result shapes; the LRU, the NCBI queue and the model naming rule with the default model id (`src/shared/model-name.js`) have one owner each)
- Canonical shared design guidance was reapplied during implementation, and file-level design weaknesses were routed upstream when needed: `Yes`
- Deviations from a design principle decided during implementation, each with the principle and why the reason holds for this case: `None`
- Changed source implementation files stayed within proactive size-pressure guardrails: `Yes`. Largest source file: `eval/writer-compare.js` 158 non-empty lines; largest in `src`: `chat.js` 122; `style.css` (440 lines, a stylesheet, already that size) is the only file over 300. The only file with a changed-line delta over 220 is the removed `public/app.js`, which is replaced by the split page modules.
- Notes: none

## Persisted Data Transition Check (When Applicable)

- Approved decision: `Not Affected`
- Design-spec decision reference: design-spec.md, "Persisted Data / State Transition Decision" (D-09: no run log on a node)
- Implementation follows the approved decision without an unapproved migration or version-specific runtime fallback: `Yes`
- Direct-use evidence or discard/rebuild result: the only state is worker-lived (paper cache LRU 120, link cache LRU 3,000, NCBI queue, price table per base URL for 1 h); nothing is written to disk.
- Migration implementation and focused checks: `N/A`
- Deviation from the reviewed transition decision: `None`

## Environment Or Dependency Notes

- Node v22.23.5, npm 10.9.9, Linux 6.12 (container). Install with `npm ci --include=dev`: the devkit is a dev dependency and `NODE_ENV=production` skips it (FU-001 of the ticket).
- Runtime dependencies: `@autobyteus/application-sdk-contracts` and `@autobyteus/application-backend-sdk` ^0.1.1; dev: `@autobyteus/application-devkit` ^0.1.1 (esbuild comes with it).
- Engine for `validate`: AutoByteus 1.5.15-beta.8, extracted AppImage at `/tmp/proofline-probe/autobyteus/squashfs-root` (scratch, not in the repository).
- Browser for the page checks: system Chromium (headless, over CDP, no npm dependency).
- Scratch outside the repository: `/tmp/proofline-clean` (a `git archive` of `639cc72` with `npm ci`), `/tmp/proofline-evid` (scripts and screenshots). The servers I started are stopped.

## Checks Run

All rerun after the CR-002 fix on commit `639cc7251af0bdcfcabacdcee99c0c5b2ff881b8`, in a clean copy (`git archive 639cc72`, `npm ci --include=dev`), except IMP-08, which stands from `5ccf526` because nothing under `test/live` or in `package.json` changed. The evidence files of IMP-01..IMP-07 were overwritten with the new results; the earlier results (`5ccf526`, `f881aed`) are in the history of the files (commits `c299753`, `7c322a8`). Evidence folder: `/home/autobyteus/workspace/autobyteus-proofline/tickets/in-progress/autobyteus-application/evidence/`.

| Check ID | Command Or Steps | Commit Tested | Environment | Code It Exercises | Behavior / Criteria IDs | Result (`Pass`/`Fail`) | Evidence Files | Look For |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| IMP-01 | `npm test` (node:test; unit, backend contract, rendered page, manifest and isolation, key scan) | 639cc72 | Linux, Node 22.23.5, headless Chromium | all of `src/`, `scripts/check-secrets.mjs`, `application.json` | BEH-001..006, REQ-003, 004, 008, 015, 016, 018, AC-012, AC-014, CR-001, CR-002 | Pass | `IMP-01-npm-test.log`, `IMP-01-npm-test.excerpt.log` | `# tests 96`, `# pass 96`, `# fail 0`, `# skipped 0`; `ok 79 - the rendered page`; `ok 24 - CR-001: another configured model is named in the run status…`; `ok 7 - CR-001: the default model keeps the shipped wording…`; `ok 71 - the default model keeps the name the page shipped with`; `ok 72 - another model is named by its id without the vendor prefix` |
| IMP-02 | `npm run build`, then `npx autobyteus-app validate --package-root dist/importable-package --autobyteus <beta.8 engine>` | 639cc72 | as above, AutoByteus 1.5.15-beta.8 | `application.json`, `autobyteus-app.config.mjs`, the bundle | BEH-006, REQ-002, 003, AC-001 (build part) | Pass | `IMP-02-build-validate.log` | `Package is valid: /tmp/proofline-clean/dist/importable-package`; 16 package files; `proofline Proofline manifest 5 icon ui/logo.svg`; for both `backend/dist/entry.mjs` and `ui/app.js`: `marker "// src/shared/model-name.js"=1, default model id=1, import of ../shared=0` |
| IMP-03 | `node scripts/check-secrets.mjs --tree`; scan of the built package; file-name checks of RELEASE.md; sha256 of moved data against `7b6ccdb`; notice wording; diff of `eval.js` against `eval-view.js` | 639cc72 (repository working tree for the scan) | as above | whole tree, package, moved files | REQ-004, 007, 014, AC-007 (static part), AC-011 | Pass | `IMP-03-key-scan-and-unchanged-data.log` | `no secret values found`; `key-shaped values: 0`; nine `same` lines; `eval/results` and `slides` diff empty; tags `live-at-cutoff live-pre-ui-polish` |
| IMP-04 | The standalone host (`autobyteus-app start --port 18932 --data-dir <empty>`, no key configured) and headless Chromium over CDP: home, saved example, chat, evaluation view, live run, 390×844 | 639cc72 | as above; the page is not isolated in a standalone host | `src/frontend/*`, `src/page/*`, `status` query, `/dossier` route and `ask` command with no key | BEH-001, 002, 004, 005; REQ-007, 017; AC-006, AC-013 | Pass | `IMP-04-standalone-page.log`; `IMP-04-standalone-desktop-home.png`, `…-mobile-390x844-home.png`, `…-desktop-example.png`, `…-desktop-chat-nokey.png`, `…-desktop-eval.png` | `"setupNote":true`, `"chips":4`; the real status query returns the default model, so `["NVIDIA Nemotron on Nebius Token Factory","Nemotron 3 Super on Nebius Token Factory"]`; `"noticeBottom":588.07…` with `"innerHeight":844`; example `"19 of 21 claims verified"`, `"urlLines":21`, `"copyButtons":21`; `"rows":10`; `"liveError":"Enter your Nebius Token Factory API key in Proofline's settings (the setup page) to run a dossier."`; `"logs": []` |
| IMP-05 | The real page modules with a scripted application client (`test/page/harness-entry.js`, esbuild bundle, local server) in headless Chromium: live run, chat, key / timeout / drop errors, evicted cache, ask deadline | 639cc72 | as above | `src/page/*`, `index.html`, `style.css` | BEH-001, 002, 003; AC-004, AC-005 (page part) | Pass | `IMP-05-scripted-client-page.log`, `IMP-05-scripted-client-home-othermodel.log`; `IMP-05-scripted-run-ok.png`, `IMP-05-scripted-chat.png`, `IMP-05-scripted-run-othermodel.png`, `IMP-05-scripted-home-othermodel.png` | `"score": "! 2 of 4 claims verified"`; `"ft": "Read 1 of 3 full papers (30 passages) · licence shown per paper"`; `"Answered from abstracts; full text is being reloaded."`; `"asktimeout": "!The question took too long. Please try again."`; `"othermodel"`: `"progress": "Llama-3.3-70B-Instruct is planning the research…"`, both `lines` `"Llama-3.3-70B-Instruct on Nebius Token Factory"`, `"appViewNamesNemotron": false`; `"modelLines"` of the default scenario unchanged; `"logs": []` |
| IMP-06 | The release workflow's packaging step by hand: `tar --sort=name --owner=0 --group=0 --numeric-owner -C dist/importable-package -czf proofline-0.2.0.tar.gz .`, `sha256sum`, entry checks | 639cc72 | as above | `.github/workflows/release.yml` (packaging lines), the package | REQ-002, AC-002 (file part) | Pass | `IMP-06-package-archive.log` | `proofline-0.2.0.tar.gz: OK`; `[README.md applications ]`; `entries check: OK` |
| IMP-07 | `node --test --test-reporter=spec` on the eleven test files of the review findings, CR-001 and CR-002 (route, ncbi, commands, agent, ask, fulltext, settings, event sender, model name, manifest, isolation), then a grep of what the domain modules import | 639cc72 | as above | route, commands, NCBI queue and caches, settings, sender | AR-001, 002, 003, 005, 006, 007; FU-001, 003, 012; CR-001, CR-002 | Pass | `IMP-07-review-findings-tests.log` | `ℹ tests 58`, `ℹ pass 58`, `ℹ fail 0`; lines `AR-001:`, `AR-002:`, `AR-007:`, `FU-012:`, `CR-001:`; the grep section: nothing between `-- begin` and `-- end`; `settings.js` imported by `src/backend/commands.js` and `src/backend/dossier-route.js` only |
| IMP-08 | `npm run test:live` with the gate off, then `PROOFLINE_LIVE=1` without `PROOFLINE_LIVE_URL` | 5ccf526 (unchanged since) | as above | `test/live/dossier.live.test.js` | REQ-019, AC-015 (off by default) | Pass | `IMP-08-live-test-gated.log` | `# SKIP set PROOFLINE_LIVE=1 to run the live checks`; `# SKIP set PROOFLINE_LIVE_URL to the page of a configured Proofline…` |
| IMP-09 | The devkit's own project watcher (`watchApplicationProject`) on the clean copy: list the watched paths, then give four source files a new modification time and see whether a rebuild is triggered | 639cc72 | as above | `autobyteus-app.config.mjs` (`frontendDir`, `backendDir`) against the layout `src/page`, `src/shared` | REQ-010 (`dev`), FU-005 | Pass (it shows the limit) | `IMP-09-dev-watch-paths.log` | watched: `./src/backend`, `./src/frontend`, `./application.json`, `./autobyteus-app.config.mjs`; `touch src/page/main.js -> rebuild triggered: no`; `touch src/shared/model-name.js -> … no`; `touch src/frontend/app.js -> … yes`; `touch src/backend/agent.js -> … yes` |

- Base merged this round: `No`
- Not run, and why (left to API/E2E, gated, needs a live system):
  - Install from the package file on a clean node, the Applications list, the setup page, the secret in the vault (AC-003): needs a release with install-from-file (autobyteus-46, RSK-003).
  - A real dossier with at least one verified quote, a real chat answer, full-text papers with the NCBI key, and the key search over live traffic and node logs (AC-004, AC-005, AC-007, AC-014 live): need the owner's Nebius key (DEC-003).
  - Standalone start with its configuration (AC-008): needs the standalone configuration command (autobyteus-39, RSK-001); without it the standalone run ends in `KEY_NOT_SET`, checked.
  - The live suite itself (AC-015): gated, needs a configured instance.
  - `ci.yml` and `release.yml` on GitHub, `gh release create`, the listing entry (AC-001, AC-002, AC-010): after the push and the first release.
  - The page inside a node's sandboxed iframe (opaque origin, no popups): source-level test only.
  - Other browsers, an assistive-technology pass, and a visual comparison of the examples against the hackathon page.

## Frontend Rendered-Result Check (When Applicable)

- Affected surfaces / journeys: the single page: home with the setup hint, a run in progress, a dossier, the chat panel, the evaluation view, the 390×844 layout.
- Approved UI/UX, interaction, requirement, or design references: requirements REQ-005, 007, 008, 017 and AC-006, AC-013; design-spec "Intended Change" and the page file mapping. The look is the hackathon page's; no new visual language.
- Existing design system, shared components, and adjacent product surfaces reviewed: the hackathon `public/index.html`, `style.css` and `app.js` (the baseline), the `/tmp` probe page of the design phase, the devkit start screen.
- Testing guideline or development / preview instructions and rendered surface used: `TESTING.md` (Page layer, Node layer); the standalone host for the real page, the scripted client for run states.
- States, layouts, viewports, and interactions inspected: home (desktop and 390×844), saved example with source URLs and copy buttons, chat with no key, chat with full-text status, evaluation view and the back link, a run with failed steps and unverified claims, the three error messages, the evicted-cache note, the ask timeout, the setup hint; with another model configured, the home view (trust strip and footer) and the first line of a run. I viewed each screenshot.
- Visual or interaction issues found and corrected: the notice ended at 970 px at 390×844 (FU-004 of the hackathon): it now sits under the form and ends at 588 px (the form ends at 512 px); the SDK start screen overwrote the page's markup, so the markup is mounted in `onBootstrapped`; the evaluation summary link would navigate the iframe away, so it is text; the trust strip, footer and first progress line named Nemotron for any model (CR-001): fixed, see IR-002.
- Check IDs with the supporting evidence, and remaining unverified states or limitations: IMP-04, IMP-05 (screenshots, including `IMP-05-scripted-home-othermodel.png` and `IMP-05-scripted-run-othermodel.png`). Not seen: a real node with a model set in its configuration (the standalone host cannot set it until autobyteus-39); a real run in progress with a real model (no key), the node's isolation frame, keyboard and focus order beyond the buttons' default behavior.

## Deviations From The Design Spec (for the reviewer and the Solution Designer)

1. **Event order**: `status` is emitted before `sources`, as C2 lists it. The hackathon code emitted them the other way; `agent.js` changed to match the contract.
2. **No separate `icon.svg`**: the design's file table lists `src/frontend/icon.svg`; the manifest's icon is `ui/logo.svg` (the same logo), so no second file was added.
3. **`createAskCommand(deadlineMs)`** builds the `ask` command; `askCommand` is the 75 s instance. A factory, so a third argument the platform might pass cannot replace the deadline, and the test can use 150 ms.
4. **Shared owners the design left open**: `sources/ncbi.js` (the one NCBI queue for PubMed and PMC links), `lru.js` (the paper cache and the link cache), `fulltext/request.js` (`parseFullTextRequest`).
5. **`index.html` holds the page markup in a `<template>`** that `main.js` clones into the root in `onBootstrapped`.
6. **`scripts/check-secrets.mjs`** got `--tree` (key-shaped values in the repository, used by CI); `--keys` is the old behavior, unchanged.
7. **The evaluation summary link** (`eval-results.json`) is plain text in the view.
8. **`.env.example`** is kept, trimmed to what `eval/` reads.

## Downstream Coverage Hints / Suggested Scenarios

- With the owner's key entered on the node's setup page: KRAS · pancreatic cancer (a real dossier with at least one verified quote; steps while it runs), an alias (HER2), a junk word (`XYZZY1 cancer therapy`: "no data", not a 1.3-million-hit search), a chat question after full text loads, a question after a worker restart (answers from the abstracts, then re-reads).
- A key that is wrong (HTTP 401 → `MODEL_ERROR` with its status), and no key (`KEY_NOT_SET`, the setup hint).
- Close the page mid-run: no error event, no log line with a key, the next run works.
- The standalone start in `README.md`'s steps once the configuration command is released.
- `release.yml` on a pre-release tag (`v0.2.0-beta.1`) before the first real release, to see both assets and the `--prerelease` flag.

## API / E2E / Executable Coverage Investigation And Execution Still Required

Required for all key-dependent, node-dependent and GitHub-dependent items listed under "Not run, and why". Implementation checks above are not API/E2E sign-off.
