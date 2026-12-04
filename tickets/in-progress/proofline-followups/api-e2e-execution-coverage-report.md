# API/E2E Execution Coverage Report — Proofline 0.2.1 follow-ups (autobyteus-59)

The run record and the result: what ran, what it proves, how confident I am, and the outcome. The coverage investigation is the plan; `api-e2e-revision-record.md` is the history.

## Round

- Coverage investigation (the plan; it lists the upstream documents): `tickets/in-progress/proofline-followups/api-e2e-coverage-investigation.md`
- API/E2E revision record and current revision ID: `api-e2e-revision-record.md` / `API-REV-001`
- Test progress log: `api-e2e-test-progress.md`
- Round and trigger: Round 1; "Implementation Complete" from `/implementation_engineer` (code commit `19077b6`, docs and evidence commit `091f8bc`), direct low-risk route
- Prior round reviewed: none for this ticket. The autobyteus-50 investigation, probes and node journey (`tickets/done/autobyteus-application/`) are the basis of API-03, API-04 and API-06.
- Base merged since the prior round: `No` (no prior round; the branch is `codex/proofline-followups` on base `136fbfa`, not pushed)
- Deviations from the investigation's plan, and why (details in the investigation's "Round 1 plan updates", items 1-8):
  - API-02 split into API-02a (real browser start under load: `Pass`) and API-02b (whole suite under load: `Fail`, pre-existing, FU-003).
  - API-05 found 3 real gaps in the new tests (B6, B11, B24); I added three small assertions and one harness switch (commit `0d38a4d`) and reran them (API-05b). Planned as "None planned"; the plan allowed it.
  - API-07: N-15 was written on a wrong expectation (see API-07 Notes); reworked as N-13..N-16 and the journey rerun (runs 3 and 4 kept as evidence, run 5 is final).
  - API-09 (optional rehearsal of the update) was not run; reason below.
- Evidence folder (absolute path; the handoff message gives the commit that holds it): `/home/autobyteus/workspace/.codex/worktrees/proofline-followups/tickets/in-progress/proofline-followups/evidence/`

## Routing Classification

- Task size (`Small`/`Medium`/`Large`): `Medium`
- Architectural risk (`Low`/`High`): `Low`
- Input route (`Reviewed`/`Direct Low-Risk`): `Direct Low-Risk`
- Successful-output route (`Code Review`/`Delivery`): `Delivery`
- Proportional test-code review decision: `Not Required — direct low-risk route`

## Tested Builds And Environments

Each case names the environment it ran in.

| Env ID | Commit Tested | Platform / OS | Runtime, Browser, Or App Build | Other Settings That Matter (data, identity, locale, viewport) |
| --- | --- | --- | --- | --- |
| ENV-1 | `19077b6` (code) and `0d38a4d` (adds my test change; `src/` identical: `git diff --name-only 19077b6 0d38a4d` lists only `test/page.test.js`, `test/page/harness-entry.js` and ticket documents) | Linux 6.12.54-linuxkit aarch64, 10 CPUs (a container, no D-Bus session) | node v22.23.5, npm 10.9.9, Chromium 156.0.8078.73 (`/usr/bin/chromium`); fresh `git clone --no-local` + `npm ci --include=dev`, `env -i` | own `TMPDIR`; five runs in a row, no extra load |
| ENV-2 | `19077b6`, base `136fbfa` | as ENV-1 | as ENV-1 | slow-runner proxy: the run pinned with `taskset -c 2,3`, four busy loops on the same CPUs and four folder-churn processes in `TMPDIR` |
| ENV-3 | `19077b6` | as ENV-1 | the workflows' own `run:` blocks in order (`workflow-steps.py`), `env -i`, a recording stand-in for `gh`; engine: the beta.8 linux-arm64 AppImage standing in for the linux-x64 asset `ci.yml` pins (`v1.5.15-beta.8`), and the beta.10 engine for a second `validate` | no network use by the steps beyond the registry install; fake keys |
| ENV-4 | package `proofline-0.2.1.tar.gz` (108115 bytes, sha256 `28b6f98ccea2f59824fc1e1f52d98c5e4993c69d19c4cd0e231549d2e5321c2a`) built by the release steps from `19077b6` | as ENV-1, unprivileged UID 20391 in its own Xvnc display `:187` (1600x1100) | AutoByteus 1.5.15-beta.10 desktop app (the unpacked AppImage), started and stopped only through `autobyteus-web/scripts/isolated-app/cli.mjs`; Playwright `connectOverCDP` | clean owned data root per run; the node's real renderer, embedded node and real application worker; model service replaced by a loopback stand-in (the key typed on the setup page is the fake `test-key-not-real`); UniProt, Open Targets, PubMed, ClinicalTrials.gov and PMC are real; the system clipboard is read from the display with `xclip` |
| ENV-5 | `19077b6` (clean clone) | as ENV-1 | the devkit's standalone host (`@autobyteus/application-devkit` `cli.js start --port 43391 --data-dir <scratch>` with `AUTOBYTEUS_INSTALLATION` = the beta.10 engine); headless Chromium driven by `playwright-core` | no key saved; source sites answered by a route stand-in (nothing leaves the machine); started and stopped by PID |
| ENV-6 | `19077b6` and `0d38a4d` | as ENV-1 | scratch clones, one-line changes of production code, the named test file run, the file restored and compared | n/a |

