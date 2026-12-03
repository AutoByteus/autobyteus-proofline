# Handoff — autobyteus-application (autobyteus-50): Architecture Design Complete

- Result: `Architecture Design Complete`. Classified `task_size=Large`, `architectural_risk=High`, so the route is independent architecture review.
- Package: Project Task `autobyteus-50` (Project `project_f34a9537-07d7-449a-b78f-16368f1aa619`), "Make Proofline an installable AutoByteus application that also runs standalone, built outside the AutoByteus repository with the published SDK and devkit". Requested by `/project_task_manager` (run `project_task_manager_5def73d0ea524e15bf96b1b228286a1b`) at Ryan's direction.
- Current solution revision: `SR-004` (revised for ARCH-REV-001 AR-001..AR-006; see solution-revision-record.md SR-004)
- Repository: `/home/autobyteus/workspace/autobyteus-proofline`
  - remote `origin` = https://github.com/AutoByteus/autobyteus-proofline (public);
  - remote `hackathon` has push disabled.
- Branch: `codex/autobyteus-application` from `main` (= `22e161b`, the hackathon state). The finalization target is `origin/main`.
- Ticket folder: `/home/autobyteus/workspace/autobyteus-proofline/tickets/in-progress/autobyteus-application/`
- This repository is not the AutoByteus workspace. Its own `DESIGN.md`, `TESTING.md` and `RELEASE.md` are the hackathon versions, and this ticket rewrites them. The framework authorities are in `/home/autobyteus/workspace/autobyteus-workspace`:
  - `docs/custom-application-development.md`;
  - `autobyteus-server-ts/docs/modules/application_listing.md` and `secret_management.md`.

## Original request (summary)

Ryan: "Let's convert the Proofline also to an AutoByteus standalone application which could be installed." Done when:

- a released package from the app's own repository installs on a clean node;
- the evidence shows:
  - the Applications list;
  - the setup page with the secret in the vault;
  - a real dossier with at least one verified quote, and a chat answer;
- it starts standalone with its configuration;
- the tests pass, and the docs and a README are written;
- the design question is answered with evidence;
- follow-ups are recorded;
- the worktrees and branches are cleaned up.

Constraints:

- Never copy, print or commit a key.
- Keep what the hackathon entry points to: the slides, `eval/results/*` and both tags. No force-push and no history rewrite.
- Make no new product claims; keep the notices and the evaluation wording.
- Anything that needs Ryan's accounts is an owner action.

## Approval basis

DEC-001..DEC-004 were decided with the recommended options on Ryan's delegation: "So yeah I think you understand the better than me you were to sight" … "You will decide". DEC-005..DEC-008 and the SR-003 refinements were decided by the Solution Designer within the direction. See requirements-doc.md (Document Status, Decisions).

## Key design decisions (design-spec.md)

- The pipeline stays in the application backend and calls Token Factory (DEC-002 / D-02).
- Live progress uses the WebSocket route `/dossier`, one run per connection. Ask and full text are commands, and the status is a query (data contract C1..C6).
- Settings are read per request by one owner (`settings.js`). The model client is created from explicit `{apiKey, baseUrl, model}`, so the global `config` is gone.
- Clean-cut removal of `server.js`, `handlers.js`, `config.js`, `limits.js`, `/api/*` and NDJSON.
- The evaluation is a view of the one page (D-06). Source links are shown as copyable text because a node page cannot open popups (D-07).
- The live suite never handles the key (D-08). There is no run log (D-09).
- CI runs tests, the key scan, pack, and validate against a released AutoByteus AppImage. A `v*` tag publishes `proofline-<v>.tar.gz` and its SHA-256.

## Evidence

Probes on the released v1.5.15-beta.8 with the published devkit 0.1.1 showed:

- WebSocket frames stream incrementally;
- the worker reaches HTTPS (UniProt 200);
- the secret reads `NOT_SET`, and `resolveSecret` throws `NOT_SET`;
- storage is writable;
- a standalone page is not isolated.

Not provable standalone: the node's page isolation (RSK-003). Details are in investigation-notes.md and design-spec.md (Architecture Investigation Evidence).

## Open risks and owner actions

- RSK-001: standalone configuration (autobyteus-39 `autobyteus-app config`) is not released. Until it is, the standalone start shows only the no-key refusal.
- RSK-003: no AutoByteus release has install-from-a-file (autobyteus-46). The acceptance install waits for Ryan's beta.
- DEC-003 owner action: Ryan creates the key "proofline-autobyteus-tests" and enters it on the test node's setup page himself, before API/E2E.
- Follow-ups FU-001..FU-003 are in follow-ups.md.
- Next: architecture review of the SR-004 delta; on Pass, implementation.

## Route record

- 2026-12-03: `get_handoff_rules` → Large/High rule → `/architecture_reviewer`.
- 2026-12-03: ARCH-REV-001 Fail (AR-001..AR-006, Design Impact) received and verified; design revised (SR-004); `get_handoff_rules` → Large/High rule → `/architecture_reviewer` (round 2).
- 2026-12-03: API/E2E round 1 asked for an evidence decision on the real-model criteria. DEC-010: the stand-in is accepted for this round as `Accepted Unverified Risk`; Ryan's owner check is required before close. `get_handoff_rules` → Evidence Decision rule → `/api_e2e_engineer`.
