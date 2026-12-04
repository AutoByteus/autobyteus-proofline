# Solution Revision Record — Proofline as an AutoByteus application (autobyteus-50)

## Revision Index

| Revision ID | Phase | Trigger / Report / Round | Finding IDs | Prior Status | Current Status | Affected Behavior / Requirement IDs | Result |
| --- | --- | --- | --- | --- | --- | --- | --- |
| SR-001 | Requirements | Initial coherent baseline (Task autobyteus-50) | N/A | N/A | Ready for Approval | BEH-001..BEH-006, REQ-001..REQ-014, AC-001..AC-011 | Waiting for Ryan: DEC-001..DEC-004 |
| SR-002 | Requirements | Ryan's delegation; Task updates | N/A | Ready for Approval | Approved | DEC-001..DEC-004, REQ-014, REQ-015..REQ-019, AC-011..AC-015 | Approved; repository created |
| SR-003 | Design (+ requirement refinements) | Architecture design and probes on v1.5.15-beta.8 | N/A | Approved | Design Ready | DEC-003, DEC-007, REQ-009, REQ-019, AC-004, AC-015; design D-02..D-09 | Ready for architecture review |
| SR-004 | Design (revision) | ARCH-REV-001 Fail | AR-001..AR-006 | Design Ready (SR-003) | Design Ready | DS-001, C2, C3, C4, interface table, REQ-002/AC-002 wording | Ready for architecture review round 2 |
| SR-005 | Requirements (refinement after delivery) | Ryan's decision DEC-011 | N/A | Approved | Approved | REQ-010, AC-008, AC-015, DEC-011 | Keyed standalone run moved to FU-007 |
| SR-006 | Requirements (closing decision) | Ryan's decision DEC-012 | N/A | Approved | Approved | DEC-010, DEC-012 | Owner check is no longer a closing gate; FU-008 |

## Revision Entries

### SR-001 — Requirements baseline

- Phase and classification: Requirements, `Initial Baseline`
- Trigger: Project Task autobyteus-50 (Ryan, 2026-12-03); investigation of the hackathon code at `22e161b`, the AutoByteus application docs and contracts, autobyteus-39's worktree, Lead Radar's design, and 21 recorded demo runs
- Triggering finding IDs: N/A
- Prior status: N/A
- Current status: requirements `Ready for Approval`; design not started
- IDs affected: all (baseline)
- Scenario basis: SCN-001..SCN-006, all `Supported Normal Scenario`
- Why recorded: first baseline for Ryan's decisions
- Canonical sections: requirements-doc.md (all), investigation-notes.md (all)
- Supplements: none
- Product design: none
- Intended behavior changed: N/A (baseline)
- Approval impact: pending. DEC-001..DEC-004 are `Needs user`; DEC-005..DEC-008 were decided by the Solution Designer within the direction
- Design/review basis: N/A
- Task size/risk: N/A
- Handoff: none yet
- Remaining gaps:
  - RSK-001: standalone configuration depends on autobyteus-39;
  - ASM-001, ASM-002: architecture probes.
- Next action: ask Ryan in this conversation; after his answers, approve and design

### SR-002 — Approved on Ryan's delegation; repository created; hackathon follow-ups carried

- Phase and classification: Requirements, `Refinement`
- Trigger:
  - Ryan's answer to DEC-001..DEC-004 (2026-12-03): "So yeah I think you understand the better than me you were to sight" … "You will decide".
  - Task updates from `/project_task_manager`: judging is over (about 16:40); the demo is shut down (17:39); the hackathon follow-ups were added as a Task comment.
- Prior status: Ready for Approval (SR-001)
- Current status: requirements `Approved`
- IDs affected:
  - DEC-001..DEC-004 decided with the recommended options;
  - REQ-014 and AC-011 relaxed to "keep the history and what the entry points to";
  - new REQ-015..REQ-019 and AC-012..AC-015 from hackathon FU-001, FU-003, FU-004, FU-012, FU-009;
  - Out Of Scope lists the follow-ups not carried, and those resolved without work (FU-002, FU-005, FU-011).
- Repository (DEC-001): `AutoByteus/autobyteus-proofline` created public at 17:40 CET. Pushed: `main` = `22e161b`, the tags `live-pre-ui-polish` and `live-at-cutoff` (unchanged commits), and the ticket branch `codex/autobyteus-application`.
- Intended behavior changed: Yes, refined within the direction (carried follow-ups). Approved by the Solution Designer on Ryan's delegation; Ryan informed.
- Remaining:
  - RSK-001: standalone configuration (autobyteus-39);
  - RSK-003: no AutoByteus release with install-from-a-file;
  - DEC-003 owner action: the test key, asked before validation.
- Next action: architecture design

### SR-003 — Architecture design; requirement refinements from the probes

