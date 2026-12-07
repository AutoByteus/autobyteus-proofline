# Handoff — autobyteus-77 (sdk-links): Architecture Design Complete

- Package: `sdk-links`, Project Task `autobyteus-77` in Project `project_f34a9537-07d7-449a-b78f-16368f1aa619`
- Requested by: `/project_task_manager` (run `project_task_manager_5def73d0ea524e15bf96b1b228286a1b`), relaying the founder's go
- Classification: `Architecture Design Complete`, `task_size=Medium`, `architectural_risk=Low`, so direct implementation (no architecture review)
- Current SR: `SR-003` (adds AC-010 and the publishing-word rule; app behavior unchanged)
- Approval: requirements `Approved`. The founder decided DEC-001 (Copy link removed), DEC-006 (correct wrong rule-file sentences) and DEC-007 (skip the real-Tavily pre-release search for Lead Radar 1.0.1), in his words quoted in the requirements. The rest was decided by the Solution Designer within the direction, with the user informed.

## Original request (summary; the Task text is authoritative)

- Rebuild Lead Radar and Proofline with Application SDK and devkit 0.1.2 (minimum AutoByteus 1.5.15-beta.14) and release each with a higher version, through its own release process.
- Open one listing PR to `AutoByteus/autobyteus-applications`; the manager runs "Release the listing".
- READMEs: Lead Radar loses the Codex/autobyteus-55 line, and both state the minimum AutoByteus version.
- Proofline: its sources become real links inside a node.
- **Publish nothing** (no tag pushed, no GitHub release, no listing merge) until the manager says so. Tell the manager as soon as both apps are ready to publish.
- Constraints:
  - scratch node and scratch data only, never node 8001 or the founder's nodes, agents, accounts or browser;
  - never print, copy or commit a key;
  - keep the product claims as shipped.

## Workspaces

| Repository | Worktree | Branch | Base | Finalization target |
| --- | --- | --- | --- | --- |
| Proofline (`AutoByteus/autobyteus-proofline`) | `/home/autobyteus/workspace/.codex/worktrees/proofline-sdk-links` | `codex/sdk-links` (no upstream yet) | `origin/main` `ff15308` | `origin/main` |
| Lead Radar (`AutoByteus/autobyteus-lead-radar`) | `/home/autobyteus/workspace/.codex/worktrees/lead-radar-sdk-links` | `codex/sdk-links` (no upstream yet) | `origin/main` `06bf650` | `origin/main` |

The ticket folder lives only in the Proofline worktree: `tickets/in-progress/sdk-links/`. Lead Radar has no tickets folder; its commits cite `autobyteus-77`.

## Documents

- Requirements: `/home/autobyteus/workspace/.codex/worktrees/proofline-sdk-links/tickets/in-progress/sdk-links/requirements-doc.md`
- Investigation: `/home/autobyteus/workspace/.codex/worktrees/proofline-sdk-links/tickets/in-progress/sdk-links/investigation-notes.md`
- Design: `/home/autobyteus/workspace/.codex/worktrees/proofline-sdk-links/tickets/in-progress/sdk-links/design-spec.md`
- Revision record: `/home/autobyteus/workspace/.codex/worktrees/proofline-sdk-links/tickets/in-progress/sdk-links/solution-revision-record.md`
- Follow-ups: `/home/autobyteus/workspace/.codex/worktrees/proofline-sdk-links/tickets/in-progress/sdk-links/follow-ups.md` (FU-001, FU-002; not yet sent)

## What implementation does (design spec: "Final File Responsibility Mapping", "Change / Refactor Sequence")

- **Proofline:**
  - deps `^0.1.2` and version 0.2.2;
  - `sourceTitle` → `sourceLink`, which always returns an anchor;
  - remove the URL text, Copy link, the node notice, `data-copy` and the dead CSS;
  - page tests rewritten to AC-004 (they fail first);
  - `ci.yml` pin `v1.5.15-beta.14`;
  - README, DESIGN.md and TESTING.md wording as given in the design.
- **Lead Radar:** deps `^0.1.2` and version 1.0.1; README lines 18 and 37.
- Then each repository's local checks (design, Change / Refactor Sequence, steps 1–3).

## Expected later (other roles)

- API/E2E, on a scratch beta.14 node (arm64 AppImage), from the built files:
  - AC-002 and AC-003: the box, Cancel, Open, "Don't ask again";
  - AC-007: an update from 1.0.0 / 0.2.1 keeps settings, key and data;
  - AC-006's checks, including Lead Radar's real-node suite with its Tavily stand-in (DEC-007, DEC-010).
- API/E2E also runs AC-010. On a scratch **beta.13** node with 0.2.1 / 1.0.0 installed, install 0.2.2 / 1.0.1 from the file over them. Record whether the node accepts the package, and that clicks open nothing. This is a fact for the founder, not a gate.
- Delivery: merge and push `main`; build and check the release files; open the listing PR as a draft (DEC-008); tell the manager "ready to publish" (AC-009).
  - The report must say whether AutoByteus older than beta.14 can still install or update to 0.2.2 / 1.0.1 (expected yes, by reading; AC-010 measures it). If it can, those users lose Proofline's Copy link and have dead links.
  - The word to publish is the manager's, or the founder's own wherever he says it; his words are then reported to the manager. "Release the listing" stays the manager's.
  - After the word: publishing and AC-008.
- Not exercised by design (DEC-009): the packaged desktop window handing a URL to a real default browser. The founder confirms his own app.

## Open risks

- RSK-001 / FU-001: nodes older than beta.14 are offered the update, and links do nothing there (no copy fallback, by the founder's decision).
- RSK-002 / DEC-008: Proofline's listing `sha256` is known only after its release workflow runs.
- DEC-010: whether Lead Radar's real-node suite still needs a Codex login on beta.14. The founder's `~/.codex/auth.json` is not used.

## Route

`get_handoff_rules`: the Small/Medium + Low rule leads to `/implementation_engineer`. Sent 2026-12-07.
