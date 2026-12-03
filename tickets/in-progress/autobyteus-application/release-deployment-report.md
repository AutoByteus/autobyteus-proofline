# Delivery / Release / Deployment Report — autobyteus-application (autobyteus-50)

Current delivery revision: `DR-003`. `DR-003` followed the second reroute: API/E2E rounds 3 and 4 fixed the browser start-up hang of the page test (`API-REV-003`, `API-REV-004`), the code reviewer passed it (`CRR-007`, head `5ad04ef`), and delivery reran the checks and continues with the second merge, the tag and the release; it is the round that cut `v0.2.0` (2026-12-03 22:11 UTC) and ends `Blocked` on the owner's check (`DEC-010`), which cannot start yet. `DR-002` (kept below where it matters) merged the first time and found the hang. `DR-001` verified the package from the evidence, ran the release's own checks on the exact branch head, and found a defect of ours in the ticket's new durable test (`test/release-workflow.test.js`): it silently skipped four of its six tests now and then; that round ended `Rerouted` to `api_e2e_engineer`. API/E2E fixed it (`API-REV-002`, `96ba7c5`), the code reviewer passed it (`CRR-005`, `9299a70`), and `DR-002` reran the checks on the fixed head and continues with the finalization and the release. The sections below are the current state; where a `DR-001` fact is kept it says so. This report is updated after each finalization and release step. Task size `Large`, architectural risk `High`, route `Reviewed` (preserved).

## Release / Publication / Deployment Scope

- Finalization of the ticket into `origin/main` of `AutoByteus/autobyteus-proofline` (DEC-001): `DR-002` (first merge) and `DR-003` (second merge): done.
- The first release `v0.2.0` (`proofline-0.2.0.tar.gz` and its SHA-256 on a GitHub release, by `.github/workflows/release.yml`): `DR-003`: published and checked.
- The listing entry `autobyteus/proofline` for `AutoByteus/autobyteus-applications` (REQ-013, AC-010, `RELEASE.md` "Cutting The Release" step 4): `DR-003`: a draft pull request is open, `AutoByteus/autobyteus-applications` #1, its check green.
- The owner's real-model check (DEC-010): after the release, on a node whose AutoByteus carries autobyteus-46. It cannot start yet: no AutoByteus release carries install from a file (newest `v1.5.15-beta.8` predates it, checked 2026-12-03 19:30 UTC) and the published devkit has no `config` command (npm: `0.1.1` only).

## Project Release Guide

- Release guide path and revision: `RELEASE.md` at the repository root, as this ticket rewrote it (unchanged between `6e6cce1` and `9299a70`). Not created by delivery.
- Deviations from the guide and why (known now, recorded when they happen):
  - `Checks Before Merging` step 5 asks, for a release-bound change to `src/backend/` or `src/page/`, for the live and node checks with the key entered by the owner. That cannot come before the merge: the key is Ryan's alone (DEC-003) and no AutoByteus release installs from a file (DEC-010). The Solution Designer's evidence decision DEC-010 accepts the stand-in for this round and requires the owner's check on the released file before the Task closes.
  - `Checks Before Merging` step "`--keys <key files>`" was not run: no real Proofline key exists on this machine (DEC-003) and delivery does not read key files. Compensating: `node scripts/check-secrets.mjs --tree`, gitleaks over the pushed range with each finding read at its commit (`DEL-01c`), and `API-03`'s scans with planted fakes.
- Proposed guide fixes, and whether the user agreed: `None` yet.

## Handoff Summary

- Handoff summary artifact: `handoff-summary.md` (written in `DR-002` against the integrated and checked state `9299a70`; its "Where the release stands" is updated after each step)
- Handoff summary status: `Current`
- Delivery revision record: `delivery-revision-record.md`
- Current delivery revision ID: `DR-002`
- Notes: none

## Initial Delivery Integration Refresh

- Bootstrap base reference: `origin/main` `22e161bd24` (the hackathon state; the ticket branch started from it)
- Latest tracked remote base reference checked: `origin/main` `22e161bd24` (`git fetch origin`, 2026-12-03 about 19:30 UTC)
- Base advanced since bootstrap or previous refresh: `No`
- New base commits integrated into the ticket branch: `No` (the branch is 18 commits ahead of `origin/main` and 0 behind)
- Local checkpoint commit result: `Not needed` (clean tree)
- Integration method: `Already current`
- Integration result: `Completed`
- Rerun plan for the integrated base commits: `Not needed — already current`. Delivery still ran the release's own checks on the exact head, because `RELEASE.md` asks for them on the commit to release and nothing had run them on this head as a whole: `DEL-01` (below).
- Post-integration verification result: `Blocked` by one defect of ours that is not a product failure: `npm test` skips four pipeline tests intermittently (`DEL-02`). Everything else in `DEL-01` passed.
- Delivery edits started only after integrated state was current: `Yes` (evidence and these records only; no source or project document was edited)
- Handoff state current with latest tracked remote base: `Yes`
- Blocker (if applicable): the intermittent skip, below (`DR-001`)

