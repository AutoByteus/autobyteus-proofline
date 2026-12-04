# API/E2E Test Review Report — autobyteus-50

## Review Meta

- Review Round: 4 (round 3 content kept below; round 4 is a focused recheck of TR-002)
- Round 4 trigger: API/E2E round 4 (API-REV-004). Code `c84d4fa` (only `test/helpers/browser.js` and `test/browser-helper.test.js` changed since `054df2e`); `TESTING.md`, reports and evidence in `bb539f4`. Pass, 95%.
- Trigger:
  - The delivery engineer's DR-002 found that the `ci` run on main (run 47191938938, attempt 1) printed `not ok 79 - the rendered page` (`TypeError … reading 'find'`, `test/helpers/browser.js`) and then hung for 15 minutes until it was cancelled.
  - API/E2E round 3 (API-REV-003): code `a7e9df2`, reports and evidence `050cfc0`, on `10c86a1`. Pass, 95%.
  - Earlier rounds: 1 (API-REV-001, CRR-004), 2 (API-REV-002, CRR-005).
- Requirements Doc Reviewed As Context: `requirements-doc.md` (REQ-012 CI, REQ-002, AC-001, AC-002; DEC-010)
- Investigation Notes / Solution Revision Record: not reopened (no new product scenario)
- Design Spec Reviewed As Context: workflows in the file mapping
- Supplemental Task Artifacts Reviewed As Context: `evidence/API-18-browser-hang.log`, `API-18c-suite-runs.log`, `API-19-helper-mutations.log`, `API-15-mutations.log`, `API-15-npm-test-r3.log`; `TESTING.md` (Setup, Page row, Rules)
- Architecture Review Revision Record: N/A for this review
- Implementation Revision Record Reviewed As Context: IR-003 (product code unchanged since `639cc72`)
- Original Code Review Report: `code-review-report.md` (CRR-003, Pass)
- Code Review Revision Record: `code-review-revision-record.md`
- Current Code Review Revision ID: `CRR-007`
- Coverage Investigation: `api-e2e-coverage-investigation.md` (Round 3)
- Execution Coverage Report: `api-e2e-execution-coverage-report.md` (ENV-6, API-15, API-18, API-19, residual risk 8)
- API/E2E Revision Record Reviewed As Context: API-REV-001..API-REV-003
- Delivery Revision Record Reviewed As Context: DR-001 and DR-002 (the triggers of rounds 2 and 3)
- API/E2E Result: Pass
- Final Validation Confidence: 95%
- Prior unresolved test-review findings rechecked: TR-001 stays resolved. The browser helper's failure paths had never been reviewed:
  - CRR-001 read `test/helpers/browser.js` only as a shared fixture;
  - CRR-004 and CRR-005 did not cover it, since it was not changed then.

  It is in scope now.
- Project testing guideline(s) applied: `TESTING.md`. No conflict. The new Rules bullet (a helper kills what it starts on every path; a hung child ends the run as a failure within a bound; test with a stand-in that fails as the real one can) is accurate and general.
- Supported Product Scenario Basis Confirmed: `Yes`. Every push runs `ci.yml` (REQ-012, AC-001), and `release.yml` waits for it (AC-002). The scenario here is a runner whose browser does not start (DR-002).

## Changed Durable Test Scope

| Durable Test Path | Change | Related Scenario / Requirement | Coherent Test Responsibility | Notes |
| --- | --- | --- | --- | --- |
| `test/release-workflow.test.js` | Added in round 1; updated in rounds 2 and 3 (11 tests) | REQ-002, REQ-012, AC-001, AC-002 | Release and CI pipeline steps. Round 2: a deterministic skip. Round 3: the job and `Tests` step time limits | One surface |
| `test/helpers/browser.js` | Updated (round 3) | REQ-012 (CI must end) | Headless-Chromium driver. Its own process group and captured stderr; 30 s per start with one retry; kills the group (SIGTERM then SIGKILL) and removes the profile on every failed path; bounded websocket open and calls; an `exit` hook for a never-closed launch; `close()` awaits the end | Test infrastructure |
| `test/browser-helper.test.js` | Added (round 3, 10 tests) | same | The helper against stand-in browsers: never opens its port, exits with status 3, cannot be spawned, accepts DevTools and never answers, ignores SIGTERM, fails once and then runs the real browser. Plus a child-process run that ends by itself, `close()` and exit-hook cleanup with the real browser, and a CI guard | One surface |
| `test/page.test.js` | Updated (round 3) | same | The server cleanup is registered before the launch; `close()` is awaited | — |
| `.github/workflows/ci.yml` | Updated (round 3; 2 lines, workflow, not test code) | REQ-012 | `timeout-minutes: 20` on `verify`, `10` on `Tests` | See the ownership note below |

- No durable test file changed: `No`

## Proportional Test-Code Checks

