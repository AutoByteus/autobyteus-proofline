# Delivery / Release / Deployment Report — autobyteus-77 (sdk-links)

Current delivery revision: `DR-002`, `Delivery Completed`. Verified from the evidence, merged both repositories into `main`, released **Proofline 0.2.2** and **Lead Radar 1.0.1** on the founder's word, merged one listing pull request for both; the manager ran "Release the listing"; delivery then updated both apps from the real catalog on a scratch node and clicked their links (`AC-008`). Task size `Medium`, architectural risk `Low`, route `Direct Low-Risk` (no architecture review, no code review).

## Release / Publication / Deployment Scope

- Two repositories: `AutoByteus/autobyteus-proofline` and `AutoByteus/autobyteus-lead-radar` (finalization target `origin/main` in each).
- Releases `v0.2.2` (Proofline) and `v1.0.1` (Lead Radar).
- One listing pull request on `AutoByteus/autobyteus-applications` for both entries.
- Outside delivery: "Release the listing" (the manager, done). After it: `AC-008` (done).

## The Word To Publish

- The founder, in delivery's conversation, 2026-12-07: **"make sure we release for these two apps please"** (REQ-007: the manager's word, or the founder's own wherever he says it).
- Reported to the manager (`project_task_manager_5def73d0ea524e15bf96b1b228286a1b`) with the release facts and the request to run "Release the listing".

## Project Release Guide

- Guides: Proofline `RELEASE.md` (at `ff15308`; step 4 corrected by this delivery, see Docs Sync) and Lead Radar `RELEASE.md` (at `06bf650`, unchanged). Neither created by delivery.
- Deviations and why:
  1. **Order of `AC-009` and `DEC-008`:** the founder's word came before the listing pull request was opened, so there was no draft and no separate "ready to publish" message. The pull request was opened after both releases, with the final SHA-256s, and merged on the same word; the manager's one message carries what `AC-009` asks.
  2. Proofline "Checks Before Merging" step 5 (node checks "with the key entered by the owner"): run by API/E2E with a **fake** key and a model stand-in, not the owner's key. The change is how the page renders and opens links; `backend/dist/entry.mjs` is byte-identical to 0.2.1.
  3. Proofline "Watching The Rollout" (a dossier and a chat question on a node with the released file): done in `DR-002` on the released 0.2.2 installed from the catalog, with the model stand-in and a fake key.
  4. Lead Radar "one real search with a real Tavily key": skipped for 1.0.1 by the founder (`DEC-007`).
  5. Proofline's `--keys <key files>` scan was not run: delivery reads no key file. The tree scan, gitleaks over the pushed commits and Lead Radar's `check_secrets.sh` are clean.
- Proposed guide fixes: Lead Radar `RELEASE.md` (`FU-002`: the repository is public; `FU-006`: every release needs a listing pull request). Not changed: this ticket changes no Lead Radar rule file.

## Handoff Summary

- Handoff summary artifact: `handoff-summary.md`
- Handoff summary status: `Updated`
- Delivery revision record: `delivery-revision-record.md`
- Current delivery revision ID: `DR-002`

## Initial Delivery Integration Refresh

| Repository | Bootstrap base | `origin/main` at refresh | Integration | Rerun |
| --- | --- | --- | --- | --- |
| Proofline | `ff15308` | `ff15308` | Already current (8 commits ahead) | Not needed |
| Lead Radar | `06bf650` | `06bf650` | Already current (1 commit ahead) | Not needed |

- Local checkpoint commit: not needed (both trees clean). Delivery edits started on the current state.

## Verification

- Evidence judged: `Sufficient`. Delivery opened the run logs (`API-08-09-web-links-run.log`: 40 `PASS`, 0 `FAIL`; `API-10-11-desktop-run.log`: 48 `PASS`, 0 `FAIL`), the opener records (9 calls, each one link address) and the main-log lines (9, no address), `API-04`, `API-07`, the repository test counts in `API-01`/`API-02`, and screenshots of the link box (`API-11-01-lead-radar-box.png`, `API-09-03-box-claim.png`) and the updated page (`API-10-07-proofline-after-update.png`).
- API/E2E's final confidence is 91%, under the 95% target. Accepted: what is missing is reach (the founder's own browser, `DEC-009`; older AutoByteus, `DEC-011`) and the box's other refusals, which are AutoByteus's own behaviour, not this change.

