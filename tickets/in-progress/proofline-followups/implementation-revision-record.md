# Implementation Revision Record — Proofline 0.2.1 follow-ups (autobyteus-59)

The current code and `implementation-handoff.md` remain authoritative. This record holds the baseline and, later, each implementation round's delta.

## Revision Index

| Revision ID | Triggering Role / Report / Round | Finding IDs | Classification | Related Revision IDs | Result |
| --- | --- | --- | --- | --- | --- |
| IR-001 | Solution Designer, `design-spec.md`, round 1 (direct route, Medium / Low) | N/A | `Initial Baseline` | `SR-003` | Code `19077b6`; 123 tests pass; build and `validate` pass on the beta.10 engine; handed to `/api_e2e_engineer` |

## Revision Entries

### IR-001 — Source links in a node, key messages per action, steadier browser start, version 0.2.1

- Triggering role, report path, and round: Solution Designer, "Architecture Design Complete: autobyteus-59", `design-spec.md` at SR-003, round 1.
- Triggering finding IDs: `N/A`.
- Classification: `Initial Baseline`.
- Prior authoritative result: `N/A`.
- Current authoritative result: the code at commit `19077b67dafde4147b875920fa549ddc642d3baa` (branch `codex/proofline-followups`, on `b7825e9`, base `origin/main` `136fbfa`), with the evidence of the commit that holds this record.
- Related solution revision IDs: `SR-003` (requirements approved at SR-002/SR-003; REQ-006 refined in SR-003).
- Related architecture-review revision IDs: `N/A` (direct route: no independent architecture review).
- Related code-review revision IDs: `N/A` (direct route).
- Related API/E2E revision IDs: `N/A`.
- Related delivery revision IDs: `N/A`.
- Why this baseline or implementation revision is recorded: the first implementation of the approved design, in its change sequence (backend, page, browser helper, version and documents).
- Approved behavior or requirement IDs affected: BEH-001..BEH-005; REQ-001..REQ-006 (REQ-007..REQ-010 are release and node steps owned by delivery and others).
- Implementation delta:
  - Backend: `errors.js` builds the `KEY_NOT_SET` message from the refused action (`run`, `ask`, `readFullText`); `dossier-route.js` and `commands.js` pass `action`; the code and `KEY_UNAVAILABLE` are unchanged.
  - Page: `links.js` owns `linksOpen` (`self.origin !== 'null'`), `sourceTitle` (a link where links open, else plain text), `urlLine` with the label **Copy link**. New `setup-status.js` owns the status read (`refreshSetupStatus`, `isKeyRefusal`), moved out of `main.js`. Run, question and full text show the refusal's message and refresh the status on a key refusal. Citation numbers jump to their claim cards. Two `.node-note` paragraphs (hidden by default) are shown when `!linksOpen`.
  - Browser helper: spawn env `DBUS_SESSION_BUS_ADDRESS=disabled:`, default start bound 45 s; the two retry tests use `attempts: 3` and the default bound; a new test pins the env.
  - Version 0.2.1 (`package.json`, `package-lock.json`, the pin in `test/manifest.test.js`); `DESIGN.md`, `README.md` and `TESTING.md` state the changed texts and bounds.
  - Decisions made while implementing (all inside the design): see "Important Assumptions" in the handoff (claim-card ids carry the answer's number; the node notice appears under both existing notices; a focus tint marks the cited claim).
- Changed files or areas: 25 files (24 modified, 1 new: `src/page/setup-status.js`), listed in `evidence/IMP-05-scope-and-preservation.log`.
- Local validation and result: IMP-01..IMP-07, all pass (the handoff's Checks Run). Mutation checks: 15 of 17 caught, the other two explained (IMP-02).
- Next recipient or routing: `/api_e2e_engineer` (Medium / Low, direct route, lightweight implementation self-review done).
- Remaining limitations or risks: the real sandboxed frame, the real clipboard in it, the update path and Ryan's real-model run are not proven here (handoff, "Not run"). Two follow-ups recorded in `follow-ups.md` (FU-001, FU-002).
