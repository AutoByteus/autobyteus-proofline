# API/E2E Test Review Report — autobyteus-50

## Review Meta

- Review Round: 2
- Trigger:
  - The delivery engineer's DR-001 found that the four step-running tests of `test/release-workflow.test.js` skipped now and then while `npm test` exited 0.
  - API/E2E round 2 (API-REV-002, commit `96ba7c5` on `8a6da86`) fixed it: Pass, 95%.
  - Round 1 was API-REV-001 (`e572efd`) and test review CRR-004.
- Requirements Doc Reviewed As Context: `requirements-doc.md` (REQ-002, REQ-011, REQ-012, AC-001, AC-002; DEC-001, DEC-010)
- Investigation Notes Reviewed As Context: not reopened (no new scenario)
- Solution Revision Record Reviewed As Context: not reopened
- Design Spec Reviewed As Context: `design-spec.md` C6 (package file), workflows in the file mapping
- Supplemental Task Artifacts Reviewed As Context: `evidence/API-15-mutations.log`, `evidence/API-15-npm-test.log`, `TESTING.md` (Pipeline layer, Fresh-Start Build, Rules)
- Architecture Review Revision Record Reviewed As Context: N/A for this review
- Implementation Revision Record Reviewed As Context: IR-003 (code under test is `639cc72`; since then only README and ticket documents changed)
- Original Code Review Report: `code-review-report.md` (CRR-003, Pass)
- Code Review Revision Record: `code-review-revision-record.md`
- Current Code Review Revision ID: `CRR-005`
- Coverage Investigation: `api-e2e-coverage-investigation.md`
- Execution Coverage Report: `api-e2e-execution-coverage-report.md`
- API/E2E Revision Record Reviewed As Context: `api-e2e-revision-record.md` (API-REV-001, API-REV-002); delivery DR-001 (the trigger)
- Delivery Revision Record Reviewed As Context: N/A
- API/E2E Result: Pass
- Final Validation Confidence: 95% (DEC-010 residuals carried; the real-model owner check is required before the Task closes)
- Prior unresolved test-review findings rechecked: none were open. But CRR-004 passed a defect it should have caught:
  - The skip decision ran `tar` on the shared `os.tmpdir()`, which fails by chance when another process writes there, and the skip hid that failure.
  - I judged the skip only by its stated reason, not by what it executes. It is recorded below as TR-001, resolved in this round.
- Project testing guideline(s) applied: `TESTING.md` (Setup, Pipeline layer row, Fresh-Start Build, Rules). There is no conflict.
  - The new test is the durable form of the guideline's step 4 (release steps against a recording `gh`).
  - Round 2 adds the Rules bullet "a skip is decided from what the environment is, never from something that can fail by chance". It is accurate and general.
- Supported Product Scenario Basis Confirmed: `Yes`. Maintainer pushes a `v<version>` tag, and `release.yml` verifies, packages and publishes (REQ-002, REQ-012, AC-002). Every push runs `ci.yml` (AC-001).

## Changed Durable Test Scope

| Durable Test Path | Change | Related Scenario / Requirement | Coherent Test Responsibility | Notes |
| --- | --- | --- | --- | --- |
| `test/release-workflow.test.js` | Added in round 1 (6 tests); updated in round 2 (10 tests) | REQ-002, REQ-012, AC-001, AC-002 | The release and CI pipelines' own steps: trigger, job order and permissions; `ci.yml` step order and engine download; the tag check; the package file, its checksum, 0/0 ownership and exact entries; the refusal of a wrong package; the `gh release create` call and `--prerelease`. Round 2: `toolsProblem(run)` decides the skip from `tar --version` (must say GNU tar) and `sha256sum --version`, archiving nothing. Four tests were added: only the two identity calls are made even when every other call would fail; each missing tool is named; with `CI` set, a skip fails; the package step's tar options are checked loudly on a private `mkdtemp` folder | One surface, one file |

- No durable test file changed: `No`

## Proportional Test-Code Checks

