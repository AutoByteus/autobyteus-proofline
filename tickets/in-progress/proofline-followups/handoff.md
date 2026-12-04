# Handoff — proofline-followups (autobyteus-59): Architecture Design Complete

- Result: `Architecture Design Complete`, `task_size=Medium`, `architectural_risk=Low` → direct implementation (handoff rules).
- Package: Project Task `autobyteus-59` (Project `project_f34a9537-07d7-449a-b78f-16368f1aa619`), from `/project_task_manager` (run `project_task_manager_5def73d0ea524e15bf96b1b228286a1b`), at Ryan's direction.
- Current solution revision: `SR-003`.
- Repository `AutoByteus/autobyteus-proofline`:
  - worktree `/home/autobyteus/workspace/.codex/worktrees/proofline-followups`;
  - branch `codex/proofline-followups`, from `origin/main` `136fbfa`;
  - finalization target `origin/main`.
  The user's checkout `/home/autobyteus/workspace/autobyteus-proofline` stays on `main`. Do not work there.
- Ticket folder: `<worktree>/tickets/in-progress/proofline-followups/`

## Request (summary)

Proofline 0.2.1, released and offered as a catalog update.

The manager's order:
1. Make sources reachable inside AutoByteus: an isolated page cannot open links, so show URL text and "Copy link", say so in a notice, and do not weaken isolation.
2. FU-006: the missing-key message names the action, and the page refreshes `status` after a refusal.
3. FU-009: the flaky browser-start test.
4. Release v0.2.1, open the listing PR for 0.2.1, and tell the manager, who runs "Release the listing". Then verify the update path on a beta.10 test node.

FU-007 (keyed standalone) waits for a devkit with `config` on npm. FU-008 (the real model) is Ryan's own run after the release (DEC-001).

Constraints:
- Never print, copy or commit a key.
- Keep the product claims as shipped.
- Commit only your own paths: `git add -- <paths>`, then `git commit --only -- <paths>`, with your role in the message.

## Approval

- DEC-001 is Ryan's: "…we should first make it available in the application, then I can just put the key there, right? Then I can test."
- The rest are the Solution Designer's within the direction, with Ryan informed.

## Key design points (design-spec.md)

- `links.js` owns `linksOpen = self.origin !== 'null'` (probed). Inside a node, source titles are plain text next to the URL text and **Copy link**. Citation numbers jump to their claim cards. A node-only notice explains how to open a source.
- `errors.js` builds an action-specific `KEY_NOT_SET` message (`run`, `ask`, `readFullText`), named by the route and the commands.
- A new `setup-status.js` owns the status read. The run, chat and full text call `refreshSetupStatus()` on a key refusal, and full text shows the key message.
- Browser helper: default start bound 45 s, and a spawn env without D-Bus. The retry tests use `attempts: 3` and the default bound.

## Open

- RSK: the update path is used for the first time (a platform finding if it fails).
- FU-007 waits for npm.
- REQ-009 waits for Ryan after the release.

## Route record

- 2026-12-04: `get_handoff_rules` → Small/Medium + Low rule → `/implementation_engineer`.