## Cases

Evidence files are in the evidence folder. "Look For" quotes the key line exactly as it appears. Probes are under `probes/`.

| Case ID | Criteria (AC / Requirement IDs) | Boundary / Surface | Command Or Steps | Env | Result | Evidence Files | Look For | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| API-01 | AC-006 (local half), AC-001..AC-005, REQ-006 | the whole repository suite in a fresh clone; headless Chromium | `probes/api-59-suite-runs.sh <repo> 19077b6 <scratch> 5 0` (clone, `npm ci --include=dev`, `npm test` five times, read the TAP counts and every `# browser helper:` line) | ENV-1 | `Pass` | `API-01-quiet-suite-runs.log` | each run `tests 123 pass 123 fail 0 skipped 0`, about 12 s, `# browser helper lines in this run: 1`; last line `RESULT Pass: every run ended with exit 0, pass = tests, fail 0, skipped 0, and no browser process left` | The one `# browser helper:` line per run is the helper's own test of a failed first start (`stand-in browser: the first start fails`, 5 of 5 runs); the real browser never needed its retry. IMP-01 ran once in a copy; this is five runs in a fresh clone. |
| API-01b | as API-01 | the same, with my strengthened tests | same command at `0d38a4d` | ENV-1 | `Pass` | `API-01b-quiet-suite-runs-0d38a4d.log` | five runs `tests 123 pass 123 fail 0 skipped 0` (~18 s); `RESULT Pass: every run ended with exit 0…` | Same 123 tests: my change added assertions, not tests. |
| API-02a | REQ-006, AC-006 (local half) | the real browser starts through the test helper under load, against its 45 s bound | `probes/api-59-start-times.sh <tree> 12 <head\|base>-burners<0\|4>` for the base helper (30 s bound, no D-Bus switch) and the head helper (45 s, D-Bus off) | ENV-2 | `Pass` | `API-02-start-times.log`; loaded runs in `API-02-loaded-suite-runs.log` | head, four busy loops: `starts 12: min 574 ms, median 621 ms, max 651 ms`; head, no load: `max 318 ms`; helper lines 3 of 3 loaded runs are only the stand-in's | The margin to the bound is about 70x here. This host has no D-Bus, so the runner's D-Bus wait (the thing the 45 s bound and the D-Bus switch answer) cannot be reproduced; that half is the CI run list (delivery). |
| API-02b | REQ-006 (suite stays green) | the whole suite under the same load | `probes/api-59-suite-runs.sh <repo> 19077b6 <scratch> 0 3`; then `probes/api-59-flake-under-load.sh` and `probes/api-59-sigkill-race.mjs` to find the cause and rate | ENV-2 | `Fail` (pre-existing, out of this ticket: FU-003) | `API-02-loaded-suite-runs.log`, `API-02-loaded-run1-failure.excerpt.txt`, `API-02-flake-sigterm.log`, `API-02-sigkill-race.log` | `run 1: exit 1; tests 123 pass 122 fail 1`; the failing test is `a browser that ignores SIGTERM is ended with SIGKILL, and nothing of it is left`; `RESULT base-136fbfa: 9 of 30 runs failed` against `RESULT head-19077b6: 7 of 30 runs failed` and `RESULT head-19077b6-no-burners: 0 of 30 runs failed`; `RESULT 20 of 40 returns left a live member in the group (not a zombie); time until it was gone: 0..13 ms` | One of three loaded whole-suite runs is red on one test whose assertion races a SIGKILLed process-group member (`stopBrowser` waits for the main process only). It fails on the base at the same rate, so the origin is measured, not guessed: not this change, no failure-origin review requested (the base run is the proof). Marked urgent in `follow-ups.md` (a test that also fails on the base commit, `ticket-scope.md`), though it is red only on a machine several times slower than normal and does not block this ticket's `Pass`. A red `verify` on a tag that names this test is rerun by delivery; FU-003 holds the cause and the suggested fix. |
| API-03 | REQ-006, version part of REQ-007, AC-006 (build part) | `ci.yml` `verify` as the runner runs it | `probes/api-59-ci-steps.sh 19077b6 /tmp/a59/ci <beta.8 arm64 AppImage>`: fresh clone, `env -i`, each `run:` block in order (frozen install, `npm test`, key scan, build, engine step, `validate`), then `npm ls` and `git status`; `validate` again with the beta.10 engine | ENV-3 | `Pass` | `API-03-ci-verify-steps.log` | `# tests 123`, `# pass 123`, `# fail 0`; `no secret values found`; `Package is valid: /tmp/a59/ci/work/dist/importable-package` (twice: beta.8 and beta.10); `-- lockfile: workspace:/file:/link: sources: 0` | The `package.json`, lockfile, `src/` and `test/` changed, which TESTING.md lists as build inputs. The engine step uses the arm64 asset of the same pinned release in place of `*linux-x64*` (the recording `gh` line shows the workflow's own command). |
| API-04 | version part of REQ-007 | `release.yml` `release` as the runner runs it, on the 0.2.1 package | `probes/api-59-release-steps.sh 19077b6 /tmp/a59/rel /tmp/a59/artifact`: S1 tag `v0.2.1`; S2 wrong tag; S3 a stray file in the package; S4 no README; S5 `0.3.0-beta.1` | ENV-3 | `Pass` | `API-04-release-steps.log` | `== SUMMARY: S1 exit=0 (expect 0) \| S2 exit=1 (expect nonzero, no gh call) \| S3 exit=1 … \| S4 exit=1 … \| S5 exit=0 (expect 0, --prerelease)`; `sha256 file: 28b6f98ccea2f59824fc1e1f52d98c5e4993c69d19c4cd0e231549d2e5321c2a  proofline-0.2.1.tar.gz`; `gh release create v0.2.1 proofline-0.2.1.tar.gz proofline-0.2.1.tar.gz.sha256 --title Proofline 0.2.1 --generate-notes`; `--prerelease in S1: 0, in S5: 1`; `owner of entries (numeric, should be 0/0 only): 0/0` | The package file made here is the one the node journey installs. Delivery releases with these steps; the tag, the release page and the listing PR are delivery's. |
| API-05 | REQ-001..REQ-006 (strength of the new tests) | mutation of the new durable tests | `probes/api-59-mutations.py <repo> 19077b6 <scratch> 240`: 25 one-line changes of production code B1..B25 in a scratch clone, the named test file run, the file restored and compared | ENV-6 | `Pass` (after the strengthening below) | `API-05-mutations.log` | `== 19 of 25 mutations are caught; survivors: ['B6', 'B11', 'B12', 'B17', 'B18', 'B24']; not run: none` | Judged: B6 (a citation click does not scroll), B11 (the label does not return to "Copy link") and B24 (the citation points one card too far; the harness answer had one claim) are real gaps, fixed by `0d38a4d`. B12 (`Object.hasOwn` against `in`, with an internal literal as the action), B17 and B18 (an extra status read after a failure that is not about the key; the page shows the same) are equivalent for the requirement and get no test. IMP-02's own M13 equivalent mutant and M17 (the 45 s number is not pinned) are accepted as recorded there. |
| API-05b | as API-05 (B6, B11, B24 and the neighbours B5, B23) | the strengthened tests against the mutants that survived | `probes/api-59-mutations.py <repo> 0d38a4d <scratch> 240 --only=B5,B6,B11,B23,B24` | ENV-6 | `Pass` | `API-05b-mutations-rerun.log` | `== 5 of 5 mutations are caught; survivors: none; not run: none` | B6, B11 and B24 were the survivors before. |
| API-05h | REQ-006 | mutation of the browser helper's guarantees | `probes/api-59-helper-mutations.py <repo> 0d38a4d <scratch> 120`: H1..H15 of the autobyteus-50 set plus H16 (the browser does not get the rest of the environment) and H17 (D-Bus is on again) | ENV-6 | `Pass` | `API-05h-helper-mutations.log` | `RESULT Pass: 17 of 17 mutations caught`; baseline `tests 12, pass 12, fail 0` | The helper changed in this ticket (D-Bus off, 45 s bound, two attempts), so its guarantees were rechecked. The header of the file said `case: API-19` (copied from the old probe); corrected to `API-05h`. |
| API-06 | AC-001..AC-005 as regression, REQ-003, preserved behavior | the autobyteus-50 node journey on a beta.10 node with the 0.2.1 package (checks keep their old numbers with the prefix `R-`) | `session59.sh node probes/api-59-node-probe.mjs --app=<unpacked beta.10 autobyteus> --data-root=<clean owned dir> --output-dir=<owned dir> --package=proofline-0.2.1.tar.gz --stand-in=… --preload=…` (run 5): install from the file with its SHA-256 and the unchecked-application warning, setup page, vault, frame isolation, a dossier through the real worker, no data, model errors, full text and a question, a non-default model, key removed and entered again, node restart, where the fake key is | ENV-4 | `Pass` | `API-06-07-node-journey.log`, `API-06-07-node-journey.result.json`, `API-06-07-stand-in-records.jsonl`, `API-06-R-*.png` (26 screenshots), earlier runs `API-06-aborted-run1.log` / `.result.json`, `API-06-aborted-run2.log` | final run: 57 `PASS` (41 `R-`, 16 `N-`), 0 `FAIL`, exit 0; `PASS R-05a: the file handed to the node has the SHA-256 its release asset lists (28b6f98ccea2f598…)`; `PASS R-06c2: the vault … holds 1 entry after the key was saved: ["app-config.<uuid>"]`; `PASS R-06i: the first run after the restart works on a new worker`; `PASS R-11c … only in the owner's own configuration saves`; `PASS R-11f: the fake key's bytes appear in 0 of 185 files under the data root: []` | Runs 1 and 2 aborted on probe defects (a closed `<details>` hid the Copy button; the chat backdrop my own N-12 left open intercepted a click): kept as evidence, fixed, rerun from a clean data root. No product behavior changed across the runs. |
| API-07 | AC-001, AC-002, AC-003, AC-004, AC-005, REQ-001..REQ-005 | the new checks `N-01..N-16`, in the same node run, in the node's real sandboxed frame | same run and command as API-06 | ENV-4 | `Pass` | `API-06-07-node-journey.log`, `…result.json`, `API-07-N-*.png` (7 screenshots); earlier runs `API-07-run3-N15-first-fail.log` / `.result.json`, `API-07-run4-N15-diagnostic.log` / `.result.json` | `PASS N-01: in the node's real frame self.origin is "null"` (while `location.origin` only echoes the URL); `PASS N-03 … "Links can't open from inside AutoByteus: use Copy link and paste it into your browser."`; `PASS N-04: … 21 claim titles and 27 entries of the sources list are plain text … 0 a[target]`; `PASS N-05: 48 real clicks on source titles … no popup or window opened (0), no navigation`; `PASS N-06: AC-001: a real click on Copy link puts the source URL on the system clipboard (read from the display) … the button says "Copied" and returns to "Copy link"`; `PASS N-08: a real click on citation … moves to its claim card (ask-claim-1-1, focused, on screen: true)`; `PASS N-11: AC-004, AC-005: … the setup note, hidden until then (hidden), is shown right after the refusal (true)`; `PASS N-12: AC-004: reading full text with no key says …` (each refusal names its own action); `PASS N-13: AC-005 (second half) … the setup note is hidden`; `PASS N-14: AC-004 (KEY_UNAVAILABLE) … "Proofline cannot read your key right now. Try again, or enter it again in the settings."`; `PASS N-16: after the node starts again the key reads again: the setup note is hidden at load and the first run works (19 claims)` | N-02: sandbox attribute and CSP header unchanged (AC-003). N-10: two answers keep their own claim cards and the click on the first answer's citation brings its card into the panel. **N-15 history:** run 3 failed N-15 ("with the vault entry restored the next run works"), run 4 confirmed it with four attempts over 15 s; the node's vault marks itself CORRUPT after one entry it cannot decrypt and stays so until the node starts again (`secret-management-service.js` `resolveForUse` -> `markCorrupt`). That is the platform, not Proofline, and the seam (a damaged entry under a running node) is harsher than real use; N-15 now checks Proofline's side (three refusals, same message, none reaches the model service) and N-16 the recovery after the restart (FU-005). The multi-claim citation index cannot be shown on the node (the stand-in's answer has 1 claim): the durable page test pins it. |
| API-08 | AC-001 (standalone half), AC-002, AC-004 (real backend, no key) | the devkit standalone host, real backend, real page bundle, no key, real Chromium | start the host by PID (`cli.js start --port 43391 …`), `node probes/api-59-standalone.mjs http://127.0.0.1:43391/ <out>`, stop the host by PID | ENV-5 | `Pass` | `API-08-standalone.log`, `API-08-standalone-1-example.png`, `API-08-standalone-2-refusals.png` | `RESULT Pass: 7 of 7 checks`; `PASS S-03: AC-001 (standalone): a real click on a source title opens "https://www.uniprot.org/uniprotkb/P00533/entry" in a new tab (the link's href), the new tab has no opener (true)`; `PASS S-01: AC-002: the page has its own origin, the node notice is hidden (none, none)`; `PASS S-06: AC-004: full text says "page) to read full papers.", a question says "p page) to ask a question."` | The one thing the node cannot show: outside AutoByteus a source title is still a link that opens a tab. The clipboard here is Chromium's own (granted in the context), not the X display. |
| API-09 | proxy for REQ-008 (not AC-008) | install the 0.2.1 file over a configured 0.2.0 on a node | not run | n/a | `Not Tested` | none | n/a | Optional and time-boxed in the plan. `git diff 136fbfa 19077b6 -- application.json src/backend/settings.js` is empty (the configuration schema and the settings reader are the same), the persisted-data decision is `Not Affected`, and a file install is not the catalog's update, so a pass would not count for AC-008. AC-008 stays with delivery. |
| API-10 | AC-001 (page part), AC-002 (page part), AC-006 | the rendered page at two viewports, with and without the node's sandbox header | `Reused`: IMP-04 (implementation handoff Checks Run; `evidence/IMP-04-rendered-dom-report.txt` and `IMP-04-*.png`) | — | `Pass` (reused) | as IMP-04 | as IMP-04's row (`node-*` `"origin": "null"`, `"srcTitles": 8`, `"nodeNotesShown": 1`, `"overflowX": false`) | Still holds: `src/` is unchanged since `19077b6` (the diff to `0d38a4d` is two test files and ticket documents), and the same screens were seen again in the real node (API-07 N-03, N-07, N-08, N-14 screenshots, two of which I opened and read). |
| API-11 | REQ-003, preserved behavior | scope and preservation diff | `Reused`: IMP-05 (`evidence/IMP-05-scope-and-preservation.log`) | — | `Pass` (reused) | as IMP-05 | as IMP-05's row (`src/frontend/index.html: only additions, and they are the two node-note lines`; `same MESSAGES keys`) | Still holds for the same reason. I recomputed the two numbers it rests on in API-03 (`git status` clean after the steps) and in the investigation (`application.json` and `settings.js` diff is empty). |
| API-12 | AC-004 (real backend, no key) | standalone host texts | `Reused`: IMP-07 (`evidence/IMP-07-standalone-no-key.log`) | — | `Pass` (reused) | as IMP-07 | as IMP-07's row (`run refused: {"error":"Enter your Nebius Token Factory API key in Proofline's settings (the setup page) to run a dossier."…}`) | API-08 repeats the host run, adds the real click, and agrees with IMP-07 on every message. |

## Acceptance-Criteria Proof

Each criterion and the cases that prove it; the cases hold the evidence.

| Acceptance-Criteria ID | Critical (`Yes`/`No`) | Proven By Case IDs | Result | For A User-Only Or Accepted-Risk Part: What You Tried And Why It Could Not Be Proven Here |
| --- | --- | --- | --- | --- |
| AC-001 (a source is read in a node: plain title, URL text, Copy link that copies the URL) | Yes | API-07 (N-04, N-05, N-06, N-08, N-09), API-08 (S-02..S-04), page tests in API-01/01b, API-05/05b | `Proven` | In the node a real click on Copy link reached the real X clipboard (N-06, N-08, N-09). On Windows and macOS nodes the clipboard was not reachable here; the page falls back to `execCommand` and the node's frame is the same Chromium (see the scorecard, category 4). |
| AC-002 (the node notice: shown in a node, hidden elsewhere, exact wording, the two existing notices unchanged) | Yes | API-07 (N-03, N-07), API-08 (S-01), API-10 | `Proven` | — |
| AC-003 (no change to the frame's isolation) | Yes | API-07 (N-01, N-02), API-06 (R-07a, R-07b) | `Proven` | — |
| AC-004 (a key refusal names its action: run, full text, question; `KEY_UNAVAILABLE` text) | Yes | API-07 (N-11, N-12, N-14), API-08 (S-05, S-06), API-12, tests in API-01/01b | `Proven` | — |
| AC-005 (the setup note follows the key status: hidden at load with a key, shown after a refusal, hidden again after the key is set and the status read) | Yes | API-07 (N-11, N-13, N-14, N-16), the page test (hide after a refusal that reads `SET`) in API-01/01b, API-05 (B19) | `Proven` | The path "a refusal arrives while the status says `SET`" cannot be made on a real node, so only the page test pins it. On the node the note is read at page load (N-13, N-16) and after a refusal (N-11, N-14). An open page that never refuses keeps the note until it loads again (N-13 observation, FU-004). |
| AC-006 (the retry tests leave the real browser the full start budget; the bound covers the slowest start seen; CI green on several consecutive runs) | Yes | API-01, API-01b, API-02a, API-03, API-05h; failure FU-003 is API-02b | `Proven` for the part this role owns (local runs, helper strength, the real start against the bound) | The CI run list ("several consecutive runs") needs a push and GitHub's x64 runners: delivery's step, assigned by the implementation handoff and the requirements' evidence column ("CI run list"), not an evidence decision. A red `verify` that names the FU-003 test is rerun; any other red is a finding. |
| AC-007 (release `v0.2.1`, assets, SHA-256, listing PR check) | — | API-04 rehearses the release job's steps | Not mine (delivery) | Rehearsal only: S1..S5 in API-04. |
| AC-008 ("Update available", then 0.2.1, key `SET`, model unchanged) | — | none (API-09 not run) | Not mine (delivery) | Needs the release in the catalog. Static point: the manifest and the settings reader are unchanged since 0.2.0. |
| AC-009 (a real-model dossier with at least one verified quote, an answer and a full-text read, through the installed application) | — | none | Not mine: `Only The User Can Check` (DEC-001, Ryan enters his key himself) | No agent holds a real key; the node journey ran on the stand-in with a fake key. |
| AC-010 (FU-007 run, or recorded as waiting) | — | none | Not mine (delivery records the npm version seen) | — |

## Validation Confidence Scorecard (Mandatory)

Post-repository scores are after API-01..API-05h (repository cases); final scores are after the node and standalone journeys.

| Confidence Category | Post-Repository Score | Final Score | What Supports It (Case IDs) | Residual Uncertainty | What Could Improve It |
| --- | --- | --- | --- | --- | --- |
| Requirement and acceptance-criteria proof | 90% | 96% | API-01..API-08; AC-001..AC-005 each proven in the node's real frame and, where it applies, on the standalone host | the hide-after-refusal path of AC-005 is pinned by the page test only (a refusal while the status says `SET` cannot be made on a node) | nothing practical |
| Changed-boundary execution directness | 90% | 97% | API-07 (real Electron frame, real clicks, real X clipboard, real worker), API-08 (real tab opening) | none material | — |
| Cross-boundary integration realism and mock gap | 85% | 94% | API-06/07 (real vault, real configuration capability, real worker, real source sites); the model service is the stand-in | the model service is a stand-in (its answer has one claim, so the multi-claim citation index is pinned by the page test only); a real model's output is REQ-009 | Ryan's real-model run (AC-009, user-only) |
| Environment, configuration, identity, and fixture fidelity | 85% | 92% | ENV-3 (the workflows' own steps in fresh clones), ENV-4 (the current desktop engine beta.10, an unprivileged identity, a clean data root) | arm64 stands in for the CI's linux-x64 engine (beta.8 asset) and the runner's start time with D-Bus cannot be reproduced on this host; only a Linux node was reachable (macOS and Windows clipboard behavior of the same Chromium is not observed) | the CI run list (delivery); a node on another OS (not available) |
| Failure, edge-case, lifecycle, and recovery evidence | 88% | 95% | API-02a/02b (slow runner), API-05h (17 of 17 helper mutants), API-07 (key removed, key unreadable, refusals until restart, restart recovery N-16), API-06 (model errors, page closed mid-run, restart) | the FU-003 flake exists on this host under four times the normal load (pre-existing); the vault latch is a platform behavior (FU-005) | a fix of FU-003 (its own ticket) |
| User-surface, browser, and desktop-shell confidence | 85% | 95% | API-07 and API-08 (screenshots, real clicks, real frame), API-10 (two viewports, with and without the sandbox header) | no screen reader; Chromium only (the node's browser); a macOS/Windows shell was not run | — |
| Durable regression coverage quality and relevance | 82% | 94% | API-05/05b (25 mutants, 3 gaps closed, 5 of 5 rechecked), API-05h (17 of 17), API-01/01b (123 of 123, five runs each) | B12, B17 and B18 are equivalent for the requirement (no test); the 45 s bound is not pinned by a test (IMP-02 M17, accepted); one suite test (FU-003) is flaky under heavy load | the FU-003 fix |

- Overall post-repository confidence: 86.6% (simple average of the seven post-repository scores: 90, 90, 85, 85, 88, 85, 82)
- Overall final confidence: 94.7% (simple average of the seven final scores: 96, 97, 94, 92, 95, 95, 94 = 663 / 7)
- Calculation method: a simple average of the seven category scores; no category weighting. Each score is tied to the cases listed beside it and to the anchors (95% = strong direct proof with negligible residual uncertainty; 90% = one bounded material uncertainty).
- Every critical acceptance criterion directly proven, apart from parts only the user can check or accepted as unverified risk: `Yes` (AC-001..AC-005 and the local half of AC-006; AC-006's CI run list, AC-007, AC-008 and AC-010 are delivery's; AC-009 is the user's)
- Any final applicable category below `90%`: `No`
- Default final confidence target of `95%` met: `No` (94.7%, 0.3 points short by the simple average). What is left is outside this role's reach: the CI runner's start margin and a non-Linux node (environment, 92%), and a real model's output (mock gap, 94%). The confidence gap was addressed with the most direct surfaces available (the real node and the standalone host); the remaining surfaces are delivery's CI run list and Ryan's real-model run, which the requirements already assign (AC-006, AC-009, DEC-001).
- Confidence-limiting residual risks:
  - the CI runner (x64, D-Bus) start margin of the browser helper: delivery reads several consecutive CI runs and counts the `# browser helper:` lines (TESTING.md Setup says how);
  - FU-003: a pre-existing flake of one helper test on a slow machine (a red `verify` that names it is rerun);
  - a real model's output through the installed application (AC-009, Ryan);
  - the update from 0.2.0 through the catalog (AC-008, delivery);
  - copying on macOS and Windows nodes (not observed; the page's fallback and the same Chromium make a difference unlikely);
  - FU-004 (the setup note stays until the page loads again or a refusal arrives) and FU-005 (the node's vault latch) are observations outside this ticket.

## Broader Validation Decision (Mandatory)

- Decision: `Required`, executed
- Execution mode (`Browser`/`Live API`/`Project Desktop Validation`/`CLI`/`Lifecycle`/`Worker or Distributed`/`Other`/`None`): `Project Desktop Validation` (the isolated beta.10 desktop app with the real application worker; API-06, API-07) and `Browser` (the devkit standalone host in headless Chromium; API-08), plus `Lifecycle` for the node restart (R-06h, R-06i, N-16)
- Confidence gap or residual risk it addresses, and the expected gain: the changed behavior exists only in the node's sandboxed frame (links that cannot open, a clipboard in that frame, focus and scroll of a citation, the key refusals through the real vault and worker); repository tests prove them in a harness page. Expected and obtained gain: real clicks and a real clipboard in the real frame, and the real key path (post-repository 86.6% to final 94.7%).
- Browser validation needed, and why or why not: yes, in both forms: the node's frame (the only place the notice is shown and links are plain) and the standalone page (where links must still open a tab).
- If `Not Required`: n/a
- If `Blocked`: n/a

## Desktop Application Validation

- Approach executed, and any deviation from the investigation's plan: the isolated launcher (`autobyteus-web/scripts/isolated-app/cli.mjs`) with `--app` = the unpacked beta.10 AppImage and an owned `--data-root`, driven over the Chromium DevTools protocol; an unprivileged UID in its own Xvnc display. The model service was redirected to a loopback stand-in by a `--import` preload set through the node's own server settings (`NODE_OPTIONS`). No deviation from the plan.
- Cases proving web-equivalent behavior, and cases proving shell-specific or lifecycle behavior: web-equivalent: API-07 N-03..N-10 (page, frame, clicks), API-08. Shell-specific or lifecycle: the sandboxed frame and the CSP header (N-01, N-02), install from a file (R-05), the vault and the configuration capability (R-06, N-11, N-14, N-15), the system clipboard (N-06), restart (R-06h, R-06i, N-16).
- Effect on any already-running desktop application: `None`. A fresh isolated instance on its own data root and display; stopped through the launcher by its own PID; the user's applications and data were not touched.
- Behavior not directly proven and its confidence consequence: macOS and Windows nodes (not available here; the page uses the same Chromium and a fallback) and the update from 0.2.0 (API-09 not run; AC-008 is delivery's): kept in the environment score (92%).

## Persisted-Data Transition Checks

- Approved persisted-data decision: `Not Affected` (design-spec "Data Contract"; implementation handoff "Persisted Data Transition Check")
- Representative existing data used: the node's own configuration and vault entry across a node restart (R-06h: the key still shows `Set`; R-06i: the first run works). No stored value is read or written differently: `git diff 136fbfa 19077b6 -- application.json src/backend/settings.js` is empty.
- Approved transition followed without an unnecessary migration: `Yes`
- Cases proving the direct-use outcome: API-06 (R-06h, R-06i), API-07 (N-16)
- Version-specific runtime branch, dual read/write, or compatibility fallback observed: `No`
- Residual untested persisted-data risk: the platform's update from 0.2.0 keeping the key and the model (AC-008, delivery observes it)

## Compatibility / Legacy Scope Check

- Reviewed requirements/design introduce, tolerate, or ambiguously describe backward compatibility in scope: `No`
- Compatibility-only or legacy-retention behavior observed in implementation: `No` (the handoff's removal check: `sourceLink`, `showStatus` and the `Promise.reject` detour are gone; IMP-06 greps the built package for them)
- Durable coverage added or retained only for compatibility-only behavior: `No`
- If compatibility-related invalid scope was observed, reroute classification used: n/a
- Upstream recipient notified: n/a

## Durable Coverage Changed In The Codebase

- Repository-resident durable coverage added, updated, or removed this round: `Yes`, commit `0d38a4d` ("test(proofline) [api-e2e]: pin the citation scroll, the label's return and the citation-to-claim index (API-05 survivors B6, B11, B24; autobyteus-59)")

| Path / Test | Change (`Added`/`Updated`/`Removed`) | Case IDs | For A Removal: Obsolete Assertion, Upstream Evidence, And Replacement Or No-Replacement Rationale |
| --- | --- | --- | --- |
| `test/page.test.js`, `followCitations` (run for the page with its own origin and for the node-header page): a `shown(id)` predicate, a tall margin below the first turn, citation 2 then citation 1 must scroll and focus their cards; a third question with `window.__claims = 2`, whose cites must be `[['1','#ask-claim-3-1'],['2','#ask-claim-3-2']]` and whose second cite lands on `ask-claim-3-2` | `Updated` (assertions added; no test added, none weakened) | API-05 (B6, B24), API-05b, API-01b | n/a |
| `test/page.test.js`, the inside-a-node subtest: after the `'Copied'` assertion, `the label returns to Copy link` | `Updated` (+1 assertion) | API-05 (B11), API-05b, API-01b | n/a |
| `test/page/harness-entry.js`, `answer()`: `claims` built from `window.__claims ?? 1` | `Updated` (a switch for the harness answer, default unchanged) | API-05 (B24), API-05b | n/a |

- Added or updated paths attached for proportional test-code review: `Not Applicable` (direct low-risk route; the decision is `Not Required — direct low-risk route`)
- Diff or repository evidence supplied for removed paths: none removed

## Dependencies Mocked Or Emulated

| Dependency | Method | Why Real Dependency Was Not Used | Confidence Limitation |
| --- | --- | --- | --- |
| The model service (Nebius Token Factory) in the node journey | a loopback stand-in (`token-factory-stand-in.mjs`), reached through a `--import` preload set through the node's own server settings; the key typed on the setup page is the fake `test-key-not-real` | no agent holds a real key (DEC-001: Ryan enters his own) | the answer text and the claim count are the stand-in's (one claim); a real model's output is AC-009; the key path (vault, configuration capability, worker) is real |
| The CI's linux-x64 engine | the arm64 asset of the same pinned release (beta.8) in `api-59-ci-steps.sh`; the beta.10 engine for a second `validate` | this host is arm64 | an x64-only difference would show only on the runner |
| `gh` in the release steps | a recording stand-in | the steps would publish a release | only the command line `gh` receives is checked (assets, no `--prerelease` for 0.2.1) |
| Source sites in the standalone check (API-08) | a Playwright route stand-in | nothing may leave this machine | the click's target URL is checked, not the sites |
| The unreadable key (N-14) | a test seam on the scratch node's own database: the vault entry's `authentication_tag` flipped so it cannot be decrypted, restored afterwards (the value is never read) | a real unreadable vault (a lock, a damaged entry) cannot be produced on request | harsher than real use: the platform then keeps the vault CORRUPT until a restart (FU-005) |
| The system clipboard | not mocked in the node journey: read from the X display with `xclip` after setting a marker, so a stale value cannot pass | — | — |

## Temporary Methods And Cleanup

| Item | Owned By This Run (`Yes`/`No`) | Cleanup Action | Result |
| --- | --- | --- | --- |
| Probes under `probes/` (suite runs, flake and start-time probes, SIGKILL race, CI and release step runners, mutation sets, node probe, standalone probe, `workflow-steps.py`) | Yes | kept in the ticket folder as evidence of method | committed with the report |
| Scratch clones, caches, artifacts: `/tmp/a59/` (ci, rel, artifact, base, sr, sl, mu, logs) | Yes | `rm -rf` after the evidence was copied (2026-12-04) | removed (1.9 GB) |
| `/tmp/a59-own/` (the node's data root, home, runtime, tmp, inputs and outputs, owned by UID 20391) | Yes | `rm -rf` after the evidence was copied (2026-12-04) | removed |
| The isolated beta.10 node, its worker, the stand-in, the Xvnc display `:187` | Yes | stopped by the probe through the launcher; checked by PID | no process left |
| The devkit standalone host (port 43391) | Yes | `kill` by its PID (47191), port checked closed | stopped |
| The unpacked beta.10 engine `/tmp/proofline-engine-b10` and the beta.8 AppImage under `/root/.autobyteus-e2e/a50/` | Yes (downloaded for autobyteus-50 and this ticket) | kept for the next rounds of this ticket; delivery may remove them | present |
| Mutation scratch clones | Yes | each file restored and compared after every mutant (`restored=yes`); the clones removed | clean |
| The vault test seam | Yes | the authentication tag restored after N-14 in a `finally` | the entry was restored (N-16 reads the key after the restart) |

## Preliminary Classification (On `Fail`)

No case of this ticket's scope failed. The one failing case, API-02b, is pre-existing on the base (`136fbfa`) and recorded as follow-up FU-003 (urgent by the rule; the Solution Designer was told its ID); its origin was measured against the base, so no failure-origin review is requested.

## Latest Authoritative Result

- Result: `Pass`
- Criteria not proven, parts only the user can check, or accepted as unverified risk (IDs, with `DEC-*`): AC-009 is only the user can check (DEC-001, Ryan). AC-006's CI run list, AC-007, AC-008 and AC-010 are delivery's and are listed in the handoff. Nothing in AC-001..AC-005 is unproven.
- Evidence decisions requested (criterion, date sent, `DEC-*` once decided): `None`
- Preliminary classification and recommended owner (on `Fail`): n/a
- Next recipient from `get_handoff_rules` (`Blocked`: none): `/delivery_engineer` (the direct low-risk route has no code review after a `Pass`)
- Notes:
  - FU-003 (pre-existing, marked urgent by the rule, the Solution Designer told at once): `test/browser-helper.test.js` "a browser that ignores SIGTERM is ended with SIGKILL…" can fail on a slow runner (0 of 30 with no load, 7 of 30 under four times the load, 9 of 30 on the base). If a tag's `verify` is red and names this test, rerun it.
  - FU-004 and FU-005 are observations from the node journey, outside this ticket; both are not urgent.
  - The x64 engine step of `ci.yml` was run with the arm64 asset of the same release; it is unverified on x64 until the first CI run.
  - `TESTING.md` (my document) gets three standing rules from this round: how to make a key unreadable on a scratch node and that the vault stays corrupt until a restart; real clicks and the clipboard read from the display; remedies for slow runners are checked under load against the base. Delivery's docs sync checks them with the rest.
  - Local commit chain (not pushed): `19077b6`, `091f8bc`, `0d38a4d`, then this report's commit.
