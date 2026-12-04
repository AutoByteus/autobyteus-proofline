# Design Review Report — autobyteus-application (autobyteus-50)

## Review Round Meta

- Upstream Requirements Doc: `tickets/in-progress/autobyteus-application/requirements-doc.md` (SR-003)
- Upstream Investigation Notes: `tickets/in-progress/autobyteus-application/investigation-notes.md`
- Upstream Solution Revision Record: `tickets/in-progress/autobyteus-application/solution-revision-record.md`
- Reviewed Design Spec: `tickets/in-progress/autobyteus-application/design-spec.md` (SR-004, branch `codex/autobyteus-application` at `7b6ccdb`; round 1 reviewed SR-003 at `ba71365`)
- Supplemental Task Artifacts Reviewed: `handoff.md`, `follow-ups.md`
- Relevant Solution Revision IDs: SR-003, SR-004
- Architecture Review Revision Record: `tickets/in-progress/autobyteus-application/architecture-review-revision-record.md`
- Current Architecture Review Revision ID: `ARCH-REV-002`
- Current Review Round: 2
- Trigger: Solution Designer, SR-004 revision for ARCH-REV-001 (AR-001..AR-006)
- Prior Review Round Reviewed: 1 (ARCH-REV-001, Fail)
- Latest Authoritative Round: 2
- Round 2 scope: the SR-004 delta (`git diff ba71365 7b6ccdb`): DS-001, C2..C4, the interface table, module-level state, the example, tests, and the REQ-002/AC-002 wording. The verdicts on sections the delta does not touch are carried from round 1.
- Current-State Evidence Basis:
  - Proofline at `22e161b`: `src/handlers.js`, `src/agent.js`, `src/tools.js`, `src/ask.js`, `src/fulltext/index.js`, `src/nebius.js`, `src/config.js`.
  - AutoByteus workspace at `4a8c53c0f4`, in `autobyteus-server-ts/src/`:
    - `application-engine/worker/application-websocket-session-registry.ts`
    - `application-engine/worker/application-worker-output-redactor.ts`
    - `application-engine/worker/application-worker-entry.ts`
    - `application-engine/runtime/application-worker-supervisor.ts`
    - `api/rest/application-backends.ts`
    - `application-communication-limits.ts`
  - The published packages in the design's probe (`/tmp/proofline-probe/probe-app/node_modules/@autobyteus/*`, devkit 0.1.1): `application-sdk-contracts/dist/{index,application-websockets}.d.ts` and devkit `dist/package/frontend-builder.js`.
  - `docs/custom-application-development.md`, lines 120-135.

## Routing Classification Review

- Task size: `Large`
- Architectural risk: `High`
- Classification rationale reviewed: a new application backend, a new transport for the page, secret handling, every domain module losing its global `config`, and new CI and release workflows.
- Independent Architecture Review required by the classification: `Yes`
- Classification evidence or correction required: none.

## Upstream Behavior And Production-Path Basis Confirmation

- Overall Basis Status: `Confirmed`. Round 2: the REQ-002/AC-002 wording now matches C6 (AR-004 resolved).
- Approved requirements / intended behavior understood:
  - Proofline becomes an installable application.
  - A run behaves as today (REQ-005), and ask and full text stay always on (REQ-006).
  - The key lives in the vault and nowhere else (REQ-003, REQ-004).
  - The per-run budgets stay, including the hard stop at 110 s (REQ-009).
  - Releases come from tags (REQ-002, REQ-011).
- Relevant existing behavior and evidence confirmed:
  - Today `handlers.js` owns the run timer (`runBudgetMs + 20_000`, l.42), the abort on page close (l.40), and the timeout message (l.51).
  - The NDJSON `emit` guards writes with `res.writableEnded` (l.38).
  - Ask reads passages from the full-text cache owned by `fulltext/index.js` (l.13, l.52-53).
