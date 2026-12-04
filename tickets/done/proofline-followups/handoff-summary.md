# Handoff Summary — proofline-followups (autobyteus-59)

Delivery rounds `DR-001` (release) and `DR-002` (closing). Read with `release-deployment-report.md` (the integration, verification, release decision and release record), `docs-sync-report.md` and `delivery-revision-record.md`. Updated in `DR-002`: `v0.2.1` is released and offered by the signed catalog, the update path from 0.2.0 was observed, and the ticket is archived; two criteria are recorded as waiting.

## What this ticket delivers

Proofline 0.2.1, the follow-ups of the first release (autobyteus-50), released and offered as a catalog update:

- **A source can be reached from inside AutoByteus.** The node's sandbox cannot open a link, so inside a node a source's title is plain text, every source shows its URL as selectable text with a **Copy link** button (claims, the sources list, full-text papers, answer citations), a one-sentence notice says to paste the link into a browser, and an answer's citation number leads to its claim card. Standalone, titles stay links. The sandbox and the page's isolation are unchanged.
- **The missing-key message names its action** ("…to run a dossier", "…to ask a question", "…to read full papers"), the full-text area shows it, and after a key refusal the page reads the status again so the setup note appears or goes.
- **CI is steadier.** The test browser starts without D-Bus within 45 s, and the retry tests leave the real browser the full start budget.

The version is 0.2.1 (`package.json`, lockfile); the manifest, the configuration fields, the workflows and the pipeline are unchanged.

## Classification and route

`task_size` `Medium`, `architectural_risk` `Low`, route `Direct Low-Risk` (preserved from the Solution Designer): implementation (`IR-001`), API/E2E (`API-REV-001`, `Pass`, 94.7%), delivery. No architecture review and no code review on this route (`Not Applicable`).

## Verified

- Judged from the evidence in `release-deployment-report.md` (Verification table): `AC-001` to `AC-005` are `Proven` in the node's real frame (real clicks, the real X clipboard, the real worker and vault, beta.10: 57 `PASS`, 0 `FAIL`) and on the devkit's standalone host in real Chromium (7 of 7); the mutation check found three gaps in the new tests and API/E2E closed them (`0d38a4d`). Delivery proved the rest after the push: `AC-006` (four consecutive green CI runs, `DEL-03`) and `AC-007` (the release and the listing pull request, `DEL-02`, `DEL-04`). `DR-002` proved `AC-008` (the update through the catalog, `DEL-05`). Waiting: `AC-009` (Ryan's own real-model run, `DEC-001`), `AC-010` (the devkit `config` command: npm has `0.1.1` only).
- Delivery reran the release's own checks from a fresh clone of the head (`DEL-01`): `npm test` 123 of 123 three times, 0 skipped, one `# browser helper:` line per run (the helper test's own stand-in); file names, tree scan, gitleaks clean; `validate` with beta.8 and beta.10; the built package equals the one built from the tested commit.
- A pre-existing flake found by API/E2E, `FU-003` (urgent by the rule, already sent): the test "a browser that ignores SIGTERM is ended with SIGKILL…" fails on a slow machine at the same rate on the base (9 of 30 under four times the load, 0 of 30 quiet). A red `verify` that names this test is rerun; any other red test is a finding.

## Docs updated by delivery

`TESTING.md`: three probe-script pointers named `tickets/*/probes/`, which matches no folder; they now name the folders (`DR-002` changed the one that names this ticket's probes to `tickets/done/proofline-followups/probes/` and added a Node Validation bullet, "An update through the catalog": the two-listing technique, the `.env` PEM caveat, the card's wording). `README.md`, `DESIGN.md` and `TESTING.md` were already updated to the final behavior by the implementation and API/E2E; delivery read them against the evidence: accurate. `RELEASE.md`: no change. Details in `docs-sync-report.md`.

## Where the release stands

Details and evidence: `release-deployment-report.md`, `evidence/DEL-01`..`DEL-04`.

