# Investigation Notes — Proofline as an AutoByteus application (autobyteus-50)

## Investigation Meta

- Package identifier: `autobyteus-application` (Proofline repository); Project Task `autobyteus-50`
- Owner: Solution Designer
- Started: 2026-12-03 16:32 CET
- Workspace:
  - Local repository `/home/autobyteus/workspace/autobyteus-proofline`, a clone of the public hackathon repository `ryan-zheng-teki/proofline` with its full dated history (57 commits).
  - The clone's remote is renamed to `hackathon`, and its push URL is disabled (`DISABLED-do-not-push-to-the-hackathon-repository`).
  - Branch `codex/autobyteus-application` from `22e161b` (hackathon `main`; tag `live-at-cutoff` = `4e9d6f4`).
  - The application's own repository is Ryan's decision (DEC-001); until then nothing is pushed anywhere.
- Not touched: the live demo working tree `/home/autobyteus/workspace/accel-ai-innovate-berlin-hackathon/biomed-agent` (only read: `runs/` statistics) and the hackathon repository on GitHub.
- Authorities read:
  - requirements gate: the solution-designer skill, `references/requirements-engineering.md`, `shared/finding-the-cause.md`, `shared/ticket-scope.md`, `shared/handoff.md`
  - my reflections and memory: `lessons.md`, `hackathon-sprint-lessons.md`

## Initial Request And Clarifications

- Ryan (2026-12-03, through the Task): "Let's convert the Proofline also to an AutoByteus standalone application which could be installed."
- The Task's constraints:
  - Do not change the submitted hackathon repository or the live demo.
  - No key is ever copied, printed or committed.
  - No new product claims.
  - Repository and account actions are Ryan's.
  - The agent-runtime question goes to Ryan with evidence and a recommendation.

## Product And Domain Understanding

- Proofline: a user enters a drug target (gene or protein, optional disease).
  - Nemotron 3 Super on Nebius Token Factory plans up to 8 tool calls over four public databases, then writes a six-section dossier. The databases are UniProt, Open Targets, PubMed and ClinicalTrials.gov.
  - Every claim carries a verbatim quote, which the server checks against the fetched source text.
  - A chat answers follow-up questions only from the dossier's sources, optionally with passages of open-access full papers (PMC / Europe PMC), chosen by Token Factory embeddings.
  - An evaluation page shows the model comparison: PubMedQA n=100 and dossier writer runs.
- Claims that must stay as they are (Task constraint and the hackathon DESIGN.md):
  - quote check
  - "research aid, not medical advice"
  - no HIPAA claim
  - "near-frontier quality, within noise at n=100, Claude faster"
  - "licence shown as the paper states it"

## Source Log

