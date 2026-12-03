# Handoff Summary — autobyteus-application (autobyteus-50)

Delivery round `DR-002` (rerouted before the tag). Read with `release-deployment-report.md` (the integration, verification, release decision and release record), `docs-sync-report.md` and `delivery-revision-record.md`.

## What this ticket delivers

Proofline, a drug-target diligence tool that began as a hackathon server with a web page, is now an **AutoByteus application** built outside the AutoByteus repository with the published SDK and devkit (`@autobyteus/application-*` 0.1.1), and it also **runs standalone** from its own repository. A node owner installs `proofline-<version>.tar.gz` from the repository's release page (Settings → Applications → Install it yourself → From a file), enters their Nebius Token Factory key once on Proofline's setup page (the key stays in the node's vault), and runs dossiers and chat questions. The package is built, checked and released by the repository's own GitHub workflows (`ci.yml` on every push; `release.yml` on a tag `v*`). The hackathon version stays reachable by its two tags and the history.

## Classification and route

`task_size` `Large`, `architectural_risk` `High`, route `Reviewed` (preserved from the Solution Designer): architecture review (`ARCH-REV-001` Fail, `ARCH-REV-002` Pass 9.9), implementation (`IR-001` to `IR-003`), code review (`CRR-001`, `CRR-002` Fail with Local Fixes, `CRR-003` Pass), API/E2E (`API-REV-001` Pass 95%, `API-REV-002` after delivery's `DR-001`), test-code review (`CRR-004` Pass, `CRR-005` Pass).

## Verified

- Judged from the evidence in `release-deployment-report.md` (Verification table): every acceptance criterion is `Proven` or covered by an explicit decision. Accepted unverified risk (`DEC-010`, this round only): `AC-004`, `AC-005`, `AC-014` (the live model and the NCBI key paths), the real-key half of `AC-007`, the keyed standalone run of `AC-008`, and `AC-015` against a configured instance. The loopback model stand-in is the one mock; the real public sources, worker, vault, isolation frame and WebSocket route were real.
- The release's own checks, rerun by delivery on `9299a70` from fresh clones (`DEL-04`): the `ci.yml` steps with the real tools (106 tests, 0 skipped; key scan; build; `validate` with AutoByteus `1.5.15-beta.8`), the `release.yml` steps (a good tag, a wrong tag, a stray file, a missing README, a pre-release), file names, tree scan, gitleaks (11 findings, all model names or file names), and the kept hackathon history.
- **Round `DR-001`'s finding, resolved:** the durable pipeline test (`test/release-workflow.test.js`) skipped four of its tests now and then while `npm test` exited 0, because it archived the shared temporary folder to decide whether `tar` worked. API/E2E fixed it (the skip is decided from the tools' names; on CI a skip fails), and delivery confirmed it from a fresh clone: 8 of 8 whole-suite runs with `skipped 0`, and 0 of 30 runs under churn (the old file: 3 of 8 and 3 of 30) (`DEL-03`).

## Docs updated by delivery

`TESTING.md`: one sentence of the pipeline-test bullet now states the rule and its reason instead of one incident's frequency. `README.md`, `DESIGN.md` and `RELEASE.md` were read against the final behavior: no change needed. Details in `docs-sync-report.md`.

## Where the release stands

See "Release / Publication / Deployment" in `release-deployment-report.md`; this section is updated after each step.

- Finalization into `origin/main`: done. The ticket branch (`0f320f9`) was merged with `--no-ff` into `main` as `76af755` and pushed; `ci` is green on the branch (run `47191649284`). On `main` the first `ci` run hung in the page test when Chrome did not answer in 15 s (run `47191938938`, attempt 1; attempt 2 passed): the test helper leaves the browser running after a failed start and the job has no timeout (`DEL-05`). Rerouted to API/E2E (`DR-002`).
- Release `v0.2.0`: not cut. The tag waits for that fix, because `release.yml` runs `ci.yml` first and the same hang on the tag would stall the release job for up to six hours.

## Open items and follow-ups

- **`DEC-010`, required before the Task closes: Ryan's real-model check on the released `proofline-0.2.0.tar.gz`.** When an AutoByteus beta that includes autobyteus-46 (install from a file) exists, he installs the released file, enters his own Token Factory key on the setup page, runs KRAS / pancreatic cancer, asks one question and does one full-text read. Delivery records his result. No agent holds the key. Not possible yet: the newest AutoByteus release (`v1.5.15-beta.8`) predates autobyteus-46.
- `AC-008` (a keyed standalone run) and `AC-015` (the live suite against a configured instance) wait for the devkit's `config` command (autobyteus-39, `RSK-001`; npm has only `0.1.1`).
- Only the user can check: the release workflow on a real GitHub tag (the run, `gh release create`, the release page) once the tag is pushed, and `AC-010` (the listing entry `autobyteus/proofline` in `AutoByteus/autobyteus-applications`; its maintainers' signing and "Release the listing" are theirs).
- Follow-ups in `follow-ups.md`, none urgent: `FU-001`, `FU-002`, `FU-003`, `FU-005`, `FU-006` are unsent (the Solution Designer sends them when the ticket leaves the team); `FU-004` was resolved inside the ticket.
- Off CI, macOS without GNU tar skips the four step-running pipeline tests and prints the reason; on CI a skip fails.

## Where things are

- Ticket folder: `tickets/in-progress/autobyteus-application/` (stays in progress until the `DEC-010` check; it moves to `tickets/done/` in the round that ends `Delivery Completed`).
- Branch `codex/autobyteus-application`; finalization target `origin/main` of `AutoByteus/autobyteus-proofline`; the commits are in `release-deployment-report.md` and `delivery-revision-record.md`.
