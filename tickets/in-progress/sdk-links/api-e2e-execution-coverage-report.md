# API/E2E Execution Coverage Report — autobyteus-77 (sdk-links)

The run record and the result: what ran, what it proves, how confident I am, and the outcome. The plan is `api-e2e-coverage-investigation.md`; the history is `api-e2e-revision-record.md`.

**In one line:** every check of the link behaviour passes on the real surfaces, for both apps (88 check lines in total: 40 on the web UI and 48 on a scratch desktop instance, the latter including the update over the published versions), the update keeps settings, key state and searches, the build, CI, release-file and secret checks pass, and nothing was tagged or published. **Result: `Pass`.** One case of Lead Radar's own real-node suite (API-17) is red on beta.14, as it also is with the published 1.0.0; the founder decided it is not part of this ticket (DEC-012, SR-005, commit `23bc226`), and it stays an urgent follow-up (FU-005).

## Round

- Coverage investigation (the plan; it lists the upstream documents): `/home/autobyteus/workspace/.codex/worktrees/proofline-sdk-links/tickets/in-progress/sdk-links/api-e2e-coverage-investigation.md`
- API/E2E revision record and current revision ID: `api-e2e-revision-record.md` / `API-REV-001`
- Test progress log (when used): `api-e2e-test-progress.md`
- Round and trigger: round 1; direct hand-off from `/implementation_engineer` ("implementation complete, ready for direct API/E2E", IR-001, basis SR-003; task_size Medium, architectural_risk Low). **SR-004 (commit 88af52c, DEC-011), the founder's direction of 2026-12-07: only the latest AutoByteus (1.5.15-beta.14) is tested.** **SR-005 (commit 23bc226, DEC-012), received during this round: the scope stays the links; API-17 may fail as on 1.0.0 (AC-006 revised), is not a blocker, and Lead Radar's code is not changed.**
- Prior round reviewed: none
- Base merged since the prior round: `No`
- Deviations from the investigation's plan, and why:
  1. **AC-010 (the beta.13 check) was not run, by the founder's instruction** (DEC-011, SR-004). I had started to download the older engine; I stopped, removed the partial files and ran everything on 1.5.15-beta.14. Delivery states the older-version effect as expected from reading, not tried (AC-009, FU-001).
  2. The two journey probes are TypeScript (`probes/api-77-links-web.ts`, `probes/api-77-desktop.ts`, plus `probes/api-77-pmc-preload.mjs`), not `.mjs` as planned: they reuse Lead Radar's TypeScript test support.
  3. API-07b (Lead Radar's browser suite) was not run: optional in the plan, and API-08/API-11 cover the page in a real browser and a real desktop.
  4. Proofline's full-text lookups (Europe PMC, NCBI elink) go to a loopback stand-in: from this machine the public services answered too slowly (4 of 5 lookups did not answer in 20 s; elink: "address table is empty"), so "Read N full papers" would have depended on the internet of the day. The page code that lists and opens the paper links is the product's.
  5. A saved example has no open-access papers, so the full-text paper link is proven on a live dossier (KRAS / pancreatic cancer; model answers from the stand-in, public UniProt, Open Targets, PubMed and ClinicalTrials.gov are real).
  6. Lead Radar's `TESTING.md` was not edited (planned "decided from API-07"): FU-002 keeps it out of this ticket; I added what beta.14 showed to FU-002's evidence.
  7. API-17 (a red case of Lead Radar's own suite) took time that belonged to the link checks. It is recorded as FU-005 and ruled out of this ticket (DEC-012); my lesson on the ordering is in my reflections.
- Evidence folder (absolute path; the handoff message gives the commit that holds it): `/home/autobyteus/workspace/.codex/worktrees/proofline-sdk-links/tickets/in-progress/sdk-links/evidence`

## Routing Classification

- Task size (`Small`/`Medium`/`Large`): `Medium`
- Architectural risk (`Low`/`High`): `Low`
- Input route (`Reviewed`/`Direct Low-Risk`): `Direct Low-Risk`
- Successful-output route (`Code Review`/`Delivery`): `Delivery`
- Proportional test-code review decision: `Not Required — direct low-risk route` (no test file was added, updated or removed)

## Tested Builds And Environments

Each case names the environment it ran in.

| Env ID | Commit Tested | Platform / OS | Runtime, Browser, Or App Build | Other Settings That Matter (data, identity, locale, viewport) |
| --- | --- | --- | --- | --- |
| ENV-1 (repository cases) | Proofline `786a8fc` (the commits since, ec42f78 and 88af52c, change only `tickets/`) → built `proofline-0.2.2.tar.gz` (sha256 `717ad86d…`); Lead Radar `246f0ca` → built `lead-radar-1.0.1.tar.gz` (sha256 `26479685…`) | Linux aarch64 container | Node v22.23.5, npm 10.9.9; engine AutoByteus 1.5.15-beta.14 (arm64 AppImage, sha256 `2ddac35b…`) | fresh `git clone --no-local` of each commit, `env -i`, scratch `HOME`, no build output, fake keys |
| ENV-2 (web surface) | the two built files of ENV-1 | same | scratch node from the beta.14 server image (own data dir, own ports, never 8000/8001); `nuxt dev` frontend from `autobyteus-web` at tag v1.5.15-beta.14; headless `/usr/bin/chromium` through `playwright-core`; non-loopback navigations stubbed | no Codex login at all (an empty `CODEX_HOME`), fake keys, scripted model, Tavily stub, Proofline model stand-in, Europe PMC / elink stand-in |
| ENV-3 (desktop surface) | the published `lead-radar-1.0.0` (sha256 `60ec76dc…`) and `proofline-0.2.1` first, then the built files of ENV-1 over them | same | AutoByteus **desktop** 1.5.15-beta.14, started only through the isolated launcher (`autobyteus-web/scripts/isolated-app/cli.mjs`) as the unprivileged UID 20392 in its own Xvnc `:188`, own data root; window 1200×773; attached over CDP | recording `xdg-open` first on the instance's PATH (opens nothing), same stand-ins as ENV-2 |
| ENV-4 (real-node suite) | Lead Radar `246f0ca` clone, built file; also the published 1.0.0 file for the comparison | same | beta.14 server image (`AUTOBYTEUS_SERVER_DIR`), `RUN_LEAD_RADAR_E2E=1` | a synthetic Codex login file (`LEAD_RADAR_E2E_CODEX_AUTH`; DEC-010), never `~/.codex` |

## Cases

Evidence files are in the evidence folder above. Run records of the heavy cases also list every check line (`PASS`/`FAIL`) so a reader can search for them.

| Case ID | Criteria (AC / Requirement IDs) | Boundary / Surface | Command Or Steps | Env | Result | Evidence Files | Look For | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| API-01 | AC-006, REQ-004, REQ-006 | R: Proofline fresh start (CI `verify` job and `release` job) | `probes/api-77-ci-steps.sh 786a8fc <dir> <beta.14 AppImage>` (every step of `ci.yml` `verify` under `env -i` from a fresh clone, read from the workflow file by `probes/workflow-steps.py`); `probes/api-77-release-steps.sh` (the `release.yml` `release` job, five scenarios S1–S5, `gh` replaced by a recorder) | ENV-1 | Pass | `API-01-proofline-ci-steps.log`, `API-01-proofline-release-steps.log` | `# tests 123`, `# pass 123`, `# fail 0`, `# skipped 0`; `no secret values found`; `Package is valid: …/dist/importable-package` with `Using AutoByteus 1.5.15-beta.14`; `@autobyteus/application-backend-sdk@0.1.2`, `…-devkit@0.1.2`, `…-frontend-sdk@0.1.2`; release: `SUMMARY: S1 exit=0 (expect 0) \| S2 exit=1 … \| S5 exit=0 (expect 0, --prerelease)`, `proofline-0.2.2.tar.gz: OK` | the release job ran with a recording `gh`: no release was created |
| API-02 | AC-004, QR-001 | R: Proofline page (node's CSP and standalone) | `env -u NODE_ENV node --test test/page.test.js test/isolation.test.js` in the API-01 clone | ENV-1 | Pass | `API-02-proofline-page-and-isolation-tests.log` | `# tests 17`, `# pass 17`, `# fail 0`, `# skipped 0` | control reused: R-IMP-01 |
| R-IMP-01 | AC-004 | R (Reused) | implementation check IMP-01 (`IMP-01-page-tests-before.log`): the AC-004 tests against the base page code fail where the new page passes | — | Pass (reused) | `IMP-01-page-tests-before.log` | run A (the committed tests on `ff15308`'s page code): `# tests 12`, `# pass 9`, `# fail 3` | still holds: `git diff 786a8fc HEAD -- test` is empty and the page code did not change |
| API-03 | AC-006, REQ-004, REQ-006 | R: Lead Radar fresh start (`check.yml`, RELEASE.md checks) | `probes/api-77-leadradar-steps.sh 246f0ca 06bf650 <run> <artifact>`: `npm ci --include=dev`, `typecheck`, `npm test`, `build`, `validate -- --target package`, `package:release`, `scripts/check_secrets.sh`, then `sha256sum -c`, `tar -tzf` | ENV-1 | Pass | `API-03-leadradar-fresh-start-and-release-file.log` | `Tests  184 passed \| 20 skipped (204)` (the 20 are the gated suites: API-07); `Package is valid`; `lead-radar-1.0.1.tar.gz: OK`; `entries outside applications/lead-radar/, ./README.md, ./LICENSE: 0`; `No secret-like value in 95 files.` | artifact kept for API-07…API-11 |
| API-04 | AC-001, REQ-001 | R: both built release files | `npm ls` of the SDK trio in each clone; unpack each built and each published file; count the open-link envelope in `ui/app.js`; `diff -r`; sha256 of the backend files | ENV-1 | Pass | `API-04-sdk-in-built-release-files.log` | `proofline new: size 103294, 'autobyteus.application.ui.open-link' x1`; `proofline old: … x0`; `lead-radar new: size 89011, … x1`; `lead-radar old: … x0`; backend `entry.mjs` sha256 equal old/new for both (`e55d4806…`, `5c317186…`); `application.json` identical | the control (old files hold 0) shows the count means something |
| API-05 | AC-006, REQ-007 | remote state | `git ls-remote --tags` and `gh release list` of both repositories, at the start and at the end of the round; the local tags; `git ls-remote --heads … codex/sdk-links` | — | Pass | `API-05-no-tag-no-release.log` | same four Proofline tags and one Lead Radar tag (`v1.0.0`) at the start and at the end; `Proofline 0.2.1 Latest`, `Lead Radar 1.0.0 Latest`; `branches on the remotes named codex/sdk-links (nothing pushed): proofline 0, lead-radar 0` | no tag, no release, no push by me |
| API-06 | AC-005 (checks I own), REQ-009 | R: the commands the corrected `TESTING.md` sections name | devkit 0.1.2 `config list` / `config set-secret` with a scratch data folder and a fake key on stdin; `MINIMUM_AUTOBYTEUS_VERSION`; the tooltip rule of `sourceLink` | ENV-1 | Pass | `API-06-devkit-config-and-minimum-version.log` | `MINIMUM_AUTOBYTEUS_VERSION: '1.5.15-beta.14'`; `nebiusApiKey  secret, required  Not set` → after `set-secret` `Set` and `Ready`; the fake key's value in no file of the data folder | AC-005 itself is code review's |
| API-07 | AC-006, DEC-007, DEC-010 | R/E2E: Lead Radar's real-node suite on the beta.14 server image | `env -i … RUN_LEAD_RADAR_E2E=1 AUTOBYTEUS_SERVER_DIR=<beta.14 resources/server> LEAD_RADAR_RELEASE_FILE=<built file> LEAD_RADAR_E2E_CODEX_AUTH=<synthetic file> npx vitest run tests/e2e/lead-radar.e2e.test.ts --no-watch --reporter=verbose` (the file whole); then API-17 alone with the working folder kept; then API-17 alone against the published 1.0.0 file | ENV-4 | Pass, against AC-006 as revised (SR-005): 14 of 15 pass; **API-17 is red**, out of scope by DEC-012 (FU-005) | `API-07-leadradar-real-node-suite-beta14.log`, `API-07-api17-diagnosis.log`, `API-07-api17-published-1.0.0-comparison.log` | whole file: `Tests  1 failed \| 14 passed (15)`; the failing case `API-17: an agent that gives up, an agent that stops early and a provider that fails…`: `Timed out after 240000 ms waiting for: search … to finish` (test line 520); diagnosis section 3–4: `startAgent` → `subscribeEventStream` → `search-changed` published `16:45:47.859Z`, provider failure recorded `16:45:47.855Z`, the search stays `running`; the node's `run.subscribeToEvents` (section 5); comparison: published 1.0.0 file failed 1 of 2 runs at the same test line (536), built 1.0.1 failed 3 of 3 | **Out of scope (DEC-012, FU-005):** API-17 fails with the published base file too, and the built backend `entry.mjs` is byte-identical to the published one (API-04, sha256 `5c317186…`), so the difference between 3 of 3 and 1 of 2 cannot come from this change; the cause is in how Lead Radar follows a run it starts (shown by logs, trace times and the node's source, not proven by a controlled delay). No failure-origin review (the Solution Designer, 2026-12-07). The 14 other cases pass, among them API-13 (the Tavily key is in no file, response, log, model request or package) and API-22 (removing the package removes the key). A synthetic login file satisfied the node's readiness check (DEC-010) |
| API-08 | AC-002, QR-001, QR-003 | W: Lead Radar 1.0.1, web UI of beta.14 | `probes/api-77-links-web.ts` (`/tmp/a77/bin/run-web.sh all <out>`): install the built file, set a fake Tavily key, move the slot to the scripted model with no Codex login, run a search (2 leads, 1 company), then click with real input events: lead title → box; Cancel; wait; click → Open; "Don't ask again" + Open; the company's Source | ENV-2 | Pass | `API-08-09-web-links-run.log`, `API-08-09-web-links-results.json.txt`, screenshots `API-08-01-entered.png` … `API-08-05-trusted-open.png` | `PASS LR.L1-box-text: the box names Lead Radar and shows the lead's address (equal to the link's href)`; `PASS LR.L2-cancel-opens-nothing: … 0 tabs, 0 host window.open calls`; `PASS LR.L3-open-once: Open opened 1 tab to the lead's address; the host called window.open once with 'noopener,noreferrer'`; `PASS LR.L4-trusted-saved: … askBeforeOpening=false`; `PASS LR.L5-source-opens-without-box`; `PASS LR.L6-page-unchanged`, `PASS LR.L6-same-frame`; `PASS LR.csp-sandbox: … sandbox allow-scripts allow-forms allow-modals` | 17 checks; the whole file: `RESULT ALL PASS: 40 checks` |
| API-09 | AC-003, AC-004, QR-001 | W: Proofline 0.2.2, web UI of beta.14 | same probe, same node: set a fake key; a saved example: claim source title, sources-list entry; a live dossier: full-text paper; footer link; a citation; "Don't ask again" | ENV-2 | Pass | `API-08-09-web-links-run.log`, `API-09-proofline-model-stand-in-records.jsonl`, screenshots `API-09-01-entered.png` … `API-09-06-trusted-open.png` | `PASS PL.claim-open-once`, `PASS PL.sources-list-open-once`, `PASS PL.full-text-paper-open-once`, `PASS PL.footer-open-once` (each: box with the link's address, Cancel opens nothing, Open opens 1 tab at the address); `PASS PL.citation-no-box: a citation number leads to its claim card (#ask-claim-1-1 in view: true) and shows no box`; `PASS PL.no-copy-no-url-no-notice … {"copy":0,"urlText":0,"shownUrls":false,"notice":false,"copyWord":false}`; `PASS PL.trusted-opens-without-box`; `PASS PL.csp-sandbox`; `PASS KEYS.not-in-node-output-or-browser` | 22 Proofline checks + 1 key check. The papers listed come from the full-text stand-in (deviation 4) |
| API-10 | AC-007, REQ-008 | D: update over the published versions, on the desktop instance | `probes/api-77-desktop.ts` (`/tmp/a77/bin/run-desktop.sh all <out>`): install published Lead Radar 1.0.0 and Proofline 0.2.1 through the Applications settings page; fake keys; a non-default setting in each (draft tone / max leads / disclosure name; Proofline model); one Lead Radar search; install the built 1.0.1 and 0.2.2 over them (the Replace confirmation); compare identity, settings, key state, searches; open both pages | ENV-3 | Pass | `API-10-11-desktop-run.log`, `API-10-11-desktop-results.json.txt`, screenshots `API-10-01-…` … `API-10-07-proofline-after-update.png` | `PASS U.same-identity: … 2 applications with the same ids and package ids`; `PASS U.settings-key-kept: … "draftTone":"short" … "tavilyApiKey":"secret:SET" … "nebiusApiKey":"secret:SET","model":"stand-in/other-model"`; `PASS U.searches-kept`; `PASS U.lead-radar-is-1.0.1 … (89011 bytes)`; `PASS U.proofline-is-0.2.2 … (103294 bytes)`; `PASS U.lead-radar-works`, `PASS U.proofline-works`; `OBS update-keys-in-data-root: "no file of the data root holds either fake key's value"` | `OBS http-errors`: two `409 POST /rest/application-package-files` = the node's "already installed" answer that leads to the Replace confirmation (once per app); nothing else |
| API-11 | AC-002, AC-003, DEC-009 | D: the box and the desktop's hand-off to the system browser | same run, after API-10: Lead Radar lead title → box → Cancel (recorder empty) → Open (the recorder holds one line with that address) → "Don't ask again" + Open → the company's Source opens at once; Proofline: claim, sources list, full-text paper, footer → Cancel and Open; citation; "Don't ask again" | ENV-3 | Pass | `API-10-11-desktop-run.log`, `API-11-xdg-open-recorder-calls.jsonl`, `API-11-desktop-main-log-lines.txt`, screenshots `API-11-01-lead-radar-box.png` … `API-11-06-proofline-trusted.png` | `PASS LR.L3-open-once: Open handed the lead's address to the system once: the recording xdg-open holds 1 call(s), argv [["https://www.reddit.com/r/SaaS/comments/lr0001/…"]]`; `PASS D.only-expected-calls: … (9 calls: 3 from Lead Radar, 6 from Proofline)`; the recorder file holds nine lines, each one `https://…` address of an opened link; `PASS D.main-log-no-address: the main process log has "opened a link for <application id>" lines and no line of it names the host of a link that was opened`; the main log file: `Applications: opened a link for bundle-app__…` ×9, 0 lines naming a link host; `RESULT ALL PASS: 48 checks` | the real default browser of the founder was not reached (DEC-009): the recorder stands in for the system opener; the run's PATH began with it and the instance was not root |
| API-12 | AC-006, QR-002 | R: secret scans | Proofline `check-secrets --tree` (inside API-01 and again over the evidence); Lead Radar `scripts/check_secrets.sh` (inside API-03 and over every evidence file); `gitleaks dir` on the evidence folder; a planted generated fake as the control; a search for the fake values | ENV-1 | Pass | `API-12-secret-scans.log` | `checked … repo files for key-shaped values` / `no secret values found`; `No secret-like value in 23 files.`; `no leaks found`; control: `LEAK in: tickets/in-progress/sdk-links/evidence/zz-planted-control.txt` and `secret-like value in … (pattern: sk-…)`, both exit 1; the fake keys' strings in 0 evidence files | scans repeated before the commit (see the revision record) |

## Acceptance-Criteria Proof

| Acceptance-Criteria ID | Critical (`Yes`/`No`) | Proven By Case IDs | Result | For A User-Only Or Accepted-Risk Part: What You Tried And Why It Could Not Be Proven Here |
| --- | --- | --- | --- | --- |
| AC-001 (SDK 0.1.2 in both apps; the built files carry the open-link hand-off) | Yes | API-04, API-01, API-03 | Proven | — |
| AC-002 (Lead Radar: box, Cancel, Open, Don't ask again, Source; page stays) | Yes | API-08 (web: a tab opens), API-11 (desktop: the system-opener request) | Proven | the founder's own default browser was not reached (DEC-009); the recorder shows the exact address handed to the opener |
| AC-003 (Proofline: claim title, sources list, full-text paper, footer; a citation shows no box; no Copy link, URL text or notice) | Yes | API-09 (web), API-11 (desktop) | Proven | the paper links come from the full-text stand-in (deviation 4); their rendering and opening are the product's |
| AC-004 (the pages keep their sandbox and CSP, with the node's CSP and standalone) | Yes | API-02, R-IMP-01, API-08 `LR.csp-sandbox`, API-09 `PL.csp-sandbox`, API-11 `LR.sandbox`/`PL.sandbox` | Proven | — |
| AC-005 (documents) | No | API-06 (the commands the corrected sections name) | Proven for the part I own; the rest is code review's | — |
| AC-006 (CI and RELEASE.md checks, no new tag or release; as revised in SR-005: API-17 may fail as on 1.0.0) | Yes | API-01, API-03, API-05, API-07, API-12 | Proven | the one red case, API-17, is the one DEC-012 accepts for this release (FU-005); the listing PR is delivery's part |
| AC-007 (update over the published versions keeps settings, key presence and searches; apps work) | Yes | API-10 | Proven | — |
| AC-008 (the list offers the update after publishing) | No | — | Not mine (delivery, after the manager's word) | — |
| AC-009 (delivery states the older-version effect) | No | — | Not mine (delivery) | — |
| AC-010 (beta.13 install and update) | No | — | `Accepted Unverified Risk (DEC-011)` | not run, by the founder's instruction recorded in SR-004 (commit 88af52c); the founder can ask for it |

## Validation Confidence Scorecard (Mandatory)

| Confidence Category | Post-Repository Score | Final Score | What Supports It (Case IDs) | Residual Uncertainty | What Could Improve It |
| --- | --- | --- | --- | --- | --- |
| Requirement and acceptance-criteria proof | 60% | 95% | API-01…API-11 | one case of the real-node suite is red and accepted for this release (DEC-012, FU-005); AC-010 not tried (DEC-011) | FU-005 fixed and the suite green on beta.14 |
| Changed-boundary execution directness | 50% | 96% | API-08…API-11: the built files, real clicks, the real box, the desktop's real IPC and `shell.openExternal` path up to the opener | the opener is a recorder | a run on the founder's own desktop (his choice) |
| Cross-boundary integration realism and mock gap | 55% | 88% | API-08…API-11 | scripted model, Tavily stub, Proofline model stand-in, full-text stand-in, a recording system opener, headless Chromium with non-loopback navigations stubbed (tab address checked, page not loaded) | real keys and services (not allowed, DEC-007) |
| Environment, configuration, identity, and fixture fidelity | 80% | 90% | API-01, API-03, API-07, API-10 | a synthetic Codex login file; a scratch node and a scratch desktop, never the founder's | — |
| Failure, edge-case, lifecycle, and recovery evidence | 70% | 88% | API-08/09/11 (Cancel, the quiet period, Open, trust saved and used, the citation), API-10 (update), API-07 (14 cases) | the box's other refusals (two Cancels, no user activation, a menu or panel open) belong to AutoByteus's own suite (autobyteus-749) and I did not exercise them; API-17 red (DEC-012) | a pass of AutoByteus's host suite on beta.14; FU-005 |
| User-surface, browser, and desktop-shell confidence | 40% | 93% | API-08…API-11 | the packaged window's hand-off to a real browser is observed only at the opener's argv; older AutoByteus not tried (DEC-011) | the founder's own check |
| Durable regression coverage quality and relevance | 88% | 88% | API-02, API-03, API-07 and the apps' repository suites (Proofline 123/123, Lead Radar 184 passed); the journey probes are kept as ticket-owned automation with a `TESTING.md` pointer | no new test file: the box and its hand-off are proven by AutoByteus's own suite; the link journey lives in two probes that need the beta.14 host | moving the probes into a durable suite is a follow-up decision, not this ticket's |

- Overall post-repository confidence: 63% (the repository cases do not reach the links)
- Overall final confidence: 91%
- Calculation method: the arithmetic mean of the seven final scores (95 + 96 + 88 + 90 + 88 + 93 + 88 = 638; 638 / 7 = 91.1), with the lowest categories named below
- Every critical acceptance criterion directly proven, apart from parts only the user can check or accepted as unverified risk: `Yes` — AC-001, 002, 003, 004, 006 (as revised, SR-005) and 007
- Any final applicable category below `90%`: `Yes` — cross-boundary realism (88%), failure and edge cases (88%), durable coverage (88%); reasons above
- Default final confidence target of `95%` met: `No` (91%)
- Confidence-limiting residual risks: the system opener and the packaged window's real default browser are not reached (DEC-009); the box's other refusals are proven only by AutoByteus's own suite; older AutoByteus is not tried (DEC-011); API-17 red on beta.14, accepted for this release (DEC-012, FU-005)

## Broader Validation Decision (Mandatory)

- Decision: `Required` — and executed (API-08…API-11)
- Execution mode: `Browser` and `Project Desktop Validation`
- Confidence gap or residual risk it addresses, and the expected gain: the repository cases cannot show that a click on a link in the real page shows AutoByteus's box and opens a tab or the system browser; the expected gain was the jump from 63% to 91%, and it was reached
- Browser validation needed, and why or why not: yes, the box and `window.open(…, 'noopener,noreferrer')` of a remote-access browser are the web half of AC-002/AC-003
- If `Not Required`: n/a
- If `Blocked`: n/a

## Desktop Application Validation (When Applicable)

- Approach executed, and any deviation from the investigation's plan: the isolated launcher, as another UID in its own display and data root, attached over CDP, with a recording `xdg-open` first on the PATH; no deviation except that the click uses Playwright's element click (a click at a coordinate read earlier missed when the page re-rendered, found from the click diagnostics)
- Cases proving web-equivalent behavior, and cases proving shell-specific or lifecycle behavior: web-equivalent: API-08, API-09; shell-specific: API-11 (the IPC hand-off to the main process, the opener's argv, the main log line without the address) and API-10 (install over the published versions inside the desktop)
- Effect on any already-running desktop application: `None` — the founder's AutoByteus (port 8000) and his display `:99` were never touched; at the end both were still running (`ss -ltn` shows `:8000`; `/tmp/.X11-unix/X99`)
- Behavior not directly proven and its confidence consequence: the founder's own default browser opening the page (his choice to check); effect: the 93% on the user-surface category

## Persisted-Data Transition Checks (When Applicable)

- Approved persisted-data decision: `Not Affected` (implementation handoff, Persisted Data Transition Check)
- Representative existing data used: Lead Radar 1.0.0 with one finished search, settings (tone `short`, 5 leads, disclosure name) and a vault key; Proofline 0.2.1 with a non-default model and a vault key
- Approved transition followed without an unnecessary migration: `Yes`
- Cases proving the direct-use outcome: API-10 (`U.settings-key-kept`, `U.searches-kept`, `U.same-identity`)
- Version-specific runtime branch, dual read/write, or compatibility fallback observed: `No` (the backend files are byte-identical, API-04)
- Residual untested persisted-data risk: none found

## Compatibility / Legacy Scope Check

- Reviewed requirements/design introduce, tolerate, or ambiguously describe backward compatibility in scope: `No`
- Compatibility-only or legacy-retention behavior observed in implementation: `No`
- Durable coverage added or retained only for compatibility-only behavior: `No`
- If compatibility-related invalid scope was observed, reroute classification used: n/a
- Upstream recipient notified: n/a

## Durable Coverage Changed In The Codebase

- Repository-resident durable coverage added, updated, or removed this round: `No` for tests; `Yes` for one document

| Path / Test | Change (`Added`/`Updated`/`Removed`) | Case IDs | For A Removal: Obsolete Assertion, Upstream Evidence, And Replacement Or No-Replacement Rationale |
| --- | --- | --- | --- |
| Proofline `TESTING.md`, Node Validation, new bullet "The link journey (0.2.2 and later)" | Updated | API-08…API-11 | not a removal; it points the node-journey rule at the two 0.2.2 probes and says how to run them (the 0.2.1 probe's link, notice and clipboard checks no longer apply) |
| `tickets/in-progress/sdk-links/probes/` (`api-77-links-web.ts`, `api-77-desktop.ts`, `api-77-pmc-preload.mjs`, the CI and release step scripts, `workflow-steps.py`) | Added (ticket-owned automation, not repository tests) | API-01, API-03, API-08…API-11 | — |

- Added or updated paths attached for proportional test-code review: `Not Applicable` (direct low-risk route; no test file)
- Diff or repository evidence supplied for removed paths: `Not Applicable`

## Dependencies Mocked Or Emulated

| Dependency | Method | Why Real Dependency Was Not Used | Confidence Limitation |
| --- | --- | --- | --- |
| Model service for Lead Radar's agent | scripted LM Studio-compatible server (Lead Radar's test support) | no real key or model (instructions, DEC-007) | the agent's tool calls are scripted; Lead Radar's own suites cover the tools |
| Tavily | stub with a corpus | DEC-007 | the leads are the corpus's |
| Proofline's model and embeddings (Nebius Token Factory) | loopback stand-in (`token-factory-stand-in.mjs` of autobyteus-application) | no real key | answers are scripted |
| Europe PMC search and full text, NCBI elink | loopback stand-in (`api-77-pmc-preload.mjs` + a server in each probe) | the public services timed out from this machine | the paper text is invented; the links' rendering and opening are real |
| The system opener (`xdg-open`) | a recording script first on the instance's PATH | DEC-009: the founder's browser and display are off limits | the hand-off is proven to the opener's argv |
| Codex login | an empty `CODEX_HOME` (web, desktop) or a synthetic file (suite) | DEC-010: the founder's login is not used | readiness only |
| Non-loopback navigations in the web browser | stubbed (the tab's address is recorded, nothing loads) | no outside web in a test | the opened page's content is not seen |

## Temporary Methods And Cleanup

| Item | Owned By This Run (`Yes`/`No`) | Cleanup Action | Result |
| --- | --- | --- | --- |
| Scratch root `/tmp/a77/` (4.8 GB: engine, clones, artifacts, stores, probes' run folders, `own/` of UID 20392) | Yes | removed after the last run; the launch scripts, the recorder and the database reader were first copied to `probes/` | removed |
| Processes: scratch nodes, `nuxt dev`, headless Chromium, stand-ins, desktop instance, its Xvnc `:188` | Yes | each probe stopped its own children; one leftover of mine (a `tail -f` monitor) stopped; processes of others (the founder's VNC browser, user `vncuser`) left alone | no process mentions `/tmp/a77`; no process of mine remains |
| The founder's AutoByteus (8000, pid 73559), Xvnc `:99`, the VNC browser, `~/.autobyteus`, `~/.codex` | No | never touched | still running at the end |
| `/tmp/lead-radar-standalone`, `/tmp/ab77-impl`, `/tmp/ab77-sdk`, `/tmp/proofline-engine-b10` | No (implementation's and earlier tickets') | left as they are | untouched |

Cleanup result (2026-12-07, after the last run): `/tmp/a77` removed; no process of this run left; the founder's node (pid 73559, `:8000`) and display `X99` still running. The 57 `/tmp/proofline-browser-*` folders dated 2026-12-03 are not from this round and were left.

## Preliminary Classification (On `Fail`)

None: the result is `Pass`. The one red case, API-17 of Lead Radar's real-node suite, is recorded in API-07's Notes as out of scope (DEC-012, SR-005) with follow-up FU-005.

## Latest Authoritative Result

- Result: `Pass`
- Criteria not proven, parts only the user can check, or accepted as unverified risk (IDs, with `DEC-*`): AC-010 `Accepted Unverified Risk (DEC-011)`, not run by the founder's instruction (SR-004). Inside AC-006, API-17 is red and accepted for this release (DEC-012, SR-005; FU-005). AC-008 and AC-009 are delivery's
- Evidence decisions requested (criterion, date sent, `DEC-*` once decided): `None`
- Preliminary classification and recommended owner (on `Fail`): n/a
- Next recipient from `get_handoff_rules`: `/delivery_engineer`
- Notes: the urgent follow-up FU-005 was sent to `/solution_designer` (2026-12-07), which recorded it and passed it on. For delivery: state API-17 plainly when the release is described (Lead Radar's real-node suite is 14 of 15 on beta.14), and the older-version effect as expected from reading, not tried (AC-009, FU-001). New reflection lesson: "A ticket whose point is one user-visible behaviour": run the behaviour's own case first, time-box a red case outside it.
