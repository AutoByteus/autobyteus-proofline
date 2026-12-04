# Requirements Document — Proofline as an installable AutoByteus application (autobyteus-50)

## Document Status

- Status: `Approved`
- Current solution revision ID: `SR-006`
- Package identifier: `autobyteus-application` (Proofline repository)
- Request / ticket: Project Task `autobyteus-50` (Project `project_f34a9537-07d7-449a-b78f-16368f1aa619`)
- Requested by: `/project_task_manager` (run `project_task_manager_5def73d0ea524e15bf96b1b228286a1b`), at Ryan's direction (2026-12-03)
- Requirements owner: Solution Designer
- Date: 2026-12-03
- Approved by and reference: `Solution Designer`, on Ryan's delegation. Ryan, 2026-12-03, after the four questions: "So yeah I think you understand the better than me you were to sight" … "You will decide". DEC-001..DEC-004 decided with the recommended options; Ryan informed in this conversation
- Exact approved requirements baseline / solution revision: this document at SR-006 (REQ-001..REQ-019, AC-001..AC-015)
- Behavior-defining supplements and their approved versions: none

## Problem And Desired Outcome

- Problem: Proofline runs only as a hand-started Node server with a key in an env file and limits for public visitors. Nobody can install it on their own AutoByteus node, configure their own key, or run it with the devkit.
- Affected actors or systems: AutoByteus node owners who want target dossiers; Ryan as publisher; the AutoByteus application framework (second real outside-repository application after Lead Radar).
- Desired outcome: Proofline is an AutoByteus application in its own repository, built only with the published `@autobyteus/application-*` packages, released as a package file. A node owner installs it, enters a Token Factory key on the setup page, and gets the same dossiers, chat, full text, examples and evaluation page as today. The same project runs standalone with the devkit.
- Observable definition of success: the Task's Done-when (installed from the released file on a clean node; setup page with the key in the vault; a real dossier with at least one verified quote and a chat answer; a standalone start with its configuration; tests; docs; follow-ups; cleanup).

## Relevant Current And Desired Behavior

| Behavior ID | Kind | Related Scenario IDs | Evidence-Backed Current Behavior | Desired Behavior | Intentionally Preserved Behavior | Investigation Evidence |
| --- | --- | --- | --- | --- | --- | --- |
| BEH-001 | User | SCN-002 | A dossier run streams progress steps, writes six sections whose quotes are checked, and shows metrics and cost (Node server, NDJSON) | Same run inside the installed application, using the key and model from the application's configuration | Planner rules, fallback lookup, "no data" result, six sections, quote check, metrics and cost, per-run budgets | notes BEH-001; 21 runs: median 21 s, ~$0.01, median 100 % verified |
| BEH-002 | User | SCN-003 | Chat answers only from the dossier's sources, each claim with a checked quote | Same, in the application | Answer rules, history ≤ 4 pairs, `notFound` | `src/ask.js` |
| BEH-003 | User | SCN-003 | Full text of up to 6 open-access papers as extra chat sources (behind `TD_ASK` and `TD_FULLTEXT`) | Same, on by default in the application | Licence shown as the paper states it | `src/fulltext/*` |
| BEH-004 | User | SCN-004 | Evaluation page at `/eval` from static JSON | Same page and data inside the application | Wording "near-frontier quality, within noise at n=100, Claude faster"; numbers unchanged | `public/eval*` |
| BEH-005 | User | SCN-004 | Example dossiers open without a model call | Same in the application, also without a key | — | `public/examples/` |
| BEH-006 | Operational | SCN-001, SCN-005 | Key in env file; per-visitor, per-day and concurrency limits for a public demo | No current supported behavior for install and configuration: install from the released file; key and model on the setup page; standalone start with the devkit | Key never printed or committed | `src/config.js`, `src/limits.js` |

## Stakeholders, Actors, And Outcomes

