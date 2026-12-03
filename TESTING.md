# Testing

How Proofline is tested: layers, commands, environments, rules. A ticket's results and evidence stay in `tickets/<ticket>/` while it is open and move to `tickets/done/<ticket>/` when it is delivered.

## Setup

- Node >= 22. Install with `npm ci --include=dev` (or `npm install --include=dev`): the devkit, which builds and checks the package, is a dev dependency, and `NODE_ENV=production` or npm's `omit=dev` would skip it.
- All commands run from the repository root. The evaluation harness (`eval/`) has its own `package.json` (Anthropic SDK) and is not needed for tests.
- The package check with an engine needs an AutoByteus installation: an extracted Linux AppImage (`./<file>.AppImage --appimage-extract`, then pass the `squashfs-root` folder) of release v1.5.15-beta.8 or later. CI downloads one; on a machine, set `AUTOBYTEUS_INSTALLATION=<path>` or pass `--autobyteus <path>`.

## Test Layers

| Layer | What it proves | Command | Cost |
| --- | --- | --- | --- |
| Unit | quote verification, grounding rule, input validation, PubMed and JATS parsing, the LRU, the NCBI queue (key, pacing, HTTP 429, link cache and its bound), the model client (key only in the header, `MODEL_UNREACHABLE`, retries, the caller's signal), errors, settings, the key scan | `npm test` (node:test, `test/*.test.js`) | none |
| Backend contract | the `/dossier` route against a fake session (first-frame rule, event order, error codes, page closing during a tool call, the hard stop, later frames), the commands against a fake context (`ask`, uncached paper ids, the question's deadline, `readFullText`, `status`), the manifest against the backend; the network and the configuration are fakes with fake keys | `npm test` | none |
| Page | the real page modules in a headless browser with a scripted application client: live run, chat, full-text status, error messages, setup hint, examples, evaluation view, the 390×844 layout. Skips with its reason when there is no Chromium or Chrome (`CHROME_BIN`) | `npm test` (`test/page.test.js`) | none |
| Package | the package builds and the AutoByteus engine accepts it | `npm run build`, then `npx autobyteus-app validate --package-root dist/importable-package --autobyteus <installation>` (CI does both) | none |
| Live | the real model and databases through the application's page, on an instance whose configuration holds the key | `PROOFLINE_LIVE=1 PROOFLINE_LIVE_URL=<page URL> npm run test:live` | about two dossiers and one chat answer |
| Node | the released file installed on a clean AutoByteus node: the Applications list, the setup page with the key in the vault, a dossier, a chat answer, the page inside the node's isolation | by hand or a script on that node; an owner action for the key | a dossier or two |

The evaluation (`node eval/pubmedqa.js`, about $5 and 30 minutes) is not part of testing a change; recompute its published numbers from `eval/results/raw-*.json` instead.

## Choosing The Layer

- Input rules, verification, grounding, the NCBI queue, caches: unit tests.
- Anything in the route, the commands, the settings or the error mapping: the backend-contract tests.
- Anything in `src/page/` or `src/frontend/`: the page test, then the node. Headless Chromium alone does not prove Safari or Firefox, and a standalone host does not isolate the page, so isolation (no storage, no popups, no URL into the node) is checked in the source (`test/isolation.test.js`) and on the node.
- Anything in `agent.js`, `sources/*`, `model-client.js`: a live run on real and made-up targets; stubbed networks do not prove how PubMed or UniProt answer unknown tokens (PubMed turns `XYZZY1 cancer therapy` into a 1.3-million-hit query).
- Outages: fake `fetch` with a handler that fails or never answers (`test/helpers/fetch.js`), instead of blocking hosts at the network level.

## Environments, Credentials And Data

- **Tests use fake keys** (`test-key-not-real`) and assert that the value appears in no event, result, log line or URL sent to a public database. Never put a real key in a test or an evidence file.
- **Test vault:** the project's shared vault (`pnpm test-vault status`, in the AutoByteus workspace) holds provider keys under fixed IDs. A Nebius Token Factory key used as an application's configuration secret has no ID there (application secrets are written only through the application's configuration), so a live check cannot take its key from the vault (follow-up FU-003 of ticket autobyteus-50).
- **Live checks get their key from the application's own configuration.** The owner enters it on the setup page of the node under test (or, standalone, through the configuration command once it is released); the live test then drives that instance's page and never reads, holds or prints the key.
- The key scan: `node scripts/check-secrets.mjs --tree` (key-shaped values in the repository; CI runs it) and `--keys <key files> --also <files or URLs>` (exact values in the repository, its git history and extra targets; for a machine that holds keys). Both print file names only.
- The standalone host for a local check: `AUTOBYTEUS_INSTALLATION=<path> node node_modules/@autobyteus/application-devkit/dist/cli.js start --port <free port> --data-dir <folder outside the repository>`. Never use the production AutoByteus port; stop what you started by its PID.
- No test data to seed. `src/frontend/examples/*.json` and `src/frontend/eval-*.json` are shipped fixtures (and the evaluation view's data).

## Rules

- Test a clean copy of the commit under test (`git archive <commit> | tar -x -C <dir>`) when other people edit the working tree.
- A client script that waits on text which a previous action already put on the page measures nothing: wait for the state that the new action changes.
- Stop what you started: standalone hosts, browsers, temporary profiles. Stop a process by its PID, never by a name pattern that other processes share.
- A test of a time bound uses an injected short bound (`runSession(…, hardStopMs)`, `createAskCommand(deadlineMs)`), not the real 110 s or 75 s.

## Evidence

Test output, screenshots and logs go to `tickets/<ticket>/evidence/`; file names start with the case ID, and each text file starts with a header (command, commit, environment, date). Never commit key values; run the key scan first.
