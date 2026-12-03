# Implementation Revision Record — autobyteus-50

The current code and `implementation-handoff.md` remain authoritative. This record locates the baseline and each later implementation round.

## Revision Index

| Revision ID | Triggering Role / Report / Round | Finding IDs | Classification | Related Revision IDs | Result |
| --- | --- | --- | --- | --- | --- |
| IR-001 | Architecture reviewer, ARCH-REV-002 on SR-004 (Pass, 9.9/10), round 2: "implement the design" | N/A (AR-007 carried, Low) | `Initial Baseline` | `SR-004`, `ARCH-REV-001`, `ARCH-REV-002`; `CRR-*` `N/A`; `API-REV-*` `N/A`; `DR-*` `N/A` | Initial implementation complete at `5ccf526`; 92 tests pass; build and `validate` pass on beta.8; ready for source review |
| IR-002 | Code reviewer, CRR-001 (Fail, 8.8 on category 8; average 9.5), round 1: "Local Fix" | CR-001 | `Local Fix` | `CRR-001`; `SR-*` `N/A`; `ARCH-REV-*` `N/A`; `API-REV-*` `N/A`; `DR-*` `N/A` | Fixed at `f881aed`; 96 tests pass; checks IMP-01..IMP-07 rerun; ready for the targeted delta review |
| IR-003 | Code reviewer, CRR-002 (Fail; CR-001 resolved, one new Low finding), targeted delta on IR-002 | CR-002 | `Local Fix` | `CRR-002`; `SR-*` `N/A`; `ARCH-REV-*` `N/A`; `API-REV-*` `N/A`; `DR-*` `N/A` | Fixed at `639cc72`; 96 tests pass; IMP-01..IMP-07 rerun; ready for the targeted delta review |

## Revision Entries

### IR-001 — Proofline as an AutoByteus application that also runs standalone (initial baseline)

- Triggering role, report path, and round: `/architecture_reviewer`, `/home/autobyteus/workspace/autobyteus-proofline/tickets/in-progress/autobyteus-application/design-review-report.md` (round 2, ARCH-REV-002 on SR-004).
- Triggering finding IDs: `N/A`. AR-007 (Low, Data Contract: the link cache bound) was carried into the implementation.
- Classification: `Initial Baseline`
- Prior authoritative result: `N/A`
- Current authoritative result: code commit `5ccf526ad1eac5497b90a58fa4644cbffdac221c` on `codex/autobyteus-application` (base `7b6ccdb`, which holds the design); the evidence and documents are in the commit above it.
- Related solution revision IDs: `SR-004` (and SR-001..SR-003)
- Related architecture-review revision IDs: `ARCH-REV-001` (Fail, 9.0, AR-001..AR-006), `ARCH-REV-002` (Pass, 9.9)
- Related code-review revision IDs: `N/A`
- Related API/E2E revision IDs: `N/A`
- Related delivery revision IDs: `N/A`
- Why this baseline or implementation revision is recorded: the first complete implementation of the design, so the reviewer can see what each approved item became in code. The six SR-004 fixes are kept exactly: the event sender, the hard stop, `onMessage` returning at once, the `paperIds` rename, the 75 s `ask` deadline, and commands that never throw.
- Approved behavior or requirement IDs affected: BEH-001..BEH-006; REQ-001..REQ-019; AC-001..AC-015 (the checks that need a key, a node with install-from-file, the standalone configuration command or GitHub are listed as not run in the handoff).
- Implementation delta:
  - **Moved with history** (`git mv`): `src/{agent,tools,verify,ask,input,cost}.js` and `src/sources/`, `src/fulltext/` to `src/backend/`; `src/nebius.js` to `src/backend/model-client.js`; `public/*` to `src/frontend/` and `src/page/`.
  - **Rewritten for explicit parameters**: the model client, the NCBI queue, the full-text reader and the providers, `agent.js` (`runAgent(input, {client, emit, signal})`), `ask.js` (`runAsk(input, {client, signal})`).
  - **New**: `settings.js`, `errors.js`, `event-sender.js`, `dossier-route.js`, `commands.js`, `index.js`, `lru.js`, `sources/ncbi.js`, `fulltext/request.js`; the page modules `main.js`, `live-run.js`, `chat.js`, `fulltext.js`, `run-view.js`, `dossier-view.js`, `progress.js`, `examples.js`, `eval-view.js`, `links.js`, `dom.js`, `state.js`; `application.json`, `autobyteus-app.config.mjs`, workflows, `LICENSE`, lockfile.
  - **FU-001 / FU-003**: `SOURCES_UNREACHABLE` when neither gene database answers; `MODEL_UNREACHABLE` for a model service that cannot be reached. **FU-004 (hackathon)**: the notice under the form. **FU-012**: NCBI key, link cache (LRU 3,000 = AR-007), 429 retry. **FU-009**: gated live suite.
  - **Removed**: `server.js`, `src/config.js`, `src/limits.js`, `src/handlers.js`, `probes/`, `public/eval.html`, `public/app.js`, `public/eval.js`, two HTTP-surface tests.
  - **Docs**: README, DESIGN, TESTING, RELEASE rewritten.
  - **SR-004 fixes in code**: `event-sender.js` (AR-001), `HARD_STOP_MS` in `agent.js` and `AbortSignal.any` in `dossier-route.js` (AR-002), `onMessage` returns at once and ignores later frames (AR-003), `paperIds` and `fullText: {requested, found}` (AR-005), `createAskCommand(75_000)` (AR-006), the package holds the root `README.md` next to `applications/proofline/` (AR-004; enforced by the entry check in `release.yml`, reproduced by hand in IMP-06; no unit test).
