# Design Review Report — autobyteus-application (autobyteus-50)

## Review Round Meta

- Upstream Requirements Doc: `tickets/in-progress/autobyteus-application/requirements-doc.md` (SR-003)
- Upstream Investigation Notes: `tickets/in-progress/autobyteus-application/investigation-notes.md`
- Upstream Solution Revision Record: `tickets/in-progress/autobyteus-application/solution-revision-record.md`
- Reviewed Design Spec: `tickets/in-progress/autobyteus-application/design-spec.md` (SR-003, branch `codex/autobyteus-application` at `ba71365`)
- Supplemental Task Artifacts Reviewed: `handoff.md`, `follow-ups.md`
- Relevant Solution Revision IDs: SR-003
- Architecture Review Revision Record: `tickets/in-progress/autobyteus-application/architecture-review-revision-record.md`
- Current Architecture Review Revision ID: `ARCH-REV-001`
- Current Review Round: 1
- Trigger: Solution Designer, "Architecture Design Complete" (Large / High)
- Prior Review Round Reviewed: N/A
- Latest Authoritative Round: 1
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

- Overall Basis Status: `Confirmed` (one wording mismatch between REQ-002/AC-002 and C6: AR-004, Low).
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
| BEH-001 / REQ-005 (run as today) | Preserved | Pass | Pass | Fail | Needs Correction | AR-001 (page close kills the worker); AR-002 (hard stop has no owner) |
| REQ-009 (budgets, hard stop 110 s) | Preserved | Pass | Pass | Fail | Needs Correction | AR-002 |
| REQ-006 / AC-005 (ask with full text) | Preserved | Pass | Pass | Unclear | Needs Correction | AR-005 (state the cache dependency) |
| REQ-002 / AC-002 (package file) | Changed | Pass | Pass | Pass | Needs Correction | AR-004 (wording) |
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
| C2 `/dossier` events and errors | Pass | Pass | Pass | Fail: second-frame rule vs serialized delivery (AR-003, scored in category 5) | Pass | Pass for the event shape |
| C3 command `ask` | Fail: `fulltext` ids point into worker memory, which the contract does not say | Fail: the cache's lifetime is not stated | Pass | Pass (body ≤ 150 KB under 1 MiB) | Pass | Fail (AR-005) |
| C4 command `readFullText` | Pass | Fail: it fills the cache that C3 reads, which the contract does not say | Pass | Pass | Pass | Fail (AR-005) |
| C5 query `status` | Pass | Pass | Pass | Pass | Pass | Pass |
| C6 package file | Pass | Pass | Pass | Pass (docs l.129-130 allow the root `README.md`) | Pass | Pass; the requirement wording differs (AR-004) |

## Spine Inventory Verdict

| Spine ID | Scope | Spine Is Readable? | Narrative Is Clear? | Facade Vs Governing Owner Is Clear? | Main Domain Subject Naming Is Clear? | One Owner Per Node, In Call Order? | Off-Spine Concerns Stay Off Main Line? | Verdict |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| DS-001 run | Primary | Pass | Fail: `emit: send` is fire-and-forget into a promise that rejects once the session closes (AR-001) | Pass | Pass | Fail: no owner for the 110 s hard stop (AR-002) | Pass | Fail |
| DS-002 ask | Primary | Pass | Pass | Pass | Pass | Pass | Pass | Pass (dependency: AR-005) |
| DS-003 full text | Primary | Pass | Pass | Pass | Pass | Pass | Pass | Pass |
| DS-004 static JSON | Bounded local | Pass | Pass | N/A | Pass | Pass | Pass | Pass |
| DS-005 status | Primary | Pass | Pass | Pass | Pass | Pass | Pass | Pass |
| DS-006 CI and release | Primary | Pass | Pass | N/A | Pass | Pass | Pass | Pass |

## Boundary Encapsulation Verdict

