# API/E2E Coverage Investigation — autobyteus-77 (sdk-links)

The plan: what must be proven, how, the decisions about existing tests, and the planned cases. Results, confidence scores and the broader-validation decision go in `api-e2e-execution-coverage-report.md`.

## Investigation Meta

- Requirements Doc: `requirements-doc.md` (Approved, SR-004; DEC-001…DEC-011)
- Investigation Notes: `investigation-notes.md`
- Solution Revision Record: `solution-revision-record.md` (SR-001…SR-004; SR-004 = DEC-011, commit 88af52c)
- Design Spec (required on every route): `design-spec.md` (Medium / Low, direct route)
- Supplemental Task Artifacts: `handoff.md`, `follow-ups.md` (FU-001…FU-004)
- Design Review Report: `N/A — not applicable` (direct route)
- Architecture Review Revision Record: `N/A — not applicable`
- Implementation Handoff: `implementation-handoff.md` (Checks Run IMP-01…IMP-08)
- Implementation Revision Record: `implementation-revision-record.md` (IR-001, basis SR-003)
- Code Review Report: `N/A — not applicable` (direct route; test review: `Not Required — direct low-risk route`)
- Code Review Revision Record: `N/A — not applicable`
- Delivery Revision Record (delivery re-entry only): `N/A`
- Relevant Delivery Revision IDs: `N/A`
- API/E2E Revision Record (created after the first completed result): `api-e2e-revision-record.md`
- Current API/E2E Revision ID: `N/A` until the first result (then `API-REV-001`)
- Current Investigation Round: 1
- Trigger: `/implementation_engineer` handoff (run id implementation_engineer_c28d21bebcce429e9047b638f9859cd2): "implementation complete, ready for direct API/E2E; IR-001, basis SR-003; task_size=Medium, architectural_risk=Low (confirmed)"
- Prior Investigation Reviewed: none for this ticket (autobyteus-59 and autobyteus-50 investigations read for their techniques only)
- Latest Authoritative Investigation: this file

**Commits under test.** Proofline (worktree `/home/autobyteus/workspace/.codex/worktrees/proofline-sdk-links`, branch `codex/sdk-links`): code `786a8fc` (base `ff15308`); every later commit (`ec42f78`, `88af52c`) changes only `tickets/` (`git diff --name-only 786a8fc HEAD | grep -v '^tickets/'` is empty). Lead Radar (worktree `/home/autobyteus/workspace/.codex/worktrees/lead-radar-sdk-links`, branch `codex/sdk-links`): `246f0ca` (base `06bf650`). Nothing is pushed; no tag; no release.

