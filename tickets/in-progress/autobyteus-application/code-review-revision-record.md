# Code Review Revision Record — autobyteus-50

## Revision Index

| Revision ID | Canonical Review Report | Entry Point / Trigger | Prior Result | Current Result | Affected Finding IDs |
| --- | --- | --- | --- | --- | --- |
| CRR-001 | `code-review-report.md` | Implementation Review, round 1 (IR-001, `5ccf526`) | N/A | Fail — Local Fix | CR-001 |
| CRR-002 | `code-review-report.md` | Implementation Review, round 2, Targeted Delta Review (IR-002, `f881aed`) | Fail — Local Fix | Fail — Local Fix | CR-001 (resolved), CR-002 (new) |
| CRR-003 | `code-review-report.md` | Implementation Review, round 3, Targeted Delta Review (IR-003, `639cc72`, `6dae555`) | Fail — Local Fix | Pass | CR-002 (resolved) |
| CRR-004 | `api-e2e-test-review-report.md` | API/E2E test-code review, round 1 (API-REV-001, `e572efd`) | N/A (first test review) | Pass | None |
| CRR-005 | `api-e2e-test-review-report.md` | API/E2E test-code review, round 2 (API-REV-002, `96ba7c5`; trigger delivery DR-001) | Pass | Pass | TR-001 (found by delivery, resolved) |
| CRR-006 | `api-e2e-test-review-report.md` | API/E2E test-code review, round 3 (API-REV-003, `a7e9df2`; trigger delivery DR-002) | Pass | Fail — Local Fix | TR-002 (new) |
| CRR-007 | `api-e2e-test-review-report.md` | API/E2E test-code review, round 4 (API-REV-004, `c84d4fa`) | Fail — Local Fix | Pass | TR-002 (resolved) |

## Revision Entries

### CRR-001 — full review of IR-001: one Local Fix (configured model named wrongly)

- Canonical review report updated: `tickets/in-progress/autobyteus-application/code-review-report.md`
- Review entry point and round: Implementation Review, round 1
- Review scope: `Full Review`
- Triggering role, report path, and finding or scenario IDs: implementation engineer, `implementation-handoff.md` (IR-001)
- Relevant solution revision IDs: SR-004
- Relevant architecture-review revision IDs: ARCH-REV-001, ARCH-REV-002
- Relevant implementation revision IDs: IR-001
- Relevant API/E2E revision IDs: N/A
- Relevant delivery revision IDs: N/A
- Prior authoritative result: N/A
- Current authoritative result: Fail — `Local Fix`
- What changed in the review result and why:
  - Initial baseline. AR-001..AR-007 were verified in code.
  - The workflows' download asset and the repository visibility were checked. The key-scan pattern was checked against the real Nebius key shape (by count only).
  - One finding: CR-001, the run status and the page's model statements name Nemotron whatever model is configured. FU-004 moved into this ticket.
- Supported product scenario / material-premise basis changes: SCN-002-M (owner sets C1 `model`) is used as a Supported Normal Scenario from DEC-002/REQ-003. MP-001 and MP-002 are confirmed.

#### Prior Finding Resolution

None.

- New or remaining finding IDs: CR-001
- Material score or classification changes: category 8 at 8.8; all others ≥ 9.4
- Recommended recipient: `/implementation_engineer`
- Remaining risks or uncertainty: workflows not yet run on GitHub; no real-key run; Chromium only.

### CRR-002 — CR-001 resolved; CR-002: the model-naming rule has two owners

- Canonical review report updated: `tickets/in-progress/autobyteus-application/code-review-report.md`
- Review entry point and round: Implementation Review, round 2
- Review scope: `Targeted Delta Review`. All 11 files in `f881aed` belong to CR-001; there is no spine, contract or workflow change.
- Triggering role, report path, and finding or scenario IDs: implementation engineer, `implementation-handoff.md` (IR-002), CR-001
- Relevant solution revision IDs: SR-004
- Relevant architecture-review revision IDs: ARCH-REV-002
- Relevant implementation revision IDs: IR-002
- Relevant API/E2E revision IDs: N/A
- Relevant delivery revision IDs: N/A
- Prior authoritative result: Fail — Local Fix (CR-001)
- Current authoritative result: Fail — Local Fix (CR-002)
- What changed in the review result and why:
  - CR-001 is verified resolved.
  - The fix added `modelName` and the default id twice, in `settings.js` and `src/page/model-name.js`, kept equal only by a test.
  - It also made `agent.js` import `settings.js`, against the DESIGN.md one-way rule.
  - The implementer's reason (the page cannot import the backend) does not cover a pure shared module, because both sides are esbuild bundles.
- Supported product scenario / material-premise basis changes: none. C-10 and C-11 were added to the candidate gate.

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| CR-001 | Open (Local Fix) | Resolved | IR-002, `f881aed` | Diff of `progress.js` l.44, `agent.js` l.118, `index.html` `[data-model-line]`, `main.js` `showStatus`. Route test with another model plus the exact default text. Page subtest `othermodel`. Screenshots `IMP-05-scripted-run-othermodel.png` and `IMP-05-scripted-home-othermodel.png` opened. The implementer's revert check made both tests fail. |