| Date | Source Type | Exact Source / Command / Query | Why Consulted | Relevant Finding | Follow-Up |
| --- | --- | --- | --- | --- | --- |
| 2026-12-03 | Code | `server.js`, `src/handlers.js`, `src/config.js`, `src/limits.js`, `src/nebius.js`, `src/agent.js`, `src/tools.js`, `src/verify.js`, `src/ask.js`, `src/input.js`, `src/cost.js` at `22e161b` | Current behavior | The runtime facts are recorded below | — |
| 2026-12-03 | Code | `public/app.js` l.208-213, 241, 260, 288, 387, 422; `public/eval.js` l.28, 73, 84 | Page ↔ server calls | The page calls `fetch('/api/run')` and reads an NDJSON stream with `getReader()`. It also calls `/api/ask`, `/api/fulltext` and `/api/health`, and fetches static JSON (`/examples/*`, `/eval-*.json`). It uses no browser storage (grep: no `localStorage`/`sessionStorage`) | Page transport must change (isolation) |
| 2026-12-03 | Doc | autobyteus-workspace `docs/custom-application-development.md` (at `4a8c53c0f4`) | Framework contract | Install from a file (`.tar.gz`), from a folder, or from the signed listing; no import from a GitHub URL any more. Configuration fields include `secret`; `resolveSecret` is resolved at use; the worker redacts exact secret values in what it writes. Page isolation: opaque origin, no browser storage, only the SDK transport URLs. **Standalone hosts have no setup page yet: defaults only, every secret `Not set`** (l.427) | REQ for standalone depends on autobyteus-39 item 2 |
| 2026-12-03 | Code | `autobyteus-application-sdk-contracts/src/index.ts` l.294-385; `application-websockets.ts` | Backend surfaces | Route handlers return one whole response (`status`, `headers`, `body`): no streaming response. Other surfaces: `webSocketRoutes` (`session.send(frame)`, abort signal), `publishNotification(topic, payload)`, queries, commands, storage paths (`appDatabasePath`, `runtimePath`), and `agentExecution` (platform agent runs) | Progress streaming needs a WebSocket route or notifications (design) |
| 2026-12-03 | Code | autobyteus-workspace worktree `application-configuration-follow-ups` (autobyteus-39), commit `8dee7f3fd2`; requirements BEH-005 / UC-003; `autobyteus-application-devkit/src/commands/config.ts` | Standalone configuration | An operator command (`autobyteus-app config`) to set values and secrets in the standalone data dir is in Round B. That round's API/E2E validation failed (F-1, F-2) and is in rework. It is not on `origin/personal` and not in SDK 0.1.1 | Dependency, not ours to build |
| 2026-12-03 | Code | autobyteus-ts `src/llm/providers.ts` (`OPENAI_COMPATIBLE`), `custom-llm-provider-config.ts`, `openai-compatible-endpoint-llm.ts` | Platform model providers | Nebius is not a built-in provider. A node owner can add Token Factory as a custom OpenAI-compatible provider. Lead Radar's notes (2026-12-02) proved single tool calls on the native runtime with three Nebius models, not with Nemotron, and not a full run | Input to DEC-002 |
| 2026-12-03 | Doc | Lead Radar ticket (`.codex/worktrees/lead-radar-application`, SR-005), design-spec l.136, 188, 525, 566, 595 | Sibling decision | Lead Radar runs its agent on the user's platform runtime (Codex, Claude, or native with a provider such as Nebius), with app-owned tools. "Hack-day Tavily/Nebius pipeline as an alternate mode" was rejected there. Quotes are checked only against text Lead Radar itself retrieved (`quote_check` verified/unverified/unchecked). FW-005: the backend cannot observe Codex/Claude internal tool calls | Input to DEC-002 |
| 2026-12-03 | Data | `runs/*.json` of the live demo tree (read only, 29 files; 21 with claims) | What today's pipeline delivers | See Runtime findings | DEC-002 evidence |
| 2026-12-03 | Command | `gh repo view AutoByteus/autobyteus-proofline` → not found; `gh repo view ryan-zheng-teki/proofline` → PUBLIC, no licence; `AutoByteus/autobyteus-lead-radar` → PRIVATE, default branch `main` | Repository facts | The new repository does not exist yet. The hackathon repository has no licence file | DEC-001, DEC-004 |
| 2026-12-03 | User | `/project_task_manager` message, about 16:40 CET: Ryan says "the hackathon is already finished" and asked for the demo link to be removed | Constraint change | The judging is over, so the repository constraint is relaxed but not dropped: no force-push and no history rewrite, and what the entry points to keeps working (`slides/Proofline-Pitch-2026-12-02.pdf`, `eval/results/*`, the tags `live-pre-ui-polish` and `live-at-cutoff`, the dated commits). The build team is shutting down the demo host (accel-ai-innovate-berlin-hackathon-2); the working tree stays to copy from. Nothing is pushed anywhere before Ryan's answer on DEC-001 | DEC-001, REQ-014 |
| 2026-12-03 | Doc | same message; autobyteus-46 | Install path | The Applications catalog (signed listing, install from a folder or a file, owner-only package actions) is merged on `origin/personal`. **No AutoByteus release carries it yet**; a beta is Ryan's pending decision. `AutoByteus/autobyteus-applications` has an empty signed listing. Studio-mode `dev` probably gets HTTP 401 now (autobyteus-49 item 2) | RSK-003; this ticket does not use Studio mode |
| 2026-12-03 | Doc | hackathon `RELEASE.md`, `DESIGN.md`, `TESTING.md` | Project documents | They describe a demo host on `main` with no versions or packages. They are cloned into the new repository and must be rewritten there for an application that is versioned and released (project-documents rule) | Design scope |

## Relevant Existing Behavior And Supported Product Paths