- Scope guardrail confirmed: yes (requirements Scope Guardrail; design Change Scope).
- Approved change, preserved behavior, and outside scope understood: yes.
- Every prospective blocking `Design Impact` finding is traceable to an approved requirement, acceptance criterion, or preserved-behavior ID: `Yes` (REQ-005/AC-004, REQ-009, REQ-006/AC-005, C2).
- Remaining material ambiguity: none.
- Statements about existing code the design relies on, opened at their cited lines:
  - The frontend builder bundles the entry and copies every other non-TS file (`frontend-builder.js`, `shouldCopyFrontendFile`). The entry itself is excluded from the copy. True.
  - The SDK session shape `{sessionId, signal, send, close}` (`application-websockets.d.ts` l.19-24). True.
  - The frame limit is 1 MiB (`application-communication-limits.ts` l.15). True.
  - "Gateway JSON body limit is Fastify's 1 MiB default, to confirm". Confirmed: `application-backends.ts` sets no `bodyLimit`, and the server's Fastify setup sets none, so the 1 MiB default applies.

| Behavior ID | Kind | Design Alignment With Approved Intent | Approved Trigger / Contract And Current-State Evidence | Target Outcome / Path / Spine Coherence | Status | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| BEH-001 / REQ-005 (run as today) | Preserved | Pass | Pass | Pass | Confirmed | round 2: AR-001 resolved (event sender) |
| REQ-009 (budgets, hard stop 110 s) | Preserved | Pass | Pass | Pass | Confirmed | round 2: AR-002 resolved (route owns the hard stop) |
| REQ-006 / AC-005 (ask with full text) | Preserved | Pass | Pass | Pass | Confirmed | round 2: AR-005 resolved (cache stated; `fullText.found`) |
| REQ-002 / AC-002 (package file) | Changed | Pass | Pass | Pass | Confirmed | round 2: AR-004 resolved |
| REQ-003 / REQ-004 (settings, secrecy) | Changed | Pass | Pass | Pass | Confirmed | — |
| REQ-008 (page isolation) | Changed | Pass | Pass | Pass | Confirmed | — |
| REQ-010 (standalone) / REQ-011 (CI, release) | Changed | Pass | Pass | Pass | Confirmed | — (RSK-001 and RSK-003 are recorded) |
| REQ-014..REQ-019 | Changed / Preserved | Pass | Pass | Pass | Confirmed | — |

## Supplemental Artifact Coherence Verdict

| Artifact | Purpose And Scope Are Clear? | Linked To Relevant Core Artifacts? | Internally Complete? | Consistent With Related Core Artifacts? | Status And Approval Applicability Are Clear? | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| `handoff.md` | Pass | Pass | Pass | Pass | Pass | — |
| `follow-ups.md` | Pass | Pass | Pass | Pass | Pass | — |

## Task Design Health Assessment Verdict

| Assessment Area | Result | Evidence | Required Action |
| --- | --- | --- | --- |
| Assessment is present for the current task posture | Pass | design-spec Current State, Pressure | — |
| Root-cause classification is explicit and evidence-backed | Pass | the hidden global `config` (Principle 16) is named with its readers | — |
| Refactor needed now / no refactor needed / deferred decision is explicit | Pass | explicit `client` and settings parameters; removal of the global | — |
| Refactor decision is supported by the concrete design sections | Pass | Ownership Map, Interface Boundary Mapping, Change Sequence | — |

## Data Contract Verdict

| Record / Message | Each Field Has A Meaning, A Writer And A Reader? | Identities, Relationships And Lifecycle Are Explicit? | Each In-Scope Flow Walked Through It, With An Example Per Case? | Checked Against Existing Data And Real Dependencies? | The Layers Above Follow It Without Mappings Or Second Copies? | Verdict |
| --- | --- | --- | --- | --- | --- | --- |
| C1 configuration fields | Pass | Pass | Pass | Pass (probe: default read, `NOT_SET`) | Pass | Pass |
| C2 `/dossier` events and errors | Pass | Pass | Pass | Pass. Round 2: only the first frame counts, and later frames are ignored, which fits the serialized `inboundChain` because `onMessage` returns at once. `TIMEOUT` comes from `hardStop` only. | Pass | Pass |
| C3 command `ask` | Pass. Round 2: `paperIds` are references into the cache; `fullText: {requested, found}` | Pass: cache owner and lifetime stated; 75 s deadline | Pass | Pass (body ≤ 150 KB under 1 MiB) | Pass | Pass |
| C4 command `readFullText` | Pass | Pass. Round 2: fills the cache (LRU 120, worker-lived); the 20 s budget covers the providers, `fetchXml` and the embedding (`fulltext/index.js` l.20-21, 35-36) | Pass | Pass | Pass | Pass |
| Module-level state table (round 2) | Pass | Fail (Low): the new elink result cache (FU-012) is worker-lived with no stated bound, while the full-text cache beside it is LRU 120 (AR-007) | Pass | Pass | Pass | Pass with AR-007 (Low) |
| C5 query `status` | Pass | Pass | Pass | Pass | Pass | Pass |
| C6 package file | Pass | Pass | Pass | Pass (docs l.129-130 allow the root `README.md`) | Pass | Pass; the requirement wording differs (AR-004) |