**Engine.** AutoByteus **1.5.15-beta.14** only (the user's instruction, DEC-011): `/tmp/a77/engines/b14/AutoByteus_personal_linux-arm64-1.5.15-beta.14.AppImage` (sha256 `2ddac35b14d347610b654e03f26698440705bac0287ff5a6e6ff6b9e7efb336f`, equal to its `release.json`), extracted to `/tmp/a77/engines/b14/squashfs-root/`.

## Current Requirement And Design Basis

Both apps move to Application SDK 0.1.2 (Proofline 0.2.2, Lead Radar 1.0.1). Inside an AutoByteus node (beta.14+) a click on an outside http(s) link in the app's sandboxed page is handed to AutoByteus (SDK `startApplication` listener posts `autobyteus.application.ui.open-link`); AutoByteus shows its own box (full address, Cancel / Open, "Don't ask again for <app>") and opens the user's browser; a trusted app opens at once. Proofline's source titles and the evaluation footer link become real `<a target="_blank" rel="noopener noreferrer">` links again (claims, sources list, full-text papers); the URL text, the Copy link button and the node notice are gone (DEC-001); citations stay in-page links to their claim card. Standalone, the same anchors open a new tab natively. The page sandbox (`allow-scripts allow-forms allow-modals`) is unchanged (QR-001). Proofline's `ci.yml` pins the beta.14 engine (DEC-005); both READMEs say "AutoByteus v1.5.15-beta.14 or later"; Proofline DESIGN.md and TESTING.md were corrected (DEC-006). Lead Radar changes only `package.json`, `package-lock.json`, `README.md`; its real-Tavily pre-release search is skipped by the founder's decision (DEC-007); the real-node suite with the Tavily stand-in still runs. Updating over 0.2.1 / 1.0.0 must keep settings, key and data (REQ-008). Nothing is published; the listing PR and the older-version statement are delivery's. **AC-010 is not run (DEC-011, SR-004).**

## Supported Scenarios And Real Usage

- Designer scenarios covered (`SCN-*`): SCN-001 (Lead Radar link), SCN-002 (Proofline link inside a node), SCN-003 (Proofline standalone), SCN-004 (update with 1.0.0 / 0.2.1 settings kept; the file route stands in for the list), SCN-005 (checks and release files; the listing PR and publishing are delivery's), SCN-006 (README text; code review / delivery docs sync, AC-005, not mine).
- Real-use scenarios added from investigating the implemented behavior, each with its real trigger:
  - **A trusted app opens a second link without the box** (Lead Radar: a lead title, then a company's Source). Trigger: a real click after "Don't ask again".
  - **A citation number is clicked while the box setting is "ask"**: it leads to its claim card and no request reaches AutoByteus (trigger: a real click on `a.cite`).
  - **Cancel, then Open after the quiet period** (3 s after a Cancel): the box returns and Open opens exactly one tab. Trigger: real clicks; the timing is the host's rule.
  - **The recording of what the desktop hands to the system**: the desktop's `application-page:open-url` request, observed by a recording `xdg-open` (DEC-009).
  - **The page keeps its state**: after Open or Cancel the application's page is the same frame, the same text, with no navigation (SCN-001 alternate "the page stays as it was").
- Designer scenarios recorded as `Technically Possible but Unsupported/Contrived` (not tested): none recorded. **Not run by the founder's instruction:** AC-010 (an older-than-beta.14 node), DEC-011. **Not exercised (DEC-009, Non-Goal):** the packaged desktop window handing a URL to a *real* default browser of the founder.

## Changed Behavior Summary

| Behavior ID / Boundary | Change Type | Upstream Evidence | Coverage Consequence |
| --- | --- | --- | --- |
| BEH-001/BEH-006: both apps on SDK 0.1.2 (the open-link listener in each page bundle) | Changed | requirements REQ-001; IMP-05 | API-04: `npm ls`, bundle search in the *built release files*; backend and manifest byte-identical to the published 1.0.0 / 0.2.1 files |
| BEH-002…004: Proofline source title, sources list, full-text paper, footer link are real `<a>` links; no URL text, Copy link or notice | Changed / Removed | REQ-003; DEC-001; `src/page/{links,dossier-view,run-view,fulltext}.js` | API-02 (page test, both serving modes), API-09/API-11 (node, real clicks) |
| BEH-005: citations lead to their claim card | Preserved | page test (ask answer cards) | API-02, API-09, API-11 |
| Lead Radar lead titles, company names and Source links | Preserved markup (`target=_blank rel`), new behavior from the SDK | REQ-002 | API-08, API-11 |
| BEH-007: version and release files; ci engine pin; README text | Changed | REQ-004…REQ-007; DEC-005 | API-01, API-03, API-05, API-06 |
| Update keeps settings, key, searches (SCN-004) | Preserved | REQ-008 | API-10 |
| Page sandbox | Preserved | QR-001 | API-02 (`test/isolation.test.js`), API-08/API-09/API-11 (the frame's `sandbox` attribute and CSP header) |

## Changed Surface And Boundary Classification

| Surface / Boundary | Affected? | Actual Changed Boundary | Repository Evidence Available | Material Risk Not Exercised By That Evidence | Candidate Broader Validation Mode |
| --- | --- | --- | --- | --- | --- |
| Domain / backend logic | No | Proofline backend unchanged; Lead Radar backend unchanged (byte-identical, IMP-05) | unit and contract tests; Lead Radar real-node suite | none new | confirm byte-identity against the *published* files (API-04) |
| API / transport / contract | No | no route, command or contract value changed (listing `requires` 5/6/7) | manifest test | none | — |
| Frontend component / state | Yes | Proofline page modules (links, dossier, run, full-text, main, css); the SDK's click listener in both | Proofline page test (headless Chromium, with the node's CSP and standalone) with a scripted application client; IMP-06 (a stand-in host receives the open-link envelope) | the page test stubs the host; it does not show AutoByteus's real box or what the real host does with the request | Journey on a real beta.14 node |
| Browser integration / user journey | Yes | clicks in a sandboxed frame reach the host, the host opens the link | none in the repositories | the real host's refusal rules (user activation, 500 ms, quiet period), real sandbox | API-08, API-09 (web surface: node + web frontend + headless Chromium) |
| Authentication / session / permissions | No | none; the node's owner credential is the harness's own | — | — | — |
| Desktop renderer / web-equivalent UI | Yes | the host's box in the desktop's renderer | none in the repositories | same as above | API-08/API-09 |
| Desktop shell / Electron-specific integration | Yes | `application-page:open-url` to main → default browser | none in the repositories (749 proved the host) | that the apps reach it and that Open produces exactly one request | API-11 (isolated desktop instance, recording `xdg-open`, DEC-009) |
| Process / lifecycle | Yes (update) | the node replaces the installed package and keeps the app's settings | autobyteus-59 AC-008 evidence for 0.2.1 | that this pair of versions keeps settings, key, searches | API-10 |
| Persisted-data transition | Yes, `Directly Usable — No Migration` | schema and settings unchanged | — | see below | API-10 |
| Worker / queue / distributed coordination | No | — | — | — | — |
| External integration | No new | model service and Tavily are stand-ins; PMC / PubMed real in Proofline's full-text read | contract tests with fakes | the real model and real Tavily: not tested here (DEC-007, no real key, per the instructions) | — |

## Project Execution Discovery

- Assigned task worktree / workspace: Proofline `/home/autobyteus/workspace/.codex/worktrees/proofline-sdk-links`; Lead Radar `/home/autobyteus/workspace/.codex/worktrees/lead-radar-sdk-links`; ticket folder `tickets/in-progress/sdk-links/` of the Proofline worktree. Scratch (mine, removed at the end): `/tmp/a77/`.
- Project type and runtime stack: two AutoByteus applications (Node >= 22, ES modules / TypeScript); the host is the AutoByteus desktop / node (Electron, Nuxt, Fastify), release v1.5.15-beta.14.
- Project testing guideline path(s): `/home/autobyteus/workspace/.codex/worktrees/proofline-sdk-links/TESTING.md`; `/home/autobyteus/workspace/.codex/worktrees/lead-radar-sdk-links/TESTING.md` and `RELEASE.md` ("Checks Before Tagging"); AutoByteus's own `TESTING.md` and `autobyteus-web/docs/applications.md` at tag v1.5.15-beta.14 (read with `git show`; the user's checkout is not modified). `AGENTS.md` of the AutoByteus workspace (keys only through the test vault; none is used here).
- Conflicting, missing, or unclear project instructions:
  - Lead Radar's real-node suite reads a Codex login file; DEC-010 says use a synthetic file and never `~/.codex/auth.json`. Whether the node's readiness check accepts a synthetic file is settled by API-07.
  - Proofline TESTING.md's journey bullet still names the 0.2.1 probe (`api-59-node-probe.mjs`), which asserts the removed notice and Copy link; its note says those checks do not apply from 0.2.2 — a replacement journey probe is needed (see Durable Coverage To Update).
  - `autobyteus-web/docs/applications.md` documents the desktop opening as `window.open('about:blank')` then IPC `application-page:open-url`; the remote-access browser as `window.open(url,'_blank','noopener,noreferrer')`.
- Changed build-input paths (the guideline's list compared with `git diff --name-only ff15308…786a8fc` / `06bf650…246f0ca`):
  - Proofline: `package.json`, `package-lock.json`, `.github/workflows/ci.yml`, `src/**` (page code and html/css), `test/**` → **the fresh-start build case (API-01) is required.**
  - Lead Radar: `package.json`, `package-lock.json` → **the fresh-start build case (API-03) is required.**
- Required environment variables or secrets available: `Yes` for what this validation needs (fake keys only: `test-key-not-real` for Proofline's model key, a generated `tvly-dev-e2e-…` for Lead Radar; no real key exists or is used). The test vault is not used. No Codex login of the user is used.

| Instruction / Configuration Path | Authority / Purpose | Commands, Setup, Or Constraints Learned |
| --- | --- | --- |
| Proofline `TESTING.md` | layers, Fresh-Start Build, Node Validation | `npm ci --include=dev`; `npm test` (123 tests, 0 skipped on Linux); fresh-start under `env -i`; release job scenarios; engine = extracted AppImage (arm64 here); node: isolated launcher as a separate UID in its own Xvnc; stand-in `token-factory-stand-in.mjs` + `redirect-preload.mjs` through `NODE_OPTIONS` server setting |
| Lead Radar `TESTING.md`, `RELEASE.md` | layers, real-node suite, checks before tagging | `RUN_LEAD_RADAR_E2E=1 AUTOBYTEUS_SERVER_DIR=<server> npx vitest run tests/e2e/lead-radar.e2e.test.ts --no-watch`, the file whole; Codex login file via `LEAD_RADAR_E2E_CODEX_AUTH`; `sha256sum -c`, `tar -tzf` |
| Proofline `.github/workflows/ci.yml`, `release.yml`; Lead Radar `.github/workflows/check.yml` | the steps the runner runs | run each `run:` block under `env -i` in a fresh clone (`tickets/done/proofline-followups/probes/workflow-steps.py`, `api-59-ci-steps.sh`, `api-59-release-steps.sh`) |
| AutoByteus `autobyteus-web/docs/applications.md` (tag beta.14) | the host's Link Opening Rules | box selectors `application-link-confirm/-open/-cancel/-dont-ask`; Open and Enter inert for 500 ms; refused 3 s after a Cancel and for the rest of the visit after two; trust via `GET /rest/applications/:id/link-settings` (`askBeforeOpening`) |
| `autobyteus-web/scripts/isolated-app/` (tag beta.14) | the canonical isolated desktop launcher | `cli.mjs start --app <unpacked>/autobyteus --data-root <fresh>`, `stop <instanceId>`; the isolated baseline passes `PATH`, `HOME`, `DISPLAY`, etc. and nothing else |
| `/tmp/a77/ref/application-links-desktop-probe.mjs`, `application-header-and-links-probe.mjs` (copied from autobyteus-749) | how the host's link box was driven | real mouse click at the frame element's centre; native input on box buttons after 650 ms; 3.2 s wait after a Cancel |

| Component / Dependency | Working Directory | Start / Setup Command | Runtime / Resource Notes | Readiness Check | Stop / Cleanup Method |
| --- | --- | --- | --- | --- | --- |
| Scratch node (web surface) | `/tmp/a77/` | `node <squashfs-root>/resources/server/dist/app.js --host 127.0.0.1 --port <free> --data-dir <scratch>/data` with `data/.env` = `APP_ENV=test` + `AUTOBYTEUS_SERVER_HOST`, own `AUTOBYTEUS_LAUNCH_OWNER_CREDENTIAL`, `LMSTUDIO_HOSTS`, `NODE_OPTIONS=--import tavily-redirect`, `AUTOBYTEUS_ALLOWED_ORIGINS`; env cleared (`env -i`) with a scratch `HOME` | beta.14's own server image (checked: starts, health 200) | `Server listening on 127.0.0.1:<port>` and `/rest/health` | `kill` the recorded PID; remove the scratch folder |
| Scratch web frontend (web surface) | `/tmp/a77/web-src/autobyteus-web` | `corepack pnpm dev --host 127.0.0.1 --port <free>` with `BACKEND_NODE_BASE_URL=<node>` | source of tag v1.5.15-beta.14 extracted by `git archive`, installed with its own pnpm store (`/tmp/a77/pnpm-store`) | `GET /applications` 200 | `kill` the process group of the recorded PID |
| Headless Chromium | — | Playwright (`playwright-core` from the scratch web frontend), `/usr/bin/chromium`, own temporary profile | non-loopback requests answered by a stub (no traffic to the internet from the opened tabs) | the page loads | `browser.close()` |
| Scratch desktop instance | `/tmp/a77/` | the isolated launcher as unprivileged UID 20392 in its own `Xvnc :188` (session script like `/root/.autobyteus-e2e/a50/session59.sh`, own dirs `/tmp/a77/own`) | the display `:99` of `vncuser` and the node on port 8000 are never touched; PATH starts with my recording `xdg-open` | CDP endpoint answers; backend health | `cli.mjs stop <instanceId>`, kill the Xvnc by PID, remove the folders |
| Recording `xdg-open` | `/tmp/a77/own/bin/xdg-open` | first on the instance's PATH; appends one JSON line per call (time, argv) to an owned file and exits 0; never opens anything | `/usr/local/bin/xdg-open` (which would open the shared VNC browser) is never reached: the instance runs as a non-root UID and PATH puts the recorder first | a control call from the same environment is recorded | removed with the scratch folder |
| Model stand-ins | `/tmp/a77/` | Lead Radar: scripted OpenAI-compatible model + Tavily stub from its `tests/e2e/support/`; Proofline: `token-factory-stand-in.mjs` + `redirect-preload.mjs` | loopback only | each answers its health route | `kill` PID |

| Data / Fixture / Identity Need | Existing Project Mechanism Or Creation Method | Environment / Data-Safety Notes | Cleanup / Retention |
| --- | --- | --- | --- |
| Published old files: Lead Radar 1.0.0, Proofline 0.2.1 | `gh release download` / curl from AutoByteus/autobyteus-lead-radar and autobyteus-proofline into their own new directories; `sha256sum -c` | read-only download of public assets; no login | removed with `/tmp/a77` |
| Built new files: `lead-radar-1.0.1.tar.gz`, `proofline-0.2.2.tar.gz` | fresh clone of each commit, the release job's commands (API-01, API-03) | local files only; nothing uploaded | removed; evidence keeps the checksums |
| Fake keys | `test-key-not-real` (Proofline); `makeSyntheticKey()` `tvly-dev-e2e-…` (Lead Radar) | never printed into evidence; scans before commit | with the data folders |
| Synthetic Codex-auth file | a throwaway file with fake content in the scratch folder, passed as `LEAD_RADAR_E2E_CODEX_AUTH` | never the host's `~/.codex/auth.json` (DEC-010) | removed |
| Proofline saved example dossier and an evaluation view | shipped in the package (`src/frontend/examples/*.json`, `eval-*.json`) | no seeding needed | — |

## Persisted Data Transition Coverage Basis

- Approved decision: `Directly Usable — No Migration` (no schema, setting or stored-data change in either app; design spec and `implementation-handoff.md`).
- Design-spec and implementation-handoff references: design-spec.md (no data change); implementation handoff "Persisted Data Transition Check".
- Representative existing-data setup and required behavior: AC-007 — 1.0.0 / 0.2.1 installed from their published files, a fake key entered, a non-default setting saved, Lead Radar searches kept; after the update to the built files: settings, key presence (never the value) and searches are readable through the normal current readers and the apps work.
- Evidence planned: API-10 (REST configuration view of both apps before and after, the apps' own queries, a screenshot of each page).
- Migration-specific scenarios: not applicable.
- Upstream ambiguity or reroute required: none.

## Existing Durable Coverage Inventory

| Path / Test | Current Assertion Or Intent | Related Requirement / Acceptance Criteria / Design | Validity Decision | Evidence | Action |
| --- | --- | --- | --- | --- | --- |
| Proofline `test/page.test.js` ("source links served twice…", citations, "no copy button, URL text or notice") | every source title and the footer link is `<a target=_blank rel="noopener noreferrer">`; `.copy`, URL text and notice absent; citations lead to their claim card and the page handles the click | AC-004, REQ-003, QR-001 | Still Valid (rewritten by implementation for 0.2.2; to be validated against the approved behavior) | read; IMP-01 shows the same assertions fail on the base page code (3 failures) | run (API-02); reuse IMP-01 as the control |
| Proofline `test/isolation.test.js` | page isolation in source: no storage, no popups, no URL into the node | QR-001 | Still Valid | read | run (API-02) |
| Proofline `test/manifest.test.js` | version 0.2.2, the SDKs as runtime dependencies, the devkit as a dev dependency | REQ-004 | Still Valid | diff read | run (in `npm test`) |
| Proofline `test/release-workflow.test.js` | release workflow steps run for real with a recording `gh`; `ci.yml` step order and engine download | AC-006 | Still Valid | read | run (API-01) |
| Proofline `test/browser-helper.test.js`, the other 20 test files | unchanged behavior | — | Still Valid / Out Of Scope | — | run in `npm test` |
| Lead Radar `tests/*.test.ts` (184 pass, 20 skipped without the gate) | backend and renderer rules | — | Still Valid | IMP-04 | run (API-03) |
| Lead Radar `tests/e2e/lead-radar.e2e.test.ts` | the application on a real node | AC-006, DEC-007, DEC-010 | Still Valid | read | run whole (API-07) |
| Lead Radar `tests/e2e/lead-radar.ui.e2e.test.ts` (browser suite, needs `AUTOBYTEUS_WEB_DIR`) | setup page, Configure panel, results page in Chromium | regression for the Lead Radar page on beta.14's web | Still Valid | read | run if the scratch web frontend runs (API-07b) |
| `tickets/done/proofline-followups/probes/api-59-node-probe.mjs` | the 0.2.1 node journey; asserts the node notice and Copy link | autobyteus-59 | **Stale for 0.2.2** (a done-ticket probe, not repository test coverage; TESTING.md already says its link checks do not apply from 0.2.2) | read | leave as history; replace by the new journey probe, see below |

## Planned Cases

Narrowest first. Surfaces: `R` = repository; `W` = web surface (scratch node + scratch web frontend + headless Chromium); `D` = scratch desktop instance (isolated launcher).

| Case ID | Criteria (AC / Requirement IDs) | Boundary / Surface | Kind | Planned Command Or Steps (for `Reused`: the implementation check ID) | Why (Temporary Probe: why not durable; `Reused`: why it still holds) |
| --- | --- | --- | --- | --- | --- |
| API-01 | AC-006, REQ-004, REQ-006 | R: Proofline fresh start | Existing Test | fresh clone of `786a8fc`, `env -i`; `ci.yml` `verify` steps (`npm ci --include=dev`, `npm test`, `check-secrets --tree`, `npm run build`, engine `validate`) with the beta.14 arm64 engine; then `release.yml`'s `release` job steps (tag check right and wrong, build, package, `sha256sum -c`, entry check with a stray file, publish against a recording `gh`); keeps `proofline-0.2.2.tar.gz` | build-input paths changed; the file produced is installed in API-09, API-10, API-11 |
| API-02 | AC-004, QR-001 | R: Proofline page | Existing Test | in that clone: `env -u NODE_ENV node --test test/page.test.js test/isolation.test.js`; read the test names and counts; read `# skipped` | direct proof of AC-004 in both serving modes; control = IMP-01 (the same assertions fail on `ff15308`'s page code), reused |
| R-IMP-01 | AC-004 | R | `Reused` | IMP-01 | ran at working-tree of base page code with the AC-004 tests of `786a8fc`; the tests did not change since (`git diff 786a8fc HEAD -- test` is empty) |
| API-03 | AC-006, REQ-004, REQ-006 | R: Lead Radar fresh start | Existing Test | fresh clone of `246f0ca`, `env -i`; `check.yml` steps: `npm ci --include=dev`, `typecheck`, `npm test`, `build`, `validate -- --target package`, `package:release`, `scripts/check_secrets.sh`; then `sha256sum -c`, `tar -tzf` (only `applications/lead-radar/`, `README.md`, `LICENSE`); keeps `lead-radar-1.0.1.tar.gz` | build-input paths changed; the file is installed in API-07 to API-11 |
| API-04 | AC-001, REQ-001 | R: both built files | Existing Test | `npm ls @autobyteus/application-frontend-sdk @autobyteus/application-backend-sdk @autobyteus/application-devkit` under `env -i` in each clone; unpack each built file and the published old file; count `autobyteus.application.ui.open-link` in `ui/app.js` (new ≥ 1; control: the published old file has 0 and `…ui.ready` is in both); `diff -r` of the backend and `application.json` of old and new (byte-identical, except the version where it appears) | direct proof of AC-001 on the built release files themselves |
| API-05 | AC-006 | R: remote state | Existing Test | `git ls-remote --tags` of both repositories and `gh release list`, before and after my run: no `v0.2.2`, no `v1.0.1`; the listing PR is not mine | confirms nothing was published (REQ-007) |
| API-06 | AC-005 (checks I own), REQ-009 | R: documents | Existing Test | read the diff of Proofline `TESTING.md` and `DESIGN.md`: devkit `config` sentence, retitled node-build bullet, journey bullet; check every command named in the corrected sections works as written (`autobyteus-app config`, the `validate` call); check `sourceLink` omits `title` when none is given (render a link with and without a tooltip) | I own Proofline's TESTING.md; AC-005 itself belongs to code review and delivery |
| API-07 | AC-006, DEC-007, DEC-010 | R: Lead Radar real-node suite | Existing Test | `RUN_LEAD_RADAR_E2E=1 AUTOBYTEUS_SERVER_DIR=<beta.14 resources/server> LEAD_RADAR_RELEASE_FILE=<the built file> LEAD_RADAR_E2E_CODEX_AUTH=<synthetic file> npx vitest run tests/e2e/lead-radar.e2e.test.ts --no-watch`, run whole, under `env -i`; read the summary and skipped count; the key byte search case (API-13) must run | RELEASE.md "Checks Before Tagging" step 3 (it names the suite for a backend change; the founder's DEC-007 decision keeps the stand-in run) |
| API-07b | regression | R/W: Lead Radar browser suite | Existing Test | the same with `AUTOBYTEUS_WEB_DIR=/tmp/a77/web-src/autobyteus-web` and `lead-radar.ui.e2e.test.ts` | optional regression of the Lead Radar page on beta.14's own frontend; runs only if the scratch frontend serves |
| API-08 | AC-002, QR-001, QR-003 | W: Lead Radar 1.0.1 fresh install | Temporary Probe (`probes/api-77-links-web.ts`, vite-node on the Lead Radar harness) | scratch node + web frontend; install the built file; set Tavily key, slot on the scripted model without a Codex login; a search that produces leads and a company; click a lead title → box shows that lead's address; Cancel → no tab; wait 3.2 s; click again → Open → exactly one tab with that URL (non-loopback stubbed); Esc; "Don't ask again" + Open → `link-settings` `askBeforeOpening=false`; click a company's Source → a tab opens with no box; the page's text, frame and `sandbox` unchanged; the node and browser logs hold no link address | why not durable: needs the beta.14 web frontend and the host's box; the host's behavior is the host's repository's (749); this proves the two apps reach it, once per release; recorded in TESTING.md as the way to repeat it |
| API-09 | AC-003, AC-004, QR-001 | W: Proofline 0.2.2 fresh install | Temporary Probe (`probes/api-77-links-web.ts`) | same node: install the built file; set the fake key; open a saved example dossier; claim source title → box with its address → Cancel, Open (one tab), "Don't ask again for Proofline"; sources-list entry, full-text paper (after a full-text read through the model stand-in) and the evaluation footer link each open without the box afterwards (and with it before: each asked once on its own run); a citation number → scrolls to its claim card, no box, no tab; no `.copy`, no URL text, no notice; the frame's `sandbox` | as API-08 |
| API-10 | AC-007, REQ-008 | D: update over the published versions | Temporary Probe (`probes/api-77-desktop.mjs`) | scratch desktop instance: install published Lead Radar 1.0.0 and Proofline 0.2.1 from their files (SHA-256 shown); fake keys; a non-default setting in each; Lead Radar: a search with leads kept; then install the built 1.0.1 / 0.2.2 from file over them; read each app's configuration through REST and its own queries: same application id, settings, key `Set`, searches present; the pages open and a new search / a saved example works; the key's bytes in no file of the data root | the file route stands in for the list (AC-007) |
| API-11 | AC-002, AC-003, DEC-009 | D: the box and the system-browser request | Temporary Probe (same file) | same instance after API-10: Lead Radar lead title → box → Cancel (recorder empty) → Open (the recorder holds one line with that URL; main's log shows "Applications: opened a link for <id>" and no URL) → "Don't ask again" + Open → company Source opens at once (one more line); Proofline: claim source title, sources-list entry, full-text paper, footer link, citation (no request, no box); control: a call to the recorder from the instance's own environment is recorded; the real `xdg-open` is never called | proves the apps reach the desktop's hand-off; the packaged window handing to the founder's real browser is not exercised (DEC-009) |
| API-12 | AC-006, QR-002 | R: scans | Existing Test | `check-secrets --tree`, `check_secrets.sh` (inside API-01 / API-03); `gitleaks` on both commit ranges and on my evidence folder before I commit; the key-scan control (plant a generated fake, expect `LEAK in:`); each real run's logs scanned for the fake keys' values | QR-002 |

- Test progress log needed (more than one case, or a long case): `Yes` (`api-e2e-test-progress.md`)

## Durable Coverage To Add

| Case ID | Planned Test Path | Why Durable Coverage Is Needed |
| --- | --- | --- |
| None | — | The repository tests of both apps already hold the AC-004 assertions (page test with the node's CSP and standalone, isolation test) and the real-node suites; the host's box and its hand-off are proven by AutoByteus's own suite (autobyteus-749). The two journey probes depend on the beta.14 host and are kept as ticket-owned automation (probes) with a TESTING.md pointer. |

## Durable Coverage To Update

| Case ID | Existing Path / Test | Required Update | Notes |
| --- | --- | --- | --- |
| API-09/API-10/API-11 | Proofline `TESTING.md`, Node Validation "The journey" bullet | point it at the 0.2.2 journey probes (the web probe and the desktop probe, in this ticket's `probes/`) instead of the 0.2.1 probe whose link, notice and clipboard checks do not apply; state how to run them (recording `xdg-open`, own UID and display) | decided after the probes pass; one TESTING.md edit |
| API-07 | Lead Radar `TESTING.md` "Gated suites" | state, if it holds, that a synthetic login file satisfies the node's readiness check (`LEAD_RADAR_E2E_CODEX_AUTH`), so the suite never needs a person's Codex login | decided from API-07 |

## Durable Coverage To Remove

| Existing Path / Test | Obsolete Assertion And Why | Requirement / Acceptance Criteria / Design Evidence | Replacement Coverage Or No-Replacement Rationale |
| --- | --- | --- | --- |
| None | — | — | — |

## Desktop Application Validation Plan

- Desktop framework / shell: Electron (AutoByteus desktop 1.5.15-beta.14, Linux arm64); the renderer is Nuxt (`autobyteus-web`).
- Testing guideline, README, or development instructions used: Proofline TESTING.md Node Validation; AutoByteus `autobyteus-web/docs/applications.md` (Link Opening Rules) and the isolated launcher.
- Web-equivalent behavior: the box, the trust setting, the refusals, and `window.open(url,'_blank','noopener,noreferrer')` in a browser (remote access) → W surface.
- Shell-specific or lifecycle behavior: the `application-page:open-url` hand-off to main and the system-browser request → D surface with the recording `xdg-open`.
- Chosen validation approach and why it fits the project: both, because the criterion names both; the isolated launcher is the project's own way to run a desktop without touching a running one.
- Server/frontend setup when browser validation is used: the scratch frontend at the beta.14 tag (source via `git archive`, own pnpm store) with `BACKEND_NODE_BASE_URL`, and the node started with `AUTOBYTEUS_ALLOWED_ORIGINS=<frontend origin>`.
- How the run avoids disturbing an already-running desktop application: own ports (free ones), own data folders, a separate UID in its own `Xvnc :188`; `:99`, port 8000 and `~/.autobyteus` are never touched; recorded in the report's cleanup.

## Live Environment And Fixture Plan

- Startup order and commands: R cases first (API-01…API-06, API-12), then API-07, then one heavy thing at a time: API-08/09 (W), API-10/11 (D).
- Environment choices that materially affect the run: `env -i` with a scratch `HOME`; own owner credential for the node; non-loopback requests stubbed in the browser; PATH of the desktop instance starts with the recording `xdg-open`.
- Health / readiness checks: node `Server listening` + `/rest/health`; frontend `GET /applications`; desktop CDP endpoint and backend health.
- Seed data / fixtures: stand-ins listed above; Proofline's shipped examples.
- Test identities, authentication, permissions, or session state: the launch owner credential of each scratch node (never printed or stored).
- Requirement-linked journeys or scenarios: API-08…API-11 (SCN-001, SCN-002, SCN-004).
- DOM, screenshot, log, API, process, or other evidence to capture: the box's text and address, the tab count and URL, the recorder's lines, main's log line, the `link-settings` and configuration views, the frame's `sandbox`, screenshots of each state.
- Owned processes and temporary state to clean up: every node, web frontend, browser, stand-in, desktop instance, Xvnc, the recorder and `/tmp/a77`; stopped by recorded PID.

## Not Tested / Infeasible / Deferred

| Behavior / Boundary | Reason | Risk | Only The User Can Check? | Required Follow-Up Or Escalation |
| --- | --- | --- | --- | --- |
| AutoByteus older than beta.14 installs and updates to 0.2.2 / 1.0.1 (AC-010) | **Not run, by the founder's instruction** ("you should test the latest"; DEC-011, SR-004) | stated by delivery as expected from reading (AC-009) | No; the founder can ask for the check | none |
| The packaged desktop window handing a URL to the founder's *real* default browser | DEC-009: his browser and display are off limits; the recording stand-in observes the request | low: 749 proved the host's hand-off | Yes (his own app, if he wants it) | delivery's note |
| Real Tavily search and real model answers | DEC-007; no real key is used (the instructions) | low: no backend, prompt or tool change (backend byte-identical) | No | none |
| After publishing: the list offering the update, AC-008 | needs the published release and "Release the listing" | — | — | delivery's, after the manager's word |
| The listing PR (AC-006's preparation part), AC-005, AC-009 | not mine | — | — | delivery / code review |

## Ambiguities Or Reroute Triggers

| Issue | Classification | Evidence | Recommended Owner |
| --- | --- | --- | --- |
| None at plan time. FU-001 (no minimum-version field in the catalog), FU-002 (Lead Radar's stale rule-file sentences), FU-003 (a stale standalone README sentence), FU-004 (Lead Radar dev advisories) are recorded follow-ups, none urgent | — | `follow-ups.md` | `/solution_designer` at ticket close |

## Investigation Decision

- Proceed To API/E2E Execution: `Yes`
- Repository-Resident Durable Coverage Will Be Added / Updated / Removed: `Yes` — only documents (Proofline `TESTING.md`, Lead Radar `TESTING.md` if API-07 supports it); no test file added or removed; ticket probes are added.
- Reroute Required Before Validation Execution: `No`
- Recommended Owner If Reroute Required: `N/A`
- Notes: the scratch web frontend and the isolated desktop instance are heavy; one heavy run at a time (about 6 GB of free memory, 10 CPUs).

## Updates During Execution (2026-12-07)

- The probes are `probes/api-77-links-web.ts`, `probes/api-77-desktop.ts` and `probes/api-77-pmc-preload.mjs` (TypeScript on Lead Radar's test support, not `.mjs`).
- Proofline's full-text paper needs a live dossier (a saved example has no open-access papers) and the Europe PMC / NCBI elink lookups go to a loopback stand-in (the public services timed out from this machine).
- API-07b (Lead Radar's browser suite) is not run: API-08 and API-11 cover the page on both surfaces.
- API-07: one case (API-17) is red on beta.14. Cause and the comparison with the published 1.0.0 file: `evidence/API-07-api17-diagnosis.log`, `evidence/API-07-api17-published-1.0.0-comparison.log`; urgent follow-up FU-005. Lead Radar's `TESTING.md` is not edited (FU-002 keeps it out of this ticket).
- Proofline `TESTING.md` updated with the link journey (Durable Coverage To Update).
- SR-005 (commit `23bc226`, DEC-012): the founder keeps the ticket to the links. AC-006 now allows API-17 to fail as on 1.0.0; no failure-origin review; the round's result is `Pass`.