| Behavior ID | Kind | Supported Trigger | Current Path / Lifecycle | Current Outcome / Invariants | Evidence | Confidence |
| --- | --- | --- | --- | --- | --- | --- |
| BEH-001 | User | Enter a target (+ disease), "Run" | `POST /api/run` → `validateInput` → limits → `runAgent`: planner tool loop (≤ 8 calls, 45 s) → deterministic fallback lookup if not grounded → writer JSON (`effort: low`) → `verifyDossier` → NDJSON events `start`, `step`, `status`, `sources`, `dossier`, `metrics`, `done`/`error`; run saved to `runs/<id>.json` | Dossier with six sections; each claim `verified` true/false; metrics (tokens, cost from live prices, latency); a "no data" dossier for an unknown name | `src/agent.js`, `src/handlers.js` | Read + Data |
| BEH-002 | User | Ask a question under a finished dossier | `POST /api/ask` (the page sends the dossier's sources, history ≤ 4 pairs, full-text paper ids) → one writer call → claims with quote check | Answer, claims with `verified`, or `notFound` | `src/ask.js` | Read |
| BEH-003 | User | Dossier shown, chat available | `POST /api/fulltext` → PMC / Europe PMC → passages → Token Factory embeddings | Up to 6 papers, passages as extra sources; licence shown as the paper states it | `src/fulltext/*`, README l.25 | Read |
| BEH-004 | User | Open `/eval` | Static page reading `/eval-results.json`, `/eval-dossiers.json`, `/eval-writers.json` | Model comparison with the honest wording | `public/eval*` | Read |
| BEH-005 | User | Open an example dossier | Static `/examples/index.json` and files | Always available, no model call | `public/app.js` l.241, 260 | Read |
| BEH-006 | Operational | Server start | Key from env/`.env` (`NEBIUS_API_KEY`); flags `TD_ASK`, `TD_FULLTEXT`; per-IP/day/concurrency limits; CSP headers | `/api/health` reports configured/ask/fulltext/limits | `src/config.js`, `src/limits.js`, `server.js` | Read |

## Runtime, Probe, Or Reproduction Findings

| Method / Command | Scenario | Observation | Established | Requirement Implication | Artifact |
| --- | --- | --- | --- | --- | --- |
| `node -e` summary over the demo's `runs/*.json` (21 runs with claims, 2026-12-02) | Today's pipeline on real targets | Latency p10 16.9 s, median 21.2 s, p90 28.7 s. Cost median $0.0097, p90 $0.0125 per dossier. Median share of verified quotes 100 %. Model always `nvidia/nemotron-3-super-120b-a12b` | Measured (recorded data, not rerun) | Keeping the pipeline keeps a ~20 s, ~1-cent dossier with checked quotes. The evaluation page's claims describe exactly this pipeline | Command in this row; data stays in the demo tree |
| Probe app from the published devkit 0.1.1 starter, `autobyteus-app start --autobyteus <extracted v1.5.15-beta.8 arm64 AppImage>`, page driven by headless Chromium over CDP (scratch `/tmp/proofline-probe/`, 2026-12-03) | WebSocket route streaming (ASM-002) | Six frames arrived 400 ms apart, as the backend sent them | Measured | RSK-002 resolved: live progress over a WebSocket route `/dossier` | design-spec.md, Architecture Investigation Evidence |
| Same probe | Outbound HTTPS from the worker (ASM-001) | `fetch` to `rest.uniprot.org`: HTTP 200 in 248 ms | Measured | The pipeline can run in the backend (DEC-002) | same |
| Same probe | Configuration on a standalone host | `read()`: declared default for `model`, `NOT_SET` for the secret; `resolveSecret` throws `ApplicationConfigurationError` `NOT_SET` | Measured | The no-key refusal path works standalone today | same |
| Same probe | Worker runtime and storage | Node v24.19.0; `runtimePath` writable | Measured | — | same |
| Same probe | Page origin on a standalone host | `localStorage` works there: the standalone page is not isolated like a node's | Measured | Isolation is followed by construction and checked on a node | same |
| `npm install` in the starter on this machine | Dev dependencies | `NODE_ENV=production` skips devDependencies (no `autobyteus-app` bin); `npm install --include=dev` works | Reproduced | TESTING.md names the flag; follow-up FU-001 | follow-ups.md |
| Read `autobyteus-server-ts/docs/modules/secret_management.md` l.129-136, 407-441 | Can the test vault hold Proofline's key? | Application configuration secrets are `app-config.<uuid>` entries written only through the configuration; the test vault accepts provider and test-only fixed IDs. A Nebius Token Factory key has no ID there | Read | DEC-003 revised: Ryan enters the key into Proofline's configuration himself; follow-up FU-003 | requirements-doc.md DEC-003 |

## Stakeholder And User Evidence

| Source / Actor | Need, Problem, Or Constraint | Evidence Strength | Requirement Implication | Open Question |
| --- | --- | --- | --- | --- |
| Ryan (Task, 2026-12-03) | Installable application that also runs standalone | Direct | REQ-001..REQ-008 | DEC-001, DEC-002, DEC-003, DEC-004 |
| Hackathon submission | "packaging Proofline as an AutoByteus application is the next step"; the judges use the hackathon repository and demo | Task text | Nothing in the hackathon repository changes | — |

## External Contracts, Standards, And Dependencies

| Contract / Dependency | Version / Authority | Relevant Behavior Or Constraint | Evidence | Unknown / Risk |
| --- | --- | --- | --- | --- |
| `@autobyteus/application-*` SDK and devkit | npm 0.1.1; manifest 5, frontend SDK 6, backend definition 7, bundle 1; minimum AutoByteus 1.5.15-beta.8 | The only framework dependency allowed | docs l.27-29 | — |
| Standalone configuration command | autobyteus-39 Round B (in rework) | Needed to give a standalone host its key | worktree above | When it ships in an SDK version |
| Applications listing | `AutoByteus/autobyteus-applications` (autobyteus-46, first listing released) | Entry: `id` `<publisher>/<app-id>`, `version`, `icon`, `requires`, `packageUrl`, `sha256`; the package must be downloadable without sign-in | docs l.136-141 | A private repository's release assets are not downloadable without sign-in |
| Nebius Token Factory | OpenAI-compatible `/v1` (chat, embeddings, `/models` prices) | The only model caller today; key per user | `src/nebius.js`, `src/fulltext/embed.js` | Ryan's account balance about $100 |
| NCBI E-utilities, Open Targets GraphQL, UniProt REST, ClinicalTrials.gov v2, Europe PMC | public | No key; NCBI 3 req/s without a key (an optional NCBI key is used if set, FU-012 of the hackathon) | `src/sources/*`, `src/fulltext/providers/*` | — |

## Persisted Data And State Facts

- Today a run is written to `runs/<id>.json` in the process's working directory, and that directory is git-ignored. The app has no database. As an application it keeps no run log (D-09): nothing reads it, and it would hold the user's research topics.
- As an application, the host gives storage paths (`appDatabasePath`, `runtimePath`); a package is read-only. No existing user data needs to move: the hackathon demo's runs stay with the demo.

## Supplemental Artifact Inventory

None yet.

## Assumptions, Unknowns, And Risks

| ID | Type | Description | Why It Matters | Resolution / Owner | Status |
| --- | --- | --- | --- | --- | --- |
| RSK-001 | Risk | Standalone configuration depends on autobyteus-39 Round B reaching a released SDK version | Done-when needs "a standalone start with its configuration" | Track; the standalone outcome waits for it, or is delivered with what the released devkit supports | Open |
| RSK-002 | Risk | Page isolation: NDJSON streaming over a route is not possible (whole-body route responses) | Live progress is part of today's experience | Design: a WebSocket route (probed: frames stream incrementally) | Resolved (SR-003) |
| RSK-003 | Risk | Installing from a file on a clean node (AC-003) needs an AutoByteus release that carries autobyteus-46. None does yet; the beta is Ryan's decision | Done-when's install evidence | Ask Ryan; until then, validation can use a node built from `origin/personal` for development only, while the acceptance evidence waits for the beta | Open |
| UNK-001 | Unknown | Which Token Factory key the tests use | Live acceptance runs need one | Ryan (DEC-003): his own key, entered into Proofline's configuration by him | Resolved (decided); owner action pending |

## Requirement Implications

- The dossier, chat, full text, examples and evaluation page move into an application package. The page reaches its backend only through the SDK transport, so live progress needs a pushed channel.
- The key becomes a `secret` configuration field and the model a text or choice field. Per-visitor and per-day demo limits have no reason on a private node; the per-run budgets (tool calls, time, tokens) still bound one run's cost.
- Standalone with a key depends on autobyteus-39 item 2.

## Notes For Architecture Design

- Map BEH-001..BEH-006 to backend surfaces: a command or WebSocket route for runs, queries for ask and full text, static frontend files for examples and evaluation.
- Verify on a real node:
  - a WebSocket route through the page path under isolation;
  - `resolveSecret` inside a route or WebSocket handler;
  - outbound `fetch` from the application worker to Token Factory and the public databases;
  - the worker's redaction of the key in logs.
