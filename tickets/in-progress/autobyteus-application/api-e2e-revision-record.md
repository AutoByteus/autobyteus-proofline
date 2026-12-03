# API/E2E Revision Record — autobyteus-50 (Proofline as an AutoByteus application)

One canonical file across rounds. The latest coverage investigation (`api-e2e-coverage-investigation.md`) and execution coverage report (`api-e2e-execution-coverage-report.md`) remain authoritative; this record holds the baseline and the delta of each round.

## Revision Index

| Revision ID | Triggering Role / Report / Round | Related Upstream Revision IDs | Prior Result / Confidence | Current Result / Confidence |
| --- | --- | --- | --- | --- |
| API-REV-001 | `/code_reviewer` CRR-003 `Pass` (Large / High, reviewed route) with the Solution Designer's evidence decision DEC-010; round 1 | SR-004, ARCH-REV-002 (round 2 Pass), IR-001..IR-003, CRR-001..CRR-003, DEC-010 | N/A | `Pass` / 95% (the stand-in, DEC-010 accepted parts and the user-only parts are listed in the report) |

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