- New or remaining finding IDs: CR-002 (Low)
- Material score or classification changes: category 8 rose from 8.8 to 9.5; categories 2 and 5 fell to 9.1 (CR-002); the average is 9.4.
- Recommended recipient: `/implementation_engineer`
- Remaining risks or uncertainty: workflows not yet run on GitHub; no real-key run; a real node with a non-default model not exercised (scripted client and backend tests cover it).

### CRR-003 — CR-002 resolved; Pass

- Canonical review report updated: `tickets/in-progress/autobyteus-application/code-review-report.md`
- Review entry point and round: Implementation Review, round 3
- Review scope: `Targeted Delta Review`. All 13 files in `639cc72` belong to CR-002; `6dae555` changes only the README `dev` sentence.
- Triggering role, report path, and finding or scenario IDs: implementation engineer, `implementation-handoff.md` (IR-003), CR-002
- Relevant solution revision IDs: SR-004
- Relevant architecture-review revision IDs: ARCH-REV-002
- Relevant implementation revision IDs: IR-003
- Relevant API/E2E revision IDs: N/A
- Relevant delivery revision IDs: N/A
- Prior authoritative result: Fail — Local Fix (CR-002)
- Current authoritative result: Pass
- What changed in the review result and why:
  - CR-002 is verified resolved: one pure owner, `src/shared/model-name.js`, and no domain → `settings.js` import.
  - FU-005 (the devkit `dev` watch misses `src/page` and `src/shared`) is accepted as a devkit follow-up (C-13). The README workaround is accurate, because any watched change rebuilds both bundles.
- Supported product scenario / material-premise basis changes: none. C-12 and C-13 were added.

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| CR-002 | Open (Local Fix) | Resolved | IR-003, `639cc72` | `grep` of imports: `settings.js` is imported only by `dossier-route.js` and `commands.js`; the shared module by `settings`, `commands`, `agent`, `main`, `progress`. `src/page/model-name.js` is deleted. The test is cut to the naming cases. The isolation test scans `src/shared`. IMP-01 96/96 and IMP-02 "Package is valid" at `639cc72`. |

- New or remaining finding IDs: none
- Material score or classification changes: categories 2 and 5 rose from 9.1 to 9.5; average 9.5; Pass
- Recommended recipient: `/api_e2e_engineer`, then an informational note to `/implementation_engineer`
- Remaining risks or uncertainty: workflows not run on GitHub; no real-key run; non-default model not seen on a real node; Chromium only; FU-005.

### CRR-004 — test-code review of API/E2E round 1: Pass

- Canonical review report updated: `tickets/in-progress/autobyteus-application/api-e2e-test-review-report.md`
- Review entry point and round: Successful API/E2E test-code review, round 1
- Review scope: `N/A` (test review)
- Triggering role, report path, and finding or scenario IDs: API/E2E engineer, `api-e2e-execution-coverage-report.md` (API-REV-001); the durable test `test/release-workflow.test.js`
- Relevant solution revision IDs: N/A
- Relevant architecture-review revision IDs: N/A
- Relevant implementation revision IDs: IR-003
- Relevant API/E2E revision IDs: API-REV-001
- Relevant delivery revision IDs: N/A
- Prior authoritative result: CRR-003 Pass (implementation review)
- Current authoritative result: Pass (test review)
- What changed in the review result and why:
  - One added test file, six tests. Four run the real `release.yml` steps on a fake package with a recording `gh`; two check the workflow structure as text.
  - All 23 workflow mutations were caught, and `npm test` is 102/102.
  - There are no findings.
- Supported product scenario / material-premise basis changes: none

#### Prior Finding Resolution

None.

- New or remaining finding IDs: none
- Material score or classification changes: N/A
- Recommended recipient: `/delivery_engineer`
- Remaining risks or uncertainty:
  - DEC-010 residuals: the real-model owner check is required before close, and AC-008/AC-015 wait on RSK-001.
  - User-only checks: the release on a real tag, and AC-010.

### CRR-005 — test-code review of API/E2E round 2: the skip is deterministic; Pass

- Canonical review report updated: `tickets/in-progress/autobyteus-application/api-e2e-test-review-report.md`
- Review entry point and round: Successful API/E2E test-code review, round 2
- Review scope: `N/A` (test review)
- Triggering role, report path, and finding or scenario IDs: API/E2E engineer, `api-e2e-revision-record.md` API-REV-002, after delivery DR-001
- Relevant solution revision IDs: N/A
- Relevant architecture-review revision IDs: N/A
- Relevant implementation revision IDs: IR-003 (unchanged product code)
- Relevant API/E2E revision IDs: API-REV-002
- Relevant delivery revision IDs: DR-001
- Prior authoritative result: CRR-004 Pass
- Current authoritative result: Pass
- What changed in the review result and why:
  - CRR-004 passed a skip probe that archived the shared temp folder. That archive fails by chance, so the four step-running tests skipped intermittently with a green exit. I recorded the defect as TR-001.
  - Round 2 decides the skip from `tar --version` / `sha256sum --version` only, through an injected runner with unit tests.
  - A skip fails the run under `CI`.
  - A private `mkdtemp` folder carries the loud options check.
  - Evidence: API-17 (6 of 40 skips before, 0 of 40 after; CI guard exit 1), API-17c (16 whole-suite runs, 106/106 with `skipped 0`), and API-15 (28 of 28 mutations).
  - The TESTING.md wording is accurate.
