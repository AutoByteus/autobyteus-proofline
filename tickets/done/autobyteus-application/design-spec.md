# Design Spec — Proofline as an AutoByteus application (autobyteus-50)

## Solution And Approval Basis

- Current solution revision ID: `SR-004` (ARCH-REV-001 AR-001..AR-006 resolved; delta in DS-001, C2..C4, the interface table, the example and tests)
- Approved requirements baseline: requirements-doc.md at SR-004 (AR-004 wording), approved by the Solution Designer on Ryan's delegation ("You will decide", 2026-12-03); Ryan informed
- Behavior-defining supplements: none
- User approval of the design: `Not required` (the Task does not ask for it)
- Design status: `Ready`
- Canonical investigation-notes path: `/home/autobyteus/workspace/autobyteus-proofline/tickets/in-progress/autobyteus-application/investigation-notes.md`
- Authorities read (design reading gate, 2026-12-03):
  - `references/architecture-design.md` and `shared/design-principles.md` (Task Size And Architectural Risk, Core Principles 1–17)
  - this repository's `DESIGN.md`, `TESTING.md` and `RELEASE.md` (hackathon versions)
  - autobyteus-workspace `docs/custom-application-development.md` (at `4a8c53c0f4`) and `autobyteus-server-ts/docs/modules/application_listing.md`
- Project design-principle conflicts:
  - Proofline's DESIGN.md rule "Secrets only from env / `.env`" is replaced: the key now comes from the application's configuration. The offline evaluation harness keeps its env file.
  - "Page is static vanilla JS receiving NDJSON" becomes a page on the SDK transport receiving events over a WebSocket. Both rules are rewritten in DESIGN.md by this change.

## Current-State Read

- `server.js` (static files + four API routes) and `src/handlers.js` own every request. `src/config.js` reads the key and flags from env. `src/limits.js` holds per-IP, daily and concurrency caps.
- `src/agent.js` (planner loop, fallback, writer, verify), `src/ask.js`, `src/fulltext/*`, `src/sources/*` and `src/nebius.js` all read the process-wide `config` object (`config.apiKey()`, `config.model`, `config.baseUrl`). This is a hidden global dependency (Principle 16).
- The page (`public/app.js`, 422 lines) calls `/api/run` (NDJSON), `/api/ask`, `/api/fulltext` and `/api/health`, and fetches static JSON relative to the site root (`/examples/…`, `/eval-…json`). `/eval` is a second HTML page.
- The offline evaluation harness (`eval/*.js`) imports `src/config.js`, `src/agent.js`, `src/nebius.js` and `src/verify.js`.

## Task Size And Architectural Risk (Mandatory)

- Task size: `Large`
- Size rationale:
  - Several subsystems change together: a new application backend composed with the SDK; every domain module moves from a global `config` to explicit settings; the page moves onto the SDK transport; a new test layer; a new CI and release workflow; a listing entry; the README and three project documents.
  - About 35 files are touched or moved.
- Architectural risk: `High`
- Risk rationale:
  - Security: a provider key moves from an env file into the platform vault and must never reach the page, prompts, logs or the package.
  - A new page ↔ backend contract: a WebSocket route, commands and a query.
  - Deployment: a new release pipeline and a public listing entry.
  - External framework dependencies are still moving: the standalone configuration (autobyteus-39) and the install-from-file release (RSK-003).
- Escalation trigger:
  - any need to change the AutoByteus framework (record it as a follow-up; do not build it here);
  - a frame or body over the framework's limits;
  - the key appearing in any output.

## Architecture Investigation Evidence

Probes on the released AutoByteus `v1.5.15-beta.8` (arm64 AppImage, extracted; scratch `/tmp/proofline-probe/`). The probe app was created with the published devkit 0.1.1 and started with `autobyteus-app start --autobyteus <squashfs-root>`, then driven by headless Chromium over CDP (`/tmp/proofline-probe/browser/page.mjs`):