| Actor / Stakeholder | Goal Or Responsibility | Required Outcome | Important Constraint |
| --- | --- | --- | --- |
| Node owner | Install and use Proofline | Install from a file (later from the list), enter a key, run dossiers | Key stays in the vault |
| Developer / operator | Run it standalone | `autobyteus-app start` with configuration | Needs the standalone configuration command (autobyteus-39) |
| Ryan (publisher) | Own the repository and releases | Repository, licence, release | Hackathon repository and demo unchanged |
| Hackathon entry | What the entry points to keeps working | Slides PDF, `eval/results/*`, tags `live-pre-ui-polish` and `live-at-cutoff`, the dated commits | Judging is over (Ryan, 2026-12-03 about 16:40); no force-push or history rewrite |

## Scope Guardrail (Mandatory)

### In-Scope Use Cases

| Use-Case ID | Use Case | Related Scenario IDs |
| --- | --- | --- |
| UC-001 | Install Proofline on a node from its released package file, and configure it on the setup page | SCN-001 |
| UC-002 | Run a dossier in the installed application | SCN-002 |
| UC-003 | Ask about a dossier, with full text | SCN-003 |
| UC-004 | Open examples and the evaluation page | SCN-004 |
| UC-005 | Run Proofline standalone with its configuration | SCN-005 |
| UC-006 | Build, check and release the package from Proofline's own repository | SCN-006 |

### Out Of Scope

- A force-push or history rewrite of the hackathon repository `ryan-zheng-teki/proofline`, or anything that breaks what the hackathon entry points to (slides PDF, `eval/results/*`, both tags, the dated commits). The demo host shutdown is the build team's Task. The demo's working tree is only copied from.
- Changes to the AutoByteus framework, SDK, devkit or listing. Gaps found are recorded as follow-ups for autobyteus-36, -46, -48, -49.
- New product features: new databases, new dossier sections, accounts, sharing, run history UI, new claims.
- Rerunning or extending the evaluation.
- Hackathon follow-ups not carried (Task comment): FU-006, FU-007, FU-008, FU-013 (demo host only); FU-010 (licence policy) is autobyteus-52.
- Resolved without work: FU-005, whose limit wording goes away with the limits (REQ-009). FU-002: quotes are a "short verbatim quote", checked whatever their length; the 5–40 words stays a writer instruction. FU-011: covered by this ticket's API/E2E round on chat and full text (AC-005, AC-014).

### Non-Goals

- Running the dossier on the AutoByteus platform agent runtime (DEC-002). It is a possible later Task.
- Public-demo limits on a private node.

### Preserved Behavior Boundary

- BEH-001..BEH-005 preserved columns.
- The notices "research aid, not medical advice", no HIPAA claim, the evaluation wording, and "licence shown as the paper states it".

### Prerequisites

None. Standalone configuration is a dependency already in progress (autobyteus-39 Round B), not a new prerequisite Task.

### Review Authority

- Every blocking `Design Impact` or implementation-correction finding must cite an approved requirement, acceptance criterion, or preserved-behavior ID that it protects.
- A finding that would introduce new product behavior, policy, threat model, migration obligation, compatibility promise, or operational contract is a `Requirement Gap`; it requires explicit user approval before becoming authoritative.
- An adjacent concern outside the approved boundary may be recorded as a non-blocking risk, recommendation, or follow-up. It is not a required design correction, unless it is a prerequisite.
- A downstream reviewer comment does not amend this requirements basis.

## Requirements

