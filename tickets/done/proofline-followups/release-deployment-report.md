# Delivery / Release / Deployment Report — proofline-followups (autobyteus-59)

Current delivery revision: `DR-002` (the closing round; `DR-001` ended `Blocked`, waiting for the catalog: see `delivery-revision-record.md`). In `DR-001` delivery verified the package from the evidence, reran the release's own checks on the branch head, synced the docs, pushed and merged the ticket branch into `origin/main`, tagged and released `v0.2.1` (2026-12-04 11:42 UTC), checked the published assets and opened the listing pull request. That round ended `Blocked` on two steps that were not delivery's: the manager's "Release the listing" (so that the catalog offers 0.2.1 and the update path, `AC-008`, can be observed) and Ryan's own real-model run (`AC-009`, `DEC-001`). Nothing failed. **`DR-002`:** the manager merged the listing pull request (#3, squash `7081c6a257`, 2026-12-04 11:52 UTC) and ran "Release the listing" (run `47329049605`, green); the published signed listing offers `autobyteus/proofline` 0.2.1 with the released file's SHA-256. Delivery then ran the update path on a beta.10 test node: 0.2.0 to 0.2.1 through the catalog, key and model kept (`AC-008` `Proven`, `DEL-05`). `AC-009` is recorded as waiting for Ryan's own run (`DEC-001`; the Solution Designer relays it, and its closing rule lets the ticket close with it recorded as waiting); `AC-010` stays waiting (npm devkit `0.1.1`). The ticket is archived and the round ends with the `Delivery Completed` receipt. Task size `Medium`, architectural risk `Low`, route `Direct Low-Risk` (preserved; there was no architecture review and there is no code review).

## Release / Publication / Deployment Scope

- Finalization of the ticket into `origin/main` of `AutoByteus/autobyteus-proofline` (REQ-007): done, merge `a99ec64`.
- The release `v0.2.1` (`proofline-0.2.1.tar.gz` and its SHA-256 on a GitHub release, by `.github/workflows/release.yml`): published and checked.
- The listing entry `autobyteus/proofline` 0.2.1 for `AutoByteus/autobyteus-applications` (REQ-007, `RELEASE.md` "Cutting The Release" step 4): pull request #3, ready for review, its check green; merged by the manager (squash `7081c6a257`, 11:52 UTC), who ran "Release the listing" (run `47329049605`, green; the published listing offers 0.2.1: checked again in `DEL-05`). That was outside the ticket).
- The update path on a beta.10 test node (REQ-008, `AC-008`): done in `DR-002`, `Proven` (see "Verification").
- Ryan's real-model run (REQ-009, `AC-009`, `DEC-001`): the catalog offers 0.2.1 now; the Solution Designer asks Ryan; recorded as waiting for his run.
- FU-007 (REQ-010, `AC-010`): recorded as waiting: npm has `@autobyteus/application-devkit` `0.1.1` only (`0.0.0-stage`, `0.1.1`), checked 2026-12-04.

## Project Release Guide

- Release guide path and revision: `RELEASE.md` at the repository root, as it was on `origin/main` `136fbfa` (unchanged by this ticket). Not created by delivery.
- Deviations from the guide and why:
  - "Checks Before Merging" step 5 asks, for a release-bound change to `src/page/`, for the live and node checks with the key entered by the owner. That comes after the release, by the Solution Designer's decision `DEC-001` (Ryan: "we should first make it available in the application, then I can just put the key there… Then I can test."). API/E2E ran the node journey with the fake key `test-key-not-real` and a model stand-in (57 `PASS`).
  - "Checks Before Merging" `--keys <key files>` was not run: no real Proofline key exists on this machine and delivery does not read key files. Compensating: `node scripts/check-secrets.mjs --tree` (592 files), gitleaks over the pushed range (`DEL-01`), and API/E2E's scans with planted fakes.
- Proposed guide fixes, and whether the user agreed: `None`.

## Handoff Summary

- Handoff summary artifact: `handoff-summary.md`
- Handoff summary status: `Updated` (after the release)
- Delivery revision record: `delivery-revision-record.md`
- Current delivery revision ID: `DR-001`
- Notes: none

## Initial Delivery Integration Refresh

- Bootstrap base reference: `origin/main` `136fbfa` (the Solution Designer's receipt commit of autobyteus-50; the ticket branch started from it)
- Latest tracked remote base reference checked: `origin/main` `136fbfa` (`git fetch origin`, 2026-12-04 about 11:30 UTC, and again before the merge)
- Base advanced since bootstrap or previous refresh: `No`
- New base commits integrated into the ticket branch: `No` (the branch is 9 commits ahead of `origin/main` and 0 behind)
- Local checkpoint commit result: `Not needed` (clean tree)
- Integration method: `Already current`
- Integration result: `Completed`
- Rerun plan for the integrated base commits: `Not needed — already current`. Delivery still ran the release's own checks on the head, because `RELEASE.md` asks for them on the commit to release and nothing had run them on this head as a whole: `DEL-01` (below). API/E2E's results stand: `src/`, `application.json`, the lockfile and the workflows are those of `19077b6`, which API/E2E tested (`git diff --name-only 19077b6 872e0c9` lists only tests, `TESTING.md` and ticket documents), and `0d38a4d`'s test change was run by API/E2E (`API-01b`, `API-05b`).
- Post-integration verification result: `Passed` (`DEL-01`: `npm test` 123 of 123 in three fresh runs; file names; tree scan 589 files; gitleaks 9 commits; `validate` with AutoByteus 1.5.15-beta.8 and 1.5.15-beta.10; the built package against the one built from `19077b6`)
- Delivery edits started only after integrated state was current: `Yes`
- Handoff state current with latest tracked remote base: `Yes`
- `DR-002` refresh (2026-12-04 about 12:15 UTC): `git fetch origin`: `origin/main` was `79230aa`, the ticket branch's own head, so nothing came in and nothing reran.
- Blocker (if applicable): none

## Verification

- Evidence judged: `Sufficient` for what the ticket and this role own (`AC-001` to `AC-008`; `AC-010` recorded as waiting); `AC-009` is Ryan's own run (`DEC-001`), recorded as waiting. `DR-002` added `DEL-05` (the update through the catalog).
- Evidence relied on: `api-e2e-execution-coverage-report.md` (`API-REV-001`, `Pass`, final confidence 94.7%, no category below 90%; direct route, no code review): the node journey on the beta.10 desktop app with the real worker, real clicks and the real X clipboard (`API-06`, `API-07`: 57 `PASS`, 0 `FAIL`; 41 regression checks `R-` and 16 new `N-`), the devkit standalone host in real Chromium (`API-08`: 7 of 7), the whole suite five times in a fresh clone (`API-01`, `API-01b`: 123 of 123, 0 skipped), the browser start under load (`API-02a`: median 621 ms, max 651 ms against a 45 s bound), the workflows' own steps (`API-03`, `API-04`), the mutation checks (`API-05`: 19 of 25 caught, the three real survivors fixed in `0d38a4d`, `API-05b` 5 of 5; `API-05h`: 17 of 17 helper mutants). The implementation's checks (`IMP-01` to `IMP-07`) and scope and preservation log. Delivery opened the critical node lines (`N-01` to `N-08`, `N-11` to `N-14`, `N-16`) in `API-06-07-node-journey.log` (57 `PASS`, 0 `FAIL`) and two screenshots (`API-07-N-07-sources-and-notice.png`: every source with a plain title, its URL as text and **Copy link**, the node notice under the existing one; `API-07-N-12-refusals-no-key.png`: "…to read full papers." and "…to ask a question." each naming its action), and reran the release's checks (`DEL-01`).

| Acceptance-Criteria ID | Cases And Files Checked | What You Saw | Judgement (`Proven`/`Not Proven`/`User Check`/`Accepted Risk (DEC-*)`) |
| --- | --- | --- | --- |
| AC-001 | `API-07` `N-04`, `N-05`, `N-06`, `N-08`, `N-09`; `API-08` `S-02`..`S-04`; the page tests | In the node's real frame: 21 claim titles and 27 sources-list entries are plain text with their URL as text and **Copy link** (`N-04`); 48 real clicks on titles open nothing (`N-05`); a real click on Copy link put the source URL on the system clipboard, read from the display (`N-06`), the button says "Copied" and returns; a real click on a citation number moved to its claim card (`N-08`). Standalone a title opens a new tab with no opener (`S-03`) | `Proven` (macOS and Windows nodes were not reachable; the same Chromium and the page's fallback make a difference unlikely; not accepted by a `DEC`, only observed) |
| AC-002 | `API-07` `N-03`, `N-07`; `API-08` `S-01`; `API-10`; the screenshot above | The notice "Links can't open from inside AutoByteus: use Copy link and paste it into your browser." shows under the existing notices in a node and is hidden standalone; the other notice text is unchanged | `Proven` |
| AC-003 | `API-07` `N-01`, `N-02`; `API-06` `R-07a`, `R-07b`; `test/isolation.test.js` | `self.origin` is `"null"` in the real frame; the frame's `sandbox` attribute is still `allow-scripts allow-forms allow-modals` and the CSP header is unchanged; no window opened, no navigation | `Proven` |
| AC-004 | `API-07` `N-11`, `N-12`, `N-14`; `API-08` `S-05`, `S-06`; the backend contract tests; the screenshot above | A run, a question and a full-text read each give a message that names that action; `KEY_UNAVAILABLE` keeps its text | `Proven` |
| AC-005 | `API-07` `N-11`, `N-13`, `N-14`, `N-16`; the page test; `API-05` `B19` | The setup note is hidden with the key set, shown right after a refusal, hidden again after the key is set and the page reads the status (at load). An open page that never refuses keeps the note until it loads again (`FU-004`, an observation outside this ticket's criteria) | `Proven` |
| AC-006 | `API-01`, `API-01b`, `API-02a`, `API-03`, `API-05h`; `DEL-01`, `DEL-03` | Local: five and five fresh whole-suite runs 123 of 123, 0 skipped, no real retry; three more by delivery. On GitHub, four consecutive green runs with the real linux-x64 engine step (`ci` on `63401ab` `47326932681`, `ci` on `a99ec64` `47327172600`, the release's `verify` `47327372531`, `ci` on the records merge `4d2c85b` `47328454972`): 123 of 123, 0 skipped, one `# browser helper:` line each (the helper test's own stand-in), no real recovered start. The base helper had failed the same test on GitHub twice in five runs (`47270799219`, `47310609414`). `FU-003`'s test did not fail | `Proven` |
| AC-007 | `DEL-02`, `DEL-04`; `API-04` | `v0.2.1` published (not a draft, not a pre-release) with `proofline-0.2.1.tar.gz` (108 114 bytes, SHA-256 `ab9ec810…a9fd`) and its `.sha256`; `sha256sum -c` OK; 23 entries, only `./README.md` and `./applications/proofline/…`, all owned 0/0; the unpacked `applications/` is byte-identical to a rebuild from the tag and to the package built from the tested commit (only the devkit-generated README's build-path line differs). The listing pull request #3's `check` passes (`release` skipped by design); its own tests 15 of 15; a wrong-checksum copy fails | `Proven` |
| AC-008 | `DEL-05-update-path.log` (`U-02`..`U-10`), `DEL-05-update-path.result.json`, screenshots `DEL-05-U-*.png` | On a beta.10 node, one data folder: Proofline 0.2.0 installed from the list (a test listing offering the released 0.2.0 file; package `application-listing:autobyteus/proofline`), the fake key set and the model `stand-in/other-model`, a dossier worked on 0.2.0 (the page has no node notice and 17 title links). Then the node read the REAL signed listing (status `VERIFIED`, built-in key) and offered 0.2.1 for the installed 0.2.0 (card "0.2.1 available", button "Update to 0.2.1", `U-07`: the probe's wording check looked for "update available" and failed on those words only; the facts on the same line and the screenshot show the offer, and the probe is corrected). After Update (1.1 s): installed 0.2.1, no update offered, no failure shown, the same application id and package; the key still `Set` with the same single vault entry, the model unchanged; the page is 0.2.1 (node notices 0 to 2, title links 17 to 0) and a dossier works with the old key and model (19 claims, 3 model requests, each with the fake key and `stand-in/other-model`) | `Proven` (one run on linux-arm64 beta.10; 0.2.0 was installed from a test list holding the same released file, because the signed list no longer offers 0.2.0; the update itself, its download and its signature check ran against the real catalog) |
| AC-009 | none (`DEC-001`) | No agent holds a real key; the node journeys ran on a loopback model stand-in with a fake key. The catalog offers 0.2.1; the user said in delivery's conversation on 2026-12-04 that he can see it in his Applications area (not a test result) | `User Check`: waiting for Ryan's run (`DEC-001`), recorded as waiting with the reason, as the Solution Designer's closing rule and the Task's done-when allow |
| AC-010 | `npm view @autobyteus/application-devkit` | versions `0.0.0-stage` and `0.1.1`: no `config` command on npm | `Waiting` as the requirement allows (FU-007 of autobyteus-50) |

- Accepted unverified risk (`DEC-*`): none. The parts only the user can check are `AC-009` (above) and the real model's output.
- More evidence requested (from whom, what, result): `None`
- User check needed: `Yes`, recorded as waiting (the catalog offers 0.2.1 now; the Solution Designer asks Ryan): Ryan's own real-model run (`AC-009`, `DEC-001`): he updates or installs Proofline on his beta.10, enters his key on the setup page himself, and runs a dossier (at least one verified quote), a question and a full-text read; delivery asks him and records the result. Why: the key and the node are his; what API/E2E tried: the whole journey in a real node on a stand-in with a fake key.
- User check reference: `requirements-doc.md` `REQ-009`, `AC-009`, `DEC-001`
- Re-verification after later re-integration: `Not needed`

## Release Decision

- Decision: `Stable` `0.2.1` (`package.json` and the lockfile were set to `0.2.1` by the implementation)
- Decided by: the approved requirements (REQ-007 "Version 0.2.1 is released through the repository's release process"), the manager's order (Task item 4) and Ryan ("if they are not finished or have a follow-up that needs to be finished, then finish those and publish"); `RELEASE.md` leaves the cut to Ryan or the Solution Designer, and the requirements ask for it.

## Docs Sync Result

- Docs sync artifact: `docs-sync-report.md`
- Docs sync result: `Updated`
- Docs updated: `TESTING.md` (three probe-script pointers that used `tickets/*/probes/`, which matches no folder). `README.md`, `DESIGN.md` and `TESTING.md` were updated to the final behavior by the implementation and API/E2E and checked by delivery; `RELEASE.md` no change.

## Ticket State Transition

- Ticket moved to `tickets/done/<ticket-name>`: `Yes` in `DR-002` (`git mv`; the one `TESTING.md` pointer that named this ticket's probes now names `tickets/done/proofline-followups/probes/`). Round `DR-001` (history): `No`. `AC-008` and `AC-009` are open, so the ticket stays at `tickets/in-progress/proofline-followups/`; it moves in the round that ends `Delivery Completed` (and that round changes the one path in `TESTING.md` that names this ticket's probes).
- Archived ticket path: `tickets/done/proofline-followups/`

## Version / Tag / Release Commit

- Version `0.2.1` (`package.json`, lockfile; set in `19077b6`). Tag `v0.2.1` (lightweight, as the guide says) on the merge commit `a99ec64` on `main`, pushed 2026-12-04 about 11:40 UTC; the tag equals the version (the workflow's tag check passed).

## Repository Finalization

- Bootstrap context source: the Solution Designer's handoff (`handoff.md`): repository `AutoByteus/autobyteus-proofline`, worktree `/home/autobyteus/workspace/.codex/worktrees/proofline-followups`, branch `codex/proofline-followups` from `origin/main` `136fbfa`, finalization target `origin/main`; the user's checkout stays on `main`
- Ticket branch: `codex/proofline-followups` (`872e0c9` when delivery received it, plus delivery's `63401ab`)
- Ticket branch commit result: `Completed`: `63401ab` (`TESTING.md`, `docs-sync-report.md`, `handoff-summary.md`, `DEL-01`), made with `git commit --only` on delivery's own paths; the records commit after the release is below
- Ticket branch push result: `Completed`: `origin/codex/proofline-followups` `b7825e9..63401ab` (2026-12-04 about 11:36 UTC) after `node scripts/check-secrets.mjs --tree` (592 files clean) and the file-name checks (0 matches); `ci` run `47326932681` success (123 tests, 0 skipped, `validate` valid)
- Finalization target remote: `origin` (`https://github.com/AutoByteus/autobyteus-proofline`, public)
- Finalization target branch: `main`
- Target advanced after verification / acceptance: `No` (`136fbfa`, checked again before the merge)
- Delivery-owned edits protected before re-integration: `Not needed`
- Re-integration before final merge result: `Not needed`
- Target branch update result: `Completed` (`git fetch origin`; `origin/main` `136fbfa`, an ancestor of the ticket branch)
- Merge into target result: `Completed`: `git merge --no-ff origin/codex/proofline-followups` in a detached temporary working tree on `origin/main` (so that the user's checkout never left `main`) gives `a99ec64`; its tree equals the pushed ticket head `63401ab`
- Push target branch result: `Completed`: `origin/main` `136fbfa..a99ec64` (2026-12-04 about 11:39 UTC), a fast-forward, after the tree scan and the file-name checks; `ci` run `47327172600` success (123 tests, 0 skipped). Then the tag. After the release, the records commit `ce19b33` (this report, the revision record, the handoff summary, `DEL-02`..`DEL-04`; tree scan 592 files clean, file names clean) was pushed to the ticket branch and merged `--no-ff` into `origin/main` as `4d2c85b` (`a99ec64..4d2c85b`; only ticket files differ from `a99ec64`; `ci` run `47328454972` success). The last commit of the round adds the fourth CI run to `DEL-03` and this report; it fast-forwards `origin/main` and its SHA is in the terminal message. The tag `v0.2.1` stays on `a99ec64` and is never moved.
- User's checkout of the target branch (path): `/home/autobyteus/workspace/autobyteus-proofline`: on `main`, clean, 0 commits ahead; `git fetch` and `git merge --ff-only origin/main` took it from `136fbfa` to `4d2c85b` (the records merge, 2026-12-04 about 11:46 UTC) and, after the last records commit, to that commit (its SHA and the check are in the terminal message). Nothing stashed, reset, checked out or committed there.
- Repository finalization status: `Completed`. `DR-002`: the archive commit (this report, the revision record, the handoff summary, `follow-ups.md` `FU-006`, `DEL-05`, the probe, `TESTING.md`, and the `git mv` of the ticket to `tickets/done/proofline-followups/`) fast-forwards `origin/main` from `79230aa` after the same scans; its SHA and the user's checkout update are in the terminal message.
- Blocker (if applicable): none

## Release / Publication / Deployment

- Applicable: `Yes`
- Method: `Project Release Guide` (`RELEASE.md` "Cutting The Release": the tag `v0.2.1` on `main`, then `.github/workflows/release.yml`)
- Method reference / command: `git tag v0.2.1` on the merge commit, `git push origin v0.2.1`, `gh run watch --exit-status`, then "Watching The Rollout"
- Pipelines triggered and their results: the `release` workflow, run `47327372531` (tag `v0.2.1`, head `a99ec64`): job `verify` (`ci.yml`, 11:40:52 to 11:42:11 UTC, 123 tests, 0 skipped, `validate` valid with the linux-x64 engine of AutoByteus 1.5.15-beta.8) success, job `release` success (11:42:13 to 11:42:26 UTC); the release `v0.2.1` was published at 11:42:23 UTC. `ci` runs on this ticket's commits: `63401ab` `47326932681` success, `a99ec64` `47327172600` success.

| Failed Run And Job | Classification (`Platform`/`Ours`) | Log Lines That Show The Cause | Action (rerun, or handed to whom) | Result |
| --- | --- | --- | --- | --- |
| `ci` run `47310609414` (push to the ticket branch, `b7825e9`, the Solution Designer's design commit, before the implementation), job `verify`, step `Tests`: 1 of 118 failed | `Ours`, and the defect this ticket fixes (REQ-006): the base helper gave the real browser one 20 s start in the helper's own retry test, with D-Bus on, on a slow runner | `not ok 20 - a first start that fails is retried and the second start is used … attempt 2 of 2: no DevTools answer on port 39485 in 20 s; the browser was still running; its stderr: [2663:2889:1204/095306.983953:ERROR:dbus/bus.cc:405] Failed to connect to the bus…`; `npm test` 54.9 s; the same failure as `47270799219` of autobyteus-50 (`DEL-13` there, `FU-009` there, the origin of REQ-006) | none by delivery: it is the base's state; the ticket's change is the fix | `Resolved` by this change: four consecutive runs on the new helper are green (`DEL-03`) |

- Published artifacts checked against what the release should produce (`DEL-02`): the release page `Proofline 0.2.1` (not a draft, not a pre-release, `targetCommitish` `main`) has both assets, `proofline-0.2.1.tar.gz` (108 114 bytes, SHA-256 `ab9ec810a2955537eac597694bc427ed4556c632b5c65e0fa71797570536a9fd`) and `proofline-0.2.1.tar.gz.sha256` (89 bytes); `sha256sum -c` says `OK`; `tar -tzf` lists 23 entries, only `./README.md` and `./applications/proofline/…` (and their folders), all owned 0/0; the unpacked `applications/` is byte-identical to a rebuild from a fresh clone of the tag and to the package built from `19077b6`, the commit API/E2E tested (the one differing line is the devkit-generated `README.md`'s build directory, line 5). The node journey of `API-06`/`API-07` ran on that package's content on beta.10, so "Watching The Rollout"'s node check stands; installing the released file again was not repeated. The release notes are the generated `**Full Changelog**` link.
- Listing: pull request https://github.com/AutoByteus/autobyteus-applications/pull/3 (branch `codex/autobyteus-59-proofline-0.2.1-listing`, commit `7633e37`): changes the entry's `version`, `packageUrl` and `sha256` only (`requires` is what the package declares and is unchanged); the repository's own tests 15 of 15, `check-listing` `OK` (it downloads each package), a wrong-checksum copy fails; on GitHub the `check` job passes and `release` is skipped by design (`DEL-04`). It is ready for review, not a draft. The listing's pull requests #1 (Proofline 0.2.0) and #2 (Lead Radar) are merged, and the latest signed `listing` release is dated 2026-12-03 15:24 UTC, so the manager's "Release the listing" publishes all of them together.
- Release/publication/deployment result: `Completed` (the GitHub release `v0.2.1`: workflow green, both assets, checks pass). The catalog offers 0.2.1 only after the manager merges #3 and releases the listing.
- Release notes handoff result: `Not required` (the workflow generates the release notes with `--generate-notes`; the guide asks for no curated notes)
- Blocker (if applicable): none

## Post-Finalization Cleanup

- Dedicated ticket worktree path: `/home/autobyteus/workspace/.codex/worktrees/proofline-followups` (the Solution Designer's bootstrap)
- Worktree, ticket branch and remote branch cleanup: done after the last push to `origin/main` (worktree removed with `git worktree remove`, pruned; local `codex/proofline-followups` deleted; `origin/codex/proofline-followups` deleted); each result is in the terminal message, because the cleanup follows this report's commit. `DR-001`'s temporary merge working tree was removed then.
- The listing repository's branch `codex/autobyteus-59-proofline-0.2.1-listing`: already gone (the merge of pull request #3 removed it; `gh api` answers 404).
- Scratch (delivery's own): `/tmp/ab59-dr002` (the owned folder, the publisher's certificate, the node's data folder, run logs) is deleted at the end of the round; the evidence is in `evidence/`. `/tmp/proofline-engine-b10` (the unpacked beta.10 app, API/E2E's) and `/root/.autobyteus-e2e/a50/` are API/E2E's and are kept.
- Processes: the probe stopped the node, the stand-in and the publisher itself (`"stop": true`); no `autobyteus` process, `Xvnc :187` or stand-in is left.
- Blocker (if applicable): none

## Escalation / Reroute (Use Only If Final Handoff Cannot Complete)

Not used in `DR-002`. (`DR-001` ended `Blocked` as a waiting status to the Solution Designer, because the manager's "Release the listing" and Ryan's run were pending; nothing failed.)

## Release Notes Summary

- Release notes artifact created before verification / acceptance: none
- Archived release notes artifact used for release/publication: none
- Release notes status: `Not required`

## Deployment Steps

Not applicable (a GitHub release of a package file; nothing is deployed). The steps are in "Release / Publication / Deployment".

## Environment Or Persisted-Data Transition Notes

- Approved persisted-data decision: `Not Affected` (design: the manifest, the configuration fields and the settings reader are unchanged; the update must keep the configuration and the key, `REQ-008`)
- Delivery action required: `None`
- Result and evidence: `api-e2e-execution-coverage-report.md` "Persisted-Data Transition Checks" (`R-06h`, `R-06i`: after a node restart the key shows `Set` and the first run works); `git diff 136fbfa HEAD -- application.json src/backend/settings.js` is empty. The update through the catalog itself is `AC-008` (open).

## Verification Checks

- `DEL-01` (`DEL-01-rerun-checks-872e0c9.log`): the rerun of the release's checks on the head.
- `DEL-02` (`DEL-02-release-v0.2.1-assets.log`): the published release against what it should produce.
- `DEL-03` (`DEL-03-ci-run-list.log`): the CI run list for `AC-006`, with the base helper's red runs.
- `DEL-04` (`DEL-04-listing-pull-request.log`): the listing pull request and its checks.
- `DEL-05` (`DEL-05-update-path.log`, `.result.json`, `DEL-05-U-*.png`; run 0 `DEL-05-update-path-run0-key-mangled.log`): the update from 0.2.0 to 0.2.1 through the catalog on a beta.10 node (`AC-008`). Run 0 stopped on a harness defect (the settings writer cut the multi-line test public key, so the test listing did not verify) before any check of this ticket; the probe was corrected and run again from a clean data folder. Run 1: 11 `PASS`, 1 `FAIL` (`U-07`, the probe's wording check, explained in the log header).

## Rollback Criteria

- The release `v0.2.1` is out and is not edited (`RELEASE.md` "Recovery And Rollback"): a defect is fixed in `0.2.2` through a ticket branch, and a user rolls back by installing the 0.2.0 file over it (the release page keeps it); the manifest and the configuration are the same in both, so the key and the model setting stay. The two commits on `main` could be reverted, but the tag stays where it is. The listing pull request #3 is open: closing it undoes it; once the maintainers merge it and release the listing, withdrawing the entry takes a new pull request and a new "Release the listing".

## Final Status

- Verification complete (from the evidence, or the user's check where needed): `Yes` for everything the evidence can prove: `AC-001`..`AC-008` `Proven`; `AC-009` is Ryan's own run (`DEC-001`), recorded as waiting with the reason (the Solution Designer's closing rule); `AC-010` recorded as waiting (npm devkit `0.1.1`; re-checked 2026-12-04)
- Repository finalization complete: `Yes` (`origin/main` holds the ticket, its records and the archive; the tag `v0.2.1` is on `a99ec64`)
- Applicable release/deployment/rollout complete or not required: `Yes`: the release `v0.2.1`, the listing (merged and released by the manager), the update path observed
- Applicable safe cleanup complete or not required: `Yes` (see "Post-Finalization Cleanup"; results in the terminal message)
- Unresolved blocker: none (`AC-009` and `AC-010` are recorded waiting, not blockers)
- Successful terminal package eligible for return: `Yes`
- Terminal package sent to the Solution Designer: `Yes` (after this commit)
- Terminal message/reference: `Delivery Completed` to `/solution_designer`, which lists the rule-file changes (`TESTING.md`, `README.md`, `DESIGN.md`) and the open items