## Spine Inventory Verdict

| Spine ID | Scope | Spine Is Readable? | Narrative Is Clear? | Facade Vs Governing Owner Is Clear? | Main Domain Subject Naming Is Clear? | One Owner Per Node, In Call Order? | Off-Spine Concerns Stay Off Main Line? | Verdict |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| DS-001 run | Primary | Pass | Pass. Round 2: steps 1-7. The route owns the run, the signal, the hard stop and one event sender. `emit` is synchronous and never rejects. Sends are chained one at a time, so the worker's outbound queue (64) holds at most one of them. | Pass | Pass | Pass | Pass | Pass |
| DS-002 ask | Primary | Pass | Pass | Pass | Pass | Pass | Pass | Pass (round 2: own 75 s deadline; errors never thrown to the platform) |
| DS-003 full text | Primary | Pass | Pass | Pass | Pass | Pass | Pass | Pass |
| DS-004 static JSON | Bounded local | Pass | Pass | N/A | Pass | Pass | Pass | Pass |
| DS-005 status | Primary | Pass | Pass | Pass | Pass | Pass | Pass | Pass |
| DS-006 CI and release | Primary | Pass | Pass | N/A | Pass | Pass | Pass | Pass |

## Boundary Encapsulation Verdict

| Boundary / Owner | Authoritative Public Entry Point Is Clear? | Internal Owned Mechanisms Stay Internal? | Caller Bypass Risk Is Controlled? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `settings.js` | Pass | Pass | Pass | Pass | the only reader of `context.configuration` |
| `dossier-route.js` | Pass | Pass | Pass | Pass | round 2: owns the first-frame rule, the run signal and the hard stop (AR-002 resolved) |
| `event-sender.js` (round 2) | Pass | Pass | Pass | Pass | the only channel the run writes to |
| `commands.js` | Pass | Pass | Pass | Pass | — |
| `errors.js` | Pass | Pass | Pass | Pass | `TIMEOUT` only from a named deadline signal; `null` when the page is gone |
| `model-client.js` | Pass | Pass | Pass | Pass | — |
| `fulltext/*` | Pass | Pass | Pass | Pass | round 2: the cache is stated in C3/C4 and in the module-level state table |

## Dependency Direction / Forbidden Shortcut Verdict

| Owner / Boundary | Allowed Dependencies Are Clear? | Forbidden Shortcuts Are Explicit? | Direction Is Coherent With Ownership? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| backend composition → domain | Pass | Pass ("Domain modules import no SDK and no configuration") | Pass | Pass | — |
| page → SDK | Pass | Pass (only `app.js` imports the frontend SDK) | Pass | Pass | — |

Owners receive their collaborators from the composition root; process-wide state meets Principle 16's conditions: `Pass` (round 2). The global `config` is removed, and the three remaining module-level states are named with owner, reason and restart effect. None holds a key.

## Interface Boundary Verdict

| Interface / API / Query / Command / Method | Subject Is Clear? | Responsibility Is Singular? | Identity Shape Is Explicit? | Generic Boundary Risk | Verdict |
| --- | --- | --- | --- | --- | --- |
| `readSettings(context)` | Pass | Pass | Pass | Low | Pass |
| `createModelClient({apiKey, baseUrl, model})` | Pass | Pass | Pass | Low | Pass |
| `createEventSender(session)` (round 2) | Pass | Pass | Pass: `{emit, flush, closed}`; never throws or rejects | Low | Pass |
| `runAgent(input, {client, emit, signal})` | Pass | Pass | Pass (round 2: "`emit` may be called without `await`") | Low | Pass |
| `runAsk(input, {client, signal})` | Pass (round 2: `input.paperIds`; the option `fulltext` removed) | Pass | Pass | Low | Pass (`signal` = own 75 s deadline) |
| `readFullText(pmids, {client, ncbiKey, signal?})` | Pass | Pass | Pass | Low | Pass (no platform signal; the 20 s budget is the bound) |
| `passageSources(question, paperIds, {client, signal})` (round 2) | Pass | Pass | Pass | Low | Pass |
| WebSocket route `/dossier` (open/onMessage) | Pass | Pass | Pass (round 2: `onMessage` returns at once; `runSession` is not awaited and ends in its own catch) | Low | Pass |