| Requirement ID | Requirement | Related Behavior IDs | Priority | Rationale | Feasibility Evidence | Source / Decision Reference |
| --- | --- | --- | --- | --- | --- | --- |
| REQ-001 | Proofline lives in its own repository (DEC-001). The repository keeps the hackathon commit history, and new work comes on top. It depends on the AutoByteus framework only through the published `@autobyteus/application-*` packages (0.1.1 or later). | BEH-006 | Must | Task direction (a), constraint | npm 0.1.1 published (autobyteus-45) | Task; DEC-001 |
| REQ-002 | A release of the repository publishes one package file, `proofline-<version>.tar.gz`, holding `applications/proofline/` and the devkit's package `README.md` at its root, nothing else (the docs allow a top-level README, l.129-130), with its SHA-256. It installs on a clean AutoByteus node (≥ the devkit's minimum) through **Settings → Applications → From a file**. The app then appears in Applications and opens its setup page. | BEH-006 | Must | Done-when | Install from a file exists (docs l.132-135) | DEC-007 |
| REQ-003 | The setup page asks for: the **Nebius Token Factory API key** (secret, required); the **model** (text, default `nvidia/nemotron-3-super-120b-a12b`); and an optional **NCBI API key** (secret). Until the key is set, a dossier run or a question is refused with a message that says where to enter it. Examples and the evaluation page still work. | BEH-006 | Must | Direction (b) | Configuration fields and `secret` kind (autobyteus-37) | DEC-005 |
| REQ-004 | No key value reaches the page, a model prompt, a log line, a saved run, the package file or the repository. | BEH-006 | Must | Task constraint | `resolveSecret`, worker redaction of exact values (docs l.396-424) | — |
| REQ-005 | A dossier run in the application behaves as today (BEH-001 preserved), with progress steps shown while it runs. | BEH-001 | Must | Direction (c), (e) | Today: 21 runs, median 21 s, median 100 % verified | — |
| REQ-006 | Chat and full-text reading behave as today (BEH-002, BEH-003). Both are always on in the application. | BEH-002, BEH-003 | Must | Direction (c) | — | DEC-005 |
| REQ-007 | The examples and the evaluation page are part of the application, with today's data and wording. The raw evaluation results stay in the repository, not in the package. | BEH-004, BEH-005 | Must | Direction (c) | — | DEC-006 |
| REQ-008 | The page works under AutoByteus page isolation: no browser storage, and every backend call goes through the SDK transport. | BEH-001..BEH-005 | Must | Direction (e) | Isolation contract (docs l.429-450) | — |
| REQ-009 | Per-visitor, per-day and concurrency demo limits are removed. The per-run budgets stay: at most 8 tool calls, a 45 s loop, a 90 s run budget with a hard stop at 110 s, and a 60 000-token cap. | BEH-001, BEH-006 | Must | A private node's owner pays with his own key; one run's cost stays bounded | — | DEC-005 |
| REQ-010 | The same project runs standalone with `autobyteus-app start` (and `dev`) as a developer tool; without a key it refuses with the setup message. Users use Proofline installed in AutoByteus (DEC-011). A keyed standalone run through `autobyteus-app config` is a follow-up (FU-007), not part of this ticket. | BEH-006 | Must | Direction (d) | Depends on autobyteus-39 item 2 (`autobyteus-app config`, in rework) | RSK-001 |
| REQ-011 | The repository's tests (the existing unit tests, ported) and the package checks (`pack`, `validate` with a released AutoByteus) pass in CI on every push. A tag `v<version>` builds, checks and releases the package file. | — | Must | Done-when | Devkit CI recipe (docs l.197-221) | DEC-007 |
| REQ-012 | The README says what Proofline is and how to install it (from the file now, from the list once listed), set it up, use it standalone, and where the key lives. It keeps the notices. The repository's DESIGN.md, TESTING.md and RELEASE.md describe the application, not the hackathon demo. | — | Must | Done-when | — | — |
| REQ-013 | After the first release, a listing entry `autobyteus/proofline` is proposed to `AutoByteus/autobyteus-applications`. | BEH-006 | Should | Direction (a) | The listing has had a first release (autobyteus-46) | DEC-001 (a public repository is needed for a download without sign-in) |
| REQ-015 | Hackathon FU-001: when the gene databases cannot be reached, the run says that the sources could not be reached. It does not use the "no data … check the spelling" text, which stays for a name the databases do not know. | BEH-001 | Must | Carried follow-up (Task comment) | Evidence API-10b-G1/G2 of the hackathon | Task comment |
| REQ-016 | Hackathon FU-003: an unreachable model service is reported as "The model service could not be reached.", not as `fetch failed`. | BEH-001, BEH-002 | Must | Carried follow-up | API-10-F5 | Task comment |
| REQ-017 | Hackathon FU-004: at 390×844 the "research aid, not medical advice" notice shows together with the form, without scrolling. | BEH-001 | Should | Carried follow-up | API-13 screenshot | Task comment |
| REQ-018 | Hackathon FU-012: full-text reading uses the NCBI key when it is set (REQ-003). It caches the PubMed→PMC link per PMID, and retries HTTP 429 with backoff. When only some papers could be read, it says "read N of M papers". | BEH-003 | Must | Carried follow-up: one venue read got 1 of 6 papers | Hackathon SD re-runs 6 of 6 ×3 without load | Task comment |
| REQ-019 | Hackathon FU-009: a gated live test suite (off by default) runs real dossiers on a few targets, including an alias and a junk word. It runs against a running Proofline instance configured with the key (the standalone configuration), through the application's own page and route, so the suite never reads or holds the key. | BEH-001 | Should | Carried follow-up | — | Task comment; DEC-003 |
| REQ-014 | The hackathon history is kept: no force-push and no history rewrite. What the hackathon entry points to stays reachable at its current place and tags: the slides PDF, `eval/results/*`, `live-pre-ui-polish`, `live-at-cutoff`. Nothing is pushed before Ryan decides where the application lives. | — | Must | Task constraint (relaxed 2026-12-03, judging over) | Clone with the push URL disabled | DEC-001 |

