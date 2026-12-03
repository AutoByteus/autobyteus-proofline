# Implementation Revision Record — autobyteus-50

The current code and `implementation-handoff.md` remain authoritative. This record locates the baseline and each later implementation round.

## Revision Index

| Revision ID | Triggering Role / Report / Round | Finding IDs | Classification | Related Revision IDs | Result |
| --- | --- | --- | --- | --- | --- |
| IR-001 | Architecture reviewer, ARCH-REV-002 on SR-004 (Pass, 9.9/10), round 2: "implement the design" | N/A (AR-007 carried, Low) | `Initial Baseline` | `SR-004`, `ARCH-REV-001`, `ARCH-REV-002`; `CRR-*` `N/A`; `API-REV-*` `N/A`; `DR-*` `N/A` | Initial implementation complete at `5ccf526`; 92 tests pass; build and `validate` pass on beta.8; ready for source review |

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