| Acceptance-Criteria ID | Cases And Files Checked | What You Saw | Judgement |
| --- | --- | --- | --- |
| AC-001 | `API-04`; `DEL-02`, `DEL-03` | SDK trio at 0.1.2; the open-link envelope is in both new bundles and in neither published old one; the released files carry it | `Proven` |
| AC-002 | `API-08`, `API-11` | Lead Radar: the box names the app and shows the address; Cancel opens nothing; Open hands the address over once; after "Don't ask again" the company's Source opens at once; the page stays | `Proven` (the founder's own default browser: not reached, `DEC-009`) |
| AC-003 | `API-09`, `API-11` | Proofline: claim title, sources list, full-text paper and footer link show the box; a citation shows none; no Copy link, URL text or notice | `Proven` (full-text papers came from a loopback stand-in; the page code is the product's) |
| AC-004 | `API-02`, `IMP-01` | 17 of 17 page and isolation tests; the new tests fail on the old page | `Proven` |
| AC-005 | the diffs of both READMEs, `DESIGN.md`, `TESTING.md` | Both READMEs name v1.5.15-beta.14 or later; the autobyteus-55 line is gone; the link sentences match the behaviour; no other claim changed | `Proven` |
| AC-006 | `API-01`, `API-03`, `API-05`, `API-07`; `DEL-01`..`DEL-04` | CI green on GitHub with the beta.14 engine (Proofline 123 of 123; Lead Radar 184 passed, 20 gated); release files built and checked; one listing pull request. Real-node suite 14 of 15: **API-17 red**, as on the published 1.0.0 (`DEC-012`, `FU-005`) | `Proven` for the checks. Its "not merged, no tag, no release" part held until the founder's word, then publishing followed |
| AC-007 | `API-10` | 1.0.1 / 0.2.2 installed over the published 1.0.0 / 0.2.1 keeps identity, settings, key state and the search | `Proven` |
| AC-008 | `DEL-05`, `DEL-06` (delivery's own run: `del-77-update-probe.ts`, 56 of 56) | 1.0.0 / 0.2.1 installed from a list; the real signed catalog then offers both updates (`DEL-05-02`); after Update they show 1.0.1 / 0.2.2 (`DEL-05-03`) with the same application ids, vault entries, settings, model choice and the saved search. With the released packages: the box names the app and shows the address (`DEL-06-01`, `DEL-06-03`), Cancel opens nothing, Open hands the address over once, "Don't ask again" holds; 9 opener calls, none from a cancel | `Proven` (test listing for the old versions; model and Tavily stand-ins; the opener was a recorder) |
| AC-009 | the message to the manager | Published rather than "ready" (deviation 1); states the older-version effect as read, not tried, and what remains | `Done` |
| AC-010 | — | Not run | `Accepted Unverified Risk (DEC-011)` |

- User check needed: `No`.

## Release Decision

- Decision: `Stable`: Proofline 0.2.2 and Lead Radar 1.0.1 (versions set by the implementation, `DEC-003`).
- Decided by: the founder (words above); REQ-004.

## Docs Sync Result

- `docs-sync-report.md`: `Updated` (Proofline `RELEASE.md` step 4: every release is followed by a listing pull request). The implementation's and API/E2E's updates were checked and accepted.

## Ticket State Transition

- Ticket moved to `tickets/done/sdk-links`: `Yes` (`DR-002`). Proofline's `TESTING.md` no longer names the in-progress path and names the new update probe.

## Version / Tag / Release Commit

- Proofline: `package.json` 0.2.2; tag `v0.2.2` on `5b6952b`.
- Lead Radar: `package.json` 1.0.1; tag `v1.0.1` on `246f0ca`.

## Repository Finalization

- Bootstrap context source: `handoff.md`.
- Proofline: ticket branch `codex/sdk-links` pushed (`c7dcb6d`, then `5b6952b` with delivery's documents); `origin/main` still `ff15308` at the merge; fast-forwarded to `5b6952b` and pushed. A records commit with this report follows on both; its SHA is in the delivery message.
- Lead Radar: ticket branch pushed (`246f0ca`); `origin/main` still `06bf650`; fast-forwarded to `246f0ca` and pushed.
- Before every push: tree scan / `check_secrets.sh` and the file-name checks, clean; gitleaks over the new commits, no leaks.
- User's checkouts of the target branch: Lead Radar `/home/autobyteus/workspace/.codex/worktrees/autobyteus-lead-radar` fast-forwarded to `246f0ca`. Proofline `/home/autobyteus/workspace/autobyteus-proofline` is fast-forwarded after the records commit (result in the delivery message).
- Repository finalization status: `Completed`.

## Release / Publication / Deployment

- Applicable: `Yes`. Method: `Project Release Guide`.
- Proofline: `git tag v0.2.2` and push; `release` workflow run `47884655104` (`verify` then `release`, both green). Published 2026-12-07 17:57:06 UTC: `proofline-0.2.2.tar.gz` (108 186 bytes, SHA-256 `3c0d112362485c711fe4aa99a6bde181031a47966bf1bb5d574b42dcfa3b28c5`) and `.sha256`; `sha256sum -c` OK; 23 entries, none outside `applications/proofline/` and `README.md` (`DEL-03`).
- Lead Radar: checks before tagging from a fresh clone, the file kept, `git tag v1.0.1`, `gh release create` with that file and `release-notes.md`. Published 2026-12-07 17:57:27 UTC: `lead-radar-1.0.1.tar.gz` (47 900 bytes, SHA-256 `a5277567ac46f096d391d4480e758849a62772f6d7d29d33ac860a8ee60640d5`) and `.sha256`; downloaded bytes equal the checked file; `./LICENSE` inside (`DEL-02`).
- Listing: https://github.com/AutoByteus/autobyteus-applications/pull/4 (`version`, `packageUrl`, `sha256` of both entries; `requires` unchanged): local tests 15 of 15, `check-listing` OK, GitHub `check` passed; squash-merged as `5ef62dad70` at 17:58:17 UTC; branch deleted (`DEL-04`).
- "Release the listing": run `47885219486` green on `5ef62dad70`, 17:59:20 UTC (the manager). Delivery downloaded the published catalog and verified its Ed25519 signature: `autobyteus/proofline` 0.2.2 and `autobyteus/lead-radar` 1.0.1 with the SHA-256s above (`DEL-05-catalog-check.log`).
- Failed pipeline jobs: none.

## Post-Finalization Cleanup

- Lead Radar: worktree `lead-radar-sdk-links` removed; branch `codex/sdk-links` deleted locally and on GitHub (merged).
- Proofline: worktree `proofline-sdk-links` and branch `codex/sdk-links` (local and GitHub) are removed after the commit that holds this report; the delivery message gives the result.
- Delivery's scratch `/tmp/ab77-del` removed after that. The scratch node of `AC-008` was stopped by the probe; no browser was opened.

## Environment Or Persisted-Data Transition Notes

- Persisted data: `Not Affected` (backend files and manifests unchanged). `API-10` shows the update keeping settings, key state and searches.

## Verification Checks

- `DEL-01-ci-runs.log`, `DEL-02-leadradar-checks-and-release.log`, `DEL-03-proofline-release.log`, `DEL-04-listing-pull-request.log`.
- `DEL-05-catalog-check.log`, `DEL-05-update-and-links-run.log`, `DEL-05-update-and-links-results.json.txt`, `DEL-05-*.png`, `DEL-06-*.png`, `DEL-06-xdg-open-recorder-calls.jsonl`.

## Rollback Criteria

- A published release is not edited and a tag is never moved: a defect is fixed in the next version. A user rolls back by installing the previous file over it (Proofline 0.2.1, Lead Radar 1.0.0; no schema change, settings and key stay). The catalog can be pointed back with a new listing pull request and another "Release the listing".

## Known Limits To State With The Release

- AutoByteus older than 1.5.15-beta.14 can still install or update to 0.2.2 / 1.0.1; its users would lose Proofline's Copy link and have dead links. Expected from reading, not tried (`DEC-011`; `FU-001`).
- Lead Radar's real-node case API-17 is red, as on 1.0.0 (`DEC-012`; `FU-005`, urgent, sent).
- The founder's own default browser was not reached (`DEC-009`).

## Final Status

- Verification complete: `Yes`: `AC-001`..`AC-009` proven or done; `AC-010` accepted unverified risk (`DEC-011`)
- Repository finalization complete: `Yes`
- Applicable release/deployment/rollout complete: `Yes`
- Applicable safe cleanup complete: `Yes` once the Proofline worktree is removed after this commit (see the delivery message)
- Unresolved blocker: none
- Successful terminal package eligible for return: `Yes`
- Terminal package sent to the Solution Designer: after cleanup, by message
