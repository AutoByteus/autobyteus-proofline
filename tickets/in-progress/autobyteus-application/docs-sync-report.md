# Docs Sync Report — autobyteus-application (autobyteus-50)

Written in delivery round `DR-002`, against the integrated and checked state `9299a70` (code under test `639cc72` for the product and the workflows; the pipeline test and `TESTING.md` changed in API/E2E round 2).

## Scope

- Ticket: `autobyteus-application` (autobyteus-50): Proofline as an installable AutoByteus application that also runs standalone
- Trigger: the code reviewer's `CRR-005` (Pass) after API/E2E round 2 (`API-REV-002`), the fix for delivery's `DR-001` finding
- Bootstrap base reference: `origin/main` `22e161bd24`
- Integrated base reference used for docs sync: `origin/main` `22e161bd24` (unchanged; the ticket branch is 22 commits ahead and 0 behind, so nothing was merged)
- Post-integration verification reference: `DEL-01` rerun on `9299a70` (`ci.yml` steps: `npm test` 106 tests, 106 pass, 0 fail, 0 skipped; release steps; file names; tree scan; gitleaks; history), and `DEL-03` (the reproduction of `DEL-02` on the fixed head)

## Why Docs Were Updated

- Summary: the ticket rewrote the repository's documents (README, `DESIGN.md`, `TESTING.md`, `RELEASE.md`) for the application; delivery's sync read all four against the final behavior and the reports, and changed one sentence of `TESTING.md` (below).
- Why this should live in long-lived project docs: the four documents are the project's standing rules (what the application is and how to install it, its architecture and conventions, how it is tested, how it is released). The ticket's reports hold the runs and evidence.

## Long-Lived Docs Reviewed

