# API/E2E Revision Record — autobyteus-50 (Proofline as an AutoByteus application)

One canonical file across rounds. The latest coverage investigation (`api-e2e-coverage-investigation.md`) and execution coverage report (`api-e2e-execution-coverage-report.md`) remain authoritative; this record holds the baseline and the delta of each round.

## Revision Index

| Revision ID | Triggering Role / Report / Round | Related Upstream Revision IDs | Prior Result / Confidence | Current Result / Confidence |
| --- | --- | --- | --- | --- |
| API-REV-001 | `/code_reviewer` CRR-003 `Pass` (Large / High, reviewed route) with the Solution Designer's evidence decision DEC-010; round 1 | SR-004, ARCH-REV-002 (round 2 Pass), IR-001..IR-003, CRR-001..CRR-003, DEC-010 | N/A | `Pass` / 95% (the stand-in, DEC-010 accepted parts and the user-only parts are listed in the report) |
| API-REV-002 | `/delivery_engineer` DR-001 (`release-deployment-report.md`): an API/E2E-owned `Local Fix`, classification `Ours` | DR-001 (the intermittent skip of `test/release-workflow.test.js`, `evidence/DEL-02-pipeline-test-intermittent-skip.log`); CRR-004 (the test review that passed the file); API-REV-001 | `Pass` / 95% (API-REV-001) | `Pass` / 95% (the intermittent skip closed; DEC-010 accepted parts and the user-only parts unchanged) |

## Revision Entries

### API-REV-001 — Baseline: Proofline as an installable AutoByteus application, validated on a real node, the standalone host and the pipeline

- Triggering role, report path, and round: `/code_reviewer`, `code-review-report.md` (CRR-003 `Pass`), round 1; evidence decision DEC-010 from `/solution_designer` (recorded at `39e6e52`).
- Triggering finding or case IDs: none (a first validation round); the whole acceptance-criteria set AC-001..AC-015.
- Related architecture-design, architecture-review, implementation, code-review, or delivery revision IDs: SR-004; ARCH-REV-001 (Fail) and ARCH-REV-002 (Pass); IR-001, IR-002 (CR-001), IR-003 (CR-002); CRR-001..CRR-003; no delivery revision.
- Why this baseline was recorded: the first API/E2E result for this ticket. The code under test is `639cc72`; the validated commit is `39e6e52` (README and ticket documents only changed since).
- Coverage decisions or durable test paths changed: added `test/release-workflow.test.js` (6 tests; the release pipeline's real steps; 23 of 23 mutations of the workflow files caught; `npm test` is now 102 tests); updated `TESTING.md` (Pipeline, Standalone host and Node layers, Fresh-Start Build, Node Validation, After A Merge And Whole Suites, rules). Existing tests were reused (IMP-01, IMP-03, IMP-04, IMP-05, IMP-07, IMP-08): the code they exercise is unchanged since `639cc72`.
- Cases added, changed, removed, or rechecked: API-01..API-16 (new this round; API-04 is `Reused`). The plan's `API-11a` became `API-16`. The node journey (API-05..API-11) took six runs; runs 1 to 5 failed only on probe waits that read the page before its own asynchronous steps finished (the evaluation view's data, the status command, the examples index, the chat's refusal, the worker's embedding cache) and on two wrong assertions (the iframe's security origin; the key save's route), none a product failure; the evidence is run 6.
- Commands, environment, fixture, or broader-validation delta: broader validation was required and executed: a real AutoByteus desktop node (built from the workspace main `4a8c53c0f4`, because no release carries autobyteus-46) started by the isolated launcher in its own display; a loopback Token Factory stand-in reached through a preload set in the node's `NODE_OPTIONS` server setting (DEC-010); the standalone host following the README literally; fresh-clone runs of the CI and release job steps; key scans with controls and `gitleaks`; the real GitHub `ci` run read with `gh`.

#### Prior Failure Resolution

None.

- Canonical artifacts and sections updated: `api-e2e-coverage-investigation.md` (meta, "Plan Changes During Execution"); `api-e2e-execution-coverage-report.md` (all sections); `api-e2e-test-progress.md`; `follow-ups.md` (FU-006); `TESTING.md`; `evidence/` and `probes/`.
- Prior result and confidence: N/A
- Current result and confidence: `Pass`, 95% (every final category 95%; the lowest category is the overall)
- New or remaining failure IDs: none.
- Recommended owner: n/a (`Pass`); the next recipient is `/code_reviewer` for the proportional review of the new test code.
- Remaining risks, blocked evidence, or untested scope: accepted under DEC-010: AC-004, AC-005, AC-014 (live paths), AC-007 (the real key), AC-008 (a keyed standalone run), AC-015 (the suite against a configured instance); only the user can check: AC-001 / AC-002 on GitHub (the `release` workflow on a tag, the release page) and AC-010. The real-model owner check (path (a)) is required before the Task closes: once an AutoByteus beta carries autobyteus-46, Ryan installs the released `proofline-0.2.0.tar.gz`, enters his key himself, runs KRAS / pancreatic cancer, asks one question and does one full-text read, and delivery records it. AC-008 and AC-015 stay open on a devkit release with the `config` command (RSK-001).

