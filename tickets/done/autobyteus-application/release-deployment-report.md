# Delivery / Release / Deployment Report — autobyteus-application (autobyteus-50)

Current delivery revision: `DR-004`. `DR-004` resumed after Ryan's two decisions that closed the open gates (`DEC-011` and `DEC-012`, in the Solution Designer's message of 2026-12-04): delivery re-judged the evidence against the narrowed criteria, ran two more checks (`DEL-10`, `DEL-11`), marked the listing pull request ready for review, corrected two project-document details, archived the ticket, deleted the ticket branches and delivery's scratch, and ends `Delivery Completed`. `DR-003` followed the second reroute: API/E2E rounds 3 and 4 fixed the browser start-up hang of the page test (`API-REV-003`, `API-REV-004`), the code reviewer passed it (`CRR-007`, head `5ad04ef`), and delivery reran the checks and continues with the second merge, the tag and the release; it is the round that cut `v0.2.0` (2026-12-03 22:11 UTC) and ended `Blocked` on the owner's check (`DEC-010`), which `DEC-012` later waived as a closing gate. `DR-002` (kept below where it matters) merged the first time and found the hang. `DR-001` verified the package from the evidence, ran the release's own checks on the exact branch head, and found a defect of ours in the ticket's new durable test (`test/release-workflow.test.js`): it silently skipped four of its six tests now and then; that round ended `Rerouted` to `api_e2e_engineer`. API/E2E fixed it (`API-REV-002`, `96ba7c5`), the code reviewer passed it (`CRR-005`, `9299a70`), and `DR-002` reran the checks on the fixed head and continues with the finalization and the release. The sections below are the current state; where a `DR-001` fact is kept it says so. This report is updated after each finalization and release step. Task size `Large`, architectural risk `High`, route `Reviewed` (preserved).

## Release / Publication / Deployment Scope

- Finalization of the ticket into `origin/main` of `AutoByteus/autobyteus-proofline` (DEC-001): `DR-002` (first merge) and `DR-003` (second merge): done. `DR-004`: the final records, with the ticket archived to `tickets/done/autobyteus-application/`.
- The first release `v0.2.0` (`proofline-0.2.0.tar.gz` and its SHA-256 on a GitHub release, by `.github/workflows/release.yml`): `DR-003`: published and checked.
- The listing entry `autobyteus/proofline` for `AutoByteus/autobyteus-applications` (REQ-013, AC-010, `RELEASE.md` "Cutting The Release" step 4): `DR-003`: a draft pull request is open, `AutoByteus/autobyteus-applications` #1, its check green. `DR-004`: marked ready for maintainer review (`DEL-11`); merging, signing and "Release the listing" are the maintainers'.
- The owner's real-model check (DEC-010): no longer a closing gate. Ryan decided on 2026-12-04 (`DEC-012`): "I trust the API E2E. I don't test myself." The real-model run on a released AutoByteus beta (one with autobyteus-46) is follow-up `FU-008`. `DEC-011` (Ryan, 2026-12-04) moved the keyed standalone run and the live suite against a configured instance, which wait for the devkit `config` command (autobyteus-39), to `FU-007`: users use the installed application, and "standalone" describes how it is built.

## Project Release Guide

- Release guide path and revision: `RELEASE.md` at the repository root, as this ticket rewrote it (unchanged between `6e6cce1` and `9299a70`). Not created by delivery.
- Deviations from the guide and why (known now, recorded when they happen):
  - `Checks Before Merging` step 5 asks, for a release-bound change to `src/backend/` or `src/page/`, for the live and node checks with the key entered by the owner. That cannot come before the merge: the key is Ryan's alone (DEC-003) and no AutoByteus release installs from a file (DEC-010). The Solution Designer's evidence decision DEC-010 accepted the stand-in for this round and required the owner's check on the released file before the Task closes; Ryan then waived that check as a closing gate (`DEC-012`, `DR-004`), and the real-model run is `FU-008`.
  - `Checks Before Merging` step "`--keys <key files>`" was not run: no real Proofline key exists on this machine (DEC-003) and delivery does not read key files. Compensating: `node scripts/check-secrets.mjs --tree`, gitleaks over the pushed range with each finding read at its commit (`DEL-01c`), and `API-03`'s scans with planted fakes.