| Check | Result | Evidence / Notes |
| --- | --- | --- |
| Scenario grouping and names make intent clear | Pass | Each test name states the rule it holds (for example "any other tag fails with a message and records nothing"). The step names are constants shared with the workflow |
| Assertions prove approved requirements instead of incidental implementation details | Pass | Tests 3–6 run the real `run:` blocks (extracted by `stepRun`) and check outcomes: `VERSION` recorded or not, `sha256sum -c` OK, exact archive entries, owner `0/0`, the refusal message, and the recorded `gh` arguments. Tests 1–2 match the YAML text (key order, indentation), because a workflow's trigger, `needs` and permissions cannot be executed locally. This couples them to layout, but the mutation log shows each assertion catches a real break (M3, M4, M12, M13, M15–M17, M20). Accepted as the right tool for that part |
| Fixtures, setup, helpers, and data builders reuse meaningful repetition | Pass | `checkout()` builds the post-build folder with options (`version`, `extra`, `readme`, `manifest`). `withCheckout` cleans up. `run` sets the job's environment. `stepRun` is the one extractor |
| Test isolation and determinism are appropriate for the exercised boundary | Pass (round 2; round 1 missed TR-001) | Round 2: the skip is now deterministic. `toolsProblem` reads identities only, and the injected runner makes it unit-testable. The remaining `tar` uses archive private `mkdtemp` folders. API-17 A and B, from a fresh clone: the old file skipped 4 tests under a failing archive, and in 6 of 40 churn runs. The fixed file skipped 0 of 40, and the whole suite gave 106/106 with `skipped 0` in all 16 runs (API-17c). The CI guard turns a skip into a failure where the runner has the tools (API-17 D: exit 1 with the reason). Unchanged from round 1: each case runs in its own `mkdtemp` folder, removed in `finally`. `HOME`, `GITHUB_ENV`, `GH_LOG` and a fake `GH_TOKEN` are scratch values. No network: `gh` is a recording script. `bash -e -c` matches the runner's default shell for a step without `shell:` (`bash -e {0}`, no `pipefail`). (Round 1 accepted the old archive probe because one run showed `# skipped 0`. A single run cannot show a skip that happens by chance, which is TR-001.) |
| Large files remain coherent and navigable | Pass | 130 lines, one surface |
| No stale, duplicated, disabled-without-reason, or compatibility-only tests remain | Pass | The skip has a stated reason, and since round 2 a deterministic one. The "options" test overlaps the package-step test (both would fail on a tar that rejects the options), but it gives the clearer message, so that is acceptable. It does not overlap `test/check-secrets.test.js` or `manifest.test.js` |
| Added, updated, and removed coverage agrees with the coverage investigation and execution evidence | Pass | The TESTING.md Setup bullet and Pipeline row state the exact skip condition and the CI behavior. API-15 round 2: baseline 10/10 with `skipped 0`, and 28 of 28 mutations caught (M24–M28 cover the tools check and the CI guard). `npm test` under `env -i` gives 106/106 with `skipped 0` |
| Test callers and fixtures exercise an independently established supported scenario | Pass | The scenario comes from REQ-002/AC-002 and the workflow files themselves. The fake package mirrors C6 (`applications/proofline/application.json` + `README.md`). The real package and the real GitHub run are proven separately (API-01 real `ci` run green; API-02 release steps on the real build) |
| Each test enters through its scenario's real trigger and follows the real actor's or event's steps | Pass | The steps are taken verbatim from `release.yml`, with the inputs the runner gives them (`GITHUB_REF_NAME`, `GITHUB_ENV`, `VERSION` from the previous step). A real tag push and `gh` against GitHub are out of a unit test's reach, and they are recorded as user-only checks in the execution report |

## Findings

| Finding ID | Test Path / Scenario | Evidence | Required Action | Classification / Owner |
| --- | --- | --- | --- | --- |
| TR-001 | `test/release-workflow.test.js` skip decision (round 1) | The probe `tar … -cf /dev/null -C os.tmpdir() --no-recursion .` exits 1 ("file changed as we read it") when the shared temp folder changes, and any non-zero exit skipped the four step-running tests while `npm test` exited 0 (delivery DR-001; API-17 A/B: 6 of 40 runs) | Decide the skip from tool identity, and fail on a skip under CI | `Local Fix` / `api_e2e_engineer`. **Resolved** in `96ba7c5` (API-REV-002). Found by delivery, not by CRR-004 |

No open findings.

## Follow-ups

- Follow-ups this review added: None. FU-006 (chat missing-key wording; setup note not refreshing on an open page) was added by API/E2E. It matches my round-1 candidate C-05, which I rejected as not a requirement breach. It is fine as a follow-up.

## Latest Authoritative Result

- Result: `Pass`
- Changed durable test paths reviewed: `test/release-workflow.test.js` (rounds 1 and 2); `TESTING.md` wording (round 2, documentation)
- Unresolved finding IDs: none (TR-001 resolved)
- Recommended Recipient: `delivery_engineer`
- Notes:
  - Not rerun: the diff and API-15/API-17/API-17c are enough to judge it.
  - Delivery carries DEC-010: the real-model owner check is required before the Task closes, and AC-008/AC-015 wait on RSK-001 (autobyteus-39).
  - The user-only checks remain: the release workflow on a real tag, and AC-010.
  - Off CI, a machine without GNU tar or sha256sum (macOS) skips the step-running tests with the reason shown. On CI that skip fails.