| Boundary / Owner | Authoritative Public Entry Point Is Clear? | Internal Owned Mechanisms Stay Internal? | Caller Bypass Risk Is Controlled? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `settings.js` | Pass | Pass | Pass | Pass | the only reader of `context.configuration` |
| `dossier-route.js` | Pass | Pass | Pass | Fail | the run's hard stop and abort reason are not owned here or anywhere else (AR-002) |
| `commands.js` | Pass | Pass | Pass | Pass | — |
| `errors.js` | Pass | Pass | Pass | Pass | one mapping; `TIMEOUT` needs a reason it can read (AR-002) |
| `model-client.js` | Pass | Pass | Pass | Pass | — |
| `fulltext/*` | Pass | Fail: its cache is shared state that ask depends on, and nothing says so | Pass | Fail | AR-005 |

## Dependency Direction / Forbidden Shortcut Verdict

| Owner / Boundary | Allowed Dependencies Are Clear? | Forbidden Shortcuts Are Explicit? | Direction Is Coherent With Ownership? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| backend composition → domain | Pass | Pass ("Domain modules import no SDK and no configuration") | Pass | Pass | — |
| page → SDK | Pass | Pass (only `app.js` imports the frontend SDK) | Pass | Pass | — |

Owners receive their collaborators from the composition root; process-wide state meets Principle 16's conditions: `Fail`. The global `config` is removed correctly. Three pieces of process-wide state stay unnamed: the full-text cache, the price cache and the NCBI pacing queue. Only the full-text cache changes behavior (AR-005).

## Interface Boundary Verdict

| Interface / API / Query / Command / Method | Subject Is Clear? | Responsibility Is Singular? | Identity Shape Is Explicit? | Generic Boundary Risk | Verdict |
| --- | --- | --- | --- | --- | --- |
| `readSettings(context)` | Pass | Pass | Pass | Low | Pass |
| `createModelClient({apiKey, baseUrl, model})` | Pass | Pass | Pass | Low | Pass |
| `runAgent(input, {client, emit, signal})` | Pass | Pass | Fail: `emit`'s contract (sync, never throws) is not stated, and the route passes an async, rejecting `send` | Medium | Fail (AR-001) |
| `runAsk(input, {client, fulltext, signal})` | Fail: `fulltext` is undefined, and `input.fulltext` already means paper ids | Pass | Fail | Medium | Fail (AR-005); the `signal` source is unstated (AR-006) |
| `readFullText(pmids, {client, ncbiKey, signal})` | Pass | Pass | Pass | Low | Pass; the `signal` source is unstated (AR-006) |
| WebSocket route `/dossier` (open/onMessage) | Pass | Pass | Fail: the second-frame rule cannot happen under serialized delivery (AR-003) | Medium | Fail |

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

Each domain word keeps one meaning: `Pass`, except `fulltext` in `runAsk` (counted under AR-005).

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
| `dossier-route.js` shape | Yes | Present; it carries the AR-001, AR-002 and AR-003 defects | N/A | Pass (each defect is counted under its own finding) | the corrected example comes with those fixes |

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

## Unresolved Approved-Behavior Or Current-State Gaps

None beyond the findings.

## Review Decision

`Fail`. AR-001 is High, and AR-002, AR-003 and AR-005 are Medium. Each needs a small, local design correction. The rest of the package is sound and was checked against code:

- data contract C1, C4 output, C5 and C6;
- settings ownership and secrecy;
- clean-cut removal;
- page placement and the devkit build;
- CI and release.

## Findings

### AR-001 — `Design Impact` — High — category 3 (Spine)

- Protected: REQ-005 / AC-004 (a run behaves as today), C2 (page close aborts the run).
- Scope status: `Within Approved Scope`. Changes approved behavior: `No`.
- Problem: DS-001 passes `emit: send` into `runAgent`. `runAgent` calls `emit` synchronously and never awaits it (`agent.js` l.59, 61, 81, 83, 90-91, 105, 108, 117-118), as the NDJSON `emit` allowed (`handlers.js` l.38 guarded with `res.writableEnded`). The SDK `send` is async and rejects once the session is closing or closed, or when the outbound queue is full. Any event emitted after the page closes therefore becomes an unhandled rejection, and the worker exits with code 1. Closing the page during a tool call reaches this every time (MP-001). The crash takes down every other run and command of Proofline on the node, and the full-text cache with them.
- Evidence: MP-001.
- Required update:
  - Give DS-001 one owner of event delivery: the route's `emit`. It is synchronous for the domain, and it never lets a send failure escape. For example, it chains sends in order, catches a failure, and aborts the run's controller. It drops events once the session is closed.
  - State `emit`'s contract in the Interface Boundary Mapping: "never throws, never returns a promise the caller must handle".
  - Make the example's error path tolerate a closed session too: the final `send(error)` and `close` after an abort.
  - Add a contract test: close the socket during a stubbed tool call, and the worker stays up.
