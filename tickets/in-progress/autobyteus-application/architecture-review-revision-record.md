# Architecture Review Revision Record

The latest `design-review-report.md` is authoritative. This record keeps the history of each review round.

## Revision Index

| Revision ID | Review Round / Trigger | Related Solution Revision IDs | Prior Decision | Current Decision | Score (overall; lowest category) | Affected Finding IDs |
| --- | --- | --- | --- | --- | --- | --- |
| ARCH-REV-001 | Round 1 / Architecture Design Complete (Large / High) | SR-003 | N/A | Fail | 9.0; category 3 Spine = 7 | AR-001..AR-006 |

## Revision Entries

### ARCH-REV-001 — Initial review: run event delivery, hard stop, second frame, full-text cache

- Canonical design review report: `tickets/in-progress/autobyteus-application/design-review-report.md`
- Review round and trigger: round 1, after Solution Designer's "Architecture Design Complete" for SR-003 (`ba71365`).
- Triggering role, report path, and finding IDs: Solution Designer, `handoff.md`; N/A.
- Relevant solution revision IDs: SR-003
- Prior authoritative decision: N/A
- Current authoritative decision: Fail
- What changed in the review result or what baseline was established:
  - Established the baseline. Checked the design's code statements against Proofline `22e161b`, AutoByteus `4a8c53c0f4` (worker session registry, crash handler, gateway routes) and the published SDK and devkit 0.1.1.
  - Confirmed sound: C1, C5, C6, settings ownership and secrecy, clean-cut removal, page placement and the devkit build, CI and release.

#### Prior Finding Resolution

None.

- New or remaining finding IDs:
  - AR-001 (High): `emit: send` is fire-and-forget into a rejecting promise. After the page closes, the worker exits on the unhandled rejection.
  - AR-002 (Medium): the 110 s hard stop and the `TIMEOUT` reason have no owner after `handlers.js` is removed.
  - AR-003 (Medium): the C2 second-frame `INVALID_INPUT` rule cannot happen under the worker's serialized inbound delivery.
  - AR-004 (Low): REQ-002/AC-002 "exactly `applications/proofline/`" vs C6's root `README.md`.
  - AR-005 (Medium): ask's dependency on the worker-lived full-text cache is unstated in C3/C4, and `runAsk`'s `fulltext` option has two meanings.
  - AR-006 (Low): commands get no SDK signal, and the gateway sets no timeout. The interface should say the budgets are the only bound.
- Material classification changes: none (initial).
- Score change and the resolved or new findings behind it: baseline 9.0.
  - Category 3 = 7 (AR-001).
  - Categories 2, 4, 5 = 8 (AR-005, AR-002, AR-003).
  - Category 1 = 9 (AR-004).
  - All others 10.
- Recommended recipient: `/solution_designer`
- Remaining risks or uncertainty: RSK-001 and RSK-003 (unreleased framework capabilities, recorded upstream).
