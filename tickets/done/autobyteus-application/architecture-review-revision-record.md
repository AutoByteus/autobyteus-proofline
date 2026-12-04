# Architecture Review Revision Record

The latest `design-review-report.md` is authoritative. This record keeps the history of each review round.

## Revision Index

| Revision ID | Review Round / Trigger | Related Solution Revision IDs | Prior Decision | Current Decision | Score (overall; lowest category) | Affected Finding IDs |
| --- | --- | --- | --- | --- | --- | --- |
| ARCH-REV-001 | Round 1 / Architecture Design Complete (Large / High) | SR-003 | N/A | Fail | 9.0; category 3 Spine = 7 | AR-001..AR-006 |
| ARCH-REV-002 | Round 2 / SR-004 revision for ARCH-REV-001 | SR-004 | Fail | Pass | 9.9; category 2 Data Contract = 9 | AR-001..AR-006 resolved; AR-007 new (Low) |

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

### ARCH-REV-002 — Round 2: SR-004 resolves AR-001..AR-006; Pass with one Low

- Canonical design review report: `tickets/in-progress/autobyteus-application/design-review-report.md`
- Review round and trigger: round 2, after Solution Designer's SR-004 revision (`7b6ccdb`) for ARCH-REV-001.
- Triggering role, report path, and finding IDs: Solution Designer; `solution-revision-record.md` SR-004; AR-001..AR-006.
- Relevant solution revision IDs: SR-004
- Prior authoritative decision: Fail (ARCH-REV-001)
- Current authoritative decision: Pass
- What changed in the review result:
  - Reviewed the delta `ba71365..7b6ccdb`: DS-001, C2..C4, the interface table, the module-level state table, the example, tests, and the REQ-002/AC-002 wording.
  - Untouched sections are carried from ARCH-REV-001.

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| AR-001 | Open (High) | Resolved | SR-004 DS-001 step 3, `event-sender.js`, route test | The `createEventSender` shape: `emit` is synchronous; `chain.then(send).catch(→ closed)` never rejects; `flush` returns the chain. Sends one at a time keep the worker's outbound queue (64) far from its limit. `runSession` ends in its own catch, and `onMessage` adds `.catch`. `close` is guarded. Checked against registry l.126-133 and l.183-188 (CLOSED before abort). |
| AR-002 | Open (Medium) | Resolved | SR-004 DS-001 step 2/7, C2, `errors.js` | `AbortSignal.any([session.signal, hardStop])` with `HARD_STOP_MS = RUN_BUDGET_MS + 20_000` exported from `agent.js`, which matches `handlers.js` l.42. `TIMEOUT` comes only from `hardStop.aborted`, and a page close sends nothing. Hard-stop route test. |
| AR-003 | Open (Medium) | Resolved | SR-004 C2, example | `onMessage` returns at once and starts `runSession` without awaiting it. Later frames are ignored; a binary first frame → `INVALID_INPUT` via `parseRunFrame`. C2 is reworded to match, which fits the serialized `inboundChain` (registry l.97-100). |
| AR-004 | Open (Low) | Resolved | requirements-doc REQ-002, AC-002 | The wording allows the root `README.md`, matching C6 and docs l.129-130. |
| AR-005 | Open (Medium) | Resolved | SR-004 C3/C4, interface table, module-level state table | `paperIds` are references into the cache. `fullText: {requested, found}` makes a miss visible, and the page re-reads. The cache owner, LRU 120 and worker lifetime are stated. The `runAsk` option `fulltext` is removed, and the price table and NCBI pacing are named. The table raised AR-007 (Low). |
| AR-006 | Open (Low) | Resolved | SR-004 C3/C4, DS-002/003 | Commands are stated to have no platform signal. `ask` has its own 75 s deadline → `TIMEOUT`, which bounds the 3×2 retries. `readFullText`'s 20 s budget covers the providers, `fetchXml` and the embedding (`fulltext/index.js` l.20-21, 35-36). |

- New or remaining finding IDs: AR-007 (Low). The FU-012 elink result cache is worker-lived with no stated bound; bound it in implementation.
- Material classification changes: none.
- Score change and the resolved or new findings behind it: 9.0 → 9.9.
  - Category 3: 7 → 10 (AR-001).
  - Category 4: 8 → 10 (AR-002).
  - Category 5: 8 → 10 (AR-003, AR-006).
  - Category 1: 9 → 10 (AR-004).
  - Category 2: 8 → 9 (AR-005 resolved; AR-007 Low new).
- Recommended recipient: `/implementation_engineer` (AR-007 named), then an informational notice to `/solution_designer`.
- Remaining risks or uncertainty: RSK-001, RSK-003. The new C3 page text appears only after a restart or an eviction (report, Residual Risks).