| Check | Result | Evidence / Notes |
| --- | --- | --- |
| Scenario grouping and names make intent clear | Pass | Each browser-helper test names the failure mode and the guarantee ("…the launch fails with the reason, within a bound, and leaves nothing behind") |
| Assertions prove approved requirements instead of incidental implementation details | Pass | They assert the outcomes that matter for "CI ends, and says why": the Error kind and text (with no `TypeError`), the elapsed time, a dead pid with no live group members (`/proc`), no profile left, and a child process that ends by itself. The ci.yml limits are asserted as bounds (job ≤ 30, step < job), not exact values |
| Fixtures, setup, helpers, and data builders reuse meaningful repetition | Pass | `standIn(name, body)` records each start's pid. `inPrivateTmp` makes profile leaks visible. `alive` and `groupMembers` read `/proc`. One file-level `after` kills whatever the stand-ins recorded, so a regressed helper fails its tests instead of hanging the file |
| Test isolation and determinism are appropriate for the exercised boundary | Pass | The stand-ins run with short injected limits (0.5–5 s), and each test has a time bound. `TMPDIR` is private and short (the Chromium `Socket path too long` limit is documented). Real-browser tests skip only when no browser exists, and the CI guard fails that skip. API-18c: 16 whole-suite runs (8 under TMPDIR churn), all 117/117 with `skipped 0` and no browser left |
| Large files remain coherent and navigable | Pass | `browser-helper.test.js` is 208 lines and covers one helper |
| No stale, duplicated, disabled-without-reason, or compatibility-only tests remain | Pass | — |
| Added, updated, and removed coverage agrees with the coverage investigation and execution evidence | Pass | API-18 A/B reproduce the hang on the old code (exit 124; a stand-in still alive) and show the fix (exit 1 after 61 s and 1 s, with the reason). API-19: 13 of 13 helper mutations caught. API-15: 32 of 32 workflow mutations caught. `npm test` is 117/117 under `env -i` |
| Test callers and fixtures exercise an independently established supported scenario | Pass | The stand-ins reproduce the observed runner failure (no DevTools answer; DR-002) and the documented ways a browser fails to start. They do not invent a product path |
| Each test enters through its scenario's real trigger and follows the real actor's or event's steps | Pass | They enter through `launchBrowser`, as `page.test.js` does, and the child-process test runs the whole file lifecycle |

Ownership note on `ci.yml`: the two `timeout-minutes` lines guard the test step and are pinned by `test/release-workflow.test.js`. They change no product behavior, and AC-001/REQ-012 expect CI to end. I accept them in this route; there is no need to send them through implementation. Delivery's DR-003 `ci` run on main is their real check.

## Findings

| Finding ID | Test Path / Scenario | Evidence | Required Action | Classification / Owner |
| --- | --- | --- | --- | --- |
| TR-001 | `test/release-workflow.test.js` skip decision (round 1) | See CRR-005 | — | Resolved in `96ba7c5` |
| TR-002 | `test/helpers/browser.js` `launchBrowser`: a failed first start that the retry recovers was reported nowhere (round 3) | Lines 91–95: `reasons` is used only when every attempt fails. Your own residual (execution report, residual 8) says only a GitHub run of the new `ci.yml` (DR-003) can show how often the runner's browser stays silent. With a silent retry, that run shows nothing unless both starts fail. So the one check meant to measure the open runner problem cannot see it. You asked whether to print it | When a later attempt succeeds, print the earlier attempts' reasons in the run's output. Either write one line to stderr (e.g. `browser helper: started on attempt 2 of 2 after: <reason>`), or expose the reasons on the returned object and have `page.test.js` put them in `t.diagnostic`; the choice is yours. In `a first start that fails is retried…`, assert that the first attempt's reason (`exited with status 9`, `the first start fails`) is reported. Keep the retry | `Local Fix` / `api_e2e_engineer`, Low. **Resolved** in `c84d4fa` (round 4). The helper writes one stderr line, `browser helper: started on attempt N of M after: <reasons>`, only when a start failed, and returns `retriedAfter`. The test `a first start that fails is retried…` asserts `retriedAfter[0]`. A new child-process test asserts the stderr line, the exit and no profile left. Evidence: H14 and H15 caught (API-19 r4: 15 of 15); `npm test` 118/118 with the `# browser helper:` line in the TAP output (API-15 r4); 6 fresh-clone runs of 118/118 (API-18c r4). The `TESTING.md` Setup bullet tells readers to look for the line in a CI log |

## Follow-ups

- Follow-ups this review added: None.

## Latest Authoritative Result

- Result: `Pass`
- Changed durable test paths reviewed: `test/helpers/browser.js`, `test/browser-helper.test.js` (rounds 3 and 4), `test/page.test.js`, `test/release-workflow.test.js`; also `.github/workflows/ci.yml` (2 lines) and the `TESTING.md` wording
- Unresolved finding IDs: none (TR-001 and TR-002 are resolved)
- Recommended Recipient: `delivery_engineer`
- Notes:
  - A recovered browser start now shows in a CI log as `# browser helper: started on attempt 2 of 2 after: …`. Delivery's DR-003 `ci` run on main is where the runner's silent-Chrome rate can be seen.
  - Not rerun by me: the diff and the r4 evidence are enough.