- Supported product scenario / material-premise basis changes: none

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| TR-001 | Not raised (missed by CRR-004; found by DR-001) | Resolved | API-REV-002, `96ba7c5` | Diff of `toolsProblem`; API-17 A/B/D/E; API-17c; API-15 M24–M28 |

- New or remaining finding IDs: none
- Material score or classification changes: N/A
- Recommended recipient: `/delivery_engineer`
- Remaining risks or uncertainty:
  - Unchanged DEC-010 residuals and the user-only checks.
  - Reviewer lesson: judge a test's skip by what it executes, not by its stated reason.

### CRR-006 — test-code review of API/E2E round 3: the browser hang is fixed; Local Fix TR-002 (a recovered retry is silent)

- Canonical review report updated: `tickets/in-progress/autobyteus-application/api-e2e-test-review-report.md`
- Review entry point and round: Successful API/E2E test-code review, round 3
- Review scope: `N/A` (test review)
- Triggering role, report path, and finding or scenario IDs: API/E2E engineer, API-REV-003, after delivery DR-002 (`ci` run 47191938938 hung in the page test)
- Relevant solution revision IDs: N/A
- Relevant architecture-review revision IDs: N/A
- Relevant implementation revision IDs: IR-003 (unchanged product code)
- Relevant API/E2E revision IDs: API-REV-003
- Relevant delivery revision IDs: DR-002
- Prior authoritative result: CRR-005 Pass
- Current authoritative result: Fail — `Local Fix` (TR-002, Low, `api_e2e_engineer`)
- What changed in the review result and why:
  - Round 3 is reviewed: the helper's process-group kill, bounded waits, one retry, the exit hook and the descriptive Error; 10 stand-in and real-browser tests; the server cleanup moved before the launch; the ci.yml job and step limits, pinned by a test.
  - The evidence is strong: API-18 shows the hang on the old code and the fix; API-18c gives 16 × 117/117; API-19 caught 13 of 13 mutations and API-15 32 of 32.
  - TR-002: a recovered retry is reported nowhere. DR-003's `ci` run is meant to show how often the runner's browser stays silent, and it cannot do that.
  - The two `ci.yml` lines are accepted in the API/E2E route.
  - My own miss: the browser helper's failure paths (no kill, no bound) were never reviewed. CRR-001 read the helper as a fixture only.
- Supported product scenario / material-premise basis changes: none

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| TR-001 | Resolved | Resolved | API-REV-002 | Unchanged (`toolsProblem`) |

- New or remaining finding IDs: TR-002
- Material score or classification changes: N/A
- Recommended recipient: `/api_e2e_engineer`
- Remaining risks or uncertainty: the cause of the runner's silent Chrome is unknown; DR-003 is the observation (after TR-002 makes recoveries visible).

### CRR-007 — test-code review of API/E2E round 4: TR-002 resolved; Pass

- Canonical review report updated: `tickets/in-progress/autobyteus-application/api-e2e-test-review-report.md`
- Review entry point and round: Successful API/E2E test-code review, round 4 (focused recheck)
- Review scope: `N/A` (test review)
- Triggering role, report path, and finding or scenario IDs: API/E2E engineer, API-REV-004, TR-002
- Relevant solution revision IDs: N/A
- Relevant architecture-review revision IDs: N/A
- Relevant implementation revision IDs: IR-003 (unchanged product code)
- Relevant API/E2E revision IDs: API-REV-004
- Relevant delivery revision IDs: N/A
- Prior authoritative result: CRR-006 Fail — Local Fix (TR-002)
- Current authoritative result: Pass
- What changed in the review result and why:
  - A recovered retry now writes one stderr line and returns the reasons as `retriedAfter`.
  - Two tests pin it, and the H14 and H15 mutations are caught.
  - `npm test` gives 118/118 and the line shows in the TAP output.
- Supported product scenario / material-premise basis changes: none

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| TR-002 | Open (Local Fix) | Resolved | API-REV-004, `c84d4fa` | Diff of `launchBrowser` (`started`, the stderr line on `reasons.length`, `retriedAfter`); two tests; API-19 r4 (15 of 15); API-15 r4 (118/118 with the `# browser helper:` line); API-18c r4 (6 × 118/118) |

- New or remaining finding IDs: none
- Material score or classification changes: N/A
- Recommended recipient: `/delivery_engineer`
- Remaining risks or uncertainty:
  - The DEC-010 owner check is required before close.
  - AC-008 and AC-015 wait on RSK-001.
  - AC-001, AC-002 and AC-010 are checked on GitHub after the tag.
  - The runner's silent Chrome is not yet explained, but it is now visible in the log.