| Premise | Result | Established |
| --- | --- | --- |
| A backend WebSocket route streams frames to the page one by one (ASM-002) | Frames arrived 400 ms apart, as sent (`start`, `step` ×3, `fetch`, `done`) | Measured |
| The application worker can call public HTTPS APIs (ASM-001) | `fetch` to `rest.uniprot.org` from the worker: HTTP 200 in 248 ms | Measured |
| Configuration on a standalone host | `read()` gives `values.model` = the declared default and `secrets.nebiusApiKey` = `NOT_SET`. `resolveSecret` throws `ApplicationConfigurationError` with code `NOT_SET` | Measured |
| Worker runtime | Node v24.19.0; app storage `…/.autobyteus/standalone-data/applications/<id>/runtime` is writable | Measured |
| Frame and body limits | WebSocket frame ≤ 1 MiB (`application-communication-limits.ts` l.15); largest recorded events: `sources` 49.6 KB (29 sources), `dossier` 16.3 KB | Read + Measured |
| Frontend build | The devkit bundles the entry with esbuild into `ui/app.js` and copies every other non-TS file of `src/frontend/` as is (`frontend-builder.js`) | Read |
| Dev dependencies on this machine | `NODE_ENV=production` makes `npm install` skip devDependencies (no `autobyteus-app` bin); `npm install --include=dev` works | Reproduced (a machine setting; recorded for TESTING.md) |

Not provable on beta.8 standalone: the node's opaque-origin page isolation. The standalone page has a normal origin (`localStorage` worked). The page therefore follows the isolation rules by construction (D-04), and API/E2E checks it on a node (RSK-003).

## Intended Change

Proofline becomes an AutoByteus application in `AutoByteus/autobyteus-proofline`:

- a backend defined with `defineApplication` runs today's pipeline, with settings from the application's configuration;
- the page runs on the frontend SDK, gets live progress over a WebSocket route, and makes its other calls through commands and a query;
- the demo server, env config and visitor limits are removed;
- a CI workflow tests, packs and validates every push, and a `v*` tag releases the package file.

## Change Scope (Mandatory)

- In scope: UC-001..UC-006 and the carried follow-ups (REQ-015..REQ-019). Files are listed in the File Mapping below.
- Derived consumers: the offline evaluation harness (`eval/*.js`) follows the moved modules. It is still not run as a test.
- Deliberately left alone:
  - the AutoByteus framework, SDK and devkit;
  - the hackathon tags and history;
  - `slides/`, `eval/results/*`, `public/examples/*.json` content, `public/eval-*.json` content;
  - the evaluation numbers and wording.
- Follow-ups found during design, recorded in `follow-ups.md`:
  - FU-001: with `NODE_ENV=production`, the starter's devDependencies are skipped (devkit docs gap).
  - FU-002: an application page cannot open external links (no `allow-popups`).
  - FU-003: the test vault cannot hold an application's configuration secret, so a gated live suite cannot get an app key the standard way.

## Relevant Behavior And Production-Path Map (Mandatory)

| Behavior ID | Approved Trigger | Target Production Path / Spine |
| --- | --- | --- |
| BEH-001 / REQ-005, REQ-009, REQ-015, REQ-016 | page: Run | DS-001 |
| BEH-002 / REQ-006, REQ-016 | page: Ask | DS-002 |
| BEH-003 / REQ-006, REQ-018 | dossier shown → full text | DS-003 |
| BEH-004, BEH-005 / REQ-007 | page: examples, evaluation view | DS-004 (static, no backend) |
| BEH-006 / REQ-002, REQ-003, REQ-010 | install, setup page; standalone start | DS-005 (configuration), DS-006 (release) |

## Task Design Health Assessment (Mandatory)

- Change posture: port onto a new host (Feature + Refactor).
- Pressure: the domain modules read a process-wide `config` that mixes env reading, flags and limits. In an application, settings come per request from `context.configuration`, so the global no longer has one meaning.
- Decision: `Refactor needed now`.
  - One `ProoflineSettings` value is read per request by one owner (settings reader) and passed down explicitly.
  - `nebius.js` becomes a model client created from `{ apiKey, baseUrl, model }`; it no longer reads a global.
  - `config.js` and `limits.js` are removed (the limits per D-05). The per-run budgets become constants of the pipeline (`agent.js`).
- Root cause: a single-process demo assumption (one key, one host, public visitors).
- Files stay under 300 lines, one concern each (project rule).

## Terminology

