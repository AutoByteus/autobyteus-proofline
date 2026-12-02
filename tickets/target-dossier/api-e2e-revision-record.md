# API/E2E Revision Record — target-dossier (Proofline)

The latest coverage investigation and execution coverage report remain authoritative. Only the baseline and the delta are recorded here.

## Revision Index

| Revision ID | Triggering Role / Report / Round | Related Upstream Revision IDs | Prior Result / Confidence | Current Result / Confidence |
| --- | --- | --- | --- | --- |
| API-REV-001 | `/implementation_engineer`, `implementation-handoff.md`, round 1 (direct route, tested commit `934b96c`, code identical at `85141a7`) | IR-001; fixes IR-002 (`1acbeb0`), IR-003 (`411a0e8`), IR-004 (`7eda2a2`); SR-001..005, DEC-1, DEC-2 | N/A | Pass / 94% (final build `7eda2a2`) |

## Revision Entries

### API-REV-001 — Baseline round: direct validation of Proofline, three fixes found and verified inside the round

- Triggering role, report path, and round: implementation engineer, `/home/autobyteus/workspace/accel-ai-innovate-berlin-hackathon/biomed-agent/tickets/target-dossier/implementation-handoff.md`, round 1; public URL from the Solution Designer at 12:22 CET.
- Triggering finding or case IDs: none (initial round). Findings made by this round: API-03 (process crash on malformed URLs), API-07 (confident dossiers for unknown symbols, then for junk words).
- Related architecture-design, architecture-review, implementation, code-review, or delivery revision IDs: SR-001..SR-005, DEC-1 (REQ-2 wording), DEC-2 (junk-word guard); IR-001..IR-004; no architecture review, no code review (direct route), no delivery revision yet.
- Why this baseline or coverage/execution revision was recorded: first validation of a greenfield app against REQ-1..10 / AC-1..10 on the real surfaces (real model, real public databases, real browser, real Cloudflare tunnel).
- Coverage decisions or durable test paths changed: added `test/http-surface.test.js` (starts the real server, no spend, no network); created `TESTING.md`; existing 8 unit tests `Still Valid`.
- Cases added, changed, removed, or rechecked: API-01..API-20 run, API-21 and API-22 `Not Tested` (eval re-run; other browsers and a second network). Three cases were failed and re-run to pass: API-03 (`85141a7` → `1acbeb0`), API-07 (`1acbeb0` → `411a0e8` → `7eda2a2`); API-09, API-10, API-13 each had an invalid first pass, recorded in the report's Round section.
- Commands, environment, fixture, or broader-validation delta: private instances from clean `git archive` copies of each commit; fetch fault-injection preload; own Cloudflare quick tunnel; Chromium via DevTools Protocol. Live spend by this round: well under $1 on my instances (about 90 runs: 53 dossiers and about 35 cheap no-data or aborted runs) plus 2 runs on the public server.

#### Prior Failure Resolution

None (no earlier API/E2E round). Failures raised and resolved inside this round:

| Prior Case / Failure Reference | Previous Classification | Current Resolution | Case IDs Now Proving It |
| --- | --- | --- | --- |
| API-03: `GET /%`, `//` etc. kill the server (`85141a7`) | `Local Fix` (implementation) | fixed in `1acbeb0`, verified on a clean archive and once through the public URL | API-03 (rerun), API-01 |
| API-07: XYZZY1 / QWERTYU9 produce dossiers from unrelated PubMed hits (`1acbeb0`) | `Local Fix` | fixed in `411a0e8` | API-07 (rerun 1) |
| API-07: `test`, `hello`, `asdf`, `cancer`, `12345` produce dossiers (`411a0e8`) | `Requirement Gap`-adjacent scope decision, then `Local Fix` | Solution Designer DEC-2 option (b); fixed in `7eda2a2` | API-07 (final) |

- Canonical artifacts and sections updated: `api-e2e-coverage-investigation.md` (new), `api-e2e-execution-coverage-report.md` (new), `api-e2e-test-progress.md`, `TESTING.md`, `test/http-surface.test.js`, evidence `API-*`.
- Prior result and confidence: N/A
- Current result and confidence: `Pass`, final confidence 94% (default target 95% not met; gap named in the report's scorecard).
- New or remaining failure IDs: none failing. Observations O-2..O-8 (non-blocking).
- Recommended owner: delivery engineer for docs sync and finalization; implementation engineer only if the Solution Designer wants O-2 / O-3 closed before the 15:00 cutoff.
- Remaining risks, blocked evidence, or untested scope: other-network (phone) check pending Ryan; Safari/Firefox untested; eval script not rerun; outage wording (O-3); public server's limits are in-memory and shared.
