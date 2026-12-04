# Solution Revision Record — Proofline 0.2.1 follow-ups (autobyteus-59)

## Revision Index

| Revision ID | Phase | Trigger | Finding IDs | Prior Status | Current Status | Affected IDs | Result |
| --- | --- | --- | --- | --- | --- | --- | --- |
| SR-001 | Requirements | Task autobyteus-59 and the manager's priorities comment | N/A | N/A | Ready for Approval | BEH-001..005, REQ-001..010, AC-001..010 | Waiting for Ryan: DEC-001 |
| SR-002 | Requirements | Ryan's answer to DEC-001 | N/A | Ready for Approval | Approved | REQ-009, AC-009, DEC-001 | Approved; design next |
| SR-003 | Design (+ REQ-006 refinement) | Architecture design | N/A | Approved | Design Ready | REQ-006, AC-006 | Medium / Low → direct implementation |

## Revision Entries

### SR-001 — Requirements baseline

- Trigger:
  - autobyteus-50 follow-ups FU-006..FU-009;
  - the manager's priorities: source links first, then FU-006, then FU-009, then release v0.2.1 and verify the update path.
- Evidence: investigation-notes.md. The page already shows URL text with a Copy button (autobyteus-50 D-07). The gaps are dead title links, no note on how to open a source, and the action-blind key message.
- Decisions: DEC-002..DEC-004 by the Solution Designer. DEC-001 (the key for the real-model run) needs Ryan.
- Next action: Ryan's answer on DEC-001, then approval and design.

### SR-002 — Approved

- Trigger: Ryan chose (a) for DEC-001. Release first; then he enters the key on the setup page and tests.
- Changed: REQ-009 and AC-009 now describe his run after the catalog offers 0.2.1; delivery asks him and records the result.
- Approval: DEC-001 by Ryan; the rest by the Solution Designer within the direction.
- Next action: architecture design.

### SR-003 — Design; REQ-006 refined

- Evidence:
  - the isolation probe (`self.origin` is `"null"` under the node's CSP sandbox);
  - local D-Bus timing;
  - the retry tests' 20 s single real attempt.
- REQ-006 / AC-006: a stand-in for a working browser needs a DevTools server and a WebSocket server, which Proofline's no-dependency rule makes a large fixture. Refined to "full start budget for the real browser in tests that spend an attempt on purpose, and a bound covering the slowest start". Decided by the Solution Designer within the direction (the manager offered "a longer bound, or a stand-in").
- Classification: Medium / Low.
- Next action: implementation.