- Why proportionate: a few lines in the route and one sentence in the interface table, against a worker crash on a common user action.
- Recipient: Solution Designer.

### AR-002 — `Design Impact` — Medium — category 4 (Ownership)

- Protected: REQ-009 (hard stop at 110 s), C2 `TIMEOUT`.
- Scope status: `Within Approved Scope`. Changes approved behavior: `No`.
- Problem: today the hard stop lives in `handlers.js`, which the design removes:
  - its `AbortController` (l.39-40);
  - the `setTimeout(… runBudgetMs + 20_000)` (l.42);
  - the "took too long" mapping from `controller.signal.aborted` (l.51).

  `agent.js` enforces only soft budgets: the loop condition (l.50) and the writer's `timeoutMs` (l.110). The design says the budgets "become constants in `agent.js` … a 90 s run plus 20 s grace". The example passes `session.signal` only, and `toProoflineError(err, session.signal)` cannot tell a timeout from a page close. So no owner creates the 110 s abort, and `TIMEOUT` has no reason it can be derived from.
- Required update:
  - Name one owner of the hard stop. The natural one is the route: `AbortSignal.any([session.signal, AbortSignal.timeout(RUN_HARD_STOP_MS)])`, with the constant exported by `agent.js` if it should stay with the budgets.
  - Say how `errors.js` decides `TIMEOUT`: from the timeout signal's reason, not from `session.signal`.
  - Show it in the example.
- Why proportionate: one owner and one sentence. Without it, the implementation either drops the hard stop or splits it between two files.
- Recipient: Solution Designer.

### AR-003 — `Design Impact` — Medium — category 5 (API / Interface)

