# API/E2E Revision Record — autobyteus-77 (sdk-links)

The latest coverage investigation and execution coverage report are authoritative. This file records each completed validation result.

## Revision Index

| Revision ID | Triggering Role / Report / Round | Related Upstream Revision IDs | Prior Result / Confidence | Current Result / Confidence |
| --- | --- | --- | --- | --- |
| API-REV-001 | `/implementation_engineer`, `implementation-handoff.md`, round 1 (direct route) | SR-003, SR-004 (DEC-011), IR-001 | N/A | `Fail` (one case of Lead Radar's real-node suite, not caused by this change, awaiting failure-origin review) / 91% |
| API-REV-002 | `/solution_designer`: DEC-012 (SR-005, `23bc226`), round 1 | SR-005 | `Fail` / 91% | `Pass` / 91% |

## Revision Entries

### API-REV-001 — Link box proven on web and desktop; one pre-existing red case in Lead Radar's real-node suite

- Triggering role, report path, and round: `/implementation_engineer`; `implementation-handoff.md` (IR-001); round 1
- Triggering finding or case IDs: first validation of Proofline 0.2.2 (`786a8fc`) and Lead Radar 1.0.1 (`246f0ca`)
- Related architecture-design, architecture-review, implementation, code-review, or delivery revision IDs: SR-003, SR-004 (`88af52c`, DEC-011: only the latest AutoByteus is tested), IR-001
- Why this baseline or coverage/execution revision was recorded: baseline
- Coverage decisions or durable test paths changed: no test file; Proofline `TESTING.md` gained the "link journey (0.2.2 and later)" bullet; the journey probes are ticket-owned in `probes/`
- Cases added, changed, removed, or rechecked: API-01…API-12 and the reused R-IMP-01 (see the execution report); API-07b not run
- Commands, environment, fixture, or broader-validation delta: web surface (`api-77-links-web.ts`) and desktop surface (`api-77-desktop.ts`) added to the plan's probes; full-text lookups stood in (`api-77-pmc-preload.mjs`)

#### Prior Failure Resolution

None.

- Canonical artifacts and sections updated: coverage investigation, execution coverage report, test progress log, follow-ups (FU-005; evidence added to FU-002), Proofline `TESTING.md`
- Prior result and confidence (`N/A` for `API-REV-001`): N/A
- Current result and confidence: `Fail` / 91% final confidence
- New or remaining failure IDs: API-07 (case API-17 of Lead Radar's real-node suite); FU-005
- Recommended owner: `/code_reviewer` (failure-origin review); then, if pre-existing and unrelated, delivery without a rerun; FU-005 with the Solution Designer (sent 2026-12-07, urgent)
- Remaining risks, blocked evidence, or untested scope: AC-010 (beta.13) not run by the founder's instruction (DEC-011); the founder's own default browser not reached (DEC-009); the box's other refusals are AutoByteus's own suite's (autobyteus-749); AC-008, AC-009 are delivery's

### API-REV-002 — The founder keeps the ticket to the links; API-17 is out of scope (DEC-012)

- Triggering role, report path, and round: `/solution_designer`, message of 2026-12-07 (SR-005, `requirements-doc.md` AC-006 and DEC-012, commit `23bc226`), round 1
- Triggering finding or case IDs: API-07 (API-17), FU-005
- Related architecture-design, architecture-review, implementation, code-review, or delivery revision IDs: SR-005
- Why this baseline or coverage/execution revision was recorded: AC-006 now says API-17 may fail as it does on 1.0.0, so the result of API-REV-001 changes without a rerun; no failure-origin review is needed
- Coverage decisions or durable test paths changed: none
- Cases added, changed, removed, or rechecked: none rerun; API-07 re-judged against the revised AC-006
- Commands, environment, fixture, or broader-validation delta: no case rerun; before the commit the three secret scans ran again over all 70 committed files and the ticket folder: clean (`evidence/API-12-secret-scans.log`, section 6)

#### Prior Failure Resolution

| Prior Case / Failure Reference | Previous Classification | Current Resolution | Case IDs Now Proving It |
| --- | --- | --- | --- |
| API-07 (API-17) | pre-existing, outside the ticket (preliminary) | out of scope by the founder's decision (DEC-012); stays urgent follow-up FU-005; still red | — |

- Canonical artifacts and sections updated: execution report (summary, Round, API-07, Acceptance-Criteria Proof, scorecard, result)
- Prior result and confidence (`N/A` for `API-REV-001`): `Fail` / 91%
- Current result and confidence: `Pass` / 91%
- New or remaining failure IDs: none in scope; FU-005 open
- Recommended owner: `/delivery_engineer`
- Remaining risks, blocked evidence, or untested scope: as in API-REV-001

Keep prior entries. Add a new entry for later rework instead of rewriting history, except to correct a factual error.