## Acceptance Criteria

| Acceptance-Criteria ID | Related Requirement IDs | Related Behavior / Scenario IDs | Preconditions / Trigger | Observable Expected Outcome | Important Alternate Or Failure Outcome | Verification Intent |
| --- | --- | --- | --- | --- | --- | --- |
| AC-001 | REQ-001, REQ-011 | SCN-006 | Fresh clone of the repository | `npm ci` installs only public packages (`@autobyteus/application-*` from npm, no `workspace:` and no file links); tests and `pack` pass; `validate` passes with a released AutoByteus | — | CI run log; `npm ls` |
| AC-002 | REQ-002, REQ-011 | SCN-006 | Tag `v<version>` | Release with `proofline-<version>.tar.gz` and its SHA-256; the file holds `applications/proofline/` and the root `README.md`, nothing else | A failing check releases nothing | Release page, `tar -tzf`, `sha256sum` |
| AC-003 | REQ-002, REQ-003 | SCN-001 | Clean node at or above the devkit's minimum | Install from the file: Proofline in the Applications list; its setup page shows the three fields; the key is stored; the setup page then shows it only as set | Before the key is set: a run is refused with a message naming the setup page | Screenshots; vault entry exists (name only) |
| AC-004 | REQ-005, REQ-008, REQ-009 | SCN-002 | Configured app | A real dossier (for example KRAS, pancreatic cancer): progress steps appear while it runs; six sections; at least one claim with a verified quote; metrics with cost | Unknown target → "no data" dossier; Token Factory error → a clear error, no hang | Screenshots; the received events saved by the validation (Proofline keeps no run log: D-09) |
| AC-005 | REQ-006 | SCN-003 | Finished dossier | A question gets an answer whose claims carry checked quotes; full text loads papers and their licence | A question the sources cannot answer → `notFound` | Screenshot; response record |
| AC-006 | REQ-007 | SCN-004 | Installed app, also without a key | Examples open; the evaluation page shows today's numbers and wording | — | Screenshot; text compare with `public/eval*` |
| AC-007 | REQ-004 | all | After AC-003..AC-005 | The key does not appear in: page traffic, the worker and app logs, saved runs, the package file, git history | — | Grep for the key value (in memory; never printed) over those places |
| AC-008 | REQ-010 | SCN-005 | Repository checkout, released AutoByteus | `autobyteus-app start` serves the app; without a key it refuses a run and a question with the setup message, as AC-003 (DEC-011: the keyed standalone run moved to FU-007) | — | Log and screenshot |
| AC-009 | REQ-012 | — | — | README and project documents as required; notices present | — | Review |
| AC-010 | REQ-013 | — | After the first release | Listing entry pull request opened, with its checks green | Maintainer signing is outside this ticket | PR link |
| AC-012 | REQ-015, REQ-016 | SCN-002 | Gene databases or model service unreachable (simulated) | The outage message, not the spelling message; "The model service could not be reached." | — | Unit tests with failing fetch |
| AC-013 | REQ-017 | SCN-002 | 390×844 viewport | The notice and the form are both visible above the fold | — | Screenshot |
| AC-014 | REQ-018 | SCN-003 | NCBI key set; and a 429 from NCBI (simulated) | Papers read with the key; the elink result is cached (a second read makes no elink call); a 429 is retried; a partial read shows "read N of M papers" | Without the key: works at 3 requests/s as today | Unit tests; one live read |
| AC-015 | REQ-019 | — | Gate off, and gate on without a configured instance | The suite is skipped with its reason. A run against a configured instance is FU-007 (DEC-011) | — | Suite log |
| AC-011 | REQ-014 | — | Throughout | Both hackathon tags point at their original commits; the slides PDF and `eval/results/*` are reachable at the same paths; no rewritten history (every original commit is still an ancestor) | — | `git ls-remote`, `git merge-base --is-ancestor`, path checks |