- Proposed guide fixes, and whether the user agreed: `DR-004`: step 5 of "Checks Before Merging" asks, for a release-bound change to `src/backend/` or `src/page/`, for the live and node checks "with the key entered by the owner". Ryan has said that he does not test himself (`DEC-012`). Proposed: "…with the key entered by the owner when the owner chooses to run them; otherwise the stand-in evidence and the decision that accepts it". Not applied: `DEC-012` is a decision about this Task, not a change of the project's rule; the Solution Designer or Ryan decides. `Not agreed yet` (not asked).

## Handoff Summary

- Handoff summary artifact: `handoff-summary.md` (written in `DR-002` against the integrated and checked state `9299a70`, updated in `DR-003` and `DR-004`)
- Handoff summary status: `Current`
- Delivery revision record: `delivery-revision-record.md`
- Current delivery revision ID: `DR-004`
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

### `DR-004` refresh (2026-12-04 about 05:05 UTC)

- Latest tracked remote base reference checked: `origin/main` `f2b349b` (`git fetch origin`). It is `78f4a88` (my records commit after the release) plus two commits of the Solution Designer's own files, `bb63445` (`DEC-011`, `SR-005`) and `f2b349b` (`DEC-012`, `SR-006`): `requirements-doc.md`, `solution-revision-record.md` and `follow-ups.md` of this ticket (`FU-007`, `FU-008`). Nothing else changed.
- Base advanced since the previous refresh: `Yes`, by those two commits. The ticket branch `codex/autobyteus-application` (`78f4a88`) was behind `main` by them and was fast-forwarded to `f2b349b` in a temporary working tree (`git worktree add`), so that the repository's checkout stayed on `main` while delivery worked.
- Integration method: `Fast-forward` (no merge commit, no conflict). Rerun plan for the incoming files: `Not needed`: they are ticket documents, and no source, test, workflow or package file changed since the checked head `5ad04ef` (the product is that of `639cc72`; the released `v0.2.0` tree is `b3a8f5e`). Delivery ran what the changed criteria need (`DEL-10`) and the repository checks on the final tree (below).
- Post-integration verification result: `Passed` (`DEL-10`: the live suite's two skip paths from a fresh clone of the tag; `DEL-11`: the listing pull request; the tree scan, the file-name checks and `npm test` on the final tree are in "Repository Finalization").
- Blocker: none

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

- Evidence judged: `Sufficient` for the product (`DR-004`: judged again against the requirements at `SR-006`, which `DEC-011` and `DEC-012` narrowed; the user's own check no longer gates closing), with the parts `DEC-010` and `DEC-012` accepted listed below. The durable test's defect is a separate finding (below), not a gap in the product's proof.
- Evidence relied on: `api-e2e-execution-coverage-report.md` (`API-REV-001`, Pass, final confidence 95%, every critical criterion directly proven apart from the DEC-010 and user-only parts); the node journey (`API-05` to `API-11`, 41 passing checks, six runs, the last one passing) and its screenshots; `API-01` and `API-02` (the pipeline's real steps); `API-03` (scans with controls); `API-12` and `API-16` (standalone host); `API-13` (history); `API-15` (23 of 23 workflow mutations); the code review (`CRR-001` to `CRR-003`, 9.5 average) and the test-code reviews (`CRR-004`, `CRR-005`, Pass); round 2 (`API-REV-002`, Pass, 95%): `API-17` (the skip decision from a fresh start: 6 of 40 runs skipped under churn before the fix, 0 of 40 after; 16 of 16 whole-suite runs `skipped 0`; a missing tool fails on CI), `API-15` rerun (28 of 28 mutations caught); rounds 3 and 4 (`API-REV-003`, `API-REV-004`, Pass, 95%; `CRR-006` found one Low finding, `TR-002`, closed in round 4; `CRR-007` Pass): `API-18` (a browser that never opens its port or exits at once: the old helper hung with a `TypeError`, the fixed one fails in 61 s and 1 s with the reasons and leaves nothing; the real browser leaves nothing; a 4 KB `/dev/shm` does not stop it), `API-18c` (16 whole-suite runs 117/117 and 6 runs 118/118, `skipped 0`, no browser left), `API-19` (15 of 15 helper mutations caught), `API-15` rerun (32 of 32 workflow mutations caught, with the new `timeout-minutes`). Delivery reran `API-01`, `API-02` and `API-13` unchanged on `6e6cce1` (`DEL-01`) and again on `9299a70` (`DEL-04`), reproduced the skip (`DEL-02`) and confirmed the fix (`DEL-03`), and again on `5ad04ef` (`DEL-07`), reproduced the hang (`DEL-05`) and confirmed the fix (`DEL-06`), and read the evidence files below. `DR-004` added `DEL-10` (the live suite's two skip paths from a fresh clone of the tag `v0.2.0`) and `DEL-11` (the listing pull request ready for review).

| Acceptance-Criteria ID | Cases And Files Checked | What You Saw | Judgement |
| --- | --- | --- | --- |
| AC-001 | `API-01`; `evidence/API-01-github-ci-run.excerpt.log`; `DEL-01a` | `npm ci --include=dev` installs only registry packages (35 resolved from `registry.npmjs.org`, 0 `workspace:`/`file:`/`link:`); `npm test` passes; `pack` passes; `validate` says `Using AutoByteus 1.5.15-beta.8` and `Package is valid`; the same job is green on GitHub for `39e6e52` (run `47175335177`, linux-x64 engine), and on the tag's release run (`47214783751`, job `verify`) | `Proven` |
| AC-002 | `API-02`, `API-15`; `DEL-01b` | The release job's real steps: tag `v0.2.0` makes `proofline-0.2.0.tar.gz` and its checksum (`: OK`), only `./applications/proofline/` and `./README.md`, owner `0/0`, one `gh release create` with both assets; a wrong tag, a stray file and a missing README each fail with no `gh` call; `0.3.0-beta.1` adds `--prerelease`. 23 of 23 mutations of the workflows were caught | `Proven`: the steps with the real tools (`DEL-01b`, `DEL-04b`, `DEL-07b`) and the real tag: release run `47214783751` (`verify` 49 s, `release` success), the release page `v0.2.0` with both assets, `sha256sum -c` OK, 23 entries of which only `./README.md` and `./applications/proofline/…` (`DEL-08`) |
| AC-003 | `API-05`, `API-06`; `API-05-applications-list.png`, `API-06-setup-key-saved.png` | I opened both: the Applications list shows the Proofline card; the setup page shows the key as `Required` and `Set`, the model with its default, the NCBI key as `Not set`; the vault holds one entry; the file's SHA-256 is its release asset's; a run before the key is set is refused naming the setup page | `Proven` (the node is the workspace main's desktop app, accepted by DEC-010 as the evidence basis; the key typed is a fake) |
| AC-004 | `API-08`; `API-08-dossier.png` | Four research steps while it runs, six sections, `18 of 19 claims verified`, metrics with cost, no-data, HTTP 500, unreachable service, page closed mid-run. Every claim and answer text is visibly labelled `[stand-in]`: the model service is the loopback stand-in | `Accepted Risk (DEC-010, DEC-012)` (the real model's planning and writing) |
| AC-005 | `API-09`; `API-09-answer.png` | Full text of 4 real PMC papers with licences; an answer with a checked quote (`API-09b`: 1 claim mark, 0 unverified); a question the sources cannot answer gives `Not in the retrieved sources`. The answer is the stand-in's | `Accepted Risk (DEC-010, DEC-012)` |
| AC-006 | `API-07`; `API-07-evaluation.png` | The evaluation view opens in the node's sandboxed frame (`PASS API-07d`, 6697 characters of text; the page carries the heading `Measured, not claimed.`, `src/frontend/index.html` line 105); a saved example opens with 21 claims in 6 sections and makes no model call (`API-07c`); the example and the evaluation view still open with the key removed (`API-07e`, `API-07f`) | `Proven` |
| AC-007 | `API-11`, `API-03`, `API-10`; `DEL-01c` | With a fake key: the `Authorization` header carried it on all 37 stand-in requests and it was in no body, URL, other header, log (90 files), data-root file (186) or the package; the only renderer sightings are the owner's own configuration saves. Scans have controls that fail when a value is planted. Delivery's tree scan and gitleaks: 0 real findings | `Proven` for a fake key; the real key's half: `Accepted Risk (DEC-010, DEC-012)` |
| AC-008 | `API-12`; `API-12-standalone-run-refused.png` | The README's standalone steps run literally: the page loads, a run and a question without a key are refused with the setup message, examples and evaluation work. As narrowed by `DEC-011` the criterion asks for this keyless start (`API-12a` to `API-12f`: 5 `PASS` lines and the screenshots; `API-12` ran on the package whose application files are byte-identical to the released file's). The keyed standalone run, which needs the devkit's `config` command (not published), is follow-up `FU-007` | `Proven` (as narrowed by `DEC-011`) |
| AC-009 | `API-03` (notices, documents), `API-14` | README has the six sections and the notice; `DESIGN.md`, `TESTING.md`, `RELEASE.md` describe the application; the legacy files and routes are gone (clean cut) | `Proven` (delivery re-read all four documents: no discrepancy found) |
| AC-010 | `DEL-09`; `AutoByteus/autobyteus-applications` #1 | The entry `autobyteus/proofline` 0.2.0 (fields read from the released file; `packageUrl` is the release asset, `sha256` is the `.sha256` file's value); the listing repo's own tests 15 of 15 and `check-listing` (it downloads the released package) `OK`, a wrong-checksum control fails; on GitHub the pull request's `check` job passes (run `47215240970`), `release` is skipped by design; the pull request was a draft until `DR-004`, when it was marked ready for review (`DEL-11`; its body now states what was and was not verified) | `Proven` for what the ticket owns: "pull request opened, with its checks green". Maintainer review, signing and "Release the listing" are the maintainers' and are outside the ticket |
| AC-011 | `API-13`; `DEL-01d` | Both tags at their original commits, hackathon `main` and all 57 of its commits reachable, the same root commit, the slides PDF and the 73 `eval/results` files unchanged, nothing pushed to the hackathon remote (its push URL is disabled) | `Proven` (rerun on `6e6cce1` and `9299a70`, `DEL-04d`) |
| AC-012 | `API-04` (unit tests with a failing `fetch`), `API-08` | The outage message, not the spelling message; `The model service could not be reached.` | `Proven` |
| AC-013 | `IMP-04-standalone-mobile-390x844-home.png` | I opened it: at 390×844 the form, the `Build dossier` button and the notice `A research aid, not medical advice…` are all above the fold | `Proven` |
| AC-014 | `API-04` (unit tests: key, link cache, HTTP 429 retry, partial read), `API-09` | Unit tests pass; a real full-text read without an NCBI key (3 requests/s path) worked | unit part `Proven`; the live NCBI-key path `Accepted Risk (DEC-010, DEC-012)` |
| AC-015 | `API-16`, `IMP-08`, `DEL-10` | As narrowed by `DEC-011` the criterion asks for the skip paths. Gate off: the suite is skipped with its reason (`set PROOFLINE_LIVE=1 to run the live checks`). Gate on without a page URL: skipped with its reason (`set PROOFLINE_LIVE_URL to the page of a configured Proofline…`). Delivery ran both from a fresh clone of the tag `v0.2.0` (`DEL-10`: `# skipped 1`, `# fail 0` each). Also seen in `API-16a`: with the gate on against an instance that holds no key the suite fails, it does not pass vacuously | `Proven`; the run against a configured instance is follow-up `FU-007` (`DEC-011`) |

- Accepted unverified risk (`DEC-010` accepted it "for this round only"; `DEC-012`, Ryan, 2026-12-04, keeps it accepted and lets the Task close): `AC-004`, `AC-005`, `AC-014` (the live paths: the real Token Factory model and an NCBI key) and `AC-007` (the real key's half). The decisions cover what was not tested: the real model service and the real key, on a released node. The loopback stand-in is the one mock (every stand-in claim is labelled `[stand-in]` on the page); the real public sources, the worker, the vault, the isolation frame and the WebSocket route were real. `AC-008` and `AC-015` are no longer accepted risks: `DEC-011` narrowed them to what is proven (above), and the dropped parts are `FU-007`. The real-model run is `FU-008`.
- More evidence requested (from whom, what, result): `DR-001`, from `api_e2e_engineer`: a durable check and fix for the intermittent skip of the pipeline tests (below). Result: delivered in `API-REV-002` (`API-17`, `API-15`, `96ba7c5`), passed by `CRR-005`, confirmed by `DEL-03`. `DR-002`, from `api_e2e_engineer`: a durable check and fix for the browser start-up hang of the page test and a time limit for the CI job. Result: delivered in `API-REV-003` and `API-REV-004` (`API-18`, `API-19`, `API-15`; `a7e9df2`, `c84d4fa`), passed by `CRR-007`, confirmed by `DEL-06`.
- User check needed: `No` (`DR-004`). `DEC-010` had required Ryan's own real-model check of the released file before the Task closes (he installs `proofline-0.2.0.tar.gz` on a node that has install from a file, enters his key himself, runs KRAS / pancreatic cancer, asks one question and does one full-text read; no agent holds the key). On 2026-12-04 Ryan decided (`DEC-012`): "if the task is already done, then let's do a follow up. And what's left is still there. I don't have to test. Okay. I trust the API E2E. I don't test myself." The check is follow-up `FU-008` for the first real use or the next release.
- User check reference: `requirements-doc.md` `DEC-010`, `DEC-011`, `DEC-012`; `solution-revision-record.md` `SR-005`, `SR-006`; `follow-ups.md` `FU-007`, `FU-008`
- Re-verification after later re-integration: `Done` in `DR-004` for what the narrowed criteria need (`DEL-10`); the incoming commits were ticket documents only

## Release Decision

- Decision: `Stable` first release `0.2.0` (`package.json` and the lockfile already say `0.2.0`; no version commit is needed), cut after the finalization (the fix below is in).
- Decided by: the approved requirements (REQ-002 "a release of the repository publishes one package file", UC-006, DEC-007 "tag `v<version>`, starting at `0.2.0`") and the Task's done-when ("a released package from the app's own repository installs on a clean node"), on Ryan's delegation. `RELEASE.md` leaves the cut to Ryan or the Solution Designer; the Solution Designer's design and evidence decision (DEC-010 speaks of "the released file") decide it. The terminal message states it so that either can object. Cut in `DR-003`. `DR-004`: the Solution Designer's message proceeds on the release as cut and asks for the listing pull request to be marked ready; no objection.

## Docs Sync Result

- Docs sync artifact: `docs-sync-report.md` (written in `DR-002` against `9299a70`, updated in `DR-003` and `DR-004`; `DR-001` had deferred it because the fix could touch `TESTING.md`, which it did: API/E2E's round 2 states the exact skip condition)
- Docs sync result: `Pass`
- Docs updated: `DR-002`: `TESTING.md` (one sentence of the pipeline-test bullet: the rule and its reason instead of one incident's frequency). `DR-003`: `TESTING.md` (the page-tests bullet: the recovered-start line `# browser helper: started on attempt 2 of 2 after: …` is printed in every run by the helper's own test; a line with another reason is a real recovery) and `RELEASE.md` (Workflow Reference: the `ci.yml` job ends after 20 minutes, its test step after 10). `DR-004`: `TESTING.md` (the paths of the ticket's probes and evidence, which move with the archived ticket; and the sentence that still said "a real-model check by the owner is still required", which `DEC-012` superseded)
- Review: `README.md`, `DESIGN.md`, `TESTING.md` and `RELEASE.md` were read against the final behavior and the reports (the node journey, the standalone host, the pipeline, the model naming, the key handling, the limits removed): no discrepancy found. `FU-005` is in the README. No `AGENTS.md` exists in this repository.

## Project Rule Files Changed By This Ticket

The Solution Designer asked that the receipt list them. `DESIGN.md`, `TESTING.md` and `RELEASE.md` are the project's standing rules (the team's `project-documents.md`); this ticket rewrote all three from their hackathon versions so that they describe the application (REQ-012, AC-009). Counts are against the hackathon base `22e161bd24`, as merged on `origin/main` `f2b349b`.

| File (owner) | What changed | Commits |
| --- | --- | --- |
| `DESIGN.md` (Solution Designer) | Rewritten for the application: the route and commands (the contract), worker-lived state, run bounds, page isolation, naming the model, full-text reading. +51 −12 | `5ccf526`, `f881aed`, `639cc72` |
| `TESTING.md` (API/E2E) | Rewritten: test layers and commands, environments (standalone host, node, model-service stand-in), the pipeline test's skip rule, the page tests' browser rules, whole-suite runs, evidence naming. +68 −22. Delivery changed it in `DR-002` (one sentence: the rule and its reason instead of one incident's frequency), `DR-003` (one sentence: the recovered-start report line) and `DR-004` (five lines: the paths of the ticket's probes and evidence, and one clause, below) | `5ccf526`, `e572efd`, `96ba7c5`, `a7e9df2`, `bb539f4`, `0f320f9`, `5417138` |
| `RELEASE.md` (delivery) | Rewritten: finalization target (the hackathon remote's push stays disabled), release decision and versions, checks before merging, cutting the release, watching the rollout, recovery and rollback. +26 −39. Delivery added one sentence in `DR-003` (the job's time limits) | `5ccf526`, `5417138` |

- Status: they stay as merged. The Solution Designer and the Project Task Manager agree. Whether Ryan agrees to the rewritten rules is **unconfirmed**: the team's rule is that a rule the project set changes only with the user's agreement or when the ticket is about it. This ticket is about them (REQ-012), but Ryan has not been asked to confirm the new rules themselves.
- The rules that touch Ryan's own role, so that he can look at exactly these: (1) `TESTING.md`, the model-service stand-in bullet, said "a real-model check by the owner is still required". That was `DEC-010`'s decision, not a rule of the project, and `DEC-012` superseded it; `DR-004` changed the sentence to "whether the owner also runs a real-model check is the owner's decision, recorded with it". (2) `RELEASE.md`, "Checks Before Merging" step 5, still asks for the live and node checks "with the key entered by the owner"; the proposed softening is recorded under "Project Release Guide" above and was not applied.
- `README.md` is not a rule file; it was rewritten too (+51 −35) and read against the final behavior in docs sync.

## Ticket State Transition

- Ticket moved to `tickets/done/<ticket-name>`: `Yes` (`DR-004`: `git mv tickets/in-progress/autobyteus-application tickets/done/autobyteus-application`, in the final commit)
- Archived ticket path: `tickets/done/autobyteus-application/` (in the repository `AutoByteus/autobyteus-proofline`; the checkout is `/home/autobyteus/workspace/autobyteus-proofline`). Paths of files written before the move that name `tickets/in-progress/autobyteus-application/` (this report's earlier text, other roles' documents) now read `tickets/done/autobyteus-application/`.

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
- `DR-004` ticket branch: fast-forwarded to `origin/main` `f2b349b` (the Solution Designer's two commits of ticket documents); then the final commit, made with `git commit --only` on delivery's own paths (the moved ticket folder, `TESTING.md`) and a message that names the role, ending with the co-author line. Checks on its tree before the commit (`DEL-12`): file names 0 matches; `node scripts/check-secrets.mjs --tree` 484 files clean; `gitleaks git --staged` no leaks; `npm test` 118 tests, 118 pass, 0 fail, 0 skipped. Then: push the ticket branch, fast-forward `main` to it, push `origin/main`, watch `ci` on the new head, update the user's checkout (`git merge --ff-only origin/main`). Their results, with the commit's id, are in the terminal message.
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
- Release/publication/deployment result: `Completed` (the GitHub release `v0.2.0`: workflow green, both assets, checks pass). The listing entry: pull request `AutoByteus/autobyteus-applications` #1 (branch `codex/autobyteus-50-proofline-listing`, commit `a210c07`; its check passes). It was a draft on purpose until the owner's real-model check (`DEC-010`). `DR-004`: after `DEC-012` it was marked ready for review (`DEL-11`), and its body was rewritten to say what was verified (a package whose application files are byte-identical to the released file's, installed from a file on a node built from the main branch, with real public sources and a model stand-in) and what was not (the real Token Factory model; `FU-008`). `gh pr edit` failed with a GraphQL projects-classic error, so the body was replaced through the REST API. Merging, signing and "Release the listing" are the maintainers'; the listing repository's branch stays while the pull request is open (deleting it would close the pull request).
- Release notes handoff result: `Not required` (the workflow generates the release notes with `--generate-notes`; the guide asks for no curated notes)
- Blocker (if applicable): none

## Post-Finalization Cleanup

- Dedicated ticket worktree path: none; the repository's only working tree, `/home/autobyteus/workspace/autobyteus-proofline`, is the user's checkout and stays on `main`. `DR-004` made the final commit in a temporary working tree, `/tmp/ab50-dr004/wt` (`git worktree add` on the ticket branch), so that the checkout never left `main`; it is removed after the final push
- Worktree cleanup result: the user's checkout stays (not a ticket worktree). The temporary working tree of `DR-004` is removed with `git worktree remove` after the final push (reported in the terminal message)
- Worktree prune result: `git worktree prune` after that removal (reported in the terminal message)
- Local ticket branch cleanup result: after the final push, `git branch -d codex/autobyteus-application` (it is merged into `main`, so `-d` suffices); the result is in the terminal message, because this report is part of the commit that precedes it
- Remote branch cleanup result: after the final push, `git push origin --delete codex/autobyteus-application` (reported in the terminal message). Kept: the listing repository's branch `codex/autobyteus-50-proofline-listing` while its pull request is open; the hackathon remote is untouched
- Scratch (delivery's own): `Completed` in `DR-004`, before the final commit: `/root/.autobyteus-e2e/ab50-dr001`, `ab50-dr002`, `ab50-dr003` (about 5.8 GB: extracted engines, fresh clones, the release download, the listing clone) and `/tmp/ab50-dr001`, `/tmp/ab50-dr001-scripts`, `/tmp/ab50-dr002`, `/tmp/ab50-dr003` are deleted (the scripts and logs that matter are in `evidence/`: `DEL-01` to `DEL-11`). API/E2E's `/root/.autobyteus-e2e/a50*` is not delivery's and was not touched. `/tmp/ab50-dr004` (this round's fresh clone of the tag, the temporary working tree and scripts) is deleted after the final push
- Blocker (if applicable): None.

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
- `DEL-12` (`DEL-12-final-tree-checks-dr004.log`: file names, tree scan, gitleaks on the staged commit, `npm test` 118 of 118 with `skipped 0`, on the final tree, `DR-004`).
- `DEL-10` (`DEL-10-live-suite-skip-paths-v0.2.0.log`: the live suite's two skip paths from a fresh clone of the tag `v0.2.0`, `DR-004`) and `DEL-11` (`DEL-11-listing-pull-request-ready.log`: the listing pull request ready for review, `DR-004`).
- `DEL-04` (rerun plan and result lines), `DEL-04a` to `DEL-04d` (the same checks on `9299a70`: all pass, `# skipped 0`) and `DEL-03` (the reproduction on the fixed head, with its script): the fix confirmed.

## Rollback Criteria

- The release `v0.2.0` is out and is not edited (`RELEASE.md` "Recovery And Rollback"): a defect found later (for example by the first real-model run, `FU-008`) is fixed in `0.2.1` (or the next version) through the ticket branch, and a user rolls back by installing the previous file; there is no earlier release, so the way back is to remove the application on the node. Nothing persists beyond the node's vault entries and the application's own storage. The two merges on `main` could be reverted, but the tag stays where it is. The listing pull request is ready for review: closing it undoes it; once the maintainers merge it or release the listing, withdrawing the entry is theirs.

## Final Status

- Verification complete (from the evidence, or the user's check where needed): `Yes`: judged from the evidence (the Verification table), with the accepted unverified risk named there (`AC-004`, `AC-005`, `AC-014` live paths and `AC-007` real-key half; `DEC-010`, `DEC-012`). The owner's own real-model check is not needed (`DEC-012`); the real-model run on a released AutoByteus beta is follow-up `FU-008`. `AC-008` and `AC-015` were narrowed by `DEC-011` and are proven as narrowed; the dropped parts are `FU-007`
- Repository finalization complete: `Yes`: `origin/main` holds the ticket's code and both merges since `DR-003`; the final commit (these records and the ticket moved to `tickets/done/autobyteus-application/`, `TESTING.md`'s two corrections) is made on the ticket branch, pushed, and fast-forwarded into `main`. Because this report is inside that commit, the commit's id, its `ci` result, the branch deletions and the update of the user's checkout are given in the terminal message to the Solution Designer
- Applicable release/deployment/rollout complete or not required: `Yes`: `v0.2.0` is published and checked; the listing pull request is ready for review (the maintainers' step follows)
- Applicable safe cleanup complete or not required: `Yes`: delivery's scratch is deleted; the branches and the temporary working tree are removed right after the final push (terminal message)
- Unresolved blocker: none
- Successful terminal package eligible for return: `Yes`
- Terminal package sent to the Solution Designer: `Yes`, by the `Delivery Completed` message that follows the final push (it cannot be recorded in the commit it follows)
- Terminal message/reference: `DR-001` and `DR-002` went to `api_e2e_engineer` (Rerouted); `DR-003` went to the Solution Designer as `Blocked` (a status message, not a receipt); `DR-004` ends with `Delivery Completed` to the Solution Designer, which lists the project rule files this ticket rewrote (below)