- Changed files or areas: see the handoff's "Key Files Or Areas". The change set is `git diff --stat 7b6ccdb 5ccf526` (112 files; 18 pure renames).
- Local validation and result: IMP-01..IMP-08 all `Pass` (handoff, "Checks Run"). Evidence: `/home/autobyteus/workspace/autobyteus-proofline/tickets/in-progress/autobyteus-application/evidence/`.
- Next recipient or routing: `/code_reviewer` (the rule for a complete Large / High implementation).
- Remaining limitations or risks: no real key, so no live dossier or chat answer through the page (DEC-003); install-from-file and the standalone configuration command are not available (RSK-003, RSK-001); the workflows have not run on GitHub; FU-004 (page text names Nemotron whatever model is set); `check-secrets.mjs` needs a git checkout; deviations listed in the handoff, including no separate `icon.svg` and the design spec's state table lacking the AR-007 bound (a note for the Solution Designer).

### IR-002 — Name the configured model in the run status and on the page (CR-001, Local Fix)

- Triggering role, report path, and round: `/code_reviewer`, `/home/autobyteus/workspace/autobyteus-proofline/tickets/in-progress/autobyteus-application/code-review-report.md` (CRR-001, round 1, on IR-001 at `5ccf526`).
- Triggering finding IDs: `CR-001` (Medium, category 8, Runtime Correctness And Behavioral Fidelity): the run status, the trust strip and the footer name Nemotron whatever model the owner configures.
- Classification: `Local Fix`
- Prior authoritative result: IR-001, code commit `5ccf526`.
- Current authoritative result: code commit `f881aed303f394716a1a7dcfdf4dcd1a6459120e` (on `6064da3`, the review commit); the documents and evidence of this round are in the commit above it.
- Related solution revision IDs: `N/A`
- Related architecture-review revision IDs: `N/A`
- Related code-review revision IDs: `CRR-001`
- Related API/E2E revision IDs: `N/A`
- Related delivery revision IDs: `N/A`
- Why this baseline or implementation revision is recorded: the model is a setting (DEC-002, REQ-003, C1), so the texts that state the running model must follow it. With another model set, the page said Nemotron planned and wrote while its own metrics line showed the other id. The reviewer moved FU-004 into this ticket; the fix is the four steps the review listed.
- Approved behavior or requirement IDs affected: BEH-001 (run status), REQ-003 (the `model` field), REQ-005 (run behaves as today: unchanged for the default model), REQ-007 (evaluation view: untouched). The design's data contract is unchanged (`start.model` and the `status` query's `model` already existed).
- Implementation delta:
  - `src/backend/settings.js`: `modelName(model)`: `Nemotron` for `DEFAULT_MODEL`, else the id after the last `/`. `src/backend/agent.js`: the writer status is `${modelName(client.model)} is writing the dossier from N sources, …`.
  - `src/page/model-name.js` (new): the same rule and the default id for the page. `src/page/progress.js`: the first line is `${modelName(e.model)} is planning the research…` from the `start` event (`The model …` if the event has no model).
  - `src/frontend/index.html`: `data-model-line` on the trust-strip item and the footer span, text unchanged. `src/page/main.js`: `showSetupHint` became `showStatus`; after the `status` query it hides the setup hint when the key is set and, for a non-default model, sets both lines to `<name> on Nebius Token Factory`.
  - Tests: `test/model-name.test.js` (new: defaults equal in manifest, backend and page; the two naming functions agree on five shapes), `test/dossier-route.test.js` (exact default status text; a CR-001 test with another model), `test/page.test.js` and `test/page/harness-entry.js` (the status query returns the model; scenario `othermodel` holds a run after its start event; a CR-001 subtest). `DESIGN.md`: "Naming the model".
  - Not changed, as the review said: README, the meta description, the evaluation view.