Each interface passes Principle 13's empty-indirection check: `Pass`.

## Existing Capability / Subsystem Reuse Verdict

| Need / Concern | Existing Capability Area Was Checked? | Reuse / Extension Decision Is Sound? | New Support Piece Is Justified? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Streaming, secrets, build and package | Pass | Pass | N/A | Pass | the SDK and devkit 0.1.1 are reused; all of it was probed |
| Pipeline, verification, full text | Pass | Pass | N/A | Pass | moved, with explicit parameters added |
| Key scan | Pass | Pass | N/A | Pass | `scripts/check-secrets.mjs` |

## Subsystem / Capability-Area Allocation Verdict

| Subsystem / Capability Area | Ownership Allocation Is Clear? | Reuse / Extend / Create-New Decision Is Sound? | Supports The Right Spine Owners? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `src/backend/` | Pass | Pass | Pass | Pass | — |
| `src/page/` + `src/frontend/` | Pass | Pass | Pass | Pass | `src/page/` lies outside `frontendDir`, so its `.js` files are bundled and not also copied as-is. Correct. |
| CI / release | Pass | Pass | Pass | Pass | — |

## Reusable Owned Structures Verdict

| Repeated Structure / Logic | Extraction Need Was Evaluated? | Shared File Choice Is Sound? | Ownership Of Shared Structure Is Clear? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| error mapping for C2/C3/C4 | Pass | Pass (`errors.js`) | Pass | Pass | — |
| "settings → client → function" pattern | Pass | Pass | Pass | Pass | — |

## Shared Structure Tightness Verdict

| Shared Structure / Type / Schema | One Clear Meaning Per Field? | Redundant Attributes Removed? | Overlapping Representation Risk Is Controlled? | Shared Core Vs Specialized Variant Decision Is Sound? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| C2 error `{code, message}` shared by C3/C4 | Pass | Pass | Pass | Pass | Pass | — |
| settings view `{model, keyState, ncbiKeySet, resolve*}` | Pass | Pass | Pass | N/A | Pass | — |

Derived consumers of a changed structure listed with a decision for each: `Pass` (`eval/*.js` follows the move; `eval/env.js`).

Each domain word keeps one meaning: `Pass` (round 2: `paperIds` replaces the two-meaning `fulltext`. `input.js` `validateAsk` and `test/fulltext.test.js` l.123-132 still use `fulltext` and follow the rename under "test/*.test.js Modify").

## File Responsibility Mapping Verdict

| File | Responsibility Is Singular And Clear? | Responsibility Matches The Intended Owner/Boundary? | Responsibilities Were Re-Tightened After Shared-Structure Extraction? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `src/backend/*` (six new files) | Pass | Pass | N/A | Pass | — |
| `src/page/*.js` (split from `public/app.js`, < 300 lines each) | Pass | Pass | N/A | Pass | — |

## Subsystem / Folder / File Placement Verdict

| Path / Item | Target Placement Is Clear? | Folder Matches Owning Boundary? | Mixed-Layer Or Over-Split Risk | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `src/backend/`, `src/page/`, `src/frontend/` | Pass | Pass | Low | Pass | — |
| `autobyteus-app.config.mjs` | Pass | Pass | Low | Pass | `app.js` and `index.js` set as entries, overriding the `.ts` defaults |

## Removal / Decommission Completeness Verdict

| Item / Area | Redundant / Obsolete Piece To Remove Is Named? | Replacement Owner / Structure Is Clear? | Removal / Decommission Scope Is Explicit? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `server.js`, `handlers.js`, `config.js`, `limits.js`, `/api/*`, NDJSON | Pass | Pass, except the run timer that `handlers.js` held (AR-002, scored in category 4) | Pass | Pass | — |
| `TD_*`/`NEBIUS_*` flags, `probes/`, `runs/`, `http-surface` tests, `public/eval.html` | Pass | Pass | Pass | Pass | — |

