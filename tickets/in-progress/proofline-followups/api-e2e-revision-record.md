# API/E2E Revision Record — Proofline 0.2.1 follow-ups (autobyteus-59)

One canonical file across rounds. The coverage investigation and the execution coverage report remain authoritative; this records the baseline and the delta of each completed result.

## Revision Index

| Revision ID | Triggering Role / Report / Round | Related Upstream Revision IDs | Prior Result / Confidence | Current Result / Confidence |
| --- | --- | --- | --- | --- |
| API-REV-001 | `/implementation_engineer`, `implementation-handoff.md`, Round 1 (direct low-risk route) | SR-003 (design), IR-001 (implementation) | N/A | `Pass` / 94.7% (post-repository 86.6%) |

## Revision Entries

### API-REV-001 — Baseline: Proofline 0.2.1 follow-ups validated on repository, release-step, node and standalone surfaces

- Triggering role, report path, and round: `/implementation_engineer` "Implementation Complete" (code `19077b6`, docs and evidence `091f8bc`); `api-e2e-execution-coverage-report.md`; Round 1
- Triggering finding or case IDs: none (first validation of the package)
- Related architecture-design, architecture-review, implementation, code-review, or delivery revision IDs: design SR-003 (`solution-revision-record.md`); implementation IR-001 (`implementation-revision-record.md`); no architecture review, no code review (direct route); no delivery revision yet
- Why this baseline or coverage/execution revision was recorded: first complete validation result of the package
- Coverage decisions or durable test paths changed: `test/page.test.js` (`followCitations`: the scroll and focus of a citation, the citation-to-claim index with a two-claim answer; the inside-a-node subtest: the label returns to "Copy link") and `test/page/harness-entry.js` (`answer()` takes `window.__claims`), commit `0d38a4d`. Reason: the mutation check (API-05) found B6, B11 and B24 uncaught; API-05b shows them caught. No test removed.
- Cases added, changed, removed, or rechecked: run API-01, API-01b, API-02a, API-02b, API-03, API-04, API-05, API-05b, API-05h, API-06, API-07, API-08; reused API-10 (IMP-04), API-11 (IMP-05), API-12 (IMP-07); API-09 not run. API-02 split in two and N-13..N-16 reworked during the round (investigation, "Round 1 plan updates" 1 and 6).
- Commands, environment, fixture, or broader-validation delta: fresh clones and the workflows' own `run:` blocks (`env -i`, recording `gh`); a slow-runner proxy (`taskset -c 2,3`, four busy loops, folder churn); the node journey on the beta.10 desktop app with an owned data root, UID 20391 and its own Xvnc display, a loopback stand-in for the model service, the real X clipboard read with `xclip`, a vault test seam on the scratch node's own database; the standalone host of the devkit on the same engine in headless Chromium. Broader validation: `Required`, executed.

#### Prior Failure Resolution

None (no prior API/E2E round). Failures found in this round: API-02b (pre-existing, FU-003, not resolved here by design); N-15 of the node run 3 (a wrong expectation of mine about the platform's vault, resolved by reworking N-15 and adding N-16; not a product defect).

- Canonical artifacts and sections updated: `api-e2e-coverage-investigation.md` (Round 1 plan updates 1-8), `api-e2e-execution-coverage-report.md` (all sections), `api-e2e-test-progress.md` (rows), `follow-ups.md` (FU-003, FU-004, FU-005), `evidence/` (API-01..API-08 files), `probes/` (api-59-*)
- Prior result and confidence (`N/A` for `API-REV-001`): N/A
- Current result and confidence: `Pass`; overall final confidence 94.7%, no category below 90% (lowest: environment fidelity 92%); the 95% default target is not met by 0.3 points, and the remainder belongs to delivery's CI run list and to the user's real-model run
- New or remaining failure IDs: FU-003 (pre-existing flake; marked urgent by the rule for a test that also fails on the base commit, sent to the Solution Designer); observations FU-004 and FU-005 (not urgent)
- Recommended owner: delivery for the release, the listing PR, the update from 0.2.0 (AC-008), the CI run list (AC-006's CI half) and FU-007 (AC-010); the user (Ryan) for AC-009
- Remaining risks, blocked evidence, or untested scope: the x64 engine step of `ci.yml` (run on arm64 here), the runner's D-Bus start margin, the real model's output, the catalog update, copying on macOS/Windows nodes, API-09 (not run)