### `DR-003` refresh (2026-12-03 about 22:10 UTC)

- Latest tracked remote base reference checked: `origin/main` `76af755` (the `DR-002` merge; unchanged since I pushed it); `origin/codex/autobyteus-application` `10c86a1`.
- Base advanced since the previous refresh: `No`. The ticket branch (`5ad04ef`) is 7 commits ahead of `origin/main` and 1 behind: the one is my own merge commit `76af755`, which holds the branch up to `0f320f9`; `main` has nothing else the branch lacks, so the next merge has no conflict.
- Integration method: `Already current`; nothing merged into the branch, no rerun plan for incoming files.
- Changes since `DR-002`'s checked head `10c86a1` (outside the ticket folder): `.github/workflows/ci.yml` (`timeout-minutes` 20 on the job, 10 on the Tests step), `test/helpers/browser.js`, `test/page.test.js`, `test/browser-helper.test.js`, `test/release-workflow.test.js`, `TESTING.md`. The product is that of `639cc72`.
- Post-integration verification result: `Passed`. `DEL-07` (the same checks as `DEL-01`, on `5ad04ef`): `npm test` 118 tests, 118 pass, 0 fail, 0 skipped; release steps as expected; 0 bad file names; `--tree` clean (472 files); gitleaks 7 commits, 1 finding (a list of file names in a progress log), 0 unexpected; history kept. `DEL-06` (the reproduction of `DEL-05`): a browser that never opens its port fails the page test in 60 s with each attempt's reason and leaves nothing running (the old helper: exit 124, a `TypeError`, the browser left running); a browser that exits at once fails in 1 s with its status; 6 of 6 whole-suite runs 118/118 with `skipped 0` and no browser left.
- Blocker: none

### `DR-002` refresh (2026-12-03 about 20:00 UTC)

- Latest tracked remote base reference checked: `origin/main` `22e161bd24` (`git fetch origin`); `origin/codex/autobyteus-application` `39e6e52`
- Base advanced since the previous refresh: `No`. The ticket branch is 22 commits ahead of `origin/main` and 0 behind (`9299a70`: `e572efd`, `6e6cce1`, `8a6da86` (delivery records), `96ba7c5` (the fix), `2024bd5`, `9299a70`, and the earlier ones).
- Integration method: `Already current`; nothing merged, no rerun plan for incoming files.
- Changes since `DR-001`'s checked head `6e6cce1` (outside the ticket folder): `test/release-workflow.test.js` and `TESTING.md` only. The product and the workflows are those of `639cc72`.
- Post-integration verification result: `Passed`. `DEL-04` (the same checks as `DEL-01`, on `9299a70`): `npm test` 106 tests, 106 pass, 0 fail, 0 skipped; release steps as expected; 0 bad file names; `--tree` clean (449 files); gitleaks 22 commits, 11 findings, all model names or file names; history kept. `DEL-03` (the reproduction of `DEL-02`): 8 of 8 whole-suite runs `skipped 0`, 0 of 30 runs under churn skipped.
- Blocker: none

## Verification