## Legacy / Backward-Compatibility Verdict

| Area | Compatibility Wrapper / Dual-Path / Legacy Retention Exists? | Clean-Cut Removal Is Explicit? | Verdict | Notes |
| --- | --- | --- | --- | --- |
| host, API names, env key, limits | No | Pass | Pass | Backward-Compatibility Rejection Log |

## Persisted-Data Transition Verdict (When Applicable)

| Area / Stored Subject | Approved Decision | Representative Reader / Semantic / Invariant Evidence Is Sufficient? | Direct Use, Rebuild, Or Migration Choice Is Proportionate? | Migration Safety Is Complete If Required? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| node data | Not Affected (new application; D-09: no run log) | Pass | Pass | N/A | Pass | — |

## Change / Refactor Safety Verdict

| Area | Sequence Is Realistic? | Temporary Seams Are Explicit? | Cleanup / Removal Is Explicit? | Verdict |
| --- | --- | --- | --- | --- |
| six-step sequence | Pass | Pass | Pass | Pass |

## Example Adequacy Verdict

| Topic / Area | Example Was Needed? | Example Is Present And Clear? | Bad / Avoided Shape Is Explained When Helpful? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `event-sender.js` + `dossier-route.js` shape (round 2) | Yes | Pass | N/A | Pass | Checked by reading the shape:<br>- `chain.then(send).catch(→ closed)` never rejects, and `flush` returns that chain;<br>- `parseRunFrame` handles a binary first frame;<br>- the guarded `close` tolerates a session the worker already finalized (state CLOSED before abort, registry l.183-188). |

## Material Premise Validation (Only When Needed)

### MP-001 — the page closes while a run is in flight

- Related approved requirement or established contract: REQ-005 / AC-004. C2: "Page closes the socket → `session.signal` aborts the run".
- Relevant behavior IDs: BEH-001.
- Initiating basis kind: `User`.
- Independent product-supported initiating trigger: the user closes the Proofline page, navigates away, or closes the app view while the dossier is still running (median 21 s, up to 110 s).
- Support evidence: the node's Applications view hosts the page in an iframe, and closing or leaving it closes the WebSocket.
- Forward production path:
  1. The socket closes, and the worker's session registry calls `finalize`. It sets `state = "CLOSED"`, then aborts the controller (`application-websocket-session-registry.ts` l.183-188).
  2. The tool fetch in flight rejects with the abort. `runTool` catches it and returns `{ok:false}` (`tools.js` l.46-52).
  3. `plan` calls `emit({type:'step', … status:'failed'})` without awaiting it (`agent.js` l.61). Here `emit` is `send`, which is async and throws "Application WebSocket session is closed." once the state is not OPENING/ACTIVE (registry l.126-128).
  4. That rejection is unhandled. Node 24 is in default `throw` mode, and the worker is spawned with no `--unhandled-rejections` flag (`application-worker-supervisor.ts` l.59-60), so the rejection becomes `uncaughtException`.
  5. The worker's crash handler prints it and calls `exit(1)` (`application-worker-output-redactor.ts` l.76-81).
- Lifecycle preconditions and material consequence: the Proofline worker exits. Every other open run and command on the node fails: other tabs' dossiers, an ask in flight. The full-text cache is lost, so the next ask silently answers without passages (AR-005). The same unhandled rejection happens on outbound-queue overflow (1013, registry l.130-133).
- Reachability: `Reachable`.
- Review consequence: AR-001 (High).

### MP-002 — a second text frame arrives on a `/dossier` connection

- Related contract: C2, "a second `run` frame on the same connection is answered with `error` code `INVALID_INPUT`".
- Initiating basis kind: `Contract`.
- Support evidence: C2 states the rule, and the contract tests will check it.
- Forward path: the worker delivers frames one at a time (`registration.inboundChain`, registry l.97-100). Frame 2's `onMessage` starts only after frame 1's handler resolves. With the example's shape, frame 1's handler is the whole run, ending with `session.close`. By then the session is no longer ACTIVE, so frame 2 is never handed to the handler, and no `INVALID_INPUT` is sent.
- Reachability: `Reachable` (contract).
- Review consequence: AR-003 (Medium).

