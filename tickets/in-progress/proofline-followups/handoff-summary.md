# Handoff Summary — proofline-followups (autobyteus-59)

Delivery round `DR-001`. Read with `release-deployment-report.md` (the integration, verification, release decision and release record), `docs-sync-report.md` and `delivery-revision-record.md`. Updated after the release: `v0.2.1` is published and the listing pull request is open; two criteria wait for steps that are not delivery's.

## What this ticket delivers

Proofline 0.2.1, the follow-ups of the first release (autobyteus-50), released and offered as a catalog update:

- **A source can be reached from inside AutoByteus.** The node's sandbox cannot open a link, so inside a node a source's title is plain text, every source shows its URL as selectable text with a **Copy link** button (claims, the sources list, full-text papers, answer citations), a one-sentence notice says to paste the link into a browser, and an answer's citation number leads to its claim card. Standalone, titles stay links. The sandbox and the page's isolation are unchanged.
- **The missing-key message names its action** ("…to run a dossier", "…to ask a question", "…to read full papers"), the full-text area shows it, and after a key refusal the page reads the status again so the setup note appears or goes.
- **CI is steadier.** The test browser starts without D-Bus within 45 s, and the retry tests leave the real browser the full start budget.

The version is 0.2.1 (`package.json`, lockfile); the manifest, the configuration fields, the workflows and the pipeline are unchanged.

## Classification and route

`task_size` `Medium`, `architectural_risk` `Low`, route `Direct Low-Risk` (preserved from the Solution Designer): implementation (`IR-001`), API/E2E (`API-REV-001`, `Pass`, 94.7%), delivery. No architecture review and no code review on this route (`Not Applicable`).

## Verified

- Judged from the evidence in `release-deployment-report.md` (Verification table): `AC-001` to `AC-005` are `Proven` in the node's real frame (real clicks, the real X clipboard, the real worker and vault, beta.10: 57 `PASS`, 0 `FAIL`) and on the devkit's standalone host in real Chromium (7 of 7); the mutation check found three gaps in the new tests and API/E2E closed them (`0d38a4d`). Delivery proved the rest after the push: `AC-006` (four consecutive green CI runs, `DEL-03`) and `AC-007` (the release and the listing pull request, `DEL-02`, `DEL-04`). Still open: `AC-008` (the update through the catalog, after the manager's "Release the listing"), `AC-009` (Ryan's own real-model run, `DEC-001`), `AC-010` (waiting for the devkit `config` command: npm has `0.1.1` only).
- Delivery reran the release's own checks from a fresh clone of the head (`DEL-01`): `npm test` 123 of 123 three times, 0 skipped, one `# browser helper:` line per run (the helper test's own stand-in); file names, tree scan, gitleaks clean; `validate` with beta.8 and beta.10; the built package equals the one built from the tested commit.
- A pre-existing flake found by API/E2E, `FU-003` (urgent by the rule, already sent): the test "a browser that ignores SIGTERM is ended with SIGKILL…" fails on a slow machine at the same rate on the base (9 of 30 under four times the load, 0 of 30 quiet). A red `verify` that names this test is rerun; any other red test is a finding.

## Docs updated by delivery

`TESTING.md`: three probe-script pointers named `tickets/*/probes/`, which matches no folder; they now name the folders. `README.md`, `DESIGN.md` and `TESTING.md` were already updated to the final behavior by the implementation and API/E2E; delivery read them against the evidence: accurate. `RELEASE.md`: no change. Details in `docs-sync-report.md`.

## Where the release stands

Details and evidence: `release-deployment-report.md`, `evidence/DEL-01`..`DEL-04`.

- **Merged:** ticket branch `63401ab` into `origin/main` as `a99ec64` (`--no-ff`, a detached temporary working tree; the user's checkout stayed on `main`), then the records commit. `ci` on both: success, 123 tests, 0 skipped.
- **Released:** tag `v0.2.1` on `a99ec64`; the `release` workflow (run `47327372531`: `verify` then `release`, both green) published https://github.com/AutoByteus/autobyteus-proofline/releases/tag/v0.2.1 on 2026-12-04 at 11:42 UTC with `proofline-0.2.1.tar.gz` (108 114 bytes, SHA-256 `ab9ec810a2955537eac597694bc427ed4556c632b5c65e0fa71797570536a9fd`) and its `.sha256`. Checked: `sha256sum -c` OK; 23 entries, only `README.md` and `applications/proofline/…`; the content equals a rebuild from the tag and the package built from the tested commit.
- **CI (`AC-006`):** four consecutive green runs on the new helper (branch `47326932681`, `main` `47327172600`, the release's `verify` `47327372531`, `main` after the records merge `47328454972`), each 123 of 123, 40.8 to 45.3 s, with only the helper test's own stand-in line and no real recovered start; the real linux-x64 engine step passed. The base helper had failed the same test twice on GitHub (`47270799219`, `47310609414`: "no DevTools answer … in 20 s", D-Bus errors).
- **Listing:** pull request https://github.com/AutoByteus/autobyteus-applications/pull/3 (`version`, `packageUrl`, `sha256` of the `autobyteus/proofline` entry only), ready for review, `check` green, `release` skipped by design. **The manager merges it and runs "Release the listing"** (the signed catalog then offers 0.2.1; #1 and #2 are already merged and ride the same release).

## Open items and follow-ups

- `AC-008` (the update from 0.2.0 to 0.2.1 through the catalog, key still `SET`, model unchanged): after the manager's "Release the listing", delivery checks it on a beta.10 test node. The manifest and the settings reader are byte-identical to 0.2.0 (static point).
- `AC-009` (Ryan's own real-model run, `DEC-001`): after the catalog offers 0.2.1, Ryan updates or installs Proofline, enters his key on the setup page and runs a dossier, a question and a full-text read. Delivery asks him and records the result.
- `AC-010` (`FU-007` of autobyteus-50, the devkit `config` command): recorded as waiting; npm has `@autobyteus/application-devkit` `0.1.1` only.
- Follow-ups in `follow-ups.md`: `FU-001`, `FU-002`, `FU-004`, `FU-005` (not urgent) and `FU-003` (urgent, sent by the Solution Designer): a red `verify` that names "a browser that ignores SIGTERM is ended with SIGKILL…" is rerun; any other red test is a finding. It has not occurred in delivery's runs.
- The ticket stays in `tickets/in-progress/proofline-followups/`; the round that ends `Delivery Completed` moves it to `tickets/done/proofline-followups/` and changes the one `TESTING.md` pointer that names its probes.

## Where things are

- Ticket folder: `/home/autobyteus/workspace/.codex/worktrees/proofline-followups/tickets/in-progress/proofline-followups/` (stays in progress until the open items are done; it moves to `tickets/done/` in the round that ends `Delivery Completed`).
- Worktree `/home/autobyteus/workspace/.codex/worktrees/proofline-followups`, branch `codex/proofline-followups`; finalization target `origin/main` of `AutoByteus/autobyteus-proofline`; the user's checkout `/home/autobyteus/workspace/autobyteus-proofline` stays on `main`.