### API-REV-002 — Local Fix: the pipeline test no longer skips by chance

- Triggering role, report path, and round: `/delivery_engineer`, `release-deployment-report.md` (DR-001) and `evidence/DEL-02-pipeline-test-intermittent-skip.log`, round 2. Classification `Ours` (my durable test); the base was not merged.
- Triggering finding or case IDs: DR-001, the four step-running tests of `test/release-workflow.test.js` (tests 83 to 86 of the whole suite) skipped now and then while `npm test` exited 0.
- Related architecture-design, architecture-review, implementation, code-review, or delivery revision IDs: DR-001; CRR-004 (passed the file without seeing the race); API-REV-001; no design or implementation revision.
- Why this revision was recorded: delivery found, on the release-candidate check, that the probe ran `tar --sort=name --owner=0 --group=0 --numeric-owner -cf /dev/null -C <os.tmpdir()> --no-recursion .` on the shared temporary folder. GNU tar exits 1 with `tar: .: file changed as we read it` when that folder changes while it reads, and any non-zero exit skipped four tests. My round-1 checks (a quiet folder: `# skipped 0`) could not show it.
- Coverage decisions or durable test paths changed: `test/release-workflow.test.js` updated (10 tests, was 6): the skip decision now reads each tool's identity (`tar --version` is GNU tar; `sha256sum --version` runs) and archives nothing, so no action that can fail by chance decides a skip; where GNU tar and `sha256sum` are present, a tar that rejects the package step's options fails a test; on CI (`CI` set) a skip fails a test; the decision is a function with an injected runner and is unit-tested. The package step's own tar uses archive private `mkdtemp` folders and need no change. `TESTING.md` updated: the exact skip condition in Setup and in the Pipeline row, the history of the race, and a rule that a skip is decided from what the environment is, never from something that can fail by chance.
- Cases added, changed, removed, or rechecked: `API-17` added (A the defect reproduced deterministically from a fresh clone of `8a6da86`, B under real churn 6 of 40 runs skipped by the old file against 0 of 40 by the fixed file, C 16 whole-suite runs, quiet and churned, D the CI guard, E a tar that is not GNU); `API-15` rerun on the fixed file (28 of 28 mutations caught, `# tests 10`, `# skipped 0`; 106 of 106 in the whole suite); all other round-1 cases `Reused` (only the test file, `TESTING.md`, probes and ticket documents changed since `39e6e52`: no product or workflow file did).
- Commands, environment, fixture, or broader-validation delta: new probes `probes/api-17-skip-churn.sh` and `probes/api-17c-suite-runs.sh`; `probes/api-15-mutations.py` extended with M24..M28 (the tools check and the CI guard) and a judgment by comparison with the unchanged file for the mutation that only shows with `CI=true` and no `sha256sum`. No broader validation was added: the changed code is test code, and the node and standalone journeys exercise nothing in it.

#### Prior Failure Resolution

| Prior Failure / Finding ID | Prior Round / Revision | Current Status (`Resolved`/`Still Failing`/`Not Rechecked`) | Evidence |
| --- | --- | --- | --- |
| DR-001: the pipeline test skipped its step-running tests intermittently, `npm test` exiting 0 | delivery DR-001 (after API-REV-001) | `Resolved` | `API-17-skip-churn.log` (A: old file `skipped 4`, fixed file `skipped 0`; B: old file 6 of 40 runs skipped, fixed file 0 of 40), `API-17c-suite-runs.log` (16 of 16 whole-suite runs `skipped 0`), `API-15-mutations.log` (28 of 28 caught, baseline `skipped 0`), `API-15-npm-test-r2.log` (`# tests 106`, `# skipped 0`) |

- Canonical artifacts and sections updated: `api-e2e-coverage-investigation.md` ("Round 2"); `api-e2e-execution-coverage-report.md` (Round, ENV-5, Cases API-15 and API-17, AC-002 proof, the durable-coverage category, Durable Coverage, Cleanup, Latest Authoritative Result); `api-e2e-test-progress.md` (rows added); `TESTING.md`; `evidence/` and `probes/`.
- Prior result and confidence: `Pass`, 95% (API-REV-001)
- Current result and confidence: `Pass`, 95% (every final category 95%; the durable-coverage category now rests on a skip decision that cannot be turned off by a busy folder)
- New or remaining failure IDs: none.
- Recommended owner: n/a (`Pass`); the next recipient is `/code_reviewer` for the proportional review of the changed test code, after which the ticket returns to `/delivery_engineer` for DR-002.
- Remaining risks, blocked evidence, or untested scope: unchanged from API-REV-001: accepted under DEC-010: AC-004, AC-005, AC-014 (live paths), AC-007 (the real key), AC-008 (a keyed standalone run), AC-015 (the suite against a configured instance; both wait for the devkit `config` command, RSK-001); only the user can check: AC-001 / AC-002 on GitHub (the `release` run on the tag and the release page), AC-010 (the listing entry), and the owner's real-model check of the released `proofline-0.2.0.tar.gz` (path (a), DEC-010). By design, not a gap: off CI, a machine without GNU tar or `sha256sum` (macOS with bsdtar) still skips the step-running tests with the reason shown (the condition documented in `TESTING.md`); on CI that skip is a failure.