- Protected: C2 (second `run` frame → `INVALID_INPUT`).
- Scope status: `Within Approved Scope`. Changes approved behavior: `No` (C2 is the design's own contract).
- Problem: the worker delivers inbound frames one at a time per session (MP-002). The example's `onMessage: once(async …)` awaits the whole run, so a second frame waits until the run has ended and the socket is closed, and it is never answered. `once` would also drop it silently. The C2 rule cannot happen with this shape, so contract tests written from C2 would fail against code written from the example.
- Required update: choose one rule and write it in both C2 and the example.
  - Either (a) `onMessage` starts the run without awaiting it (the run's promise is owned and its failures handled, see AR-001), and answers any later frame with `INVALID_INPUT`.
  - Or (b) C2 drops the second-frame rule and says later frames are ignored while a run is in flight.
  - Binary frames are `{kind:'binary', data}` (`application-websockets.d.ts` l.2-8); the rule should name them as well.
- Recipient: Solution Designer.

### AR-004 — `Design Impact` — Low — category 1 (Behavior Basis)

- Protected: REQ-002 / AC-002.
- Problem:
  - REQ-002 and AC-002 say the file holds "exactly `applications/proofline/`", and AC-002 checks this with `tar -tzf`.
  - C6 and the release step (`tar -C dist/importable-package -czf … .`) also put the devkit's `README.md` at the root. The framework docs allow that (`docs/custom-application-development.md` l.129-130).
  - The design is right, but the acceptance check as written would fail.
- Required update: align the REQ-002 and AC-002 wording with C6: "exactly one application folder, `applications/proofline/`, plus the devkit's root `README.md`". This is a wording change within the approved direction.
- Recipient: Solution Designer.

### AR-005 — `Design Impact` — Medium — category 2 (Data Contract)

- Protected: REQ-006 / AC-005 (ask uses the full text read for the dossier).
- Scope status: `Within Approved Scope`. Changes approved behavior: `No`.
- Problem:
  - Ask's full-text passages come from a module-level cache that `readFullText` fills (`fulltext/index.js` l.13, 33-41) and that `passageSources` reads (l.52-53).
  - C3's `fulltext?` field carries ids into that cache. C3 and C4 do not say so, and they do not say what happens when the ids are missing. That happens after any worker restart: an app update or re-import, a server restart, or a crash such as AR-001. Today the answer is "silently, no passages" (`ask.js` l.57).
  - The interface `runAsk(input, {client, fulltext, signal})` adds a second, undefined `fulltext` beside `input.fulltext` (paper ids). The design removes the global `config` for Principle 16 but leaves this cross-request dependency unnamed.
- Required update:
  - In C3 and C4, state that `fulltext` ids refer to papers cached in the worker by `readFullText`: bounded at 120 papers, worker-lived, owned by `fulltext/index.js`.
  - State the behavior when the ids are absent (keep today's: answer from the dossier sources only).
  - Define or rename the `runAsk` option (for example `passages`, if it is the passage source).
  - In one line, also state which other per-process state stays module-level now that the clients are per request: the price cache in the model client, and the NCBI request pacing (FU-012 adds a key, so the gap may change).
- Why proportionate: statements and one name; no new mechanism.
- Recipient: Solution Designer.

### AR-006 — `Design Impact` — Low — category 5 (API / Interface)

- Problem:
  - The commands' interfaces take `signal`, but the SDK gives commands no abort signal: `ApplicationHandlerContext` has none (`application-sdk-contracts/dist/index.d.ts` l.200-208).
  - The gateway route sets no timeout (`application-backends.ts` l.46-62).
  - Today, closing the request aborts ask and full text (`handlers.js` l.83, 109). In the application, nothing does.
  - The functions' own budgets are therefore the only bound: 60 s for the ask chat and 20 s for full text.
- Required update: state in the Interface Boundary Mapping that commands have no caller signal, and that these budgets must stay. Either drop `signal` from the command calls or say it is the budget signal.
- Recipient: Solution Designer.

## Review Scorecard

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | Behavior Basis And Product Reality | 9 | AR-004 (Low) |
| 2 | Data Contract And Persisted-Data Transition | 8 | AR-005 (Medium) |
| 3 | Data-Flow Spine Inventory and Clarity | 7 | AR-001 (High) |
| 4 | Ownership Clarity and Boundary Encapsulation | 8 | AR-002 (Medium) |
| 5 | API / Interface / Query / Command Clarity | 8 | AR-003 (Medium), AR-006 (Low) |
| 6 | Shared-Structure / Data-Model Tightness and Reusable Owned Structures | 10 | — |
| 7 | Separation of Concerns and File Placement | 10 | — |
| 8 | No Backward-Compatibility / No Legacy Retention | 10 | — |
| 9 | Cleanup Completeness | 10 | — |
| 10 | Design Actionability | 10 | — |

- Overall: 9.0 / 10. Lowest: category 3 at 7 (AR-001).

## Classification

All six findings are `Design Impact`. None is a Requirement Gap. AR-004 changes requirement wording only, within the approved direction.

## Recommended Recipient

`/solution_designer`

## Residual Risks

- RSK-001 (the standalone configuration is not released) and RSK-003 (install from a file is not released) are recorded owner and framework dependencies. They are not design defects.
- Suggestion, not a finding: the eval harness keeps `NEBIUS_*` in its env file while the Legacy Removal list removes the `NEBIUS_*` flags. Say "removed from the application" to avoid a misreading.

## Latest Authoritative Result

- Review Decision: `Fail`
- Material-Premise Gate: `Pass` (MP-001 and MP-002 are reachable; each drives a finding)
- Score: overall 9.0 / 10. Below 9: category 3 = 7 (AR-001); category 2 = 8 (AR-005); category 4 = 8 (AR-002); category 5 = 8 (AR-003, AR-006). Category 1 = 9 (AR-004).
- Notes: the fixes are local to `dossier-route.js`, the interface table, C2, C3, C4 and the REQ-002/AC-002 wording. A delta revision is enough.
