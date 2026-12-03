# API/E2E Coverage Investigation — autobyteus-50 (Proofline as an AutoByteus application)

The plan: what must be proven, how, the decisions about existing tests, and the planned cases. Results, confidence scores and the broader-validation decision are in `api-e2e-execution-coverage-report.md`.

## Investigation Meta

- Requirements Doc: `requirements-doc.md` (REQ-001..019, AC-001..015, DEC-001..010; DEC-010 is the evidence decision of this round, commit 39e6e52)
- Investigation Notes: `investigation-notes.md`
- Solution Revision Record: `solution-revision-record.md` (SR-004 current)
- Design Spec (required on every route): `design-spec.md` (C1–C6, DS-001..006)
- Supplemental Task Artifacts: `follow-ups.md` (FU-001..FU-006; FU-004 moved into the ticket as CR-001; FU-006 added by this round)
- Design Review Report: `design-review-report.md`
- Architecture Review Revision Record: `architecture-review-revision-record.md` (ARCH-REV-001 Fail, round 2 Pass)
- Implementation Handoff: `implementation-handoff.md` (IMP-01..IMP-09, evidence in `evidence/`)
- Implementation Revision Record: `implementation-revision-record.md` (IR-001..IR-003)
- Code Review Report: `code-review-report.md` (CRR-001..CRR-003; CRR-003 Pass, average 9.5)
- Code Review Revision Record: `code-review-revision-record.md`
- Delivery Revision Record (delivery re-entry only): `N/A`
- Relevant Delivery Revision IDs: `N/A`
- API/E2E Revision Record (created after the first completed result): `api-e2e-revision-record.md`
- Current API/E2E Revision ID: `API-REV-001`
- Current Investigation Round: 1
- Trigger: `/code_reviewer` CRR-003 `Pass` (Large / High, reviewed route). The commit validated is `39e6e52` (the code is the commit `639cc72` of IR-003; `6dae555`, `b0028f0`, `3db5788` and `39e6e52` change only the README and ticket documents).
- Prior Investigation Reviewed: none (first round of this ticket)
- Latest Authoritative Investigation: this file

## Current Requirement And Design Basis

Proofline (a drug-target research page with a WebSocket dossier route, an `ask` command, a `readFullText` command and a `status` query) becomes an installable AutoByteus application from its own repository, built with the published `@autobyteus/application-*` 0.1.1 packages, and still runs standalone. What must be proven, by criterion:

- **Pipeline and package (AC-001, AC-002):** a fresh clone installs only public packages, tests and `pack` pass, `validate` passes with a released AutoByteus, and a tag `v<version>` produces `proofline-<version>.tar.gz` (only `applications/proofline/` and `README.md`) with its SHA-256; a failing check releases nothing.
- **Node install and setup (AC-003, REQ-003):** the file installs on a clean node; Proofline is in the Applications list; the setup page shows the three fields; a key typed there lands in the vault (name only visible) and the page then shows it as set; before that, a run is refused with a message naming the setup page.
- **Use on a node (AC-004..006, REQ-005..009, REQ-015..018):** a dossier with live steps, six sections, verified quotes and a metrics line; a chat answer and a full-text read; examples and the evaluation page work without a key; the page runs inside the node's isolation (no storage, no popups, no URL into the node, REQ-008); a non-default model set on the setup page is the model that is sent and the model the page names (CR-001, CR-002).
- **Key handling (AC-007, REQ-004):** the key reaches only the model request's Authorization header; it is in no page traffic, worker or application log, saved run, package or git history.
- **Standalone and gated suite (AC-008, AC-015, REQ-010, REQ-019):** `autobyteus-app start` serves the app; without a key, the same refusal; the live suite is off by default and says why it is skipped.
- **History (AC-011, REQ-014):** both hackathon tags still point at their original commits; the slides PDF and `eval/results/*` stay at their paths; every original commit is an ancestor.
- **DEC-010 (this round):** a Token Factory-compatible loopback stand-in on a node built from the workspace main (4a8c53c0f4, which carries autobyteus-46) is this round's evidence for the model-dependent paths of AC-004, AC-005, AC-014 and the real-key half of AC-007. Those criteria are recorded `Accepted Unverified Risk (DEC-010)`, not `Passed`. AC-008 (keyed standalone) and AC-015 (the suite against a configured instance) are blocked on RSK-001 (devkit 0.1.1 has no `config` command) and also fall under DEC-010. The owner check with the real key stays required before the Task closes (path (a), at delivery, once an AutoByteus beta carries autobyteus-46).

## Supported Scenarios And Real Usage

