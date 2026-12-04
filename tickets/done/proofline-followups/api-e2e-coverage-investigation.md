# API/E2E Coverage Investigation — Proofline 0.2.1 follow-ups (autobyteus-59)

The plan: what must be proven, how, the decisions about existing tests, and the planned cases. Results, confidence scores and the broader-validation decision are in `api-e2e-execution-coverage-report.md`.

## Investigation Meta

- Requirements Doc: `tickets/in-progress/proofline-followups/requirements-doc.md` (SR-003: REQ-001..REQ-010, AC-001..AC-010)
- Investigation Notes: `investigation-notes.md` (same folder)
- Solution Revision Record: `solution-revision-record.md` (SR-001..SR-003)
- Design Spec (required on every route): `design-spec.md` (Medium / Low, direct)
- Supplemental Task Artifacts: `handoff.md` (the designer's), `follow-ups.md` (FU-001, FU-002, written by implementation)
- Design Review Report: `N/A — not applicable` (direct low-risk route)
- Architecture Review Revision Record: `N/A — not applicable`
- Implementation Handoff: `implementation-handoff.md` (IR-001; code commit `19077b6`, docs and evidence commit `091f8bc`)
- Implementation Revision Record: `implementation-revision-record.md`
- Code Review Report: `N/A — not applicable` (direct route: no independent code review)
- Code Review Revision Record: `N/A — not applicable`
- Delivery Revision Record (delivery re-entry only): `N/A`
- Relevant Delivery Revision IDs: `N/A`
- API/E2E Revision Record (created after the first completed result): `api-e2e-revision-record.md`
- Current API/E2E Revision ID: `API-REV-001` (planned; set when the first result completes)
- Current Investigation Round: 1
- Trigger: "Implementation Complete" from `/implementation_engineer` (run implementation_engineer_c28d21bebcce429e9047b638f9859cd2), 2026-12-04
- Prior Investigation Reviewed: none for this ticket. The autobyteus-50 investigation (`tickets/done/autobyteus-application/api-e2e-coverage-investigation.md`) and its probes are the basis for the node journey and the fresh-start proofs.
- Latest Authoritative Investigation: this file

## Current Requirement And Design Basis

Proofline 0.2.1 is a small follow-up release of an installed AutoByteus application. The code under test is the implementation commit `19077b6`; `091f8bc` adds only documents and evidence (`git diff --name-only 19077b6 091f8bc` lists only `tickets/in-progress/proofline-followups/…`), so every check on `19077b6` holds for the head.

What must be proven (REQ → AC):

| Behavior | Must be true | Criteria | Where it can only be proven |
| --- | --- | --- | --- |
| BEH-001 sources inside a node | no source is a link that does nothing (claims, sources list, full-text papers, answer citations); each source shows its title, its URL as selectable text and **Copy link**; the copied text equals the URL; a citation number moves to its claim card; standalone the titles stay links that open the source | REQ-001, REQ-003; AC-001 | the real sandboxed frame of a beta.10 node (opaque origin, the real clipboard, the real click); a standalone host for the other half |
| BEH-002 the node notice | "Links can't open from inside AutoByteus: use Copy link and paste it into your browser." shown inside a node under both existing notices, not standalone; the two existing notices unchanged | REQ-002; AC-002 | the node frame (shown), the standalone host (hidden), a text diff (unchanged) |
| REQ-003 isolation | sandbox attributes and CSP unchanged; no popup, no navigation, no new storage | REQ-003; AC-003 | the node (frame attributes, `window.open`, `location`) plus `test/isolation.test.js` |
| BEH-003 key messages | a refused run, question and full-text read each name their action; where to enter the key is unchanged; the full-text area shows the message | REQ-004; AC-004 | backend contract tests, page test, and the real backend (standalone host, node) |
| BEH-004 setup note follows the key | after `KEY_NOT_SET` or `KEY_UNAVAILABLE` the page reads `status` again and shows or hides the setup note | REQ-005; AC-005 | page test; node: key removed while the page is open, then set again |
| BEH-005 slow browser start | no test fails because a runner starts Chrome slowly; the helper keeps its guarantees; the retry tests leave the real browser the full start budget; D-Bus removed | REQ-006; AC-006 | the suite repeated in a fresh clone (local half); CI on the pushed branch (delivery) |
| Version | 0.2.1 in `package.json`; the package builds and the engine accepts it; the release pipeline's steps work for 0.2.1 | REQ-007 (version part) | fresh-start proofs; the release itself is delivery's |
| Not mine | REQ-007 (release and listing), REQ-008 (update path from 0.2.0 on a node, needs the catalog), REQ-009 (Ryan's real-model run, DEC-001), REQ-010 (FU-007, waits for a devkit with `config` on npm), the CI half of AC-006 | AC-007..AC-010 | delivery, Ryan, the devkit release |

Implementation's own evidence (IMP-01..IMP-07, all on `19077b6`, headers present) is read in the Reuse decisions below.

## Supported Scenarios And Real Usage

- Designer scenarios covered (`SCN-*`):
  - SCN-001 (node user reads a claim and wants its source) — API-06, API-07 (the real node frame), API-08 (standalone).
  - SCN-002 (node user runs, asks or reads full text without a key) — API-06, API-07 (key removed while the page is open), API-08 (no key, standalone).
  - SCN-004 (maintainer pushes; CI) — API-01, API-02, API-03, API-04 (local half only; CI itself is delivery's).
  - SCN-003 (update from 0.2.0 through the catalog) — not mine: needs the release and the catalog. A rehearsal by installing the 0.2.1 file over a configured 0.2.0 on the test node is planned as a proxy (API-09), recorded as a proxy and never as AC-008.
- Real-use scenarios added from investigating the implemented behavior, each with its real trigger:
  - A node user opens a saved example (no key, no model call) and presses a source's **Copy link**, then pastes it elsewhere: the trigger is a real click in the node's frame; the proof reads the system clipboard from the display (`xclip`), outside the page.
  - A node user reads an answer, presses a citation number, and lands on that claim's card; a second answer's citations lead to the second answer's cards.
  - The owner removes the key in the host's setup panel while the page is open, runs a dossier, opens a saved example and its full text, asks a question (each refused with its own message), then enters the key again. The setup note must follow the key. Two parts of this sequence are checked for what they do, not only for what they should do: (a) after the key is set again and a *successful* run or answer, no refresh is requested, so the note can stay (design: refresh follows a refusal only; recorded as an observation, not a failure unless a requirement says otherwise); (b) the note is hidden after a refusal while the key is set (`KEY_UNAVAILABLE`, a vault that cannot be read). (b) needs a refusal with a key set; on a real node that is produced by making the one vault entry unreadable in the owned data root, then restored (a test seam on our own scratch node, never the user's data).
  - A runner that is slow: the whole suite run repeatedly in a fresh clone, quiet and under CPU/IO load.
- Designer scenarios recorded as `Technically Possible but Unsupported/Contrived` (not tested): none recorded by the designer.

## Changed Behavior Summary

| Behavior ID / Boundary | Change Type | Upstream Evidence | Coverage Consequence |
| --- | --- | --- | --- |
| BEH-001 `links.js` (`linksOpen`, `sourceTitle`, `urlLine`, label "Copy link") | Changed | design Shape; handoff trace | page tests 8, 9; node journey for the real frame and clipboard |
| BEH-001 citation → claim card (`chat.js`, ids `ask-claim-<answer>-<n>`, `tabindex=-1`, `preventDefault`) | Changed | handoff "Important Assumptions" 1 | page tests (`followCitations`); node click |
| BEH-002 two `.node-note` paragraphs (`index.html`, `main.js`) | Added | handoff trace | page tests; node frame; standalone |
| BEH-003 `KEY_NOT_SET_FOR`, `toProoflineError(err, {action})` (`errors.js`, `commands.js`, `dossier-route.js`) | Changed | design Data Contract | errors, commands, dossier-route tests; real backend |
| BEH-004 `setup-status.js` (`refreshSetupStatus`, `isKeyRefusal`), calls in `live-run.js`, `chat.js`, `fulltext.js`, `main.js` | Added / moved | design DS-003 | page test 10; node |
| BEH-005 `test/helpers/browser.js` (env, 45 s), `browser-helper.test.js` | Changed (tests) | design DS-004, SR-003 | helper tests; suite repeats; mutation |
| Version 0.2.1; DESIGN.md, README.md, TESTING.md | Changed | handoff | manifest test; build; validate |
| Pipeline, sources, quote check, evaluation view, manifest, configuration fields, workflows, run budgets, contract C1..C6 except one message | Preserved | IMP-05 | IMP-05 reused; the node journey of autobyteus-50 reruns as the regression check |
| `KEY_UNAVAILABLE` message | Preserved | design | errors test; node (the refusal text in API-07) |
| Evaluation footer link (FU-001), setup note's fixed sentence (FU-002) | Preserved (known limits) | follow-ups.md | recorded as follow-ups, not tested for change |

## Changed Surface And Boundary Classification

| Surface / Boundary | Affected? | Actual Changed Boundary | Repository Evidence Available | Material Risk Not Exercised By That Evidence | Candidate Broader Validation Mode |
| --- | --- | --- | --- | --- | --- |
| Domain / backend logic | No | none | — | — | — |
| API / transport / contract | Yes | one message text of `KEY_NOT_SET` for three actions (same code, same envelope) | errors, commands, dossier-route tests (real error mapping, fake context) | the message as the real worker returns it through the platform | node (API-07), standalone (API-08, real backend) |
| Frontend component / state | Yes | `links.js`, `setup-status.js`, chat, full text, live run, main | page tests in headless Chromium with a scripted client | the real application client, the real SDK transport | node |
| Browser integration / user journey | Yes | source reading, citation jump, key refusals, the notice | page tests (normal page and node-header page) | real frame creation, real clipboard, real click | node, standalone |
| Authentication / session / permissions | Yes (isolation) | none changed; the page must still ask for nothing the sandbox does not grant | `test/isolation.test.js`; page tests stub `window.open` | the sandbox as the host builds it (iframe `sandbox` attribute, header) | node (API-07) |
| Desktop renderer / web-equivalent UI | Yes | the page inside the node frame | page tests (header emulation) | the host's real frame | node |
| Desktop shell / Electron-specific integration | Yes (clipboard in the sandboxed frame; frame creation) | `copyText`'s clipboard path inside the frame | page tests stub `navigator.clipboard` | the real clipboard permission in a sandboxed iframe, `execCommand('copy')` fallback | node + X clipboard read (API-07) |
| Process / lifecycle | Yes (test helper) | browser start and kill | `browser-helper.test.js` (stand-ins) | a slow real start; nothing left running | suite repeats, churn, mutation (API-01, API-02, API-05) |
| Persisted-data transition | No (the update keeps platform-owned configuration; REQ-008 is observed after release) | none | — | key and model kept across the update | proxy API-09; the real check is delivery's (REQ-008) |
| Worker / queue / distributed coordination | No | none | — | — | — |
| External integration | No | none (the model service is unchanged; public databases unchanged) | — | the real model (REQ-009, Ryan's) | none by agents (DEC-001) |

## Project Execution Discovery

- Assigned task worktree / workspace: `/home/autobyteus/workspace/.codex/worktrees/proofline-followups` (branch `codex/proofline-followups`, base `136fbfa`; nothing pushed; the remote `hackathon` has its push disabled).
- Project type and runtime stack: Node >= 22 ES modules, no runtime npm dependency except the two AutoByteus SDKs; the devkit `@autobyteus/application-devkit` (dev) builds and checks the package; tests are `node:test`; the page tests need Chromium; the node journey needs an unpacked AutoByteus desktop app.
- Project testing guideline path(s): `TESTING.md` at the repository root (read in full: Setup, Test Layers, Fresh-Start Build, Choosing The Layer, Environments, Node Validation, After A Merge, Rules, Evidence). No closer guideline exists. `DESIGN.md` read (page isolation, the key message, the helper rules).
- Conflicting, missing, or unclear project instructions:
  - `TESTING.md` "Node Validation" says the node journey is `tickets/done/autobyteus-application/probes/api-node-probe.mjs`; that probe names `proofline-0.2.0.tar.gz` and the 0.2.0 install warning text. The probe is another ticket's: this ticket keeps a renamed, edited copy under `probes/` (its version strings and the new checks), and leaves the original alone.
  - `ci.yml` pins `AUTOBYTEUS_RELEASE: v1.5.15-beta.8`; the node under test and the engine the implementation used are beta.10. The Fresh-Start proof runs the workflow as written (beta.8) and the package is also checked with beta.10 (the node's release).
  - The workspace's `AGENTS.md` asks for the test vault for real provider keys; no real key is used here (fake `test-key-not-real` only; DEC-001 leaves the real key to Ryan).
- Changed build-input paths (the guideline's list compared with `git diff --name-only origin/main...HEAD`): `package.json`, `package-lock.json`, `src/**`, `test/**` (the workflow files, `application.json`, `autobyteus-app.config.mjs`, `scripts/check-secrets.mjs` are unchanged) → the Fresh-Start Build proof of `ci.yml` is required (API-03); `release.yml` is unchanged but runs for the 0.2.1 package next, so its steps are rehearsed on the 0.2.1 package too (API-04), which also yields the package file for the node.
- Required environment variables or secrets available: `N/A` (no secret is needed: fake keys only; `GH_TOKEN` is not used, `gh` is a recording stand-in).

| Instruction / Configuration Path | Authority / Purpose | Commands, Setup, Or Constraints Learned |
| --- | --- | --- |
| `TESTING.md` | project testing guide | `env -u NODE_ENV npm ci --include=dev`; `npm test`; skips only for the reasons in Setup (`# skipped 0` on Linux); the retry line `# browser helper:`; short `TMPDIR` for Chromium; node validation via the isolated launcher as an unprivileged user in its own Xvnc; fake key; stand-in model service |
| `DESIGN.md` | design rules | page isolation sentence (title plain text in a node, URL text plus **Copy link**), the message and refresh rule, helper rules |
| `README.md` | install and use | the standalone steps; the Copy link sentence changed |
| `RELEASE.md` | release rules | delivery's; read only to know what the package step produces |
| `.github/workflows/ci.yml`, `release.yml` | the runner's steps | install, test (10 min), key scan, build, engine check; release: tag check, build, package + SHA-256, entry check, publish |
| `package.json` | scripts | `npm test` = `node --test "test/*.test.js"`; `npm run build` = `autobyteus-app pack`; validate with `--autobyteus <installation>` |
| `tickets/done/autobyteus-application/probes/*` | autobyteus-50's probes | `api-01-ci-steps.sh`, `api-02-release-steps.sh`, `workflow-steps.py`, `api-17c`/`api-18c-suite-runs.sh`, `api-19-helper-mutations.py`, `api-node-probe.mjs`, `token-factory-stand-in.mjs`, `redirect-preload.mjs`: adapted into this ticket's `probes/` (their `REPO` path and version strings differ) |

| Component / Dependency | Working Directory | Start / Setup Command | Runtime / Resource Notes | Readiness Check | Stop / Cleanup Method |
| --- | --- | --- | --- | --- | --- |
| Fresh clone of `19077b6` | `/tmp/a59/<case>` (short path) | `git clone --no-local`, `env -i … npm ci --include=dev` | Chromium needs `TMPDIR` under about 60 characters | `# tests`, `# pass` | remove the folder |
| beta.10 engine (AppImage extracted) | `/tmp/proofline-engine-b10/squashfs-root` (the implementation's; shared `/tmp` may be wiped) | none (read-only) | needed for `validate` and the standalone host | `Using AutoByteus 1.5.15-beta.10` | leave in place (not mine) |
| beta.8 engine for the CI-as-written step | `/root/.autobyteus-e2e/a50/engine/dl/AutoByteus_personal_linux-arm64-1.5.15-beta.8.AppImage` (arm64 stand-in for the linux-x64 asset the workflow asks for) | `api-59-ci-steps.sh` copies it | the runner's x64 engine stays unverified on this arm64 host | `Package is valid` | remove the scratch |
| The node (beta.10 desktop app) | `/tmp/a59-own/` (owned by UID 20391) | `session.sh`-style: `Xvnc :187` as UID 20391, then the isolated launcher `cli.mjs start --app <unpacked>/autobyteus --data-root /tmp/a59-own/data` | memory-heavy: one heavy run at a time; free memory is low on this host (15.7 GB, ~6 GB available, swap full) | `controlEndpoint`, `backendUrl`, then the probe's waits | launcher `stop <instanceId>`; kill the display by its PID; remove the folder |
| Model-service stand-in | `/tmp/a59-own/in/` | `token-factory-stand-in.mjs` (started by the probe), `redirect-preload.mjs` via the node's `NODE_OPTIONS` server setting | records requests, never the key | listening line | the probe stops it |
| Standalone host | `/tmp/a59/standalone` | `node node_modules/@autobyteus/application-devkit/dist/cli.js start --port <free> --data-dir <scratch>` with `AUTOBYTEUS_INSTALLATION=<beta.10>` | never port 8000 | page loads | stop by its PID |

| Data / Fixture / Identity Need | Existing Project Mechanism Or Creation Method | Environment / Data-Safety Notes | Cleanup / Retention |
| --- | --- | --- | --- |
| A configured key on the node | the setup panel; the fake `test-key-not-real` typed by the probe | nobody types a real key; the vault entry is encrypted | the scratch data root is removed with the node |
| A dossier, an answer, full text | the stand-in (labelled `[stand-in]`) plus real public sources (UniProt, Open Targets, PubMed, ClinicalTrials.gov, PMC) | public data only; no patient data | none |
| A saved example | `src/frontend/examples/*.json` (shipped) | no model call | none |
| The package file | built by the release workflow's package step from the fresh clone (`proofline-0.2.1.tar.gz` + `.sha256`) | none | kept in `/tmp/a59-own/in` until cleanup |
| An unreadable vault entry (AC-005 hide path) | overwrite the one `secret_entries` value in the scratch data root, then restore it | only our scratch node's database | restored, then the scratch node is deleted |

## Persisted Data Transition Coverage Basis (When Applicable)

- Approved decision: `Not Affected` (design-spec "Data Contract": no stored value, field or key is read or written differently; `settings.js` unchanged — IMP-05).
- Design-spec and implementation-handoff references: design-spec "Data Contract"; implementation-handoff "Persisted Data Transition Check".
- Representative existing-data setup and required behavior: an installed, configured 0.2.0 (key `SET`, model set) must stay configured after the update (REQ-008). That is the platform's behavior and needs the catalog: delivery observes it after the release. Here, API-09 rehearses it by installing the 0.2.1 file over 0.2.0 on the test node (proxy only).
- Evidence planned: API-09 (proxy, optional, time-boxed); the authoritative one is delivery's.
- Upstream ambiguity or reroute required: none.

## Existing Durable Coverage Inventory

| Path / Test | Current Assertion Or Intent | Related Requirement / Acceptance Criteria / Design | Validity Decision | Evidence | Action |
| --- | --- | --- | --- | --- | --- |
| `test/page.test.js` subtests 8, 9 (links in a page with its own origin; inside a node) | titles are links standalone, plain text in a node; URL text and **Copy link**; the notice; citations lead to claim cards; no popup, no navigation; 0 `a[target]` in the node page; the copied text | REQ-001..003, AC-001..003 | Still Valid (read in full: the assertions match the approved requirements; the node page is the node's CSP header, so `self.origin === 'null'` is measured, not assumed) | read; IMP-01; mutation API-05 | none |
| `test/page.test.js` subtest 10 (key refusals) | message per action, the note up on refusal, down after `SET` and a refusal, non-key failure leaves the note alone | REQ-004, REQ-005, AC-004, AC-005 | Still Valid (uses the real `toProoflineError` for the messages, so message text is the backend's own) | read; IMP-01; mutation API-05 | none |
| `test/page.test.js` other subtests (live run, errors, examples, chat, model naming, FU-004 390×844 notice) | preserved page behavior | preserved | Still Valid | IMP-01 | none |
| `test/errors.test.js` new test; `commands.test.js` (ask, readFullText messages; `KEY_UNAVAILABLE` for full text); `dossier-route.test.js` line 59 (run message unchanged) | one message per action, one code; unavailable unchanged | REQ-004, AC-004 | Still Valid. The `Object.hasOwn` guard has no test with an inherited name such as `constructor`; the action is always an internal literal, so this is judged not worth a durable test | read; mutation API-05 (B14 expected NOT CAUGHT, equivalent in practice) | none |
| `test/browser-helper.test.js` (12 tests) | the helper's guarantees; the D-Bus env test; the retry tests with `attempts: 3` and the default bound | REQ-006, AC-006 | Still Valid. The two retry tests spend one start on purpose and leave the real browser two starts of 45 s; no test pins 45 000 (IMP-02 M17): a bound for a slow runner is configuration, not behavior, and `TESTING.md` states it | read; mutation API-05 (helper set) | none |
| `test/isolation.test.js` (5 tests) | the page source holds no storage, popup, navigation, absolute URL; the notice sentences | REQ-003, AC-003 | Still Valid; it passes unchanged and still pins both existing notices | IMP-01; read | none |
| `test/manifest.test.js` | pins version 0.2.1 (updated), the manifest, dependencies | version | Still Valid | IMP-01 | none |
| `test/release-workflow.test.js` | the release workflow's steps on a fixture package at 0.2.0 | pipeline | Still Valid (the fixture version is deliberate; workflow files are unchanged) | IMP-01; API-04 reruns the real steps on the 0.2.1 package | none |
| `test/live/dossier.live.test.js` | gated live run | REQ-009 (not run by agents) | Out Of Scope (gated, needs a key; grepped: does not assert the changed texts) | grep | none |
| Stale tests (assertions made untrue by this change) | — | ticket-scope | None found: grep of `test/`, `src/`, docs for the old message ("to run a dossier" survives only in the run path, the default and the page's fixed setup note), the old label (`'Copy'`), `sourceLink`, the 0.2.0 version; the only 0.2.0 left is the release-workflow fixture | grep (this investigation) | none |

## Planned Cases

Every case I plan to run, repository checks and broader journeys alike, narrowest first.

| Case ID | Criteria (AC / Requirement IDs) | Boundary / Surface | Kind | Planned Command Or Steps | Why |
| --- | --- | --- | --- | --- | --- |
| API-01 | AC-006 (local half), AC-001..AC-005 (page, backend), REQ-006 | whole repository in a fresh clone; headless Chromium | Existing Test | `git clone --no-local`, `git checkout 19077b6`; `env -i PATH HOME TMPDIR(short) npm ci --include=dev`; `npm test` five times in a row; read `# tests`, `# pass`, `# fail`, `# skipped` and every `# browser helper:` line of each run | IMP-01 ran once in a copy; the local half of "several consecutive runs" needs repeats, and a fresh clone is what a runner has |
| API-02 | AC-006 (local half), REQ-006 | the same suite under CPU and IO load (a slow runner proxy) | Temporary Probe | `api-59-suite-runs.sh`: `npm test` twice with 2×(number of CPUs) busy loops and a file-churn writer running; same reads | the retry test failed only on a slow runner; a loaded host is the nearest local proxy; the probe is a harness, not product behavior |
| API-03 | REQ-006, version part of REQ-007, AC-006 (build part) | `ci.yml` `verify` job as the runner runs it | Journey | `api-59-ci-steps.sh 19077b6 /tmp/a59/ci <beta.8 AppImage>`: fresh clone, `env -i`, every `run:` block in order (install, tests, key scan, build, engine check), then `npm ls` and `git status` after; and `validate` with the beta.10 engine | package.json, lockfile, `src/`, `test/` changed (the guideline's build-input list) |
| API-04 | version part of REQ-007 | `release.yml` `release` job steps on the 0.2.1 package | Journey | `api-59-release-steps.sh 19077b6 /tmp/a59/rel`: tag check with `v0.2.1` and a wrong tag, build, package step (tar owned by 0/0, SHA-256, `sha256sum -c`), entry check with a stray file (must fail), publish against a recording `gh` (assets, no `--prerelease`) | delivery releases next with these steps; the package file this produces is the one the node journey installs |
| API-05 | REQ-001..REQ-006 (the tests' strength) | mutation of the new durable tests | Temporary Probe | `api-59-mutations.py`: one-line changes of production code in a scratch clone (the new-test set B1..B22 beyond IMP-02's M1..M17), the named test file run, the file restored and compared; and `api-19-helper-mutations.py` (H1..H15, adapted) plus H16 (env without the rest of the environment) because the helper changed | IMP-02 checked 17; my own set aims at what IMP-02 did not (the `location.origin` trap, the focus and scroll of a citation, full-text papers, the sources list, a wrong action) and re-checks the helper's guarantees after its change |
| API-06 | AC-001..AC-005 as regression, REQ-003, preserved behavior | node journey of autobyteus-50 on a beta.10 node with the 0.2.1 package | Journey | the adapted copy of `api-node-probe.mjs` (checks API-05..API-11 of the old ticket under their old IDs, prefixed `R-`): install from the file with its SHA-256, setup page, vault, frame isolation, dossier, no data, model errors, page closed mid-run, full text and a question, a non-default model, key removed and re-entered, restart, where the fake key is | `src/page` and `src/backend` changed, so TESTING.md's rule "the node journey reruns" applies |
| API-07 | AC-001, AC-002, AC-003, AC-004, AC-005, REQ-001..REQ-005 | the new checks in the same node run | Journey | in the same probe, IDs `N-01..`: frame `sandbox` attribute and CSP unchanged, `self.origin` null, no `a[target]` in the frame; each source's plain title, URL text, **Copy link** (claims, sources list, full-text papers, answer card); click every title (no popup, no navigation, frame URL unchanged); **Copy link** pressed with a real click and the clipboard read from the X display (`xclip`), equal to the URL, label "Copied" then back; both notices shown (hero and results) with the exact sentence; citation click → focus and visible claim card, second answer's ids; with the key removed: a run, an opened saved example's full text and a question each give their own message and the setup note is up; key entered again; the vault entry made unreadable (test seam) → a refusal `KEY_UNAVAILABLE` hides the note; entry restored | the end proof of what the page tests emulate |
| API-08 | AC-001 (standalone half), AC-002 (hidden), AC-004 (real backend, no key) | the devkit standalone host on beta.10, real backend, no key | Journey | start the host (own port and data dir); a headless Chromium driven by `playwright-core` (system chromium): a saved example, a real click on a source title opens a new tab at the source URL; the notice hidden; a run, a full-text read and a question each refused with their own message; **Copy link** copies the URL | IMP-07 counted title links and read messages; a real click opening a tab is the part nobody ran |
| API-09 | proxy for REQ-008 (not AC-008) | node: install the 0.2.1 file over a configured 0.2.0 | Temporary Probe (optional, time-boxed) | install `proofline-0.2.0` (from its release or the kept package), set the fake key and a model, then install `proofline-0.2.1.tar.gz` through the same file route; read the key state, model, version | a rehearsal for delivery; the platform's catalog update is a different code path, so it is never counted as AC-008 |
| API-10 | AC-001 (page part), AC-002 (page part), AC-006 | rendered page, two viewports, with and without the node header | Reused | IMP-04 | unchanged code and files (`git diff --name-only 19077b6 091f8bc` lists only ticket documents); header, screenshots and the DOM report judged: `node-*` `"origin": "null"`, `"srcTitles": 8`, `"nodeNotesShown": 1`, `"overflowX": false` |
| API-11 | REQ-003, preserved behavior | scope and preservation diff | Reused | IMP-05 | a text diff of the same commit; I recompute the two numbers it rests on (the `index.html` diff has two added lines; the `MESSAGES` keys) in API-03 |
| API-12 | AC-004 (real backend, no key) | standalone host texts | Reused | IMP-07 | same code; API-08 repeats the host run and adds the click, so this row records which of its lines I rely on |

- Test progress log needed (more than one case, or a case that runs long): `Yes` (`api-e2e-test-progress.md`).

## Durable Coverage To Add

None planned. If the mutation check (API-05) shows a changed behavior that no durable test catches and that matters to a requirement, I add the test in the same round and list it here before running it.

| Case ID | Planned Test Path | Why Durable Coverage Is Needed |
| --- | --- | --- |
| None | — | — |

## Durable Coverage To Update

| Case ID | Existing Path / Test | Required Update | Notes |
| --- | --- | --- | --- |
| API-05 (survivors B6, B24) | `test/page.test.js` `followCitations` (run for the page with its own origin and for the node-header page) and `test/page/harness-entry.js` (`answer()`) | (a) after the second answer, push the first answer far above the second and assert that a citation of the second answer, then a citation of the first, scroll their claim card into the panel and focus it (`scrollIntoView` is now pinned); (b) let the harness give an answer of two claims (`window.__claims`, default 1) and assert that the second citation of that answer leads to the second card (the citation-to-claim index is pinned: with one claim per answer a wrong index cannot show) | strengthens, does not change an expectation; no test is weakened. Added in this round by API/E2E (first listed in the Round 1 plan updates below, before the edit) |
| API-05 (survivor B11) | `test/page.test.js` inside-a-node subtest (the "Copied" assertion) | one assertion: the label returns to "Copy link" (DEC-003 says "Copy link" → "Copied") | +1 line |

## Durable Coverage To Remove

| Existing Path / Test | Obsolete Assertion And Why | Requirement / Acceptance Criteria / Design Evidence | Replacement Coverage Or No-Replacement Rationale |
| --- | --- | --- | --- |
| None | — | — | — |

## Desktop Application Validation Plan (When Applicable)

- Desktop framework / shell: AutoByteus desktop (Electron) 1.5.15-beta.10, run unpacked by the workspace's isolated launcher; the application page runs in a host-built sandboxed iframe.
- Testing guideline, README, or development instructions used: `TESTING.md` "Node Validation"; `autobyteus-web/scripts/isolated-app/cli.mjs`; the memory notes of earlier node runs (UID, display, `connectOverCDP` before the frame exists).
- Web-equivalent behavior: the page's titles, URL text, notice, citation jump, messages, status refresh (the page tests prove them in headless Chromium).
- Shell-specific or lifecycle behavior: the real opaque origin, the sandbox the host sets, the real clipboard inside it, the real application client and the real worker's messages, the refusal with the key removed while the page is open, a restart of the node, and the install route.
- Chosen validation approach and why it fits the project: the project's own node journey, rerun and extended; it is the one surface that exercises the shell, and `TESTING.md` requires it when `src/page/` or `src/backend/` changed.
- Server/frontend setup when browser validation is used: the node starts its own server; the probe attaches by CDP before the application's frame exists.
- How the run avoids disturbing an already-running desktop application: it runs as UID 20391 in its own Xvnc display `:187` with its own data root, port and instance; never the production node (a node of release beta.10 is running on port 8000 for others: untouched); stopped by the launcher and PIDs.

## Live Environment And Fixture Plan (When Broader Validation Is Likely)

- Startup order and commands: (1) fresh clone and install; (2) API-04 builds the package; (3) `/tmp/a59-own` prepared and owned by UID 20391; (4) `session.sh` (Xvnc :187 as UID 20391) runs `node api-59-node-probe.mjs --app … --data-root … --output-dir … --package … --stand-in … --preload …`; (5) the probe starts the stand-in and the node itself and stops both.
- Environment choices that materially affect the run: the stand-in redirect through `NODE_OPTIONS=--import=…redirect-preload.mjs` (the node's own server setting); the fake key; real public sources.
- Health / readiness checks: the launcher's JSON; the probe's explicit waits on the state each action changes (the probe's own rule).
- Seed data / fixtures: none to seed; saved examples ship in the package.
- Test identities, authentication, permissions, or session state: the owner credential the shell attaches to its own requests (learned, never written down); the fake key typed on the setup page.
- Requirement-linked journeys or scenarios: SCN-001, SCN-002 (API-06, API-07).
- DOM, screenshot, log, API, process, or other evidence to capture: screenshots per step; the probe's `result.json`; the X clipboard read; the frame's attributes; the stand-in's records (no key); key scans of the node's logs and data root.
- Owned processes and temporary state to clean up: the launcher instance, Xvnc, the stand-in, the standalone host, the scratch folders under `/tmp/a59` and `/tmp/a59-own`, the temporary vault change (restored first).

## Not Tested / Infeasible / Deferred

| Behavior / Boundary | Reason | Risk | Only The User Can Check? | Required Follow-Up Or Escalation |
| --- | --- | --- | --- | --- |
| AC-006 "CI is green on several consecutive runs" | needs a push and GitHub runs; this host cannot run GitHub's runners (x64, a shared 2-CPU box) | the retry/timeout remedy might not cover a runner's start time; `# browser helper:` lines on the runner would show it | No (delivery pushes and reads the run list) | delivery: read several consecutive CI runs and count the `# browser helper:` lines (TESTING.md Setup says how) |
| REQ-007 / AC-007 release and the listing PR's check | delivery's step | — | No | delivery |
| REQ-008 / AC-008 the catalog's "Update available" and an update from 0.2.0 | needs the release in the catalog; the file route is a proxy (API-09) | the update path is used for the first time | No | delivery observes it on a beta.10 test node after the release |
| REQ-009 / AC-009 the real-model run | DEC-001: Ryan enters his key on the setup page himself | the real model's output through the installed application is unverified | Yes | delivery asks Ryan after the catalog offers 0.2.1 |
| REQ-010 / AC-010 FU-007 | waits for a devkit release with `config` on npm (RSK-001) | none for this ticket | No | delivery records the npm version seen |
| The runner's linux-x64 engine (CI engine step) | this host is arm64: the workflow's `gh release download` is replaced by the arm64 asset of the same release | an x64-only difference | No | the first CI run |
| Safari and Firefox; a screen reader on the citation anchor | TESTING.md: headless Chromium only; no assistive technology here | the node's browser is Chromium (Electron); other browsers matter standalone only | Yes (accessibility reading) | none for this ticket |
| The real Token Factory service | no agent holds a real key | covered by REQ-009 | Yes (Ryan) | as above |

## Ambiguities Or Reroute Triggers

| Issue | Classification | Evidence | Recommended Owner |
| --- | --- | --- | --- |
| None at plan time | — | — | — |

Watch list (becomes a finding only if a case shows it):
- the clipboard inside the node's sandboxed frame may not allow `navigator.clipboard.writeText` and the `execCommand` fallback may fail (the handoff's own known risk). A failure is a `Fail` of AC-001 (the copied text equals the URL): classification `Design Impact` if the design's premise ("the docs say the clipboard works on a user action") is wrong, `Local Fix` if the page's fallback is at fault.
- after the key is set again and a *successful* run or answer, the page does not read the status, so the setup note can stay: by design (REQ-005 is about refusals); to be recorded as a follow-up candidate if observed.

## Investigation Decision

- Proceed To API/E2E Execution: `Yes`
- Repository-Resident Durable Coverage Will Be Added / Updated / Removed: `Yes` (updated: three small assertions in `test/page.test.js` and one harness switch; see Durable Coverage To Update and the Round 1 plan updates)
- Reroute Required Before Validation Execution: `No`
- Recommended Owner If Reroute Required: `N/A`
- Notes: results are reused only where the code they exercise is unchanged since `19077b6` (API-10..API-12); every other case is run here on the same commit.

## Round 1 plan updates (written before the change they describe)

1. **API-02 is split.** The loaded whole-suite runs (`api-59-suite-runs.sh … 0 3`) put one of three runs red on a test that is not about starting a browser: `test/browser-helper.test.js` "a browser that ignores SIGTERM is ended with SIGKILL, and nothing of it is left" asserts at the instant `launchBrowser` rejects that the killed browser's process group is empty, while `stopBrowser` waits only for the main process (a member that has been sent SIGKILL is still running for up to about 13 ms on a loaded CPU). The test fails on the base commit `136fbfa` at the same rate (9 of 30 against 7 of 30 on `19077b6`, under four busy loops pinned to two CPUs; 0 of 30 with no extra load). So:
   - **API-02a** (REQ-006: the real browser starts under load within the bound; no recovered retry in the loaded runs; the real start takes 0.3-0.65 s here against a 45 s bound) is the case for this ticket's criterion.
   - **API-02b** (the whole suite is green in every loaded run) is `Fail`, classified pre-existing and outside this change: recorded as follow-up FU-003 (marked urgent: a test that also fails on the base commit), cited in the report; it does not decide this round's result.
2. **API-05 survivors.** 19 of 25 mutants caught; the six survivors are judged in the report: B6 and B24 and B11 are real gaps in the new tests and get the three small assertions above; B12 (`Object.hasOwn` against `in`, with an internal literal as the action), B17 and B18 (an extra status read after a non-key failure of a question or a run: the page shows the same thing) are equivalent for the requirement and get no test. A second mutation pass (API-05b) re-runs B6, B11 and B24 against the strengthened tests: each must now fail.
3. **API-05 helper pass** (`api-59-helper-mutations.py`, H1..H17: the autobyteus-50 set plus the two lines this ticket changed) runs against the unchanged helper.
4. **API-07 gets two more checks** because B6/B24 showed the page tests cannot reach them: N-10 clicks a citation of the first answer after the second answer has pushed it out of view (a real scroll in the real frame); the stand-in's answer has one claim, so the citation-to-claim index with more than one claim is proven by the durable test only (the node cannot make a multi-claim answer without a real model: REQ-009).
5. New probes written in this round (under `probes/`): `api-59-suite-runs.sh`, `api-59-flake-under-load.sh`, `api-59-start-times.sh`, `api-59-sigkill-race.mjs`, `api-59-ci-steps.sh`, `api-59-release-steps.sh`, `api-59-mutations.py`, `api-59-node-probe.mjs`, `api-59-standalone.mjs` (the autobyteus-50 ones they are copied from stay where they are).
6. **API-07 N-13..N-16 reworked after run 3 (written after the finding, before the final run).** Run 3 of the node journey ended 54 PASS and 1 FAIL: N-15 expected that after the vault entry was restored in the database the next run works. It did not, in run 4 either (four attempts over 15 s, each `KEY_UNAVAILABLE`, the configuration panel and the worker both reporting `UNAVAILABLE`), while the first run after a node restart worked. Cause, read in the node's code (`secret-management/services/secret-management-service.js` `resolveForUse` -> `markCorrupt`): one stored entry the vault cannot decrypt marks the whole vault CORRUPT until the node starts again. So the check expected something the platform does not do, and the seam (an entry damaged under a running node) is harsher than real use. N-15 now asserts what Proofline owns (every run is refused with the same message and none reaches the model service) and the recovery is checked after the restart (N-16). N-13 became a real check: the page is loaded again with the key set and the note must be hidden (AC-005's second half on a node); the stale note before the reload is an observation (FU-004). Runs 3 and 4 are kept as evidence (`API-07-run3-N15-first-fail.*`, `API-07-run4-N15-diagnostic.*`); the final run is run 5.
7. **API-09 is not run.** It was optional and time-boxed. The persisted-data decision is `Not Affected`: `git diff 136fbfa 19077b6 -- application.json` is empty (the configuration schema, field keys and defaults are byte-identical between 0.2.0 and 0.2.1) and `settings.js` is unchanged (IMP-05), so nothing the platform stored against 0.2.0 reads differently. A file install over a file install is not the catalog's update path, so a pass there would not count for AC-008 anyway. Recorded as `Not Tested` in the report; AC-008 stays with delivery.
8. **Watch-list items that came true:** after the key is set again and the page stays open the setup note stays until the page loads again or a refusal comes (FU-004); the platform's vault latch (FU-005).