- **Run**: one dossier run (today's term).
- **Settings**: the application's configuration values: the key, the model and the NCBI key.
- **Key state**: `SET` | `NOT_SET` | `UNAVAILABLE`, from `context.configuration.read()`.

## Legacy Removal Policy (Mandatory)

Clean cut. Removed:
- `server.js`, `src/handlers.js`, `src/config.js`, `src/limits.js`;
- the `/api/*` contract and NDJSON streaming;
- the env-variable flags `TD_ASK`, `TD_FULLTEXT`, `TD_RATE_*`, `TD_GLOBAL_PER_DAY`, `TD_MAX_CONCURRENT`, `TD_RUN_TOKEN_CAP`, `TD_MODEL`, `NEBIUS_*`;
- `test/http-surface.test.js` and the limit tests;
- `probes/` (hackathon scratch);
- the `.vercel/` ignore entry;
- the `runs/` run log (D-09).

There is no compatibility path, and no second "server mode".

## Data Contract (Mandatory When The Change Stores Or Exchanges Data)

**C1 — Configuration fields** (`application.json` → `configurationFields`):

| key | kind | required | default | notes |
| --- | --- | --- | --- | --- |
| `nebiusApiKey` | `secret` | yes | — | label "Nebius Token Factory API key"; description: create one at tokenfactory.nebius.com |
| `model` | `text` | no | `nvidia/nemotron-3-super-120b-a12b` | `maxLength` 120, `pattern` `[A-Za-z0-9._/:-]+`; a Token Factory model id |
| `ncbiApiKey` | `secret` | no | — | "Optional. Lets full-text reading fetch 10 papers per second instead of 3." |

**C2 — WebSocket route `/dossier`** (one run per connection):

- The page sends one text frame: `{"type":"run","target":"KRAS","disease":"pancreatic cancer"}` (disease optional; rules as `validateInput`).
- The backend sends text frames, each one JSON event, in this order:
  1. `start` `{runId, input, model}`
  2. `step` `{tool, args, status: start|done|failed, count?, error?, fallback?}`
  3. `status` `{message}`
  4. `sources` `{sources}`
  5. `dossier` `{dossier}`
  6. `metrics` `{metrics}`
  7. `done`

  It then closes the connection with code 1000.
- Failure: `error` `{code, message}`, then close 1000.

  | code | meaning | message |
  | --- | --- | --- |
  | `INVALID_INPUT` | the input fails validation | today's validation text |
  | `KEY_NOT_SET` | no key saved | "Enter your Nebius Token Factory API key in Proofline's settings (the setup page) to run a dossier." |
  | `KEY_UNAVAILABLE` | the key cannot be read | "Proofline cannot read your key right now. Try again, or enter it again in the settings." |
  | `MODEL_UNREACHABLE` | the model service cannot be reached | "The model service could not be reached." (FU-003) |
  | `MODEL_ERROR` | the model service answers with an error | "Model service returned HTTP <n>." |
  | `SOURCES_UNREACHABLE` | both gene databases failed (FU-001) | "UniProt and Open Targets could not be reached. Please try again in a minute." |
  | `TIMEOUT` | the hard-stop signal fired (110 s); derived only from that signal, never from the page's close | "The run took too long and was stopped. Please try again." (today's text) |
  | `FAILED` | any other failure | the error message, at most 200 characters |

- Frames are the SDK's `{kind: 'text', text}`. Only the **first** frame counts: a binary first frame, or a text frame that is not a valid run, ends with `error` code `INVALID_INPUT` and close. Every later frame, text or binary, is ignored (AR-003). The first frame starts the run without blocking the inbound frame chain.
- Page closes the socket → the run's signal aborts; no `error` event is sent, because nobody is listening, and nothing is thrown out of the route (AR-001).
- Hard stop (REQ-009): 110 s after the run starts (`HARD_STOP_MS = RUN_BUDGET_MS + 20_000`, exported by `agent.js`), the run is aborted and ends with `error` `TIMEOUT` and close (AR-002).
- The `dossier` event's `noData` keeps its spelling text only when a gene database answered. When both gene databases failed, the run ends with `error` code `SOURCES_UNREACHABLE`: "UniProt and Open Targets could not be reached. Please try again in a minute." (FU-001)

**C3 — Command `ask`**:
- Input: `{question, target, disease?, sources, history?, paperIds?}`, with today's limits (`ASK_LIMITS`, ≤ 150 KB). `paperIds` (was `fulltext`) are paper ids returned by C4's `papers[].id`. They are **references into the backend's full-text cache**, not content (AR-005).
- Output `{ok: true, answer, claims, notFound, metrics, fullText: {requested, found}}`, or `{ok: false, code, message}` with codes `INVALID_INPUT`, `KEY_NOT_SET`, `KEY_UNAVAILABLE`, `MODEL_UNREACHABLE`, `MODEL_ERROR`, `TIMEOUT`, `FAILED`.
- Ids that are not in the cache (evicted, or the worker restarted) are skipped. The answer then comes from the abstracts, as today, but no longer silently: `fullText.found < fullText.requested`. The page then shows "answered from abstracts; full text is being reloaded" and calls C4 again for the dossier, so the next question has the passages.
- Bound (AR-006): commands get no abort signal from the platform (`ApplicationHandlerContext` has none, and the gateway sets no timeout). `ask` therefore makes its own deadline, `AbortSignal.timeout(ASK_DEADLINE_MS = 75_000)`, and passes it to the passage embedding and to `chatJson`. The model call keeps today's 60 s per-request timeout inside it. Expiry → `TIMEOUT` "The question took too long. Please try again." Without this deadline, the model client's retries (3 requests × 2 JSON attempts) could run for minutes.

