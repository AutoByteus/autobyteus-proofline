# Receipt Verification — autobyteus-77 (sdk-links)

- Verified by: Solution Designer, 2026-12-07
- Receipt: `/delivery_engineer` "Delivery Completed" (delivery round DR-002). Records: `release-deployment-report.md`, `delivery-revision-record.md`, `handoff-summary.md`, `follow-ups.md` in this folder.
- Package identity: `sdk-links` / Project Task `autobyteus-77`; the requirements basis is SR-005 (`requirements-doc.md`, `solution-revision-record.md`).
- Result: `Terminal`

## What was checked, and how

| Item | Checked against | Result |
| --- | --- | --- |
| Proofline 0.2.2 released | `git ls-remote --tags origin v0.2.2` → `5b6952b`; `gh release view v0.2.2` (not draft, not pre-release; `proofline-0.2.2.tar.gz` and `.sha256`) | OK |
| Lead Radar 1.0.1 released | `git ls-remote --tags origin v1.0.1` → `246f0ca`; `gh release view v1.0.1` (not draft; `lead-radar-1.0.1.tar.gz` and `.sha256`) | OK |
| Catalog offers both | `applications-listing.json` on `AutoByteus/autobyteus-applications` `main`: 0.2.2 and 1.0.1, `packageUrl` = the release assets; `sha256` equals each published `.sha256` file (`3c0d1123…28c5`, `a5277567…40d5`, downloaded and read) | OK |
| The word to publish | `release-deployment-report.md` "The Word To Publish": the founder to delivery, "make sure we release for these two apps please" (REQ-007 allows his own word anywhere). The deviation is recorded: no draft PR and no separate "ready" message, because his word came first | OK |
| Acceptance criteria | `release-deployment-report.md` table: AC-001…AC-009 `Proven`/`Done`; AC-010 `Accepted Unverified Risk` (DEC-011). AC-008 is delivery's own run with the released packages from the real catalog (56 of 56) | OK |
| What was not exercised | The founder's own default browser (DEC-009); AutoByteus older than beta.14 (DEC-011, read only); Lead Radar API-17 red as on 1.0.0 (DEC-012, FU-005) | Stated truthfully |
| Repositories | Proofline: `origin/main` = local `main` = `f0918f0`, CI `success` on `f0918f0`. Lead Radar: `main...origin/main` at `246f0ca`, clean. Both users' checkouts are on `main` at those commits | OK |
| Cleanup | `git worktree list` in both: only the users' checkouts; no `sdk-links` branch local or remote; `/home/autobyteus/workspace/.codex/worktrees/*sdk*` gone | OK. My own scratch `/tmp/ab77-sdk` and `/tmp/ab77-verify` removed by me after this check |
| Follow-ups | `follow-ups.md`: FU-001…FU-004, FU-006 and the new FU-007 sent to `/project_task_manager` with this result; FU-005 sent earlier as urgent | Sent filled in |

## Rule-file changes in this ticket

- Proofline `DESIGN.md` ("Page isolation") and `TESTING.md` (engine version, the page test's node variant, which release installs from a file): corrected because the change made them wrong (DEC-006, the founder's standing direction).
- Delivery's docs sync added the listing step to Proofline's `RELEASE.md` (`docs-sync-report.md`).
- Lead Radar: none. Its stale sentences are FU-002 and FU-006.