- **Merged:** ticket branch `63401ab` into `origin/main` as `a99ec64` (`--no-ff`, a detached temporary working tree; the user's checkout stayed on `main`), then the records commit. `ci` on both: success, 123 tests, 0 skipped.
- **Released:** tag `v0.2.1` on `a99ec64`; the `release` workflow (run `47327372531`: `verify` then `release`, both green) published https://github.com/AutoByteus/autobyteus-proofline/releases/tag/v0.2.1 on 2026-12-04 at 11:42 UTC with `proofline-0.2.1.tar.gz` (108 114 bytes, SHA-256 `ab9ec810a2955537eac597694bc427ed4556c632b5c65e0fa71797570536a9fd`) and its `.sha256`. Checked: `sha256sum -c` OK; 23 entries, only `README.md` and `applications/proofline/…`; the content equals a rebuild from the tag and the package built from the tested commit.
- **CI (`AC-006`):** four consecutive green runs on the new helper (branch `47326932681`, `main` `47327172600`, the release's `verify` `47327372531`, `main` after the records merge `47328454972`), each 123 of 123, 40.8 to 45.3 s, with only the helper test's own stand-in line and no real recovered start; the real linux-x64 engine step passed. The base helper had failed the same test twice on GitHub (`47270799219`, `47310609414`: "no DevTools answer … in 20 s", D-Bus errors).
- **Listing:** pull request https://github.com/AutoByteus/autobyteus-applications/pull/3 (`version`, `packageUrl`, `sha256` of the `autobyteus/proofline` entry only) was merged by the manager (squash `7081c6a257`, 2026-12-04 11:52 UTC), who ran "Release the listing" (run `47329049605`, green). The published signed listing offers Proofline 0.2.1 with the release's SHA-256.
- **The update path (`AC-008`, `DEL-05`):** on a beta.10 node, Proofline 0.2.0 (installed from a test listing holding the released 0.2.0 file, because the signed list no longer offers it) was updated through the REAL signed catalog: the card offered "0.2.1 available" and "Update to 0.2.1"; after Update the version is 0.2.1, the application kept its id and package, the key still shows `Set` with the same vault entry, the model is unchanged, the page is the 0.2.1 page (notices 0 to 2, source-title links 17 to 0) and a dossier works with the old key and model. Fake key and a model stand-in; no real key.

## Open items and follow-ups

- `AC-009` (Ryan's own real-model run, `DEC-001`): waiting for his run, recorded with the reason as the Solution Designer's closing rule allows. The catalog offers 0.2.1; he updates or installs Proofline on his beta.10, enters his key on the setup page and runs a dossier (at least one verified quote), a question and a full-text read. The Solution Designer relays his result.
- `AC-010` (`FU-007` of autobyteus-50, the devkit `config` command): waiting; npm has `@autobyteus/application-devkit` `0.1.1` only (`0.0.0-stage`, `0.1.1`; checked 2026-12-04).
- Follow-ups in `follow-ups.md`: `FU-001`, `FU-002`, `FU-004`, `FU-005` (not urgent), `FU-003` (urgent, sent by the Solution Designer) and **`FU-006`** (new, Ryan's idea: opt-in automatic updates of applications installed from the catalog, with settings, key and data kept; a platform feature, out of scope of the original catalog ticket). The Solution Designer sends the rest when the ticket leaves the team. `FU-003`: a red `verify` that names the SIGTERM test is rerun; any other red test is a finding.
- Not observed by anyone: the macOS and Windows clipboard; the update from 0.2.0 installed from the signed catalog itself (the update step did use the real catalog).

## Where things are

- Ticket folder: `/home/autobyteus/workspace/.codex/worktrees/proofline-followups/tickets/done/proofline-followups/` (archived in `DR-002`); on `origin/main` as `tickets/done/proofline-followups/`.
- Repository `AutoByteus/autobyteus-proofline`; the user's checkout `/home/autobyteus/workspace/autobyteus-proofline` stays on `main` and is brought up to date after the last push.
- Release `v0.2.1`: https://github.com/AutoByteus/autobyteus-proofline/releases/tag/v0.2.1 (tag on `a99ec64`).