**C4 — Command `readFullText`**:
- Input: today's `/api/fulltext` body `{sources, cited?}`.
- Effect: fills the full-text cache (owner `fulltext/index.js`) with the papers it reads; C3 reads it by `paperIds`.
  - The cache is in memory of the application worker, LRU, at most 120 papers. It lives as long as that worker process, and no longer.
  - It holds open-access paper text and embedding vectors, no key and no user data beyond the paper ids.
- Bound (AR-006): today's 20 s budget (`readFullText`'s own `AbortSignal.timeout`) is the only bound. It ends with `partial: true`, not an error.
- Output `{ok: true, papers, passages, partial, read, of, ms, tokens}`. `read` and `of` count the papers read and the open-access papers found (capped at 6); the page shows "Read N of M papers" when `read < of` (FU-012).
- Failure: `{ok: false, code, message}`.

**C5 — Query `status`**: `{model, keyState, ncbiKeySet: boolean}`. It never holds a key value.

**C6 — Package file**: `proofline-<version>.tar.gz` holding exactly `applications/proofline/` and the devkit's `README.md`, with `proofline-<version>.tar.gz.sha256` beside it.

### Data Contract Validation

| Use Case / Scenario | Flow Step | Reads | Writes | Served By The Contract? |
| --- | --- | --- | --- | --- |
| UC-001 / SCN-001 | setup page shows three fields; key stored | C1 | vault | Yes (`configurationFields` kinds per docs; probe read the declared default and `NOT_SET`) |
| UC-002 / SCN-002 | run, steps stream, dossier | C2 | — | Yes (probe: frames stream incrementally; event sizes ≤ 50 KB ≪ 1 MiB) |
| UC-002 | no key | C5, C2 `KEY_NOT_SET` | — | Yes (probe: `resolveSecret` → `NOT_SET`) |
| UC-002 | page closed mid-run | C2 run signal, event sender | — | Yes: the run aborts, the sender drops events after the failed send, and no rejection escapes (AR-001; route test) |
| UC-002 | run exceeds 110 s | C2 `TIMEOUT` from the hard-stop signal | — | Yes (AR-002; route test) |
| UC-003 / SCN-003 | ask, full text | C3, C4 | — | Yes (bodies ≤ 150 KB; the gateway's JSON body limit is Fastify's 1 MiB default with no override, confirmed by ARCH-REV-001). Cache dependency and deadlines stated in C3/C4 |
| UC-004 / SCN-004 | examples, evaluation view | static files | — | Yes (no backend) |
| UC-005 / SCN-005 | standalone start | C1 through the standalone configuration command | standalone vault | Pending autobyteus-39 (RSK-001); without it, C2 `KEY_NOT_SET` (probed) |
| UC-006 / SCN-006 | release | C6 | release assets | Yes (listing docs) |

## Persisted Data / State Transition Decision

- Decision: `Not Affected` (new application; no existing data). D-09: Proofline keeps no run log on a node. The page holds the dossier while it is shown, as today. The vault holds the secrets (platform-owned).

## Data-Flow Spine Inventory

| Spine ID | Spine |
| --- | --- |
| DS-001 | page Run → `connectWebSocket('/dossier')` → `dossier-route` → settings reader → model client → `runAgent` (planner → tools/sources → fallback → writer → verify) → events → page |
| DS-002 | page Ask → `command('ask')` → settings reader → model client → `runAsk` (+ full-text passages) → result → page |
| DS-003 | dossier shown → `command('readFullText')` → `readFullText` (providers with the NCBI key, elink cache, 429 retry) → embeddings (model client) → result → page |
| DS-004 | page → relative static JSON (`./examples/…`, `./eval-…json`) |
| DS-005 | `query('status')` → settings reader → key state (page shows the "enter your key" note before a run) |
| DS-006 | push → CI: `npm ci --include=dev`, `npm test`, `pack`, `validate --autobyteus <extracted AppImage>`; tag `v*` → same + `tar` + `sha256sum` → GitHub release |

## Spine Narratives