- Changed files or areas: `git show --stat f881aed` (11 files, 77 insertions, 8 deletions).
- Local validation and result: IMP-01 (96/96), IMP-02, IMP-03, IMP-04, IMP-05 (with `othermodel` and two new screenshots), IMP-06, IMP-07 (50/50) rerun on `f881aed` and `Pass`; IMP-08 stands from `5ccf526` (nothing it exercises changed). The new tests fail with the old behavior put back (checked by temporary revert, then restored).
- Next recipient or routing: `/code_reviewer` for the targeted delta review (the rule for an implementation-owned Local Fix on a Large / High package).
- Remaining limitations or risks: as in IR-001, except FU-004 is closed. The trust strip and footer switch from the default wording to the configured model when the `status` query answers (a short moment), and keep the default wording if the status cannot be read. A real node with a non-default model was not exercised (no key and no way to set the model in the standalone host before autobyteus-39); the scripted client and the backend tests cover it.

### IR-003 — One owner for the default model and its name (CR-002, Local Fix)

- Triggering role, report path, and round: `/code_reviewer`, `/home/autobyteus/workspace/autobyteus-proofline/tickets/in-progress/autobyteus-application/code-review-report.md` (CRR-002, targeted delta on IR-002 at `f881aed`).
- Triggering finding IDs: `CR-002` (Low, categories 2 and 5): `DEFAULT_MODEL` and `modelName` had two owners (`settings.js` and `src/page/model-name.js`), held equal only by a test, and `agent.js` imported `settings.js`, the configuration owner, against the one-way rule of DESIGN.md.
- Classification: `Local Fix`
- Prior authoritative result: IR-002, code commit `f881aed` (CR-001 resolved by CRR-002).
- Current authoritative result: code commit `639cc7251af0bdcfcabacdcee99c0c5b2ff881b8` (on `b79616b`, the review commit); the documents and evidence of this round are in the commit above it.
- Related solution revision IDs: `N/A`
- Related architecture-review revision IDs: `N/A`
- Related code-review revision IDs: `CRR-001`, `CRR-002`
- Related API/E2E revision IDs: `N/A`
- Related delivery revision IDs: `N/A`
- Why this baseline or implementation revision is recorded: one rule should have one owner. The two copies could drift (a test was the only guard), and the run pipeline reached into the configuration owner for a pure naming function.
- Approved behavior or requirement IDs affected: none changed. Behavior is the same as IR-002 (BEH-001 run status; REQ-003 model setting); only where the rule lives changed.
- Implementation delta:
  - **New** `src/shared/model-name.js`: `DEFAULT_MODEL` and `modelName`, pure, no imports (bundled into both sides by the devkit's esbuild; the built bundles each hold one copy and no import of it).
  - **Deleted**: `src/page/model-name.js`; the `DEFAULT_MODEL` and `modelName` definitions in `src/backend/settings.js` (it no longer exports them).
  - **Imports changed** to `../shared/model-name.js`: `src/backend/settings.js`, `src/backend/commands.js`, `src/backend/agent.js`, `src/page/main.js`, `src/page/progress.js`. After the change no domain module imports `settings.js`.
  - **Tests**: `test/model-name.test.js` narrowed to the naming cases once; the manifest-default check stays in `test/manifest.test.js` (import path changed, so it is not written twice); `test/settings.test.js` import path; `test/isolation.test.js` also scans `src/shared/*`.
  - **Docs**: `DESIGN.md` (one-owner list, one-way rule, "Naming the model"), `README.md` (layout).
- Changed files or areas: `git show --stat 639cc72` (13 files, 28 insertions, 36 deletions).
- Also found and recorded (not part of CR-002): the devkit's `dev` does not watch `src/page` or `src/shared` (FU-005). `README.md` corrected in commit `6dae555` (documentation only).
- Local validation and result: IMP-01 (96/96), IMP-02 (build; both bundles contain the module once; `validate` on beta.8 "Package is valid"), IMP-03, IMP-04 (the real page in a standalone host), IMP-05 (scripted client, `othermodel`), IMP-06, IMP-07 (58/58 and the import grep) rerun on `639cc72` and `Pass`; IMP-08 stands from `5ccf526`.
- Next recipient or routing: `/code_reviewer` for the targeted delta review.
- Remaining limitations or risks: as in IR-002. Unchanged: a real node with a non-default model was not exercised (no key, and the model cannot be set in the standalone host before autobyteus-39). `autobyteus-app dev` itself was not run; its watch list was checked with the devkit's own watcher: `src/page` and `src/shared` are not watched (FU-005, README states the workaround).
