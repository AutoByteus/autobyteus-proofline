# Handoff Summary — proofline-followups (autobyteus-59)

Delivery round `DR-001`. Read with `release-deployment-report.md` (the integration, verification, release decision and release record), `docs-sync-report.md` and `delivery-revision-record.md`. This summary is written before the merge and updated after each step (see "Where the release stands").

## What this ticket delivers

Proofline 0.2.1, the follow-ups of the first release (autobyteus-50), released and offered as a catalog update:

- **A source can be reached from inside AutoByteus.** The node's sandbox cannot open a link, so inside a node a source's title is plain text, every source shows its URL as selectable text with a **Copy link** button (claims, the sources list, full-text papers, answer citations), a one-sentence notice says to paste the link into a browser, and an answer's citation number leads to its claim card. Standalone, titles stay links. The sandbox and the page's isolation are unchanged.
- **The missing-key message names its action** ("…to run a dossier", "…to ask a question", "…to read full papers"), the full-text area shows it, and after a key refusal the page reads the status again so the setup note appears or goes.
- **CI is steadier.** The test browser starts without D-Bus within 45 s, and the retry tests leave the real browser the full start budget.

The version is 0.2.1 (`package.json`, lockfile); the manifest, the configuration fields, the workflows and the pipeline are unchanged.

## Classification and route

`task_size` `Medium`, `architectural_risk` `Low`, route `Direct Low-Risk` (preserved from the Solution Designer): implementation (`IR-001`), API/E2E (`API-REV-001`, `Pass`, 94.7%), delivery. No architecture review and no code review on this route (`Not Applicable`).

## Verified

- Judged from the evidence in `release-deployment-report.md` (Verification table): `AC-001` to `AC-005` are `Proven` in the node's real frame (real clicks, the real X clipboard, the real worker and vault, beta.10: 57 `PASS`, 0 `FAIL`) and on the devkit's standalone host in real Chromium (7 of 7); the mutation check found three gaps in the new tests and API/E2E closed them (`0d38a4d`). Not proven here and assigned: `AC-006`'s CI run list (delivery, after the push), `AC-007` (the release and the listing pull request), `AC-008` (the update through the catalog, after the manager's "Release the listing"), `AC-009` (Ryan's own real-model run, `DEC-001`), `AC-010` (waiting for the devkit `config` command: npm has `0.1.1` only).
- Delivery reran the release's own checks from a fresh clone of the head (`DEL-01`): `npm test` 123 of 123 three times, 0 skipped, one `# browser helper:` line per run (the helper test's own stand-in); file names, tree scan, gitleaks clean; `validate` with beta.8 and beta.10; the built package equals the one built from the tested commit.
- A pre-existing flake found by API/E2E, `FU-003` (urgent by the rule, already sent): the test "a browser that ignores SIGTERM is ended with SIGKILL…" fails on a slow machine at the same rate on the base (9 of 30 under four times the load, 0 of 30 quiet). A red `verify` that names this test is rerun; any other red test is a finding.

## Docs updated by delivery

`TESTING.md`: three probe-script pointers named `tickets/*/probes/`, which matches no folder; they now name the folders. `README.md`, `DESIGN.md` and `TESTING.md` were already updated to the final behavior by the implementation and API/E2E; delivery read them against the evidence: accurate. `RELEASE.md`: no change. Details in `docs-sync-report.md`.

## Where the release stands

See "Release / Publication / Deployment" in `release-deployment-report.md`; this section is updated after each step. Not yet done at the time of writing: the push, the merge, the tag, the release and the listing pull request.

## Open items and follow-ups

- `AC-006` (CI run list), `AC-007` (release and listing pull request), `AC-008` (the update through the catalog) and `AC-009` (Ryan's run) are open until the steps above are done; `AC-010` is recorded as waiting.
- Follow-ups in `follow-ups.md`: `FU-001`, `FU-002`, `FU-004`, `FU-005` (not urgent) and `FU-003` (urgent, sent by the Solution Designer); the Solution Designer sends the rest when the ticket leaves the team.

## Where things are

- Ticket folder: `/home/autobyteus/workspace/.codex/worktrees/proofline-followups/tickets/in-progress/proofline-followups/` (stays in progress until the open items are done; it moves to `tickets/done/` in the round that ends `Delivery Completed`).
- Worktree `/home/autobyteus/workspace/.codex/worktrees/proofline-followups`, branch `codex/proofline-followups`; finalization target `origin/main` of `AutoByteus/autobyteus-proofline`; the user's checkout `/home/autobyteus/workspace/autobyteus-proofline` stays on `main`.