- Phase and classification: Design (initial), with requirement `Refinement`
- Trigger: architecture design, and probes on the released AutoByteus v1.5.15-beta.8 with the published devkit 0.1.1 (scratch `/tmp/proofline-probe/`)
- Prior status: requirements Approved (SR-002); design not started
- Current status: requirements Approved (refined); design `Ready`
- Evidence:
  - WebSocket frames stream incrementally (RSK-002 resolved);
  - the worker reaches public HTTPS APIs;
  - the no-key path is `ApplicationConfigurationError` `NOT_SET`;
  - storage is writable;
  - a standalone page is not isolated.
  - Read: the test vault cannot hold an application's configuration secret.
- Requirement refinements (decided by the Solution Designer on Ryan's delegation; within the direction):
  - DEC-003: Ryan enters the test key into Proofline's configuration himself; no agent reads, holds or types it.
  - REQ-019 / AC-015: the live suite drives a configured instance and never handles the key.
  - REQ-009: hard stop 110 s stated.
  - DEC-007: the version lives in `package.json` and the tag (the manifest has no version).
  - AC-004: evidence is the received events (no run log, D-09).
- Design: design-spec.md. Data contract C1..C6, spines DS-001..DS-006, clean-cut removal of the demo server, env config and limits, decisions D-02..D-09.
- Follow-ups: FU-001..FU-003 (follow-ups.md)
- Task size/risk: Large / High → independent architecture review
- Remaining:
  - RSK-001: standalone configuration (autobyteus-39).
  - RSK-003: a beta with install-from-a-file.
  - Owner actions: the test key (DEC-003) and the beta.
- Next action: architecture review

### SR-004 — Design revised for ARCH-REV-001 (AR-001..AR-006)

- Phase and classification: Design, `Revision` (all findings Design Impact; no requirement gap)
- Trigger: ARCH-REV-001 Fail on SR-003 (`ba71365`); design-review-report.md
- Each finding was verified against the hackathon code before the revision:
  - `agent.js` emits without awaiting;
  - the hard stop and the `TIMEOUT` mapping were in `handlers.js` l.42/51;
  - the full-text cache is module memory (`fulltext/index.js` l.13);
  - `request` retries 3 times per attempt, and `chatJson` makes 2 attempts.
- Resolutions:
  - AR-001: a route-owned event sender that never throws or rejects (`event-sender.js`), used by `runAgent` unchanged; the close is guarded; a "page closes during a tool call, the process stays up" test.
  - AR-002: the route owns the hard stop. The signal is `AbortSignal.any([session.signal, hardStop])`, and `TIMEOUT` comes only from `hardStop`. A page close sends no event.
  - AR-003: the first frame starts the run without blocking the inbound chain, and later frames (text or binary) are ignored. C2 is reworded.
  - AR-004: REQ-002/AC-002 wording aligned with C6 (root `README.md` allowed). This is a wording-only requirement refinement by the Solution Designer.
  - AR-005: C3/C4 state the cache owner, its lifetime (the worker process, LRU 120) and the eviction or restart behavior. The answer comes from the abstracts with `fullText: {requested, found}`, and the page re-reads the full text. The option is renamed `paperIds`. The table of module-level state is added.
  - AR-006: commands get no platform signal. `ask` makes its own 75 s deadline (`TIMEOUT`); `readFullText`'s 20 s budget is its bound.
- Task size/risk: unchanged, Large / High → architecture review round 2
- Next action: architecture review of the SR-004 delta

### SR-005 — The keyed standalone run leaves the done-when (DEC-011, Ryan)

- Phase and classification: Requirements, `Refinement` (scope narrowed by the user)
- Trigger: Ryan, 2026-12-04: users use applications installed in AutoByteus from the catalog. "Standalone" describes how an app is built, not how it is used. He answered "Yeah" to removing the keyed standalone run from the done-when.
- Changed:
  - REQ-010, AC-008: the keyless standalone start only.
  - AC-015: skip paths only.
  - The keyed run and the live suite against a configured instance → FU-007.
- Design and code: unchanged; the design already serves both.
- Effect on closing: the devkit release with `config` is no longer needed for this Task. The owner check (DEC-010) on a node with install-from-a-file remains.
- Next action: tell the delivery engineer and the Project Task Manager; wait for Ryan's beta and check.

### SR-006 — The owner check no longer gates closing (DEC-012, Ryan)

- Trigger: Ryan, 2026-12-04: "if the task is already done, then let's do a follow up … I don't have to test … I trust the API E2E."
- Changed: DEC-010's required owner check is waived as a closing gate. The real-model criteria stay `Accepted Unverified Risk` (stand-in model service, everything else real). A real-model run on a released beta is FU-008.
- Next action: the delivery engineer resumes DR-004 (record, ticket to done, cleanup, `Delivery Completed`).