- Evidence judged: `Sufficient` for the product, with the parts DEC-010 accepted and the parts only the user can check listed below. The durable test's defect is a separate finding (below), not a gap in the product's proof.
- Evidence relied on: `api-e2e-execution-coverage-report.md` (`API-REV-001`, Pass, final confidence 95%, every critical criterion directly proven apart from the DEC-010 and user-only parts); the node journey (`API-05` to `API-11`, 41 passing checks, six runs, the last one passing) and its screenshots; `API-01` and `API-02` (the pipeline's real steps); `API-03` (scans with controls); `API-12` and `API-16` (standalone host); `API-13` (history); `API-15` (23 of 23 workflow mutations); the code review (`CRR-001` to `CRR-003`, 9.5 average) and the test-code reviews (`CRR-004`, `CRR-005`, Pass); round 2 (`API-REV-002`, Pass, 95%): `API-17` (the skip decision from a fresh start: 6 of 40 runs skipped under churn before the fix, 0 of 40 after; 16 of 16 whole-suite runs `skipped 0`; a missing tool fails on CI), `API-15` rerun (28 of 28 mutations caught); rounds 3 and 4 (`API-REV-003`, `API-REV-004`, Pass, 95%; `CRR-006` found one Low finding, `TR-002`, closed in round 4; `CRR-007` Pass): `API-18` (a browser that never opens its port or exits at once: the old helper hung with a `TypeError`, the fixed one fails in 61 s and 1 s with the reasons and leaves nothing; the real browser leaves nothing; a 4 KB `/dev/shm` does not stop it), `API-18c` (16 whole-suite runs 117/117 and 6 runs 118/118, `skipped 0`, no browser left), `API-19` (15 of 15 helper mutations caught), `API-15` rerun (32 of 32 workflow mutations caught, with the new `timeout-minutes`). Delivery reran `API-01`, `API-02` and `API-13` unchanged on `6e6cce1` (`DEL-01`) and again on `9299a70` (`DEL-04`), reproduced the skip (`DEL-02`) and confirmed the fix (`DEL-03`), and again on `5ad04ef` (`DEL-07`), reproduced the hang (`DEL-05`) and confirmed the fix (`DEL-06`), and read the evidence files below.

| Acceptance-Criteria ID | Cases And Files Checked | What You Saw | Judgement |
| --- | --- | --- | --- |
| AC-001 | `API-01`; `evidence/API-01-github-ci-run.excerpt.log`; `DEL-01a` | `npm ci --include=dev` installs only registry packages (35 resolved from `registry.npmjs.org`, 0 `workspace:`/`file:`/`link:`); `npm test` passes; `pack` passes; `validate` says `Using AutoByteus 1.5.15-beta.8` and `Package is valid`; the same job is green on GitHub for `39e6e52` (run `47175335177`, linux-x64 engine), and on the tag's release run (`47214783751`, job `verify`) | `Proven` |
| AC-002 | `API-02`, `API-15`; `DEL-01b` | The release job's real steps: tag `v0.2.0` makes `proofline-0.2.0.tar.gz` and its checksum (`: OK`), only `./applications/proofline/` and `./README.md`, owner `0/0`, one `gh release create` with both assets; a wrong tag, a stray file and a missing README each fail with no `gh` call; `0.3.0-beta.1` adds `--prerelease`. 23 of 23 mutations of the workflows were caught | `Proven`: the steps with the real tools (`DEL-01b`, `DEL-04b`, `DEL-07b`) and the real tag: release run `47214783751` (`verify` 49 s, `release` success), the release page `v0.2.0` with both assets, `sha256sum -c` OK, 23 entries of which only `./README.md` and `./applications/proofline/…` (`DEL-08`) |
| AC-003 | `API-05`, `API-06`; `API-05-applications-list.png`, `API-06-setup-key-saved.png` | I opened both: the Applications list shows the Proofline card; the setup page shows the key as `Required` and `Set`, the model with its default, the NCBI key as `Not set`; the vault holds one entry; the file's SHA-256 is its release asset's; a run before the key is set is refused naming the setup page | `Proven` (the node is the workspace main's desktop app, accepted by DEC-010 as the evidence basis; the key typed is a fake) |
| AC-004 | `API-08`; `API-08-dossier.png` | Four research steps while it runs, six sections, `18 of 19 claims verified`, metrics with cost, no-data, HTTP 500, unreachable service, page closed mid-run. Every claim and answer text is visibly labelled `[stand-in]`: the model service is the loopback stand-in | `Accepted Risk (DEC-010)` (the real model's planning and writing) |
| AC-005 | `API-09`; `API-09-answer.png` | Full text of 4 real PMC papers with licences; an answer with a checked quote (`API-09b`: 1 claim mark, 0 unverified); a question the sources cannot answer gives `Not in the retrieved sources`. The answer is the stand-in's | `Accepted Risk (DEC-010)` |
| AC-006 | `API-07`; `API-07-evaluation.png` | The evaluation view opens in the node's sandboxed frame (`PASS API-07d`, 6697 characters of text; the page carries the heading `Measured, not claimed.`, `src/frontend/index.html` line 105); a saved example opens with 21 claims in 6 sections and makes no model call (`API-07c`); the example and the evaluation view still open with the key removed (`API-07e`, `API-07f`) | `Proven` |
| AC-007 | `API-11`, `API-03`, `API-10`; `DEL-01c` | With a fake key: the `Authorization` header carried it on all 37 stand-in requests and it was in no body, URL, other header, log (90 files), data-root file (186) or the package; the only renderer sightings are the owner's own configuration saves. Scans have controls that fail when a value is planted. Delivery's tree scan and gitleaks: 0 real findings | `Proven` for a fake key; the real key's half: `Accepted Risk (DEC-010)` |
| AC-008 | `API-12`; `API-12-standalone-run-refused.png` | The README's standalone steps run literally: the page loads, a run and a question without a key are refused with the setup message, examples and evaluation work. A keyed standalone run needs the devkit's `config` command, which is not published | no-key part `Proven`; keyed run `Accepted Risk (DEC-010)`, an explicit residual (RSK-001, autobyteus-39) |
| AC-009 | `API-03` (notices, documents), `API-14` | README has the six sections and the notice; `DESIGN.md`, `TESTING.md`, `RELEASE.md` describe the application; the legacy files and routes are gone (clean cut) | `Proven` (delivery re-read all four documents: no discrepancy found) |
| AC-010 | `DEL-09`; `AutoByteus/autobyteus-applications` #1 | The entry `autobyteus/proofline` 0.2.0 (fields read from the released file; `packageUrl` is the release asset, `sha256` is the `.sha256` file's value); the listing repo's own tests 15 of 15 and `check-listing` (it downloads the released package) `OK`, a wrong-checksum control fails; on GitHub the pull request's `check` job passes (run `47215240970`), `release` is skipped by design; the pull request is a draft on purpose (below) | `Proven` for what the ticket owns: "pull request opened, with its checks green". Maintainer review, signing and "Release the listing" are the maintainers' and are outside the ticket |
| AC-011 | `API-13`; `DEL-01d` | Both tags at their original commits, hackathon `main` and all 57 of its commits reachable, the same root commit, the slides PDF and the 73 `eval/results` files unchanged, nothing pushed to the hackathon remote (its push URL is disabled) | `Proven` (rerun on `6e6cce1` and `9299a70`, `DEL-04d`) |
| AC-012 | `API-04` (unit tests with a failing `fetch`), `API-08` | The outage message, not the spelling message; `The model service could not be reached.` | `Proven` |
| AC-013 | `IMP-04-standalone-mobile-390x844-home.png` | I opened it: at 390×844 the form, the `Build dossier` button and the notice `A research aid, not medical advice…` are all above the fold | `Proven` |
| AC-014 | `API-04` (unit tests: key, link cache, HTTP 429 retry, partial read), `API-09` | Unit tests pass; a real full-text read without an NCBI key (3 requests/s path) worked | unit part `Proven`; the live NCBI-key path `Accepted Risk (DEC-010)` |
| AC-015 | `API-16` | Off by default the suite skips with its reason; with the gate on against an instance with no key it fails (it does not pass vacuously) | off/not-vacuous `Proven`; run against a configured instance `Accepted Risk (DEC-010)`, an explicit residual with AC-008 |

- Accepted unverified risk (all `DEC-010`, "this round only"): AC-004, AC-005, AC-014 (live paths), AC-007 (the real key), AC-008 (a keyed standalone run), AC-015 (the suite against a configured instance). The decision covers what was not tested: the real model, the real key, a released node. The loopback stand-in is the one mock; the real public sources, worker, vault, isolation frame and WebSocket route were real.
- More evidence requested (from whom, what, result): `DR-001`, from `api_e2e_engineer`: a durable check and fix for the intermittent skip of the pipeline tests (below). Result: delivered in `API-REV-002` (`API-17`, `API-15`, `96ba7c5`), passed by `CRR-005`, confirmed by `DEL-03`. `DR-002`, from `api_e2e_engineer`: a durable check and fix for the browser start-up hang of the page test and a time limit for the CI job. Result: delivered in `API-REV-003` and `API-REV-004` (`API-18`, `API-19`, `API-15`; `a7e9df2`, `c84d4fa`), passed by `CRR-007`, confirmed by `DEL-06`.
- User check needed: `Yes`, and not yet possible. DEC-010 requires Ryan's own check before the Task closes: when an AutoByteus beta with autobyteus-46 exists, he installs the released `proofline-0.2.0.tar.gz`, enters his Token Factory key himself, runs KRAS / pancreatic cancer, asks one question and does one full-text read; delivery records his result. No agent holds the key. Why it needs the user: the key and the node are his (DEC-003), and what API/E2E tried is above (the whole journey with a stand-in).
- User check reference: `requirements-doc.md` DEC-010; `api-e2e-execution-coverage-report.md` "Residual Risks For Delivery" 1 to 3
- Re-verification after later re-integration: `Not needed` so far

## Release Decision

- Decision: `Stable` first release `0.2.0` (`package.json` and the lockfile already say `0.2.0`; no version commit is needed), cut after the finalization (the fix below is in).
- Decided by: the approved requirements (REQ-002 "a release of the repository publishes one package file", UC-006, DEC-007 "tag `v<version>`, starting at `0.2.0`") and the Task's done-when ("a released package from the app's own repository installs on a clean node"), on Ryan's delegation. `RELEASE.md` leaves the cut to Ryan or the Solution Designer; the Solution Designer's design and evidence decision (DEC-010 speaks of "the released file") decide it. The terminal message states it so that either can object. Cut in `DR-003`.

## Docs Sync Result

- Docs sync artifact: `docs-sync-report.md` (written in `DR-002` against `9299a70`; `DR-001` had deferred it because the fix could touch `TESTING.md`, which it did: API/E2E's round 2 states the exact skip condition)
- Docs sync result: `Pass`
- Docs updated: `DR-002`: `TESTING.md` (one sentence of the pipeline-test bullet: the rule and its reason instead of one incident's frequency). `DR-003`: `TESTING.md` (the page-tests bullet: the recovered-start line `# browser helper: started on attempt 2 of 2 after: …` is printed in every run by the helper's own test; a line with another reason is a real recovery) and `RELEASE.md` (Workflow Reference: the `ci.yml` job ends after 20 minutes, its test step after 10)
- Review: `README.md`, `DESIGN.md`, `TESTING.md` and `RELEASE.md` were read against the final behavior and the reports (the node journey, the standalone host, the pipeline, the model naming, the key handling, the limits removed): no discrepancy found. `FU-005` is in the README. No `AGENTS.md` exists in this repository.

## Ticket State Transition

- Ticket moved to `tickets/done/<ticket-name>`: `No`. The Task closes only after Ryan's real-model check (DEC-010), so the ticket stays at `tickets/in-progress/autobyteus-application/` through the rounds that follow, as the multi-round tickets of the AutoByteus workspace do; it moves in the round that ends `Delivery Completed`.
- Archived ticket path: not archived

## Version / Tag / Release Commit

- Version `0.2.0` (manifest `package.json`, lockfile). Tag `v0.2.0` (lightweight, as the guide says) on the merge commit `b3a8f5e` on `main`, pushed 2026-12-03 22:11 UTC; the tag equals the version (the workflow's tag check passed).

## Repository Finalization

- Bootstrap context source: the Solution Designer's handoff (`handoff.md`): repository `/home/autobyteus/workspace/autobyteus-proofline` (the only working tree), branch `codex/autobyteus-application` from `main` (`22e161b`), finalization target `origin/main` (DEC-001); the remote `hackathon` has its push disabled
- Ticket branch: `codex/autobyteus-application` (`DR-001` found it at `6e6cce1`; `DR-002` checked `9299a70` and pushed `0f320f9`, then `10c86a1`; `DR-003` checked `5ad04ef` and pushed `5417138`; after the second merge the branch was fast-forwarded to `b3a8f5e`)
- Ticket branch commit result: `Completed`: the `DR-002` records `0f320f9` and `10c86a1`, the `DR-003` records `5417138`, and the final records commit of `DR-003` (below)
- Ticket branch push result: `Completed`: `origin/codex/autobyteus-application` `39e6e52..0f320f9` (2026-12-03 20:03 UTC), after `node scripts/check-secrets.mjs --tree` (458 files clean) and the file-name checks (0 matches). `ci` run `47191649284` on `0f320f9`: success in 43 s (106 tests, 0 skipped, key scan clean, `validate` with `1.5.15-beta.8` valid).
- Finalization target remote: `origin` (`https://github.com/AutoByteus/autobyteus-proofline`, public; `main` unprotected; delivery has admin)
- Finalization target branch: `main`
- Target advanced after verification / acceptance: `No` (`22e161bd24` until the first merge; `76af755` until the second, checked 2026-12-03 22:10 UTC)
- Delivery-owned edits protected before re-integration: `Not needed`
- Re-integration before final merge result: `Not needed`
- Target branch update result: `Completed` (`git fetch origin`; local `main` and `origin/main` both `22e161bd24`, an ancestor of the ticket branch)
- Merge into target result: `Completed`: `git merge --no-ff codex/autobyteus-application` into `main` gives `76af755` (so that one revert undoes the ticket); its tree equals the pushed ticket head `0f320f9`
- Push target branch result: `Completed`: `origin/main` `22e161b..76af755` (2026-12-03 20:04 UTC), a fast-forward, after the tree scan (458 files clean). The first `ci` run on `main` (`47191938938`) hung and was cancelled; see the table below. Nothing is tagged.
- User's checkout of the target branch (path): `/home/autobyteus/workspace/autobyteus-proofline`, the repository's only working tree (the ticket worktree is the user's checkout here). Left on `main`, equal to `origin/main`, after the records push (below), so what is run and read there is the delivered code; the ticket branch is kept
- `DR-003` ticket branch push: `10c86a1..5417138` (22:09 UTC), after the tree scan (479 files clean) and the file-name checks (0 matches); `ci` run `47214360817` success (118 tests, 0 skipped).
- `DR-003` merge: `git merge --no-ff codex/autobyteus-application` into `main` gives `b3a8f5e` (tree equal to `5417138`); pushed `origin/main` `76af755..b3a8f5e` (22:10 UTC), a fast-forward, after the tree scan; `ci` run `47214562463` on `b3a8f5e` success (118 tests, 0 skipped, `validate` valid). Then the tag.
- Repository finalization status: `Completed` (both merges are on `origin/main`; the records commit that follows the release is below)
- Blocker (if applicable): none

## Release / Publication / Deployment

- Applicable: `Yes`
- Method: `Project Release Guide` (`RELEASE.md` "Cutting The Release": the tag `v0.2.0` on `main`, then `.github/workflows/release.yml`)
- Method reference / command: `git tag v0.2.0` on the merge commit, `git push origin v0.2.0`, `gh run watch --exit-status`, then "Watching The Rollout"
- Pipelines triggered and their results: the `release` workflow, run `47214783751` (tag `v0.2.0`, head `b3a8f5e`, 22:11:50 to 22:12:56 UTC): job `verify` (`ci.yml`, 49 s) success, job `release` success; the release `v0.2.0` was published at 22:12:52 UTC. `ci` on GitHub: `39e6e52` run `47175335177` success; `0f320f9` run `47191649284` success; `76af755` (push to `main`) run `47191938938` attempt 1 hung in the page test and was cancelled by delivery after 16 minutes, attempt 2 success (106 tests, 0 skipped). The `release` workflow has not run (no tag; `release.yml` is on `main` since `76af755`).

| Failed Run And Job | Classification (`Platform`/`Ours`) | Log Lines That Show The Cause | Action (rerun, or handed to whom) | Result |
| --- | --- | --- | --- | --- |
| `DR-001`: a check before tagging, delivery's rerun of `ci.yml`'s `npm test` step (`DEL-01a`) and then the full suite alone (`DEL-02`): `test/release-workflow.test.js`, tests 83 to 86 | `Ours` (our test's probe; the same commit gives `# skipped 4` in 3 of 8 full-suite runs and `# skipped 0` in the others) | `ok 83 - the tag check passes for the package version and records it; … # SKIP needs GNU tar (--sort, --owner) and sha256sum, as on the release runner` (tests 83 to 86); `# tests 102 # pass 98 # fail 0 # skipped 4`; and from the probe command alone under a changing folder: `tar: .: file changed as we read it` (14 of 200 runs exit non-zero; 0 of 200 on a quiet folder) | Handed to `api_e2e_engineer` (`DR-001`'s result) | `Resolved`: `API-REV-002` (`96ba7c5`: the skip is decided from `tar --version` and `sha256sum --version`, archives nothing; on CI a skip fails; four tests added), `CRR-005` Pass, `DEL-03` (8 of 8 whole-suite runs and 0 of 30 churned runs `skipped 0`) |

| `DR-002`: `ci` run `47191938938`, job `verify` (ID 144559514330), step `Tests`, attempt 1, on `76af755` | `Ours` for the hang and the unclear failure; why Chrome did not answer for 15 s on the runner is not in the log (the helper starts it with stdio ignored), and attempt 2 of the same commit passed | `not ok 79 - the rendered page … duration_ms: 15104 … error: "Cannot read properties of undefined (reading 'find')" … launchBrowser (test/helpers/browser.js:26:36)`; then nothing for 15 minutes until `The operation was canceled` and `Terminate orphan process: pid (2620) (chrome)`; `ci.yml` has no `timeout-minutes`. Reproduced locally with a browser stand-in that never opens its DevTools port: the same `TypeError` at 15.25 s and the run still going at 45 s (`DEL-05`) | Cancelled and re-run once (attempt 2: success); handed to `api_e2e_engineer` (the failing path is in the ticket's page-test helper and in `ci.yml`) | `Resolved`: `API-REV-003` (`a7e9df2`: the helper kills the browser's process group on every path, bounds every wait, captures its stderr, retries once; `ci.yml` `timeout-minutes` 20 and 10), `API-REV-004` (`c84d4fa`: a recovered retry is reported), `CRR-007` Pass, `DEL-06` (60 s failure with reasons, nothing left running; 6 of 6 whole-suite runs 118/118). Why Chrome did not answer on the runner stays unexplained: the helper now says why the next time |

- What the `DR-001` defect is: the test decides whether to skip by running `tar --sort=name … -cf /dev/null -C <os.tmpdir()> --no-recursion .`. GNU tar exits 1 with `file changed as we read it` when the folder it archives changes while it reads. `os.tmpdir()` is the shared `/tmp`, which the other test files create folders in at the same moment, so the probe fails now and then, and any non-zero exit skips the four tests that run the release steps for real. The run still exits 0, so nothing says that the pipeline test did not run. On the test file alone with a private temporary folder and four processes creating folders in it, 3 of 30 runs skipped exactly those four tests (`DEL-02` part E).
- Why it matters: the four skipped tests are the ones that run the real tag check, package step and publish step (REQ-011, AC-002, `TESTING.md` "Pipeline"); a pipeline edit that breaks one would pass on such a run. It does not touch the released file: the release job runs those steps for real on the tag. `API-15` (6 of 6, 23 of 23 mutations, `# skipped 0`) ran the file alone and could not meet it.
- Published artifacts checked against what the release should produce (`DEL-08`): the release page `Proofline 0.2.0` (not a draft, not a pre-release, `targetCommitish` `main`) has both assets, `proofline-0.2.0.tar.gz` (107 386 bytes, SHA-256 `e0865d61…41a9`) and `proofline-0.2.0.tar.gz.sha256` (89 bytes); `sha256sum -c` says `OK`; `tar -tzf` lists 23 entries, only `./README.md` and `./applications/proofline/…` (and their folders); the unpacked `applications/` is byte-identical to a rebuild from the tag in a fresh clone and to the package API/E2E tested (`f4bb282c…`, built from `39e6e52`); the only difference is one line of the devkit-generated `README.md`, the build directory's path (line 5). The release notes are the generated `**Full Changelog**` link (no earlier release).
- Release/publication/deployment result: `Completed` (the GitHub release `v0.2.0`: workflow green, both assets, checks pass). The listing entry: a draft pull request, `AutoByteus/autobyteus-applications` #1 (branch `codex/autobyteus-50-proofline-listing`, commit `a210c07`; its check passes). It is a draft on purpose: merging and releasing the listing would offer the application to every AutoByteus user before the owner's real-model check (`DEC-010`); the pull request body says so, and the maintainers decide.
- Release notes handoff result: `Not required` (the workflow generates the release notes with `--generate-notes`; the guide asks for no curated notes)
- Blocker (if applicable): none

## Post-Finalization Cleanup

- Dedicated ticket worktree path: none; the ticket branch is checked out in the repository's only working tree, `/home/autobyteus/workspace/autobyteus-proofline`
- Worktree cleanup result: `Not required` (the only working tree is the user's checkout; it stays)
- Worktree prune result: `Not required`
- Local ticket branch cleanup result: `Not required` (the branch stays until the Task closes)
- Remote branch cleanup result: `Not required` (`origin/codex/autobyteus-application` stays until the Task closes; the listing repository's branch `codex/autobyteus-50-proofline-listing` stays while its pull request is open)
- Scratch (delivery's own): `/root/.autobyteus-e2e/ab50-dr001`, `ab50-dr002`, `ab50-dr003` (extracted engines, fresh clones, the release download, the listing clone) and `/tmp/ab50-dr00*` are deleted in the round that ends `Delivery Completed`; the evidence is in the ticket folder
- Blocker (if applicable): None. The Task's own done-when asks for the branches to be cleaned up: that happens in the round that ends `Delivery Completed`.

## Escalation / Reroute (Use Only If Final Handoff Cannot Complete)

`DR-001` (resolved in `DR-002`; the record is kept):

- Classification (`DR-001`): `Local Fix` (a defect in the ticket's new durable test, `test/release-workflow.test.js`; no requirement or design question)
- Recommended recipient: `api_e2e_engineer` (a check before tagging that fails because of our own code goes to API/E2E to reproduce it from a fresh start and turn it into a durable check; the defect follows API/E2E's failure route)
- Why final handoff could not complete (`DR-001`): the test that guards the release steps is unreliable, and the guide says the check goes into the stage that let it through. The release is not urgent (Ryan's check cannot start before an AutoByteus beta with autobyteus-46 exists), so the fix comes first.

`DR-002` (resolved in `DR-003`; the record is kept):

- Classification (`DR-002`): `Local Fix` (test code and the CI job: `test/helpers/browser.js` `launchBrowser`, which on a failed start leaves the browser running and throws an unclear `TypeError`, so `npm test` hangs; `.github/workflows/ci.yml` has no job or step timeout). No requirement or design question.
- Recommended recipient: `api_e2e_engineer` (a check before tagging that fails because of our own code: reproduce locally and make it a durable check; the defect follows API/E2E's failure route, which may include the workflow edit).
- Why the release cannot be cut now: `release.yml` runs `ci.yml` as its first job; the same hang on the tag's run would stall the release job for up to six hours and show nothing. One run of four failed (`DEL-05`). The merge is on `origin/main` and is not undone: it carries no release; the tag waits for the fix.

## Release Notes Summary

- Release notes artifact created before verification / acceptance: none
- Archived release notes artifact used for release/publication: none
- Release notes status: `Not required`

## Deployment Steps

Not applicable (a GitHub release of a package file; nothing is deployed). Planned release steps are in "Release / Publication / Deployment".

## Environment Or Persisted-Data Transition Notes

- Approved persisted-data decision: `Not Affected` (design D-09: nothing is written to disk by the application; its caches are worker-lived)
- Delivery action required: `None`
- Result and evidence: `api-e2e-execution-coverage-report.md` "Persisted-Data Transition Checks" (`API-06`: after a node restart the first run works on a new worker)

## Verification Checks

- `DEL-01` (rerun plan and script), `DEL-01a` (`ci.yml` job steps), `DEL-01b` (`release.yml` job steps), `DEL-01c` (file names, tree scan, gitleaks with the triage), `DEL-01d` (history): all pass on `6e6cce1`, apart from the skip noted in `DEL-01a`.
- `DEL-02` (`DEL-02-pipeline-test-intermittent-skip.log`, with its two scripts): the cause of the skip, reproduced.
- `DEL-08` (`DEL-08-release-v0.2.0-assets.log`: the release run, the release page, the checksum, the contents, the comparison with a rebuild from the tag and with the tested package) and `DEL-09` (`DEL-09-listing-pull-request.log`: the listing entry, its checks, the pull request).
- `DEL-05` (`DEL-05-main-ci-hang-47191938938.log`, with `DEL-05-fake-chrome.sh` and `DEL-05-hang-repro.script.sh`): the run that hung, its log lines, the local reproduction.
- `DEL-04` (rerun plan and result lines), `DEL-04a` to `DEL-04d` (the same checks on `9299a70`: all pass, `# skipped 0`) and `DEL-03` (the reproduction on the fixed head, with its script): the fix confirmed.

## Rollback Criteria

- The release `v0.2.0` is out and is not edited (`RELEASE.md` "Recovery And Rollback"): a defect found by the owner's check is fixed in `0.2.1` (or the next version) through the ticket branch, and a user rolls back by installing the previous file; there is no earlier release, so the way back is to remove the application on the node. Nothing persists beyond the node's vault entries and the application's own storage. The two merges on `main` could be reverted, but the tag stays where it is. The listing pull request is a draft: closing it undoes it.

## Final Status

- Verification complete (from the evidence, or the user's check where needed): `No`: the evidence is sufficient (judged above) apart from what `DEC-010` accepted for this round, and the user's own check, which `DEC-010` requires before the Task closes, is outstanding: Ryan installs the released `proofline-0.2.0.tar.gz` on an AutoByteus node that has install from a file, enters his own Token Factory key, runs KRAS / pancreatic cancer, asks one question and does one full-text read; delivery records his result. It cannot start before an AutoByteus beta with autobyteus-46 exists (the newest, `v1.5.15-beta.8`, predates it). `AC-008` (a keyed standalone run) and `AC-015` (the live suite against a configured instance) wait for the devkit `config` command (autobyteus-39, `RSK-001`)
- Repository finalization complete: `Yes` (`origin/main` holds the ticket; the user's checkout is on `main`); the ticket's archive to `tickets/done/` and the branch cleanup come with the round that closes the Task
- Applicable release/deployment/rollout complete or not required: `Yes` for the release; the listing entry is a draft pull request (the maintainers' step follows the owner's check)
- Applicable safe cleanup complete or not required: `Not required` this round
- Unresolved blocker: Ryan's real-model check (`DEC-010`); nothing failed and nothing is wrong with the code or the evidence
- Successful terminal package eligible for return: `No`
- Terminal package sent to the Solution Designer: `No`
- Terminal message/reference: `DR-001` and `DR-002` went to `api_e2e_engineer` (Rerouted); `DR-003` ends `Blocked` on the owner's check and goes to the Solution Designer: not a `Delivery Completed` receipt