## Relevant Scenarios And Journeys

| Scenario ID | Kind | Actor | Goal | Trigger / Entry Surface | Starting Condition | Steps | Expected Outcome | Alternate / Error | Validity | Evidence | Related |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| SCN-001 | User | Node owner | Install and configure | Settings → Applications → From a file | Released file downloaded | install → warning → checks → listed → setup page → key | Ready to run | Run refused until key set | Supported Normal Scenario | Framework docs | REQ-002, REQ-003; AC-003 |
| SCN-002 | User | Node owner | Dossier | App page, Run | Key set | enter target → steps stream → dossier → metrics | Checked dossier | No data; model error | Supported Normal Scenario | Hackathon app | REQ-005; AC-004 |
| SCN-003 | User | Node owner | Follow-up question | Chat under a dossier | Dossier shown | full text loads → question → answer | Checked answer | notFound | Supported Normal Scenario | Hackathon app | REQ-006; AC-005 |
| SCN-004 | User | Anyone with the app | See examples and evaluation | Example list; evaluation link | Installed | open | Static content | — | Supported Normal Scenario | Hackathon app | REQ-007; AC-006 |
| SCN-005 | Operational | Developer | Run standalone | `autobyteus-app start` | Checkout, AutoByteus installation | set key → start → open URL → run | Same app | No key: refusal | Supported Normal Scenario | Direction (d) | REQ-010; AC-008 |
| SCN-006 | Operational | Publisher | Release | push, tag | — | CI → release asset | Installable file | Failing check: no release | Supported Normal Scenario | Done-when | REQ-001, REQ-002, REQ-011; AC-001, AC-002 |

## UI, Interaction, And Experience Requirements

- Applicable: `Yes`, preserving today's page (the hackathon's polished UI). No new screens except the refusal message when no key is set.
- Product design fields: `N/A — not applicable` (no Product design requested).

## Quality And Non-Functional Requirements

| Quality ID | Related Requirement / AC IDs | Area | Measurable Requirement Or Constraint | Conditions / Scope | Verification Intent |
| --- | --- | --- | --- | --- | --- |
| QR-001 | REQ-005 / AC-004 | Performance | A dossier on a node is within the same budget as today: at most 90 s, typically about 20 s | Same model | Run timing |
| QR-002 | REQ-004 / AC-007 | Security | No key value outside the vault and the moment of use | All paths | AC-007 |
| QR-003 | REQ-009 | Cost | One run stays under the token cap (60 000) | — | Metrics |

## Data Continuity And Acceptable Loss

- Persisted or external data affected: `No` existing data. New: saved runs in the application's own storage on each node.
- Data or state that must be preserved: none from the demo (its `runs/` stay with the demo).
- Acceptable loss: removing the application removes its runs and, as the framework does, its secrets.

## External Contracts And Dependencies

