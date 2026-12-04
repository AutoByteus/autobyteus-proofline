# Handoff Summary — autobyteus-application (autobyteus-50)

Delivery round `DR-004` (the closing round; the ticket is archived at `tickets/done/autobyteus-application/`). Read with `release-deployment-report.md` (the integration, verification, release decision and release record), `docs-sync-report.md` and `delivery-revision-record.md`.

## What this ticket delivers

Proofline, a drug-target diligence tool that began as a hackathon server with a web page, is now an **AutoByteus application** built outside the AutoByteus repository with the published SDK and devkit (`@autobyteus/application-*` 0.1.1), and it also **runs standalone** from its own repository. A node owner installs `proofline-<version>.tar.gz` from the repository's release page (Settings → Applications → Install it yourself → From a file), enters their Nebius Token Factory key once on Proofline's setup page (the key stays in the node's vault), and runs dossiers and chat questions. The package is built, checked and released by the repository's own GitHub workflows (`ci.yml` on every push; `release.yml` on a tag `v*`). The hackathon version stays reachable by its two tags and the history.

## Classification and route

`task_size` `Large`, `architectural_risk` `High`, route `Reviewed` (preserved from the Solution Designer): architecture review (`ARCH-REV-001` Fail, `ARCH-REV-002` Pass 9.9), implementation (`IR-001` to `IR-003`), code review (`CRR-001`, `CRR-002` Fail with Local Fixes, `CRR-003` Pass), API/E2E (`API-REV-001` Pass 95%, `API-REV-002` after delivery's `DR-001`), test-code review (`CRR-004` Pass, `CRR-005` Pass).

## Verified

- Judged from the evidence in `release-deployment-report.md` (Verification table; judged again in `DR-004` against the requirements at `SR-006`): every acceptance criterion is `Proven` or covered by an explicit decision. `DEC-011` (Ryan, 2026-12-04) narrowed `AC-008` to the keyless standalone start and `AC-015` to the live suite's skip paths; both are proven as narrowed (`DEL-10` reran the skip paths from a fresh clone of the tag). Accepted unverified risk (`DEC-010`, kept by `DEC-012`): `AC-004`, `AC-005`, `AC-014` (the live model and the NCBI key paths) and the real-key half of `AC-007`. The loopback model stand-in is the one mock; the real public sources, worker, vault, isolation frame and WebSocket route were real.
- The release's own checks, rerun by delivery on `5ad04ef` from fresh clones (`DEL-07`): the `ci.yml` steps with the real tools (118 tests, 0 skipped; key scan; build; `validate` with AutoByteus `1.5.15-beta.8`), the `release.yml` steps (a good tag, a wrong tag, a stray file, a missing README, a pre-release), file names, tree scan, gitleaks (1 finding in the 7 new commits, a list of file names), and the kept hackathon history (also rerun on `9299a70`, `DEL-04`).
- **Round `DR-001`'s finding, resolved:** the durable pipeline test (`test/release-workflow.test.js`) skipped four of its tests now and then while `npm test` exited 0, because it archived the shared temporary folder to decide whether `tar` worked. API/E2E fixed it (the skip is decided from the tools' names; on CI a skip fails), and delivery confirmed it from a fresh clone: 8 of 8 whole-suite runs with `skipped 0`, and 0 of 30 runs under churn (the old file: 3 of 8 and 3 of 30) (`DEL-03`).
- **Round `DR-002`'s finding, resolved:** the first `ci` run on `main` hung: the page test's browser did not answer in 15 s, the test helper left it running and threw an unclear `TypeError`, and `npm test` never ended (the job had no time limit). API/E2E fixed it (the helper kills what it starts on every path, bounds every wait, captures the browser's stderr, retries once and reports a recovered start; the CI job ends after 20 minutes and the test step after 10), and delivery confirmed it from a fresh clone: a browser that never opens its port fails in 60 s with the reasons and leaves nothing running, one that exits at once fails in 1 s, and 6 of 6 whole-suite runs give 118/118 (`DEL-06`). Why the runner's Chrome did not answer stays unexplained; the next time, the log says why.

## Docs updated by delivery

`DR-004`: `TESTING.md` now names the archived folder for the ticket's probes (`tickets/done/autobyteus-application/probes/`: the model-service stand-in and the node-journey probe) and `tickets/in-progress/<ticket>/` for open tickets, and no longer says that a real-model check by the owner "is still required" (`DEC-012`). `RELEASE.md`, `README.md`, `DESIGN.md`: no change. Earlier: `TESTING.md`: one sentence of the pipeline-test bullet now states the rule and its reason instead of one incident's frequency (`DR-002`), and the page-tests bullet says that the line `# browser helper: started on attempt 2 of 2 after: …` is printed in every run by the helper's own test, so only lines with another reason are real recovered starts (`DR-003`). `RELEASE.md`: the Workflow Reference states the `ci.yml` job's time limits (`DR-003`). `README.md` and `DESIGN.md` were read against the final behavior: no change needed. Details in `docs-sync-report.md`.

## Where the release stands

See "Release / Publication / Deployment" in `release-deployment-report.md`; this section is updated after each step.

- Finalization into `origin/main`: done. `DR-002` merged the ticket branch (`0f320f9`) as `76af755`; `DR-003` merged the rest as `b3a8f5e` (`ci` green on both, 118 tests, 0 skipped on the last). The user's checkout is on `main`, equal to `origin/main`.
- **Release `v0.2.0` is published** (2026-12-03 22:12 UTC): tag on `b3a8f5e`, `release` run `47214783751` green, release page https://github.com/AutoByteus/autobyteus-proofline/releases/tag/v0.2.0 with `proofline-0.2.0.tar.gz` (SHA-256 `e0865d616f255f16d0985e378c9d7e043135c9161a011cc0ecf0a74b8e3641a9`) and its `.sha256`. Checked: `sha256sum -c` OK; only `./README.md` and `./applications/proofline/…` inside; the unpacked `applications/` is byte-identical to a rebuild from the tag and to the package API/E2E tested.
- **Listing:** https://github.com/AutoByteus/autobyteus-applications/pull/1 (entry `autobyteus/proofline` 0.2.0; the listing repository's own check passes) is **ready for review** since `DR-004` (`DEL-11`). Its body says what was verified (the released file's application files on a node built from the main branch, real public sources, a model stand-in) and what was not (the real Token Factory model). Merging, signing and "Release the listing" are the maintainers' and outside the ticket.

## Open items and follow-ups

- **`DEC-012` (Ryan, 2026-12-04):** his real-model check no longer gates closing: "I trust the API E2E. I don't test myself." The real-model run on a released AutoByteus beta (one with autobyteus-46) is follow-up `FU-008`.
- **`DEC-011` (Ryan, 2026-12-04):** users use the installed application; "standalone" describes how it is built. The keyed standalone run and the live suite against a configured instance (they wait for the devkit's `config` command, autobyteus-39) are follow-up `FU-007`.
- Follow-ups in `follow-ups.md`, none urgent: `FU-001`, `FU-002`, `FU-003`, `FU-005`, `FU-006`, `FU-007` and `FU-008` are unsent (the Solution Designer sends them when the ticket leaves the team); `FU-004` was resolved inside the ticket.
- The listing pull request waits for the maintainers.
- **A flaky check, `FU-009` (not urgent):** one of the 9 `ci` runs since the browser helper's fix failed (run `47270799219`, 1 of 118 tests) because GitHub's runner took about 30 s to start Chrome; the same code passed on the next three runs (`DEL-13`). The helper failed cleanly with its reasons. A longer start bound or a stand-in for the second start in the helper's own test would remove it; it is for an API/E2E Task, not part of this delivery.
- The project rule files this ticket rewrote (`DESIGN.md`, `TESTING.md`, `RELEASE.md`) stay as merged; Ryan's agreement to them is unconfirmed (the release report lists them and the two rules that touch his role).
- Off CI, macOS without GNU tar skips the four step-running pipeline tests and prints the reason; on CI a skip fails.

## Where things are

- Ticket folder: `tickets/done/autobyteus-application/` of the repository `AutoByteus/autobyteus-proofline` (archived in `DR-004`).
- The ticket branch `codex/autobyteus-application` is merged and deleted after the final push (the terminal message gives the result); the finalization target is `origin/main`. The commits are in `release-deployment-report.md` and `delivery-revision-record.md`.
- The release: https://github.com/AutoByteus/autobyteus-proofline/releases/tag/v0.2.0.