- Designer scenarios covered (`SCN-*`): SCN-001 (install and configure), SCN-002 (dossier), SCN-003 (follow-up question and full text), SCN-004 (examples and evaluation), SCN-005 (standalone start, no-key refusal part), SCN-006 (CI and release steps, run locally with the real tools).
- Real-use scenarios added from investigating the implemented behavior, each with its real trigger:
  - **A second file of the same application** (`Replace` path): not planned. autobyteus-46 owns that behavior (its own DSK-01 case); Proofline adds nothing to it.
  - **Owner changes the model on the setup page after installing** (real trigger: the setup page's `model` field, then Run): CR-001 on a real node (API-10).
  - **Page closed during a run, then the next run** (real trigger: leave the page while the steps stream): in the node's frame, with the stand-in holding the writer call (API-08).
  - **Node restarted, key still set** (real trigger: Restart in the shell): the saved configuration survives and the first run after the restart works (API-06).
  - **An unknown word or an outage** (real triggers: type `XYZZY1`, or stop the model service): "no data" and the clear model-service message (API-08).
- Designer scenarios recorded as `Technically Possible but Unsupported/Contrived` (not tested): none recorded.

## Changed Behavior Summary

| Behavior ID / Boundary | Change Type | Upstream Evidence | Coverage Consequence |
| --- | --- | --- | --- |
| BEH-001 dossier run: `/dossier` WebSocket route, steps, six sections, verified quotes, metrics, per-run budgets | Changed (NDJSON `/api/*` replaced by the SDK route) | requirements REQ-005/009/015/016; design DS-001; IMP-01, IMP-05 | Node case with a real worker (API-08) |
| BEH-002/003 chat and full text: `ask` and `readFullText` commands | Changed (HTTP handlers replaced by commands) | REQ-006/018; DS-002/003; IMP-01, IMP-05 | Node case (API-09) |
| BEH-004/005 examples and evaluation view | Preserved (moved into the page) | REQ-007; DS-004; IMP-03 (sha256 of moved data), IMP-04/05 | Node case without a key (API-07); reuse IMP-03 |
| BEH-006 install, setup page, standalone start | Added | REQ-002/003/010; DS-005; IMP-02, IMP-04 | Node install and setup cases (API-05, API-06), standalone (API-12) |
| Settings: `model`, Token Factory key, NCBI key through `context.configuration` | Added (replaces the global `config`) | REQ-003/004; CR-001, CR-002 | Node cases (API-06, API-10, API-11) |
| Release pipeline: `ci.yml`, `release.yml` | Added | REQ-002/011; DS-006; IMP-06 by hand | Fresh-start run of the real steps (API-01, API-02) |
| Key scan, history preservation | Added / Preserved | REQ-004/014; IMP-03 | API-03, API-13 |
| Clean-cut removal: `server.js`, `handlers.js`, `config.js`, `limits.js`, `/api/*`, NDJSON | Removed | design Legacy Removal Policy | Search probe (API-14) |

## Changed Surface And Boundary Classification

| Surface / Boundary | Affected? | Actual Changed Boundary | Repository Evidence Available | Material Risk Not Exercised By That Evidence | Candidate Broader Validation Mode |
| --- | --- | --- | --- | --- | --- |
| Domain / backend logic | Yes | pipeline, verifier, NCBI queue, settings, model client | 96 tests (IMP-01), 58 focused (IMP-07), fake `fetch` | the real Token Factory contract of the ported client; how real sources answer through the worker | Node run with a stand-in (API-08..10); real-key owner check (DEC-010) |
| API / transport / contract | Yes | `/dossier` route over the node's WebSocket gateway; commands over the node's command path | backend-contract tests against a fake session and context | the real gateway, frame sizes, the first-frame rule through the node | Node (API-08, API-09) |
| Frontend component / state | Yes | `src/page/*`, `src/frontend/*` | page test in headless Chromium with a scripted client (IMP-05) | the SDK's real bootstrap and `onBootstrapped` in the node's frame | Node (API-07) |
| Browser integration / user journey | Yes | the page in the node's sandboxed frame | page test, standalone host (IMP-04, not isolated) | the sandbox (opaque origin, no storage, no popups) | Node (API-07) |
| Authentication / session / permissions | Yes | owner-only configuration, secret read by the worker only | settings tests, fake context | what the node really stores and lets the worker read | Node (API-06, API-11) |
| Desktop renderer / web-equivalent UI | Yes | Settings → Applications → From a file; the application's setup page | none in this repository | the real renderer | Node (API-05, API-06) |
| Desktop shell / Electron-specific integration | No | none changed here (the shell is autobyteus-46's) | n/a | n/a | uses the shell only as the surface |
| Process / lifecycle | Yes | worker start, restart, hard stop, page closing mid-run | injected short bounds in tests | a real worker restart on a node | Node (API-06 restart, API-08 close mid-run) |
| Persisted-data transition | No | Proofline keeps no run log (D-09); no persisted data of its own | n/a | n/a | n/a |
| Worker / queue / distributed coordination | Yes | the application worker as a child process of the node | tests call the route and commands directly | the real worker's network access and log files | Node (API-08, API-11) |
| External integration | Yes | UniProt, Open Targets, PubMed, ClinicalTrials.gov, PMC, Token Factory | none live (stubs) | real public sources through the node; Token Factory itself | Node with real sources and a stand-in for Token Factory; Token Factory stays an owner check (DEC-010) |

## Project Execution Discovery

- Assigned task worktree / workspace: `/home/autobyteus/workspace/autobyteus-proofline` (branch `codex/autobyteus-application`, head 39e6e52). Nothing is pushed (REQ-014).
- Project type and runtime stack: Node ≥ 22 ESM, `node:test`, npm lockfile, the published AutoByteus devkit 0.1.1 (`autobyteus-app`); an AutoByteus node is the host.
- Project testing guideline path(s): `/home/autobyteus/workspace/autobyteus-proofline/TESTING.md` (read in full). No closer `TESTING*.md`. The AutoByteus workspace's own `TESTING.md` does not apply to this repository.
- Conflicting, missing, or unclear project instructions:
  - `TESTING.md` has no Fresh-Start Build section although `ci.yml` and `release.yml` exist. I add it this round (Created: section in `TESTING.md`).
  - `TESTING.md` "Node" layer says "by hand or a script on that node"; there is no stand-in for Token Factory and no install-from-a-file node in any release (autobyteus-46 merged 2026-12-03 15:23, after beta.8). The Node layer is updated with what this round establishes.
  - The CI downloads the `linux-x64` AppImage; this machine is `linux-arm64`, so the arm64 asset of the same release is the engine here.
- Changed build-input paths (guideline list compared with `git diff --name-only main...HEAD`): the whole application is new, so every build input changed: `package.json`, `package-lock.json`, `pnpm-workspace.yaml`, `application.json`, `autobyteus-app.config.mjs`, `.github/workflows/ci.yml`, `.github/workflows/release.yml`, `scripts/check-secrets.mjs`, everything under `src/`. Fresh-start proof required: API-01 and API-02.
- Required environment variables or secrets available: `No` for the real Token Factory key (DEC-003; no agent holds it); not needed for the planned cases (a fake key `test-key-not-real` is typed on the setup page). Network access to the npm registry, GitHub releases and the public databases: `Yes`.

| Instruction / Configuration Path | Authority / Purpose | Commands, Setup, Or Constraints Learned |
| --- | --- | --- |
| `TESTING.md` | layers, commands, credentials, rules | `npm ci --include=dev`; `npm test`; `npm run build` + `validate --autobyteus <installation>`; live suite gated by `PROOFLINE_LIVE=1` + `PROOFLINE_LIVE_URL`; standalone host command; test a clean `git archive` copy; wait for the state the new action changes; stop by PID; injected short bounds |
| `README.md` | install, setup, standalone, develop | install through Settings → Applications → Install it yourself → From a file; standalone steps are `npm ci --include=dev`, `npm run build`, `AUTOBYTEUS_INSTALLATION=<path> npm start` (API-12 follows them literally) |
| `RELEASE.md` | checks before merging, cutting, rollout | file-name checks, tag = `package.json` version, pre-release flag for a hyphen version |
| `DESIGN.md` | architecture and conventions | files under 300 lines; one owner per concern; no process-global config |
| `.github/workflows/ci.yml`, `release.yml` | the pipeline | steps run with the real tools in API-01/API-02 (never run on GitHub: REQ-014) |
| `package.json`, `application.json`, `autobyteus-app.config.mjs` | scripts, manifest (three configuration fields), source layout | `build` = `autobyteus-app pack`; `validate`; `start` |
| `/home/autobyteus/workspace/autobyteus-workspace/docs/custom-application-development.md` and `tickets/done/applications-catalog/probes/api-desktop-probe.mjs` | framework authority; my own working desktop probe | the file input, warning, install and remove test IDs; the launcher; the credential learned from the shell's own requests |

| Component / Dependency | Working Directory | Start / Setup Command | Runtime / Resource Notes | Readiness Check | Stop / Cleanup Method |
| --- | --- | --- | --- | --- | --- |
| Clean copy of the commit | `/root/.autobyteus-e2e/a50/clean` | `git archive 39e6e52 \| tar -x -C <dir>` (API-01/02 use a fresh `git clone --no-local` for the pipeline and the archive for tests) | `npm ci --include=dev` from the public registry | `npm ls` clean | delete the folder |
| Released engine (arm64) | `/root/.autobyteus-e2e/a50/engine/extract/squashfs-root` | AppImage v1.5.15-beta.8 (sha256 a58b067e…, matches its `.release.json`), `--appimage-extract` | used by `validate` and the standalone host | `validate` prints `Package is valid` | delete the folder |
| AutoByteus node with Install from a file | `/root/.autobyteus-e2e/a50/fresh/clone` (built from `4a8c53c0f4`, the workspace main with autobyteus-46) | reduced desktop build job `/root/.autobyteus-e2e/a50/job.sh` (install, build-only trust, Electron build, no typecheck); then `autobyteus-web/scripts/isolated-app/cli.mjs start --app <unpacked app> --data-root <own dir>` as UID 20391 in my own Xvnc display | its own data root and ports; the production AutoByteus on port 8000 is never touched | the launcher's JSON (`controlEndpoint`, `backendUrl`), GraphQL `listApplications` | launcher `stop <instanceId>`; delete the owned folders |
| Token Factory stand-in | `probes/token-factory-stand-in.mjs` (ticket) | a loopback HTTP server that answers `/v1/models`, `/v1/chat/completions` (planner with tool calls, dossier writer, answer writer) and `/v1/embeddings`, records only: path, model name, and whether the Authorization header equals the fake key | the node's worker process gets `NODE_OPTIONS=--import=<redirect preload>`, which sends only `https://api.tokenfactory.nebius.com/v1` to the stand-in; UniProt, Open Targets, PubMed, ClinicalTrials.gov, PMC stay real | `GET /health` | kill by PID |
| Standalone host | `/root/.autobyteus-e2e/a50/clean` | `AUTOBYTEUS_INSTALLATION=<engine> node node_modules/@autobyteus/application-devkit/dist/cli.js start --port <free port> --data-dir <folder outside the repo>` (README steps) | in-process; the page is not isolated | the printed URL answers | kill by PID |
| Display and browser | UID 20391 | `/root/.autobyteus-e2e/a46-session.sh` pattern (own Xvnc `:187`), `playwright-core` `connectOverCDP`; headless `/usr/bin/chromium` for the standalone checks | never `:99` | the CDP endpoint answers | the session wrapper stops Xvnc |

| Data / Fixture / Identity Need | Existing Project Mechanism Or Creation Method | Environment / Data-Safety Notes | Cleanup / Retention |
| --- | --- | --- | --- |
| The package file | the release workflow's archive step run on the clean copy's `dist/importable-package` | the real artifact of the commit; its sha256 recorded | kept in the scratch root; the ticket keeps the listing and hashes only |
| A key on the node | the setup page's secret field, typed by the probe: the fake value `test-key-not-real` | never a real key; the stand-in compares the header with the fake value and records only the boolean | the node's data root is deleted at the end |
| Owner credential of the node | read from the shell's own requests (`Authorization` header) | used only for direct GraphQL calls; scrubbed from every written file | never written |
| Targets | `KRAS` / pancreatic cancer (dossier), `XYZZY1` (no data), `HER2` (alias) | real public databases, small request counts | none |

## Persisted Data Transition Coverage Basis (When Applicable)

- Approved decision: `Not Affected` (a new application; no run log, D-09; the only persisted state is the node's configuration and vault entries, created by the owner on first use).
- Design-spec and implementation-handoff references: design "Legacy Removal Policy" and "Persisted Data"; handoff `Persisted Data Transition Check`.
- Representative existing-data setup and required behavior: n/a. The node-restart check (API-06) shows the saved configuration is read again after a restart.
- Upstream ambiguity or reroute required: none.

## Existing Durable Coverage Inventory

| Path / Test | Current Assertion Or Intent | Related Requirement / Acceptance Criteria / Design | Validity Decision | Evidence | Action |
| --- | --- | --- | --- | --- | --- |
| `test/*.test.js` (96 tests: unit, backend contract, rendered page, manifest, isolation, key scan) | each module and the route, commands, settings, errors, page states | BEH-001..006, REQ-003/004/008/015/016/018, AC-012, AC-013, AC-014 | `Still Valid` | IMP-01 (96/96 at 639cc72) | rerun inside API-01 on the clean copy |
| `test/page.test.js`, `test/page/harness-entry.js` | the real page modules in headless Chromium with a scripted client, including the `othermodel` scenario | AC-004/005 (page part), CR-001 | `Still Valid` | IMP-05 | reuse; rerun inside API-01 |
| `test/isolation.test.js` | the source holds no storage, popups or URL into the node | REQ-008 | `Still Valid` (proves the source only; the sandbox itself is a node check) | IMP-01, IMP-07 | API-07 proves it on the node |
| `test/manifest.test.js` | the manifest against the backend (fields, route) | REQ-003, AC-003 | `Still Valid` | IMP-07 | none |
| `test/check-secrets.test.js` | the key scanner finds a planted key and ignores clean files | REQ-004 | `Still Valid` | IMP-01 | API-03 adds a planted-key control against the fake key |
| `test/live/dossier.live.test.js` | gated: KRAS, HER2, `cancer` through the page of a configured instance | REQ-019, AC-015 | `Still Valid` (gated) | IMP-08 | API-16: gate on against an unconfigured instance |
| `.github/workflows/ci.yml`, `release.yml` | the pipeline; no durable test of its steps | REQ-002/011, AC-001/002 | `Add Durable Coverage` (see below) | IMP-06 was by hand | add `test/release-workflow.test.js` |

## Planned Cases

All cases run on the code of `639cc72` = `39e6e52` (documents only changed since). Reused implementation checks are `Reused`; the rest are mine.

| Case ID | Criteria | Boundary / Surface | Kind | Planned Command Or Steps | Why |
| --- | --- | --- | --- | --- | --- |
| API-01 | AC-001, REQ-001, REQ-011 | CI `verify` job steps with the real tools in a fresh clone | Journey | extract each `run:` block of `ci.yml` with a small parser, run `bash -e` under `env -i` in a fresh `git clone --no-local` of 39e6e52: `npm ci --include=dev`, `npm test`, `node scripts/check-secrets.mjs --tree`, `npm run build`, the validate step with the beta.8 arm64 engine (the `gh release download` line is replaced by the extracted engine; CI downloads linux-x64) | the workflow never ran on GitHub (REQ-014); a clean checkout proves nothing a local setup leaves behind. `npm ls` shows only registry packages |
| API-02 | AC-002, REQ-002, REQ-011 | `release.yml` steps with the real tools | Journey | run the tag-equals-version step with a matching and a wrong tag; build; run the archive step; `sha256sum -c`; the entry check with an extra top-level file added (must fail); the publish step with a recording `gh` stub: assets and the `--prerelease` flag for `0.3.0-beta.1` and none for `0.2.0`; the produced `proofline-0.2.0.tar.gz` is the file installed in API-05 | the release path has been run only by hand (IMP-06) |
| API-03 | REQ-004, AC-007 (static part), AC-009 | key scan | Existing Test + Journey | `node scripts/check-secrets.mjs --tree`; `--keys <file holding the fake key> --also <package, logs>` with a planted control; `gitleaks detect` over `main..HEAD` (`/root/.local/bin/gitleaks`); notices present in the README and the page (read) | independent scanner and a positive control show the scan can fail |
| API-04 | AC-003 (cards), AC-006, AC-012, AC-013, AC-014 (unit), REQ-015/016/018 | repository tests | Reused | IMP-01, IMP-05, IMP-07 (and IMP-04's screenshots) | code unchanged since 639cc72 (`git diff --name-only 639cc72 39e6e52` lists only the README and ticket documents); API-01 reruns `npm test` on the clean copy as well |
| API-05 | AC-003, REQ-002 | install of `proofline-0.2.0.tar.gz` from a file on the built node | Journey | enable Applications, choose the file in Settings → Applications → From a file, see the warning, Install; check `listApplications` and the Applications list | the criterion's own words |
| API-06 | AC-003, REQ-003, REQ-004 | the setup page, the vault, a node restart | Journey | open the setup page: three fields; run before the key is set: refusal naming the setup page; type the fake key; the page shows it as set; a vault entry exists (name only); restart the node; still set; first run after the restart works | the setup is the owner's whole path |
| API-07 | REQ-008, AC-006, AC-013 | the page in the node's isolation frame | Journey | CDP attached before the frame exists; the frame's `sandbox` attribute; inside it `localStorage` and `window.open` fail and the page still works; examples and the evaluation page work with no key; screenshots at desktop and 390×844 | REQ-008 is only proven in a real frame |
| API-08 | AC-004 (stand-in), REQ-005, REQ-009, REQ-015, REQ-016, AC-012 | a dossier through the node's real worker | Journey | KRAS / pancreatic cancer: steps appear while it runs; six sections; ≥1 claim verified against real source text; metrics with cost from the stand-in's prices; `XYZZY1`: "no data"; stand-in stopped: "The model service could not be reached."; stand-in returns HTTP 500 twice: retry then a clear error; page closed mid-run, next run works | the stand-in stands for Token Factory only (DEC-010); the sources are real |
| API-09 | AC-005, AC-014 (stand-in), REQ-006, REQ-018 | `ask` and `readFullText` through the node | Journey | full text for the dossier's papers (PMC, real) with passages embedded by the stand-in; a question whose answer carries checked quotes; a question the sources cannot answer: `notFound`; a question after the worker restarts: answered from the abstracts | as API-08 |
| API-10 | REQ-003, CR-001, CR-002 | a non-default model on a real node | Journey | set `model` to another id on the setup page; the home page, the footer and the first progress line name that model by id; the stand-in records that id in its request; with the default, the shipped Nemotron wording | CR-001 on the node; both the page and the backend read the same value |
| API-11 | AC-007 (stand-in), REQ-004 | key hygiene on the node | Journey | the stand-in records that the fake key arrives only in the Authorization header of model requests; search the page's network log (including WebSocket frames), the worker's stdout and stderr files, the node's logs, the package and the vault's stored form for the fake value (in memory; the value is fake) | the redaction and the header-only rule on a real worker |
| API-16 | AC-015 | the gated suite | Reused + Journey | IMP-08 (gate off; gate on without URL, skip reasons); run it with the gate on against the standalone host of API-12, which has no key: the suite must report a failing dossier test, not pass | shows the suite cannot pass vacuously and why it is skipped otherwise |
| API-12 | AC-008 (no-key part), SCN-005, REQ-010, AC-009 | the standalone host following the README literally | Journey | `npm ci --include=dev`, `npm run build`, `AUTOBYTEUS_INSTALLATION=<engine> npm start`; the page loads; `status` says key not set; a run and a question are refused with the setup message; examples and evaluation work; the keyed run is blocked on RSK-001 (DEC-010) | the README is a deliverable (REQ-012) |
| API-13 | AC-011, REQ-014 | repository history | Journey | both tags (`live-pre-ui-polish`, `live-at-cutoff`) point at their original commits (compare with `origin` and `hackathon` read-only: `git ls-remote`); `git merge-base --is-ancestor` from every original commit; the slides PDF and `eval/results/*` at their paths with the same hashes as `main` | the criterion's own words |
| API-14 | Legacy removal | clean cut | Temporary Probe | search the tree for `server.js`, `handlers.js`, `config.js`, `limits.js`, `/api/`, NDJSON, `process.env` reads outside the allowed owner | the design's Legacy Removal Policy is an active constraint |
| API-15 | REQ-002, REQ-011 | durable pipeline test | Durable | `node --test test/release-workflow.test.js` (new, see below) | the tag check, archive step, entry check and publish flags need durable coverage that runs on every push |

- Test progress log needed: `Yes` (`api-e2e-test-progress.md`).
- Not planned and why: AC-010 (the listing entry after the first release) and the first real GitHub run of `ci.yml`/`release.yml` (REQ-014: nothing is pushed before Ryan decides) are delivery's, after a push is allowed.

## Durable Coverage To Add

| Case ID | Planned Test Path | Why Durable Coverage Is Needed |
| --- | --- | --- |
| API-15 | `test/release-workflow.test.js` | The pipeline decides what users can install and nothing in `npm test` exercises it. The test extracts the real `run:` blocks of `release.yml` (and the engine-download line of `ci.yml`), runs the tag check, the archive step and the entry check on a small fake package in a temporary folder, runs the publish step with a recording `gh` stub, and fails when a step or the order changes. No network. Confirmed or dropped after API-02 shows how the steps behave |

## Durable Coverage To Update

| Case ID | Existing Path / Test | Required Update | Notes |
| --- | --- | --- | --- |
| API-01, API-12 | `TESTING.md` | add a Fresh-Start Build section (build-input list and commands); update the Node layer (the stand-in, the install-from-file node, the preload, the display) and the standalone host steps | I own the project's testing guideline |

## Durable Coverage To Remove

None.

## Desktop Application Validation Plan (When Applicable)

- Desktop framework / shell: Electron (AutoByteus desktop), built from the workspace main `4a8c53c0f4`.
- Testing guideline, README, or development instructions used: Proofline `TESTING.md` (Node layer) and the workspace's isolated-app launcher (`autobyteus-web/scripts/isolated-app/cli.mjs`), as in autobyteus-39 and autobyteus-46.
- Web-equivalent behavior: the setup page and the application page inside the frame (the renderer is the one the shell loads).
- Shell-specific or lifecycle behavior: none changed by this ticket. The shell is the surface only; the install-from-file behavior itself belongs to autobyteus-46.
- Chosen validation approach and why it fits the project: the real Electron renderer is the only surface where Settings → Applications → From a file, the sandboxed frame and the setup page exist together.
- Server/frontend setup when browser validation is used: the unpacked app starts its own embedded node on its own ports through the launcher.
- How the run avoids disturbing an already-running desktop application: own UID 20391, own data root under `/tmp/a50-own`, own Xvnc display `:187`, the launcher's own ports. The production AutoByteus node (port 8000) and any display `:99` are never touched.

## Live Environment And Fixture Plan (When Broader Validation Is Likely)

- Startup order and commands: (1) stand-in service; (2) the launcher starts the app with `NODE_OPTIONS` carrying the preload (if the packaged runtime ignores it, fall back to the headless built server of the same clone, and say so); (3) CDP attach; (4) the probe.
- Environment choices that materially affect the run: the stand-in redirect is the only product-external change; Applications are enabled with GraphQL `updateServerSetting`; the node has no Codex sign-in (Proofline's package holds no agent or team, so nothing is quarantined).
- Health / readiness checks: `listApplications`, the setup page's configuration section, the stand-in's `/health`.
- Seed data / fixtures: none besides the package file.
- Test identities, authentication, permissions, or session state: the shell's own credential; the fake key typed on the setup page.
- Requirement-linked journeys or scenarios: API-05..API-11.
- DOM, screenshot, log, API, process, or other evidence to capture: screenshots of each page state, `result.json` with booleans and counts, the stand-in's record file, the worker log search results (counts only), the frame's `sandbox` value.
- Owned processes and temporary state to clean up: the launcher instance, Xvnc `:187`, the stand-in, the standalone host, the data roots and the scratch roots under `/root/.autobyteus-e2e/a50` and `/tmp/a50-own`.

## Not Tested / Infeasible / Deferred

| Behavior / Boundary | Reason | Risk | Only The User Can Check? | Required Follow-Up Or Escalation |
| --- | --- | --- | --- | --- |
| A real dossier, chat answer and full-text read through the installed app with the owner's key (AC-004, AC-005, AC-014 live, real-key half of AC-007) | DEC-003: no agent holds the key; Ryan cannot reach the test node; no released AutoByteus carries autobyteus-46 | the ported model client's contract with the real Token Factory is covered only by unit tests and the stand-in | Yes | DEC-010: `Accepted Unverified Risk` for this round; the real-model owner check stays required before the Task closes (path (a), at delivery) |
| The keyed standalone run (AC-008) and the live suite against a configured instance (AC-015) | devkit 0.1.1 has no `config` command (RSK-001, autobyteus-39 not released) | the standalone configuration path is unproven | Yes (needs the devkit release and the owner's key) | DEC-010 (this round); retry after autobyteus-39's release |
| `ci.yml` and `release.yml` on GitHub, `gh release create`, AC-010 | nothing is pushed before Ryan decides (REQ-014) | an Actions-only failure (the x64 AppImage download, permissions) | Yes (needs the push) | delivery, after a push is allowed; API-01/02 run every `run:` block with the real tools to reduce the chance |
| linux-x64 engine (the CI's asset) | this host is arm64 | the arm64 and x64 AppImages share the same server code; only the platform differs | No | recorded; the first CI run shows it |
| Other browsers, assistive technology, Windows and macOS nodes | outside this host | cosmetic or platform specific | Yes | none for this round |

## Ambiguities Or Reroute Triggers

| Issue | Classification | Evidence | Recommended Owner |
| --- | --- | --- | --- |
| None found so far | — | — | — |

## Investigation Decision

- Proceed To API/E2E Execution: `Yes`
- Repository-Resident Durable Coverage Will Be Added / Updated / Removed: `Yes` (add `test/release-workflow.test.js`, update `TESTING.md`; no removals)
- Reroute Required Before Validation Execution: `No`
- Recommended Owner If Reroute Required: n/a
- Notes: the evidence decision DEC-010 is in hand; the round can reach `Pass` if every other case passes. The report names DEC-010, the owner check and the AC-008/AC-015 dependency in its residual-risk section for delivery.

## Plan Changes During Execution (round 1)

- The plan's case `API-11a` (the gated live suite) is now **API-16**; the letters `API-11a`..`API-11f` are the key-hygiene sub-checks of the node journey (API-11) in `probes/api-node-probe.mjs`.
- The standalone host journey (API-12) and the gated suite (API-16) run in one script, `probes/api-12-standalone.mjs`; the history case (API-13), the legacy-removal search (API-14) and the key scans (API-03) are the scripts `probes/api-13-history.sh`, `probes/api-14-legacy-removal.sh` and `probes/api-03-key-scan.sh`; the mutation check of the durable test (API-15) is `probes/api-15-mutations.py`.
- API-03 gained a triage of `gitleaks`' `generic-api-key` findings (model names; each line read) and planted-key controls for every way a value can reach a scanned place.
- API-15 gained 23 mutations of the workflow files, run on a scratch clone, so the durable test is shown able to fail.
- The node journey needed six runs (probe waits that read before the page's own asynchronous steps finished; each is recorded in the progress log); the evidence is the sixth, passing run.
- `TESTING.md` was updated as planned (Fresh-Start Build, Pipeline, Standalone host, Node Validation, After A Merge And Whole Suites).

## Round 2 — delivery DR-001 reroute: the pipeline test skips intermittently (a defect in my own durable test)

- Trigger: `/delivery_engineer` DR-001 (`release-deployment-report.md`, `evidence/DEL-02-pipeline-test-intermittent-skip.log`): on a fresh clone of `6e6cce1` `npm test` ended `# skipped 4` in 3 of 8 full-suite runs; the four skipped tests are the ones that run the release steps for real (REQ-011, AC-002). An API/E2E-owned `Local Fix`; classification `Ours`. Nothing is merged, pushed or tagged.
- Prior round reviewed: `API-REV-001` (Pass, 95%). Its API-15 ran the file alone on a quiet folder, so it could not meet the race; my one whole-suite run (`API-15-npm-test.log`, `# skipped 0`) was luck.
- Test-validity decision for `test/release-workflow.test.js`: `Needs Update`. Its skip probe archives `os.tmpdir()` (`tar … -cf /dev/null -C <tmpdir> --no-recursion .`); GNU tar exits 1 with `file changed as we read it` when that shared folder changes while it reads, and any non-zero exit turned four tests off while `npm test` still exited 0.
- Decisions: (1) decide "unsupported" from the tools' identity (`tar --version` says GNU tar; `sha256sum --version` runs), never from archiving a folder others write in; (2) where GNU tar is present, a tar that rejects the options fails a test loudly, on a private folder; (3) on CI (`CI` set) a missing tool fails a test instead of skipping; (4) the other tar uses in the file archive private `mkdtemp` folders and the archive is written beside, not inside, the archived folder: no change needed (to be checked by running); (5) `TESTING.md` states the exact skip condition.
- Planned cases: **API-17** (new): reproduce the skip from a fresh start and show the fix: (A) deterministic: a `tar` stand-in on `PATH` that fails `-cf /dev/null` with `file changed as we read it`, old file skips 4, fixed file skips 0; (B) real churn: four processes creating and removing folders in the test's `TMPDIR`, old file vs fixed file, 40 runs each; (C) the whole suite several times quiet and under churn, `# skipped 0` each time; (D) `CI=true` with `sha256sum` missing: the fixed file fails (never a silent skip); (E) a non-GNU tar (bsdtar-like stand-in): skips with its reason and exit 0. **API-15** (rerun): the mutation check on the fixed file (the 23 workflow mutations, `# skipped 0` baseline) plus mutations of the new tools check.
- Durable coverage to change: `test/release-workflow.test.js` (Updated: the tools check as a function with an injected runner, its unit tests, the CI guard, the loud options test); `TESTING.md` (Setup and Pipeline rows: the exact skip condition).
- Scripts: `probes/api-17-skip-churn.sh`; `probes/api-15-mutations.py` extended.

## Round 3 — delivery DR-002 reroute: the page test can hang the whole run when the browser does not start (a defect in my own test helper)

- Trigger: `/delivery_engineer` DR-002 (`release-deployment-report.md`, last row of the failed-check table; `evidence/DEL-05-main-ci-hang-47191938938.log`, `DEL-05-fake-chrome.sh`, `DEL-05-hang-repro.script.sh`): the `ci` run on `main` (`47191938938`, head `76af755`, attempt 1) printed `not ok 79 - the rendered page` after 15.1 s (`TypeError: Cannot read properties of undefined (reading 'find')`, `test/helpers/browser.js:26`), then nothing for 15 minutes until delivery cancelled it; attempt 2 passed. An API/E2E-owned `Local Fix`; classification `Ours`. Branch `codex/autobyteus-application` at `10c86a1`; `main` already holds the earlier merge; nothing is tagged.
- Prior round reviewed: `API-REV-002` (Pass, 95%), CRR-005 (the test review of the round-2 file, Pass). Neither touched `test/helpers/browser.js`, which round 1's `API-04` reused as valid because the page tests passed against a real browser; no check ever started a browser that fails to start.
- Test-validity decision for `test/helpers/browser.js` (the helper of `test/page.test.js` and `test/live/dossier.live.test.js`): `Needs Update`. Read from the code (delivery's reading holds):
  - `launchBrowser` polls `http://127.0.0.1:<port>/json` 60 times at 250 ms (15 s); a browser that never answers leaves `targets` undefined and line 26 throws an unclear `TypeError`.
  - The browser is started with `stdio: 'ignore'`, so a crash and a slow start look the same and the log cannot say why.
  - Nothing kills the browser on that path: `chrome.kill()` is only in `close()`, which `page.test.js` registers (`t.after`) only after `launchBrowser` returned. The live child keeps the Node process alive, so `npm test` never ends. `ci.yml` has no `timeout-minutes`, so GitHub's default (360 minutes) would apply, and `release.yml` runs `ci.yml` as its first job.
  - The helper's other waits are unbounded too: the WebSocket open and every DevTools `call` wait forever if the browser stops answering.
- Other places that start a child, checked for the same leak on a failure path:
  - `test/page.test.js`: `t.after` runs `browser.close()` without awaiting it.
  - `test/live/dossier.live.test.js`: same helper, same use.
  - `test/release-workflow.test.js`, `test/check-secrets.test.js`: `spawnSync` only; it ends or is waited for.
  - The probes I ship: `api-12-standalone.mjs` (the host is stopped by process group and at exit; the browser comes from the same helper) and `api-node-probe.mjs` (the launcher child and the stand-in are stopped at exit; checked in API-18).
- Decisions:
  1. The helper starts the browser in its own process group with its stderr captured (the tail kept) and tracks that it exited.
  2. Each launch has a time limit (default 30 s, longer than the 15 s that failed) and, when the browser exits early, fails at once with its exit status. One retry (two attempts).
  3. On any failed attempt the helper kills the browser's whole process group (SIGTERM, then SIGKILL), waits for it to be gone and removes the profile, before it throws an `Error` that names the DevTools port, the browser, each attempt's reason (exit status or signal, or "no DevTools answer in N s") and the last of the browser's stderr. The WebSocket open and every DevTools call are bounded too.
  4. A launch that is never closed cannot outlive its test process: a process `exit` hook kills every browser still running and removes its profile. (The first plan also said such a launch cannot keep the process alive; it can, because its open DevTools connection does, so that claim was dropped and the test checks the exit hook.) `close()` returns a promise that ends when the browser is gone; the page tests await it. The page test registers the cleanup of its own HTTP server before it launches the browser (a second cause of the hang, found by API-18 B).
  5. `ci.yml` gets `timeout-minutes` on the job and on the `Tests` step, so a hang ends as a failed job in minutes; `test/release-workflow.test.js` asserts both; the API-15 mutation set mutates both. This workflow edit is one line of pipeline configuration that guards my own test infrastructure and that the release-workflow test already pins; I make it and ask the code reviewer to review it with the helper, rather than open another route for a defect that is in the same finding.
  6. `--disable-dev-shm-usage` (the classic cause of Chrome hanging on a CI runner with a small `/dev/shm`) goes in only if the small-`/dev/shm` experiment (API-18 part E) shows it matters here; the cause on the runner is not in the log and is not claimed.
  7. `TESTING.md` gets the rule: a helper kills what it starts on every path, and a child that hangs must end the run as a failure with its reason.
- Planned cases: **API-18** (new), from a fresh clone of `10c86a1` against the fixed commit: (A) delivery's stand-in browser (starts, never opens its port) with `CHROME_BIN` and the real `node --test test/page.test.js`: old file `not ok 1`, the `TypeError`, still running at the limit (exit 124), the stand-in alive; fixed: `not ok 1` with the clear message, exit 1 within the bound, the stand-in dead; (B) a stand-in that exits at once with a status and a stderr line: the message names both and the run does not wait out the limit; (C) a launch that is never closed with the real browser: the Node process ends by itself and no browser process is left; (D) the real page tests pass against the real browser, repeatedly, quiet and under churn, with the whole `npm test` (`# skipped 0`); (E) a small `/dev/shm` in a private mount namespace: what Chromium does with and without the flag; (F) the probes I ship checked for leaks. **API-15** rerun with new mutations of `ci.yml` (the job's and the step's `timeout-minutes`) and **API-19** (new): mutations of the helper itself (no kill on failure, no stderr, no retry, no early-exit detection, no unref and exit hook, no profile removal, no bound on the WebSocket and calls), each of which the new durable test must catch.
- Durable coverage to add or change: `test/browser-helper.test.js` (new: the helper against stand-in browsers: never opens its port; exits at once; fails once then starts a real browser; and with a real browser, `close()` and a never-closed launch leave no process); `test/helpers/browser.js` (Updated: the fix); `test/page.test.js`, `test/live/dossier.live.test.js` (await `close()`); `test/release-workflow.test.js` (the two `timeout-minutes`); `.github/workflows/ci.yml` (the two timeouts); `TESTING.md` (the rule).
- Scripts: `probes/api-18-browser-hang.sh`, `probes/api-18c-suite-runs.sh`, `probes/api-19-helper-mutations.py`; `probes/api-15-mutations.py` extended.

### Plan changes during execution (round 3)

- API-18 B found a second cause: with a stand-in browser that had already exited, the old page test still hung, because `test/page.test.js` registered `site.close()` (its HTTP server) only after `launchBrowser` returned. Fixed in the page test; API-18 B shows old `exit 124` and fixed `exit 1 after 1s`.
- API-18 E (4 KB read-only `/dev/shm`): no effect on the headless browser here, so `--disable-dev-shm-usage` was not added (decision 6).
- A long scratch `TMPDIR` made Chromium abort (`FATAL … Socket path too long`, SIGABRT): found while running the whole suite with a long scratch path. It is the first real failure the new Error text reported (it names the cause), and it is why the helper test and the probes use short scratch folders and `TESTING.md` says so.
- The helper test grew from the planned four cases to ten: a browser that opens its DevTools connection and never answers (a new `answerTimeoutMs` option makes the bound testable), a browser that ignores SIGTERM, the CI guard, and the exit hook of a launch that is never closed.
- API-19's first mutation run had one survivor, H11 (SIGTERM and then SIGKILL at once). It changes only the grace period, not the dead browser or the removed profile, so it is an equivalent mutant; H11 is now "`close()` returns without waiting", which the test catches. The same run showed four mutants ending in "hung until the limit" because a leaked stand-in kept the test file's process alive; the test file now kills what its stand-ins recorded in an `after` hook, so a regressed helper fails its tests instead.
- Commits: the fix is `26d9aca` for API-15 and API-18 A to E, and `a7e9df2` (only `test/browser-helper.test.js`'s `after` hook changed) for API-19 and API-18 F. API-15 and API-18 A to E exercise code that did not change between the two (`git diff --name-only 26d9aca a7e9df2` lists the helper test only), so they stand.

## Round 4 — code review CRR-006 Local Fix TR-002: report a retry that recovers

- Trigger: `/code_reviewer` CRR-006 (`api-e2e-test-review-report.md`, `code-review-revision-record.md`): `Fail`, one `Local Fix`, TR-002 (Low): a failed first start that the retry recovers was reported nowhere, so a GitHub run could not show how often the runner's browser starts badly. Everything else in round 3 was accepted.
- Prior round reviewed: `API-REV-003` (Pass, 95%).
- Test-validity decision for `test/helpers/browser.js` and `test/browser-helper.test.js`: `Needs Update` (the retry test asserted only that the second start worked).
- Decisions: keep the retry; when a later attempt succeeds, the helper writes one stderr line (`browser helper: started on attempt N of M after: <reasons>`; `node --test` prints it as a `# ` line, checked) and exposes `retriedAfter`; the retry test asserts the reason; a new test asserts the stderr line through a child process; `TESTING.md` says where to look.
- Planned cases: `API-19` rerun with two more mutations (H14, H15); the whole suite on a fresh clone (3 quiet, 3 churned) and in the worktree. Reused: `API-15`'s mutation run and `API-18` A to E, because `git diff --name-only a7e9df2 c84d4fa` lists only the helper and its test.
- Durable coverage to change: `test/helpers/browser.js` (Updated), `test/browser-helper.test.js` (Updated, 11 tests), `TESTING.md`.