| Contract / Dependency | Required Behavior Or Constraint | Evidence / Authority | Uncertainty Or Risk |
| --- | --- | --- | --- |
| `@autobyteus/application-*` 0.1.1+ | Only framework dependency | npm | — |
| autobyteus-39 item 2 (standalone configuration) | Needed for REQ-010 / AC-008 | In rework | RSK-001 |
| Applications listing | Entry format and public download | autobyteus-46 | Needs a public repository (DEC-001) |
| Nebius Token Factory and the public databases | As today | Hackathon code | Provider outages (HTTP 529 seen 2026-12-02) |

## Supplemental Artifacts

None.

## Assumptions

| Assumption ID | Assumption | Why It Is Necessary | Validation Plan / Owner | Status |
| --- | --- | --- | --- | --- |
| ASM-001 | The application worker can make outbound HTTPS calls to Token Factory and the public databases | The pipeline runs in the backend | Architecture probe on a real node | Open |
| ASM-002 | A WebSocket route or notifications can carry progress through the isolated page path | REQ-005 progress | Architecture probe | Open |

## Decisions

| Decision ID | Question | Why It Matters | Options / Evidence | Reasoning And Recommendation | Decision Owner | Status |
| --- | --- | --- | --- | --- | --- | --- |
| DEC-001 | Where does the application live? | Releases, listing, history | (a) a new repository `AutoByteus/autobyteus-proofline`, public; (b) continue in `ryan-zheng-teki/proofline`, now possible because judging is over, without rewriting history; (c) another account or name | A new repository keeps the hackathon entry exactly as submitted, puts the app next to Lead Radar's `AutoByteus/autobyteus-lead-radar` under the AutoByteus organization, and keeps all history. Public, because the listing needs a download without sign-in. The local clone already carries the dated history and is ready to push. **Recommend (a), public, default branch `main`.** | Solution Designer (Ryan delegated: "You will decide") | Decided: (a). `AutoByteus/autobyteus-proofline` was created public on 2026-12-03 17:40 CET. `main` = hackathon `22e161b`, and both tags were pushed unchanged |
| DEC-002 | Does the dossier agent stay in the application's backend calling Token Factory (as today), or run on the AutoByteus platform agent runtime? | Behavior, speed, cost, what the evaluation claims mean, model choice, visibility of runs | (a) Keep the pipeline in the backend. Measured on 21 real runs: median 21 s, about $0.01, median 100 % quotes verified, and the evaluation numbers describe this pipeline. The model stays changeable (a setting: any Token Factory model). Runs are not platform runs. (b) Platform runtime, as Lead Radar did. The user picks Codex, Claude or a native provider, and runs show in AutoByteus. But: runs take minutes on Codex/Claude; Nemotron tool use on the native runtime is unproven (Lead Radar proved single calls on three other Nebius models); the backend cannot see Codex/Claude internal tool calls (Lead Radar FW-005), so database calls must be app tools; the evaluation claims no longer describe what users run; it is a rewrite of the planner and writer | **Recommend (a)**: it keeps what Proofline is known for, a fast and cheap dossier whose quotes are checked, and the honest evaluation. A model setting gives model choice inside Token Factory. (b) can be a later Task if Ryan wants runs visible in AutoByteus | Solution Designer (Ryan delegated) | Decided: (a) |
| DEC-003 | Which Token Factory key do the tests use? | Live acceptance runs (AC-004, AC-005, AC-008) | Ryan's account, about $100 balance; the old Lead Radar key is excluded | Ryan creates a separate key "proofline-autobyteus-tests" and enters it himself into Proofline's configuration: the setup page on the test node, and the standalone configuration once autobyteus-39 releases it. No agent reads, holds or types the key. (SR-003: the AutoByteus test vault cannot hold an application's configuration secret: it accepts provider and test-only IDs, and application secrets are `app-config.<uuid>` entries; secret_management.md l.129-136, 428-441.) A full test cycle needs about 20 dossiers and 20 questions, under $1. **Recommend this.** | Solution Designer (Ryan delegated) | Decided (revised SR-003). Remaining owner action: Ryan creates the key and enters it on the test node's setup page before API/E2E validation (asked when needed) |
| DEC-004 | Licence of the new repository | Released and listed package | The hackathon repository has none; the SDK is Apache-2.0 | **Recommend Apache-2.0**, like the SDK packages | Solution Designer (Ryan delegated) | Decided: Apache-2.0 |
| DEC-005 | Settings and limits on a node | Cost and simplicity | Keep the demo's flags and limits, or not | A private node's owner pays with his own key, so per-visitor and per-day limits only get in the way. Per-run budgets bound a single run. Chat and full text are core behavior, so they are always on. Settings: key (secret, required), model (text, default Nemotron), NCBI key (secret, optional) | Solution Designer | Decided |
| DEC-006 | Where the evaluation page and its data live | REQ-007 | In the package, or only in the repository | The page and its three JSON files (312 KB with the rest of `public/`) ship in the frontend. The raw results (`eval/results`, 1.8 MB) and the evaluation scripts stay in the repository, cited by the page as today | Solution Designer | Decided |
| DEC-007 | Versioning and release | REQ-002, REQ-011 | — | Semantic versions in `package.json` and the release tag (the manifest has no version field), starting at `0.2.0` (the hackathon state was `0.1.0`). Tag `v<version>` → GitHub Actions: tests, `pack`, `validate` against a released AutoByteus AppImage, package file and SHA-256 as release assets | Solution Designer | Decided |
| DEC-008 | Application id | Package path, listing id | — | `proofline`; listing id `autobyteus/proofline` | Solution Designer | Decided |
| DEC-010 | Evidence decision (API/E2E round 1): how are the real-model criteria proven when no agent may handle the key? | AC-004, AC-005, AC-007 (real-key half), AC-008, AC-014, AC-015 | (a) owner check after delivery; (b) owner check before push; (c) wait for standalone configuration; (d) accept the stand-in for this round. Facts checked on 2026-12-03: no AutoByteus release carries install-from-a-file (newest is `v1.5.15-beta.8`, cut before autobyteus-46 merged); devkit 0.1.1 has no `config` command | (d) for **this round only**: the loopback Token Factory stand-in on a node built from the workspace main, with real UniProt, Open Targets, PubMed and PMC, counts as round evidence. The criteria are recorded `Accepted Unverified Risk (DEC-010)`, not Passed. The owner check is **required before the Task closes**, because the Task's done-when asks for a real dossier with a verified quote and a chat answer. When Ryan's beta with autobyteus-46 exists, Ryan installs the released file on his node, enters the key himself, and runs KRAS / pancreatic cancer, one question and one full-text read; delivery records his result. AC-008 (keyed standalone) and AC-015 stay open on RSK-001 (autobyteus-39). If they are still unreleased at delivery, they become an explicit residual for the Project Task Manager, not a silent pass | Solution Designer (Ryan delegated: "You will decide"); Ryan informed | Decided |
| DEC-011 | Is a keyed standalone run part of done? | AC-008, AC-015; the Task's done-when "a standalone start with its configuration" | Keep it (needs a devkit release with `config`), or not | Users use applications installed in AutoByteus from the catalog, with its setup page. "Standalone" means built in its own repository with the published SDK, not used standalone. The standalone host is a developer tool. Its keyless start is proven; the keyed run and the live suite against a configured instance become FU-007. "Normally, users will just use the application itself … The user will not use the standalone application itself. I'm just saying build it as a standalone application. Doesn't mean that it will be used as a standalone application." Asked whether the keyed standalone run should leave the done-when: "Yeah" (Ryan, 2026-12-04) | Ryan | Decided |
| DEC-012 | Does the owner's real-model check (DEC-010) gate closing the Task? | AC-004, AC-005, AC-007 (real-key half), AC-014; the Task's done-when "a real dossier with ≥1 verified quote plus a chat answer" | Wait for a beta and Ryan's own check, or close on API/E2E's evidence | Ryan does not test himself and accepts API/E2E's evidence. That evidence: a node built from the workspace main, the released package installed from a file, real UniProt, Open Targets, PubMed and PMC, and a Token Factory-compatible stand-in for the model. The criteria stay recorded as `Accepted Unverified Risk` for the real model service. A real-model run on a released beta becomes FU-008. "if the task is already done, then let's do a follow up. And what's left is still there. I don't have to test. Okay. I trust the API E2E. I don't test myself." (Ryan, 2026-12-04) | Ryan | Decided |

## Traceability

| Requirement ID | Use-Case IDs | Behavior IDs | Acceptance-Criteria IDs | Scenario IDs | Supplemental / Product Design Evidence |
| --- | --- | --- | --- | --- | --- |
| REQ-001 | UC-006 | BEH-006 | AC-001 | SCN-006 | — |
| REQ-002 | UC-001, UC-006 | BEH-006 | AC-002, AC-003 | SCN-001, SCN-006 | — |
| REQ-003 | UC-001 | BEH-006 | AC-003 | SCN-001 | — |
| REQ-004 | all | BEH-006 | AC-007 | all | — |
| REQ-005 | UC-002 | BEH-001 | AC-004 | SCN-002 | — |
| REQ-006 | UC-003 | BEH-002, BEH-003 | AC-005 | SCN-003 | — |
| REQ-007 | UC-004 | BEH-004, BEH-005 | AC-006 | SCN-004 | — |
| REQ-008 | UC-002..UC-004 | BEH-001..BEH-005 | AC-004..AC-006 | SCN-002..SCN-004 | — |
| REQ-009 | UC-002 | BEH-001 | AC-004 | SCN-002 | — |
| REQ-010 | UC-005 | BEH-006 | AC-008 | SCN-005 | — |
| REQ-011 | UC-006 | — | AC-001, AC-002 | SCN-006 | — |
| REQ-012 | — | — | AC-009 | — | — |
| REQ-013 | UC-006 | BEH-006 | AC-010 | SCN-006 | — |
| REQ-014 | — | — | AC-011 | — | — |
| REQ-015, REQ-016 | UC-002, UC-003 | BEH-001, BEH-002 | AC-012 | SCN-002 | Hackathon FU-001, FU-003 |
| REQ-017 | UC-002 | BEH-001 | AC-013 | SCN-002 | Hackathon FU-004 |
| REQ-018 | UC-003 | BEH-003 | AC-014 | SCN-003 | Hackathon FU-012 |
| REQ-019 | UC-002 | BEH-001 | AC-015 | — | Hackathon FU-009 |

## Architecture Phase Input

- Approved scenario IDs: SCN-001..SCN-006 (after approval).
- Constraints to preserve: BEH-001..BEH-005; the notices; no framework change; no hackathon change.
- Decisions deferred to architecture design:
  - the progress channel (WebSocket route or notifications);
  - how the page sends sources to ask and full text (as today, or kept in the backend);
  - run storage;
  - the frontend build (vanilla JS through the devkit);
  - CI with the AppImage.
- Technical facts to verify: ASM-001, ASM-002; `resolveSecret` in a WebSocket handler; secret redaction in worker logs.
- Known risks:
  - RSK-001: standalone configuration;
  - RSK-003: no AutoByteus release has install-from-a-file yet;
  - provider outages.

## Readiness Check

### Content Ready For Approval

- Relevant current behavior is evidence-backed: `Yes`
- Desired and preserved behavior are explicit: `Yes`
- Scope and non-goals are clear: `Yes` (the non-goal on the platform runtime depends on DEC-002)
- Requirements and acceptance criteria are testable and traceable: `Yes`
- Applicable scenarios are covered with validity and evidence: `Yes`
- Product design and supplemental evidence is integrated consistently: `N/A`
- Applicable UI/UX approval and final visual-reference basis are recorded: `N/A`
- Material assumptions and decisions are visible, each decision with reasoning and recommendation: `Yes`
- Content ready for approval: `Yes`
- Remaining content blocker: none

### Approved Basis Ready For Design

- Approval recorded: `Yes` (SR-002; SR-003 refinements decided by the Solution Designer on Ryan's delegation)
- Exact requirements and supplement approval basis recorded: `Yes`
- Approved requirements package ready for architecture design: `Yes`
- Remaining blocker: none (RSK-001, RSK-003 are delivery dependencies)