Round 2 status of the premises:
- MP-001: the SR-004 event sender handles it. A send to a session that is closed or closing rejects inside `chain.catch`, which marks the sender closed. `runSession` cannot reject, and `onMessage` adds a last-resort `.catch`. The route test "page closes during a tool call, no `unhandledRejection`" covers it.
- MP-002: SR-004 C2 now says later frames are ignored, and `onMessage` returns at once, so the serialized `inboundChain` is never held by a run.

## Unresolved Approved-Behavior Or Current-State Gaps

None.

## Review Decision

`Pass` (round 2). AR-001..AR-006 are resolved by SR-004 and were verified against the code (see the revision record). One new Low finding is open (AR-007); it goes to implementation as a named item.

## Findings

### AR-007 — `Design Impact` — Low — category 2 (Data Contract)

- Protected: REQ-018 / AC-014 (elink result cached per PMID).
- Scope status: `Within Approved Scope`. Changes approved behavior: `No`.
- Problem:
  - The module-level state table added in SR-004 lists the FU-012 elink result cache as worker-lived, but gives it no bound.
  - The full-text cache beside it is LRU 120.
  - The elink cache is new code. Without a stated bound, it grows for the worker's whole life, which on a desktop node lasts until the next restart or update.
  - The entries are small (a PMID → a PMC id or none), so this is hygiene, not a present behavior risk.
- Required update: in implementation, bound the elink cache the same way, for example an LRU with a few thousand PMIDs, and state the bound in the module-level state table. No re-review is needed.
- Recipient: Implementation Engineer (named in the handoff). The Solution Designer may also add one cell to the table.

Resolved in round 2 (details in the revision record, ARCH-REV-002): AR-001, AR-002, AR-003, AR-004, AR-005, AR-006.

## Review Scorecard

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | Behavior Basis And Product Reality | 10 | — (AR-004 resolved) |
| 2 | Data Contract And Persisted-Data Transition | 9 | AR-007 (Low); AR-005 resolved |
| 3 | Data-Flow Spine Inventory and Clarity | 10 | — (AR-001 resolved) |
| 4 | Ownership Clarity and Boundary Encapsulation | 10 | — (AR-002 resolved) |
| 5 | API / Interface / Query / Command Clarity | 10 | — (AR-003, AR-006 resolved) |
| 6 | Shared-Structure / Data-Model Tightness and Reusable Owned Structures | 10 | — (carried from ARCH-REV-001; `paperIds` rename re-checked) |
| 7 | Separation of Concerns and File Placement | 10 | — (re-checked: `event-sender.js` added) |
| 8 | No Backward-Compatibility / No Legacy Retention | 10 | — (carried from ARCH-REV-001) |
| 9 | Cleanup Completeness | 10 | — (carried from ARCH-REV-001) |
| 10 | Design Actionability | 10 | — (re-checked: the example and the route and command tests) |

- Overall: 9.9 / 10. Lowest: category 2 at 9 (AR-007, Low). Every category meets the clean-pass bar of 9.

## Classification

AR-007 is a Low `Design Impact` finding. It does not block, and nothing in it is a Requirement Gap.

## Recommended Recipient

`/implementation_engineer`, with AR-007 named. Then an informational notice to `/solution_designer`.

## Residual Risks

- RSK-001 (the standalone configuration is not released) and RSK-003 (install from a file is not released) are recorded owner and framework dependencies.
- C3's new page text, "answered from abstracts; full text is being reloaded", appears only after a worker restart or an eviction. Today the same case gives no message. This is a small visible change that makes no product claim. Keep its wording plain, and let API/E2E see it once.
- `AbortSignal.timeout` keeps the 110 s and 75 s timers until they fire, even after the run ends. They are unref'd and harmless; there is no need to clear them.
- Suggestion carried from round 1: the eval harness keeps `NEBIUS_*` in its env file while the Legacy Removal list removes the `NEBIUS_*` flags. Say "removed from the application".

## Latest Authoritative Result

- Review Decision: `Pass`
- Material-Premise Gate: `Pass` (MP-001 and MP-002 are handled by SR-004)
- Score: overall 9.9 / 10. No category is below 9. Category 2 = 9 (AR-007, Low).
- Notes: implementation may start from SR-004 (`7b6ccdb`). It should carry AR-007, plus the route and command tests that SR-004 names: page close during a tool call; the hard stop; later frames and a binary first frame; `ask` with uncached ids; the `ask` deadline.