- DS-001: The route handler owns one run per connection, its signal, its hard stop and its event channel.
  1. On the first frame it starts the run (`startRun`, not awaited by `onMessage`; the run's promise ends in its own `catch`, so it never rejects). It ignores later frames.
  2. It builds the run's signal once: `AbortSignal.any([session.signal, hardStop])`, with `hardStop = AbortSignal.timeout(HARD_STOP_MS)`. Both are kept by name, so the end reason is known (AR-002).
  3. It creates **one route-owned event sender** (`createEventSender(session)`, AR-001). Its contract:
     - `emit(event)` is synchronous, returns nothing, and **never throws or rejects**;
     - sends go out in order on one promise chain;
     - a failed `session.send` marks the sender closed (the page is gone);
     - after close, events are dropped;
     - `flush()` resolves when the chain is drained and never rejects.
     `runAgent` calls `emit` without awaiting it, as today, so this contract is what keeps a closed page from crashing the worker.
  4. It validates the frame and reads the settings once; a missing key ends with `KEY_NOT_SET` before any network call.
  5. It creates a model client with the resolved key. The key is held only inside that client, for that run.
  6. It runs `runAgent(input, {client, emit, signal})`.
  7. At the end:
     - success: `done`;
     - failure: `toProoflineError(err, {hardStop, pageClosed})`, where `hardStop.aborted` → `TIMEOUT`, page closed → nothing is sent, anything else → the error mapping.
     It then awaits `flush()`, and calls `session.close(1000)` inside its own try/catch, so closing an already-closed session is harmless.
  The per-run budgets are unchanged and become constants exported from `agent.js`: 8 tool calls, a 45 s loop, `RUN_BUDGET_MS = 90_000`, `HARD_STOP_MS = RUN_BUDGET_MS + 20_000`, and a 60 000-token cap.
- DS-002 / DS-003: commands follow the same pattern: settings → client → their own deadline (C3: 75 s; C4: 20 s inside `readFullText`) → existing function → `{ok, …}`. A command never throws to the platform: every error becomes `{ok: false, code, message}`.

## Ownership Map

| Owner (file) | Owns |
| --- | --- |
| `src/backend/index.js` | composition: `defineApplication` with `queries.status`, `commands.ask`, `commands.readFullText`, `webSocketRoutes['/dossier']` |
| `src/backend/settings.js` | reading C1 from `context.configuration`, resolving secrets at use, mapping configuration errors to `KEY_NOT_SET`/`KEY_UNAVAILABLE` |
| `src/backend/dossier-route.js` | DS-001 session lifecycle: first-frame rule, the run's signal and the hard stop, and the C2 event and error contract |
| `src/backend/event-sender.js` | the never-throwing, ordered event channel over a session (AR-001) |
| `src/backend/commands.js` | C3, C4 handlers and the C5 query |
| `src/backend/errors.js` | the one mapping from thrown errors to C2/C3 codes and messages. `TIMEOUT` comes only from a named deadline signal, never from a guess |
| `src/backend/model-client.js` (was `src/nebius.js`) | Token Factory chat, JSON extraction with retry, prices, embeddings; created per request from `{apiKey, baseUrl, model}`; network error → `MODEL_UNREACHABLE` |
| `src/backend/agent.js`, `tools.js`, `verify.js`, `ask.js`, `input.js`, `cost.js`, `sources/*`, `fulltext/*` | today's domain logic, unchanged except: explicit `client` and settings parameters; FU-001 outage result; FU-012 (NCBI key parameter, elink cache, 429 retry, `read`/`of`) |
| `src/page/*.js` | page logic (today's `public/app.js` split by concern: run view, dossier rendering, chat, full text, evaluation view), bundled into `ui/app.js` |
| `src/frontend/` | `index.html`, `app.js` entry (`startApplication` → page modules), `style.css`, `logo.svg`, `icon.svg`, `examples/`, `eval-*.json` (copied as is) |

## Removal / Decommission Plan (Mandatory)

As in the Legacy Removal Policy. `public/` moves to `src/frontend/` (static) and `src/page/` (modules) with `git mv`, so file history is kept. The two hackathon-cited paths need checking: `public/examples/*.json` and `public/eval-*.json` are cited by the hackathon's DESIGN/README text, and the hackathon entry itself cites only the slides and `eval/results/*` (REQ-014). The moved paths are allowed because the tags keep the old tree, and the hackathon RELEASE.md rule "rename only with the document that cites them" is honoured by updating README and DESIGN in the same change.

## Off-Spine Concerns Around The Spine

- Secrecy (REQ-004):
  - the key is resolved per request and passed only to the model client; never logged, returned or emitted;
  - errors carry the HTTP status, never request headers;
  - the worker redacts exact values as a second line.
- Page isolation (REQ-008): no browser storage (today's page uses none), no absolute `/…` URLs, all backend calls through `applicationClient`, no popups (links to sources open with `target="_blank"` → in a sandboxed iframe without `allow-popups` they do nothing; D-07).

## Dependency Rules

- Domain modules import no SDK and no configuration. Only `index.js`, `settings.js`, `dossier-route.js` and `commands.js` touch `context`.
- `src/page/*` imports the frontend SDK only through `app.js`, which passes `applicationClient` down.
- The only npm dependencies are `@autobyteus/application-backend-sdk` and `@autobyteus/application-frontend-sdk` (^0.1.1), with the dev dependency `@autobyteus/application-devkit` (^0.1.1). There is no other runtime dependency (project rule: no npm dependencies).

## Interface Boundary Mapping

| Interface | Shape |
| --- | --- |
| `readSettings(context)` | `{model, keyState, ncbiKeySet, resolveKey(): Promise<string>, resolveNcbiKey(): Promise<string|null>}`. `resolveKey` throws `ProoflineError(KEY_NOT_SET|KEY_UNAVAILABLE)` |
| `createModelClient({apiKey, baseUrl, model})` | `{model, chat, chatJson, prices, embed}` |
| `createEventSender(session)` | `{emit(event): void, flush(): Promise<void>, closed: boolean}`. `emit` never throws or rejects; it sends in order and drops events after the first failed send. `flush` never rejects |
| `runAgent(input, {client, emit, signal})` | as today, plus `client`. `emit` may be called without `await` |
| `runAsk(input, {client, signal})` | `input.paperIds` names cached papers (C3). `signal` is the command's own 75 s deadline. Returns today's result plus `fullText: {requested, found}` |
| `readFullText(pmids, {client, ncbiKey, signal?})` | `{papers, passages, partial, read, of, ms, tokens}`; fills the cache. There is no platform signal; its 20 s budget is the bound |
| `passageSources(question, paperIds, {client, signal})` | `{sources, tokens, found}` from the cache |

### Module-level state (AR-005)

Three pieces of state are shared by all runs and commands in one application worker, and live as long as it does. None holds a key.

| State | Owner | Shared because | Restart effect |
| --- | --- | --- | --- |
| Full-text cache (LRU, 120 papers) | `fulltext/index.js` | C4 fills it, C3 reads it | Reported through C3 `fullText.found`; the page re-reads (above) |
| Price table | `model-client.js` (keyed by `baseUrl`; prices only) | One `/models` call per worker | Fetched again on the next run |
| NCBI request pacing (one queue) and, with FU-012, the elink result cache | `sources/pubmed.js`, `fulltext/providers/ncbi-pmc.js` | NCBI limits requests per IP or key, so the pacing must span all runs | Pacing and cache restart empty |

## Existing Capability / Subsystem Reuse Check

| Need | Existing | Decision |
| --- | --- | --- |
| Pipeline, quote check, sources, full text | hackathon modules | Reuse (move, add explicit parameters) |
| Streaming to an isolated page | SDK `webSocketRoutes` / `connectWebSocket` | Reuse (probed) |
| Secrets | `context.configuration` | Reuse |
| Build, package, validate | devkit 0.1.1 | Reuse |
| AppImage in CI | docs "Use it in CI" recipe | Reuse |
| Key scan | `scripts/check-secrets.mjs` | Reuse (CI runs it on the tree; the key file option stays for local use) |

## Final File Responsibility Mapping

| File | Kind | Concern |
| --- | --- | --- |
| `package.json` | Modify | name `proofline`, version `0.2.0`, `type: module`, scripts: `build` (pack), `validate`, `dev`, `start`, `test` (node --test), `test:live` (gated); dependencies as above; `engines.node >=22` |
| `application.json` | Add | manifest 5, id `proofline`, name, description (with "research aid, not medical advice"), icon, ui, backend, `configurationFields` C1, `executionResourceSlots: []`, `agentTools: []` |
| `autobyteus-app.config.mjs` | Add | frontend entry `app.js`, backend entry `index.js`, exposures: queries, commands, webSockets true; routes, graphql, notifications, eventHandlers false; `standalone.enabled: true`; `targetRuntimeSemver: '>=22'` |
| `pnpm-workspace.yaml`, `.gitignore` | Add/Modify | as the starter (`dist/`, `.autobyteus/`, `node_modules/`); drop `.vercel/`, `runs/` |
| `src/backend/index.js`, `settings.js`, `dossier-route.js`, `commands.js`, `errors.js`, `model-client.js` | Add / Move | as the Ownership Map |
| `src/backend/{agent,tools,verify,ask,input,cost}.js`, `src/backend/sources/*`, `src/backend/fulltext/*` | Move + Modify | explicit parameters, FU-001, FU-012 |
| `src/config.js`, `src/limits.js`, `src/handlers.js`, `server.js`, `probes/` | Remove | — |
| `src/frontend/index.html` | Move + Modify (from `public/index.html`) | `#app-root`, relative URLs, notice placement for 390×844 (FU-004); evaluation becomes a view of the one page (D-06) |
| `src/frontend/app.js` | Add | `startApplication` → `src/page/main.js` |
| `src/page/*.js` | Move + Modify (from `public/app.js`, `eval.js`, `fulltext-summary.js`) | transport calls; split under 300 lines each |
| `src/frontend/{style.css,logo.svg,icon.svg,examples/*,eval-*.json}` | Move | unchanged content (style: FU-004) |
| `public/eval.html` | Remove | replaced by the evaluation view (same content and wording) |
| `test/*.test.js` | Modify | import paths; settings and error mapping; dossier-route with a fake session and a fake model client; commands; FU-001, FU-003, FU-012 cases; `http-surface` and limits tests removed. Route tests:<br>- **page closes during a tool call**: the fake session's `send` rejects after close, and the test process records no `unhandledRejection` and stays up (AR-001);<br>- **hard stop**: with a short injected `HARD_STOP_MS`, a stalled fake client ends in `TIMEOUT`, while a page close ends with no event (AR-002);<br>- **later frames ignored**, and a binary first frame → `INVALID_INPUT` (AR-003).<br>Command tests: `ask` with paper ids not in the cache returns `fullText.found = 0` with an answer; `ask` deadline → `TIMEOUT` (AR-005, AR-006) |
| `test/live/dossier.live.test.js` | Add | gated by `PROOFLINE_LIVE=1` and `PROOFLINE_LIVE_URL` (a running standalone instance whose configuration holds the key, D-08). It opens the app page in headless Chromium (CDP, no npm dependency, as the probe's driver) and runs KRAS, an alias, and a junk word, collecting the events the page shows. It never reads, holds or prints the key; skipped with its reason when the gate or URL is missing |
| `eval/*.js`, `eval/env.js` | Modify / Add | imports follow the move; the env-file reader moves to `eval/env.js` for the offline harness only |
| `.github/workflows/ci.yml` | Add | push and PR: `npm ci --include=dev`, `npm test`, key scan, `npm run build`, download a released AutoByteus Linux x64 AppImage (pinned tag `v1.5.15-beta.8` or later, `GH_TOKEN`), extract, `validate` |
| `.github/workflows/release.yml` | Add | tag `v*`: the same checks, then a check that the tag equals `package.json` version, `tar -C dist/importable-package -czf proofline-<v>.tar.gz .`, `sha256sum`, `gh release create` with both files |
| `README.md` | Rewrite | what it is, install (file now; list later), setup (key, model, NCBI key), use, standalone (`npm ci`, `npm run dev`/`start`, configuration command when released), privacy (key in the vault), notices, evaluation, hackathon history pointer (tags) |
| `DESIGN.md`, `TESTING.md`, `RELEASE.md` | Rewrite | the application's architecture and rules, test layers (unit, backend contract, live gated, package, node), and the release process (versions, tag, assets, listing entry) |
| `LICENSE` | Add | Apache-2.0 (DEC-004) |
| `follow-ups.md` (ticket) | Add | FU-001..FU-003 |

## Concrete Examples / Shape Guidance

```js
// src/backend/event-sender.js (shape) — the one channel the run writes to; never throws, never rejects (AR-001)
export function createEventSender(session) {
  let chain = Promise.resolve();
  const state = { closed: false };
  const emit = (event) => {
    if (state.closed) return;
    const text = JSON.stringify(event);
    chain = chain.then(() => (state.closed ? undefined : session.send(text))).catch(() => { state.closed = true; });
  };
  return { emit, flush: () => chain, get closed() { return state.closed; } };
}

// src/backend/dossier-route.js (shape)
export const dossierRoute = {
  path: '/dossier',
  open: (_request, session, context) => {
    let started = false;
    return {
      onMessage: (frame) => {                       // frame = {kind:'text', text} | {kind:'binary', data}
        if (started) return;                        // later frames are ignored (AR-003)
        started = true;
        runSession(frame, session, context).catch(() => {}); // not awaited: the inbound chain stays free; last-resort guard, runSession is built not to reject
      },
    };
  },
};

async function runSession(frame, session, context, hardStopMs = HARD_STOP_MS) {
  const hardStop = AbortSignal.timeout(hardStopMs);                     // AR-002: the one hard-stop owner
  const signal = AbortSignal.any([session.signal, hardStop]);
  const events = createEventSender(session);
  try {
    const input = parseRunFrame(frame);                                 // INVALID_INPUT
    const settings = await readSettings(context);
    const client = createModelClient({ apiKey: await settings.resolveKey(), baseUrl: TOKEN_FACTORY_URL, model: settings.model });
    events.emit({ type: 'start', runId: newRunId(), input, model: client.model });
    await runAgent(input, { client, emit: events.emit, signal });
    events.emit({ type: 'done' });
  } catch (err) {
    const failure = toProoflineError(err, { hardStop, pageClosed: session.signal.aborted || events.closed });
    if (failure) events.emit({ type: 'error', ...failure });          // null when the page is gone
  } finally {
    await events.flush();
    try { await session.close(1000, 'done'); } catch { /* already closed */ }
  }
}
```

## Backward-Compatibility Rejection Log (Mandatory)

| Candidate | Rejected because |
| --- | --- |
| Keep `server.js` as a "plain Node mode" next to the application | Two hosts and two config paths; standalone is the devkit's job (REQ-010) |
| Read the key from env when the configuration has none | A second secret source outside the vault; breaks REQ-004's single path |
| Keep the visitor limits behind a flag | No supported scenario on a private node (D-05) |
| Keep `/api/*` names through a route shim | The page is rewritten to the transport anyway |

## Change / Refactor Sequence

1. Move the files (`git mv`); make the domain modules take explicit parameters; tests green on the moved modules.
2. Backend composition (settings, errors, route, commands, status) with contract tests.
3. Page on the SDK transport; evaluation view; FU-004 layout.
4. FU-001, FU-003, FU-012 with tests; the gated live suite.
5. Package, CI and release workflows; README and the project documents; LICENSE.
6. Remove the legacy files; key scan; `pack` and `validate` against beta.8.

## Key Tradeoffs

- D-02 (DEC-002): the pipeline stays in the backend. It is fast, cheap and measured, but runs are not AutoByteus platform runs.
- D-04: page isolation is followed by construction (no browser storage, relative URLs only, all backend calls through `applicationClient`, no popups), because standalone pages are not isolated (probe). API/E2E checks it on a node.
- D-05: the per-visitor, per-day and concurrency limits are removed (DEC-005); the per-run budgets stay as constants in `agent.js`.
- D-06: the evaluation is a view of the one page, not a second HTML page. A second page under a node's page path and iframe was not proven, and one page keeps one bootstrap.
- D-07: source links. In the node's sandboxed iframe, popups are not allowed (`allow-popups` is not granted, docs l.433-437), so `target="_blank"` links do nothing there. The page shows each source URL as text with a copy button, beside the link (a link still works standalone). The quote and its "verified" mark are unchanged. This is the one visible change forced by isolation; it is recorded as framework follow-up FU-002 (applications cannot open external links).
- D-08: live checks never handle the key. Ryan enters it into Proofline's configuration (the test node's setup page; the standalone configuration once released). The gated suite drives a configured instance's page. Until autobyteus-39's configuration command is released, the suite is skipped with that reason, and AC-004/005/014 run on the node through the page.
- D-09: no run log on a node. A write-only log on every user's node has no reader, and it would hold the user's research topics.

## Risks

- RSK-001: standalone configuration waits for autobyteus-39 (`autobyteus-app config`). Until then, AC-008 can only show the `KEY_NOT_SET` path standalone.
- RSK-003: installing from a file needs an AutoByteus release with autobyteus-46. The acceptance install waits for Ryan's beta.
- Owner actions before API/E2E: Ryan creates the test key and enters it on the test node's setup page (DEC-003); Ryan's beta with autobyteus-46 (RSK-003).
- Provider outages (HTTP 529 seen during the hackathon).

## Guidance For Implementation

- Start from the probe's shape (`/tmp/proofline-probe/probe-app/src/backend/index.ts`, `src/frontend/app.ts`; scratch, not part of the package). On this machine, use `npm install --include=dev` (NODE_ENV=production).
- Never print a key. Tests use fake keys (`test-key-not-real`) and assert that the value appears in no event, result or log line.
- The SDK session type is `{sessionId, signal, send(frame|string), close(code?, reason?)}` (`application-sdk-contracts/dist/application-websockets.d.ts`).
- Keep the evaluation wording and numbers byte for byte (diff the JSON files).
