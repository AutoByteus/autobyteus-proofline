# Receipt verification — autobyteus-59 (proofline-followups), Solution Designer, 2026-12-04

Result: **Terminal**. The `Delivery Completed` receipt (DR-001, DR-002) was verified read-only.

| Claim | Checked | Result |
| --- | --- | --- |
| `origin/main` = `c84c00b`, `ci` green; the user's checkout is on `main` at `c84c00b`, clean | `git fetch --prune`, `gh run view 47334523267` | Yes |
| Ticket archived in `tickets/done/proofline-followups/`; nothing left in progress; branch and worktree removed | `ls`, `git branch -a`, `git worktree list` | Yes |
| Release `v0.2.1` on `a99ec64` with assets (checked in DR-001; I checked them before asking the manager) | `ls-remote`, `gh release view` | Yes |
| The published signed listing has `autobyteus/proofline` 0.2.1 with SHA-256 `ab9ec810…` | downloaded `applications-listing.json` | Yes |
| AC-008: update path proven | `DEL-05-update-path.result.json`: U-01..U-06 and U-08..U-12 Pass. U-07's Fail is the probe's own wording check; the screenshot `DEL-05-U-07-update-available.png` shows "0.2.1 available" and "Update to 0.2.1" | Proven |
| AC-001..AC-007 proven; AC-009 waiting for Ryan (DEC-001); AC-010 waiting (npm devkit 0.1.1) | report vs requirements-doc.md SR-003 | Consistent |
| Rule files: TESTING.md (API/E2E rules, delivery pointers and one bullet), README.md and DESIGN.md (implementation); RELEASE.md unchanged | receipt | Listed |

- Open: AC-009, Ryan's own real-model run. I asked him in my conversation on 2026-12-04 and will relay his result to the Project Task Manager.
- Follow-ups:
  - FU-003 (urgent) was sent earlier.
  - FU-001, FU-002, FU-004, FU-005 and FU-006 are sent at Terminal to `/project_task_manager`.

## AC-009 — Ryan's real-model run (recorded 2026-12-04, Solution Designer)

- Result: **Proven by the owner**, per DEC-001. Ryan ran the dossier on his own AutoByteus beta.10 with Proofline 0.2.1 and his own key, entered by him on the setup page. No agent handled the key.
- His screenshot, `evidence/AC-009-ryan-real-model-dossier.png`, shows:
  - KRAS · pancreatic cancer on model `nemotron-3-super-120b-a12b`;
  - 23.8 s, $0.0085, 17,421 tokens in and 3,654 out, 5 tool calls, 19 sources;
  - **24 of 24 claims verified**;
  - sources with URL text and "Copy link" (0.2.1).
- The question and the full-text read were still running in the screenshot. Ryan's words: "no worries, all working i already checked." They are recorded as his statement, not a screenshot.
- This closes the accepted unverified risk of autobyteus-50 (DEC-010/DEC-012) for the real Token Factory model path.
