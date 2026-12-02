# Testing

How Proofline is tested: layers, commands, environments, rules. A ticket's results and evidence stay in `tickets/<ticket>/` while it is open and move to `tickets/done/<ticket>/` when it is delivered.

## Setup

- Node >= 22 (tested with v22.23.5, Linux arm64). The app has no npm dependencies; nothing to install or build. The eval harness (`eval/`) has its own `package.json` (Anthropic SDK) and is not needed for tests.
- All commands run from the repository root (`biomed-agent/`). There is no CI and no release pipeline, so there is no fresh-start build proof and no build-input path list.

## Test Layers

| Layer | What it proves | Command | Cost |
| --- | --- | --- | --- |
| Unit | quote verification, grounding rule, limits, input validation, PubMed parsing, unknown-target no-data path (network stubbed) | `npm test` (node:test, `test/*.test.js`) | none |
| HTTP surface | real `server.js` process: malformed URLs answer 4xx and the process survives, only `public/` is served, bad methods/bodies get 4xx, invalid input reserves no run slot, key never in the stream | `test/http-surface.test.js` (part of `npm test`; model endpoint points at a closed local port) | none |
| Live API | real Nemotron on Token Factory + UniProt, Open Targets, PubMed, ClinicalTrials.gov through `POST /api/run`; NDJSON order, six sections, verified share, metrics = run record | run a private instance, then a client (see below) | about $0.01 per dossier run, $0.0005 per no-data run |
| Browser | page journeys in a fresh Chromium profile (landing, examples, deep link, `/eval`, live run, error messages) at 1280x720, 1920x1080, 390x844 | CDP scripts (example: `tickets/done/target-dossier/evidence/api-e2e-tools/`) | the live run costs as above |
| Public URL | the Cloudflare quick tunnel to the demo host | read-only pages and one or two live runs; never crash probes | counts against the per-IP and daily caps |

The evaluation (`node eval/pubmedqa.js`, about $5 and 30 minutes) is not part of testing a change; recompute its published numbers from `eval/results/raw-*.json` instead (`tickets/done/target-dossier/evidence/API-18-eval-numbers-recompute.log` shows how).

## Choosing The Layer

- Input rules, limits, verification, grounding: unit tests.
- Anything in `server.js` or request handling: the HTTP-surface test, then one real request through the layer above.
- Anything in `src/agent.js`, `src/sources/*`, `src/nebius.js`: live API runs on real and made-up targets; unit tests with a stubbed network do not prove how PubMed or UniProt answer unknown tokens (PubMed turns `XYZZY1 cancer therapy` into a 1.3-million-hit query).
- Anything in `public/`: browser journeys; headless Chromium alone does not prove Safari or Firefox.
- Outages: wrap `fetch` with a preload (`--import fault.mjs`, see the evidence tools) instead of blocking hosts at the network level.

## Environments, Credentials And Data

- Start a private instance for anything destructive: `TD_ENV_FILE=<file with NEBIUS_API_KEY> PORT=<free port> node <absolute path>/server.js`. Limits are env knobs: `TD_RATE_PER_IP_HOUR` (default 3), `TD_GLOBAL_PER_DAY` (40), `TD_MAX_CONCURRENT` (4); a test that depends on a limit sets it explicitly, because the demo host runs with other values (`/api/health` shows the values in force). Use an absolute script path so that a `pkill -f "node server.js"` by the host's operator does not kill your instance.
- Distinct visitors on a private instance: send a different `CF-Connecting-IP` header per visitor. Behind the tunnel, Cloudflare sets the real client IP; the node socket then shows `::1`.
- Keys come from `TD_ENV_FILE` or the process environment. Never print them; `node scripts/check-secrets.mjs --keys <key files> --also <files or URLs>` scans the repo, git history and extra targets and prints file names only.
- The public demo server and its tunnel belong to the Solution Designer: do not stop or restart them, and do not send crash probes (malformed URLs) to it. Its limits are in memory and shared by every visitor; keep live runs through it to a minimum.
- No test data to seed. `public/examples/*.json` are shipped fixtures. `runs/` holds write-only run records (gitignored).

## Rules

- Test a clean copy of the commit under test (`git archive <commit> | tar -x -C <dir>`) when other people edit the working tree.
- A client script that waits on text which a previous action already put on the page measures nothing: wait for the state that the new action changes.
- Stop what you started: private instances, your own tunnel, temporary browser profiles.

## Evidence

Test output, screenshots and logs go to `tickets/<ticket>/evidence/`, file names start with the case ID (`API-04-...`), each text file starts with a header (command, commit, environment, date). Never commit key values; run the key scan first.