| Doc Path | Why It Was Reviewed | Result (`Updated`/`No change`/`Needs follow-up`) | Notes |
| --- | --- | --- | --- |
| `README.md` | The user-facing description: install from the release file, set up, use, run standalone, measured results, develop, layout, history | `No change` | Read against the node journey (install from a file, setup page, vault, run, chat), the standalone host (the steps run literally), and the release. Unchanged since the code under test apart from the notes of `FU-005`, which are in it. Its `Develop` block (`npm test`, `npm run test:live`, the tree scan) is still true. The `History` section names the two tags that mark the hackathon version, which `DEL-01d` confirms are at their original commits. Its standalone section already says a standalone host has no setup page yet and that a keyed standalone run waits for the devkit's configuration command (autobyteus-39), the same limit as `AC-008` and `AC-015` below. |
| `DESIGN.md` | Architecture, route and commands (the contract), worker-lived state, run bounds, conventions, full-text reading, design cases | `No change` | Product and workflow code are unchanged since `639cc72`, and the design still describes them. No discrepancy found against the implementation handoff, the code review or the execution report. |
| `TESTING.md` (the testing guideline) | Test layers, commands, environments, rules; changed in round 2 for the skip condition | `Updated` | API/E2E round 2 rewrote the Setup bullet and the Pipeline row for the exact skip condition and added a rule. Delivery changed one sentence of the Setup bullet (below). |
| `RELEASE.md` (the release guide) | Finalization target, release decision, checks, cutting the release, rollout, recovery | `No change` | Each step was used as written in `DEL-01` (steps of `ci.yml` and `release.yml`, file names, tree scan). Checks Before Merging, step 5 (the live and node checks with the owner's key) is deferred by the Solution Designer's decision `DEC-010`; this is a recorded deviation in the release report, not a change of the guide. The guide's step 1 says "the page test skips with its reason where there is no browser": the pipeline test's skip off Linux (no GNU tar) is in `TESTING.md` and the runner is Linux, so the guide needs no edit. Proposed fixes to the guide: none. |
| `AGENTS.md` | The repository has none | `No change` | No line to add. |

## Docs Updated

| Doc Path | Type Of Update | What Changed | Why |
| --- | --- | --- | --- |
| `TESTING.md` (Setup, the pipeline-test bullet) | Wording | The sentence "which once skipped these tests in about one run in ten while `npm test` still exited 0" now reads "so a skip decided that way happens by chance while `npm test` still exits 0" | The project documents hold the rule and its reason, not one incident's story (the team's rule for the project documents: what every future change follows, not one incident's story); the "one run in ten" figure was also not what delivery measured (3 of 8 whole-suite runs, 3 of 30 and 6 of 40 isolated runs under churn). The rule itself (the tools are judged by their names, never by archiving a folder; read `# skipped`; check under churn) is API/E2E's and stays as written. |

## Durable Design / Runtime Knowledge Promoted

| Topic | What Future Readers Need To Understand | Source Ticket Artifact(s) | Target Long-Lived Doc |
| --- | --- | --- | --- |
| A skip is decided from what the environment is, never from something that can fail by chance | A check that archives a shared folder fails now and then (`file changed as we read it`) and the skip hides it behind a green run; read `# skipped` after changing a test that can skip; on CI a skip fails | `evidence/DEL-02-*`, `api-e2e-execution-coverage-report.md` (API-17), `api-e2e-test-review-report.md` (TR-001) | `TESTING.md` (Setup and Rules; written by API/E2E in round 2) |
| The release steps are tested by running the workflow's own `run:` blocks on a fake package | Pipeline edits are caught by `test/release-workflow.test.js` before a tag | `api-e2e-execution-coverage-report.md` (API-15), `evidence/API-15-mutations.log` | `TESTING.md` (Pipeline layer) |
| How the package is released and rolled out | The tag equals `package.json`; `release.yml` builds `proofline-<version>.tar.gz` and its checksum; the listing entry follows the first release | `release-deployment-report.md`, `requirements-doc.md` (REQ-002, UC-006, DEC-007) | `RELEASE.md` (written by this ticket) |
| The application's architecture and conventions | The route and commands, worker-lived state, run bounds, full-text reading | `design-spec.md`, `implementation-handoff.md` | `DESIGN.md` (written by this ticket) |

## Removed / Replaced Components Recorded

| Old Component / Path / Concept | What Replaced It | Where The New Truth Is Documented |
| --- | --- | --- |
| The demo server, its environment config and the visitor limits (`config.js`, `limits.js`), and the legacy files and routes (design: Legacy Removal Policy, clean cut) | The AutoByteus application (backend route and commands, page in the node's isolation frame) that also runs standalone with the devkit; the per-run budgets became constants of the pipeline; the hackathon version stays reachable by its two tags and the history | `README.md` (Install, Run it standalone, History), `DESIGN.md`, `design-spec.md` (Legacy Removal Policy), `evidence/API-13-*`, `DEL-01d` |
| The tests of the removed `http-surface` and limits | The ticket's unit, backend-contract (route and commands), page, pipeline and package tests | `TESTING.md` (Test Layers), `design-spec.md` (the test change list) |
| A probe that archived a shared folder to decide a skip | `toolsProblem`, which reads each tool's name and archives nothing | `TESTING.md` (Setup, Pipeline row, Rules) |

## No-Impact Decision (Use Only If Truly No Docs Changes Are Needed)

Not used: one sentence of `TESTING.md` was changed. For `README.md`, `DESIGN.md` and `RELEASE.md`, the docs impact is `No impact`, because the product and the workflows are unchanged since the code under test and the documents already describe the final behavior and the release steps as `DEL-01` ran them.

## Delivery Continuation

- Result: `Pass`
- Next delivery action: finalize (push the ticket branch, merge into `main`, tag `v0.2.0`), watch the release, check the assets, open the listing pull request as a draft; the ticket stays in progress until Ryan's owner check (`DEC-010`)
- Notes: nothing in the docs claims a result that has not happened: the README's Install section points at the release page, which exists after the tag; `DEC-010`'s owner check and the keyed standalone run (`AC-008`, `AC-015`, waiting for the devkit `config` command, RSK-001) are recorded as residuals in the release report, not in the project documents (the README states in its standalone section that a keyed standalone run needs the devkit's configuration command).
