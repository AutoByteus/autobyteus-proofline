# Testing

How Proofline is tested: layers, commands, environments, rules. A ticket's results and evidence stay in `tickets/<ticket>/` while it is open and move to `tickets/done/<ticket>/` when it is delivered.

## Setup

- Node >= 22. Install with `npm ci --include=dev` (or `npm install --include=dev`): the devkit, which builds and checks the package, is a dev dependency, and `NODE_ENV=production` or npm's `omit=dev` would skip it. A read-only check such as `npm ls` in a shell that exports `NODE_ENV=production` also hides the dev packages: run it under `env -i PATH=<path> HOME=<dir> npm ls`.
- All commands run from the repository root. The evaluation harness (`eval/`) has its own `package.json` (Anthropic SDK) and is not needed for tests.
- The package check with an engine needs an AutoByteus installation: an extracted Linux AppImage (`./<file>.AppImage --appimage-extract`, then pass the `squashfs-root` folder) of release v1.5.15-beta.8 or later. CI downloads the linux-x64 one; on a machine, take the asset of the machine's CPU (`*linux-arm64*.AppImage` on arm64) and set `AUTOBYTEUS_INSTALLATION=<path>` or pass `--autobyteus <path>`.
- The pipeline test needs GNU `tar` (`--sort`, `--owner`) and `sha256sum`, which the release runner and Linux have; it skips with its reason elsewhere.

## Test Layers

| Layer | What it proves | Command | Cost |
| --- | --- | --- | --- |
| Unit | quote verification, grounding rule, input validation, PubMed and JATS parsing, the LRU, the NCBI queue (key, pacing, HTTP 429, link cache and its bound), the model client (key only in the header, `MODEL_UNREACHABLE`, retries, the caller's signal), errors, settings, the key scan | `npm test` (node:test, `test/*.test.js`) | none |
| Backend contract | the `/dossier` route against a fake session (first-frame rule, event order, error codes, page closing during a tool call, the hard stop, later frames), the commands against a fake context (`ask`, uncached paper ids, the question's deadline, `readFullText`, `status`), the manifest against the backend; the network and the configuration are fakes with fake keys | `npm test` | none |
| Page | the real page modules in a headless browser with a scripted application client: live run, chat, full-text status, error messages, setup hint, examples, evaluation view, the 390×844 layout. Skips with its reason when there is no Chromium or Chrome (`CHROME_BIN`) | `npm test` (`test/page.test.js`) | none |
| Pipeline | the release workflow's own steps, run for real on a small fake package: the tag-equals-version check, the package file (only the application and the README, owned by 0/0) with its checksum, the entry check, the `gh release create` call with both assets and `--prerelease` for a hyphenated version, the job order (`verify` first), and `ci.yml`'s step order and engine download. `gh` is a recording stand-in; nothing touches the network | `npm test` (`test/release-workflow.test.js`) | none |
| Package | the package builds and the AutoByteus engine accepts it | `npm run build`, then `npx autobyteus-app validate --package-root dist/importable-package --autobyteus <installation>` (CI does both) | none |
| Fresh start | the whole `ci.yml` job and the `release.yml` job steps, from a fresh clone, as the runner runs them | see Fresh-Start Build | one install and build |
| Standalone host | the README's standalone steps run literally in a fresh clone; the page loads, with no key it refuses a run and a question with the setup message, and the saved examples and the evaluation view work. The devkit (0.1.1) has no configuration command, so a keyed standalone run is not possible yet (RSK-001) | `AUTOBYTEUS_INSTALLATION=<path> npm start`, then drive the printed URL | none |
| Live | the real model and databases through the application's page, on an instance whose configuration holds the key. Gated: it skips with its reason unless `PROOFLINE_LIVE=1`, and with the gate on against an instance that holds no key it fails (it does not pass vacuously) | `PROOFLINE_LIVE=1 PROOFLINE_LIVE_URL=<page URL> npm run test:live` | about two dossiers and one chat answer |
| Node | the released file installed on a clean AutoByteus node: the Applications list, the setup page with the key in the vault, a dossier, a chat answer, the page inside the node's isolation | see Node Validation; an owner action for the real key | a dossier or two |

The evaluation (`node eval/pubmedqa.js`, about $5 and 30 minutes) is not part of testing a change; recompute its published numbers from `eval/results/raw-*.json` instead.

## Fresh-Start Build

The release runner starts with nothing: it clones the commit, installs the dependencies and runs the job's commands. A local build can pass only because something is already there.

**Build-input paths.** Run this proof when `git diff --name-only <base>...HEAD` lists any of: `package.json`, `package-lock.json`, `pnpm-workspace.yaml`, `autobyteus-app.config.mjs`, `application.json`, `.github/workflows/*`, `scripts/check-secrets.mjs`, anything under `src/` (the package contents; `src/page/` and `src/shared/` are imported by both the page and the backend), `test/`, or the engine release named by `AUTOBYTEUS_RELEASE` in `ci.yml`.

**How.**
1. `git clone --no-local <repository> <scratch>` and check out the commit; no `node_modules`, no `dist`.
2. Run under `env -i` with only `PATH`, a scratch `HOME` and a scratch npm cache, so nothing of the development shell (`NODE_ENV`, tokens, caches) is there.
3. Take each `run:` block of the job from the workflow file (a small PyYAML script prints them), and run it with `bash -e` in the job's order: for `ci.yml` `verify` that is `npm ci --include=dev`, `npm test`, `node scripts/check-secrets.mjs --tree`, `npm run build`, then the engine step. Emulate `actions/checkout` (the clone) and `actions/setup-node` (the Node on `PATH`). Put a recording `gh` on `PATH`; the engine step then copies the release asset of this machine's CPU instead of downloading it, so the runner's linux-x64 engine stays unverified on an arm64 machine.
4. For `release.yml`, run its `release` job's steps the same way in a fresh clone: the tag check with the real tag and with a wrong one, `npm run build`, the package step, `sha256sum -c`, the entry check with a stray file added (it must fail), and the publish step against the recording `gh` (assets, and `--prerelease` for a hyphenated version).
5. After the steps, check the result under `env -i`: `npm ls` shows only registry packages (no `workspace:` or `file:` link) and `git status` is clean apart from build output.

The ticket that introduced this keeps its scripts in `tickets/*/probes/` (`workflow-steps.py`, `api-01-ci-steps.sh`, `api-02-release-steps.sh`). A step that needs GitHub (the runner, `gh` against GitHub, the release page, the listing pull request) is `Not Tested` here and is proven on the first real tag.

## Choosing The Layer

- Input rules, verification, grounding, the NCBI queue, caches: unit tests.
- Anything in the route, the commands, the settings or the error mapping: the backend-contract tests.
- Anything in `src/page/` or `src/frontend/`: the page test, then the node. Headless Chromium alone does not prove Safari or Firefox, and a standalone host does not isolate the page, so isolation (no storage, no popups, no URL into the node) is checked in the source (`test/isolation.test.js`) and on the node.
- Anything in `agent.js`, `sources/*`, `model-client.js`: a live run on real and made-up targets; stubbed networks do not prove how PubMed or UniProt answer unknown tokens (PubMed turns `XYZZY1 cancer therapy` into a 1.3-million-hit query).
- Outages: fake `fetch` with a handler that fails or never answers (`test/helpers/fetch.js`), instead of blocking hosts at the network level.
- A workflow file (`.github/workflows/*`): the pipeline test, then the Fresh-Start Build proof. A pipeline test that only reads the YAML proves nothing about what the steps do: run the real `run:` blocks, and check a new one by mutation (break one thing in a scratch copy of the workflow; the test must fail).
- The setup page, the vault, install from a file, the isolation frame, a node restart: only a node proves them; the page test and the standalone host do not.
- The model service itself (what Token Factory answers, its prices, rate limits, its embeddings): only the real service proves it. A stand-in (below) proves that the application sends the right request (the key only in the header, the configured model) and handles the answers and failures it is given; it proves nothing about the real service.

## Environments, Credentials And Data

- **Tests use fake keys** (`test-key-not-real`) and assert that the value appears in no event, result, log line or URL sent to a public database. Never put a real key in a test or an evidence file. A key-scan control (see below) uses a freshly generated fake, never `test-key-not-real`, which is in the repository's tests.
- **Test vault:** the project's shared vault (`pnpm test-vault status`, in the AutoByteus workspace) holds provider keys under fixed IDs. A Nebius Token Factory key used as an application's configuration secret has no ID there (application secrets are written only through the application's configuration), so a live check cannot take its key from the vault (follow-up FU-003 of ticket autobyteus-50).
- **Live checks get their key from the application's own configuration.** The owner enters it on the setup page of the node under test (or, standalone, through the configuration command once it is released); the live test then drives that instance's page and never reads, holds or prints the key. No agent reads, holds or types the real Token Factory key.
- The key scan: `node scripts/check-secrets.mjs --tree` (key-shaped values in the repository; CI runs it) and `--keys <key files> --also <files or URLs>` (exact values in the repository, its git history and extra targets; `--also` takes files, so pass the files of an unpacked package). Both print file names only. Check that a scan can fail: plant a generated fake in a scratch clone (an untracked file, a commit that is then removed, an extra file, a file of the unpacked package) and expect `LEAK in:` with the name and without the value. `gitleaks git --redact --log-opts=origin/main..HEAD` is the independent second scan; its `generic-api-key` rule flags model names such as `Llama-3.3-70B-Instruct on Nebius Token Factory` and a JSON `"key": "claude-opus-5-5-medium"`: read each finding's line and accept only those.
- The standalone host for a local check: `AUTOBYTEUS_INSTALLATION=<path> npm start` (port 43124 by default) or `node node_modules/@autobyteus/application-devkit/dist/cli.js start --port <free port> --data-dir <folder outside the repository>`. Never use the production AutoByteus port (8000); stop what you started by its PID.
- No test data to seed. `src/frontend/examples/*.json` and `src/frontend/eval-*.json` are shipped fixtures (and the evaluation view's data).

## Node Validation

A node that installs an application from a file is AutoByteus with `autobyteus-46` (Settings → Applications → Install it yourself → From a file). When this guide was written no AutoByteus release carried it (v1.5.15-beta.8 predates it): look for a release that does (`gh release list --repo AutoByteus/autobyteus-workspace`) and use it; until then build the desktop app from a workspace main that contains it.

- **Building the node (until a release has it).** A fresh clone of the workspace main, then the desktop job reduced to what the unpacked app needs: `pnpm install --frozen-lockfile`; `node scripts/desktop-package/prepare-build-trust.mjs build-only <dir>` with `DESKTOP_TRUST_MODE=build-only` and an empty `DESKTOP_RELEASE_PUBLIC_KEY`; in `autobyteus-web` with `AUTOBYTEUS_BUILD_FLAVOR=personal NODE_ENV=production AUTOBYTEUS_ELECTRON_LINUX_TARGET_ARCH=<arch>`: `pnpm prepare-server`, `pnpm generate:electron`, `pnpm transpile-electron`, `pnpm exec tsc -p build/tsconfig.json`, `node build/dist/build.js --linux --<arch>`. The result is `autobyteus-web/electron-dist/linux-<arch>-unpacked/autobyteus`. On the arm64 host that validated this it took about four minutes with a warm package store (the build needed a `libz.so` link on `LD_LIBRARY_PATH`); it is memory-heavy: run it alone, under `nice`, with a watchdog that stops it when free memory stays low, and never beside another heavy run.
- **Starting it.** Only through the workspace's isolated launcher: `node autobyteus-web/scripts/isolated-app/cli.mjs start --app <unpacked>/autobyteus --data-root <fresh folder>` prints JSON with `instanceId`, `controlEndpoint` and `backendUrl`; `stop <instanceId>` stops it. Run it as a separate unprivileged user in its own virtual display (`Xvnc :<n>`), never on another agent's display, and never against the production node's data or port. Attach with `playwright-core` `connectOverCDP` to the control endpoint **before** the application's frame exists, or re-create the frame with the host's Reload after opening the panel (`application-immersive-trigger`): a sandboxed frame created before the attach cannot be seen.
- **The key.** The setup page's key field is `required`, so the host disables Enter application and Reload application until it is set; the in-page refusal (no key) is therefore reachable only by removing the key while the page is open. The key is stored by `PUT /rest/applications/<id>/configuration`; the vault is encrypted (`secret_entries`, id `app-config.<uuid>`), so the key's bytes appear in no file of the data root. Nobody but the owner types the real key; tests type the fake `test-key-not-real`.
- **Model-service stand-in.** When no real key may be used, run `tickets/*/probes/token-factory-stand-in.mjs`: a loopback service that answers `/v1/models`, chat completions (planner tool calls, a writer dossier whose quotes are taken from the sources it is sent, and one invented quote so that the verifier's `!` is exercised) and embeddings, records one line per request (`authorizationIsExpectedKey`, `keyInBody`, `keyInUrl`, the model id, counts; never the key) and takes control commands (`fail`, `hold`, `release`, `reset`). The application's base URL is a constant, so redirect at fetch level: set the node's server setting `NODE_OPTIONS=--import=file://<redirect-preload.mjs>` and `PROOFLINE_STAND_IN_URL=<stand-in url>` through GraphQL `updateServerSetting`; the application worker is spawned with the node's environment and loads the preload, which wraps `globalThis.fetch` to send only the Token Factory origin to the stand-in. The public sources (UniProt, Open Targets, PubMed, ClinicalTrials.gov, PMC) stay real. Claims it writes are labelled `[stand-in]` on the page, so a screenshot cannot be mistaken for a model's output. Criteria that need the real model stay `Accepted Unverified Risk` with the decision that accepted them, and a real-model check by the owner is still required.
- **The journey.** `tickets/*/probes/api-node-probe.mjs` drives the whole node journey (install from the file with its SHA-256, the setup page, the vault, a restart, the frame's isolation, a dossier, no data, model errors, the page closed mid-run, full text and a question, a non-default model, where the fake key is and is not) and writes screenshots, a result file and the stand-in's records. It waits for the state each action changes; read its waits before adding a check.
- **What a node run does not prove.** The real Token Factory service; the node of the user's own release; another operating system or CPU than the one that ran it.

## After A Merge And Whole Suites

- After the base branch is merged: `npm test`, `npm run build` and `validate` (cheap, offline); the node journey reruns only when the package, `application.json`, `src/backend/`, `src/page/` or `src/shared/` changed, or when `@autobyteus/application-*` or the engine release changed.
- Whole-suite runs: `npm test` on every change; the Fresh-Start Build proof when a build-input path changed; the node journey once per release candidate; the gated live suite once per release candidate against an instance whose owner has set the key.

## Rules

- Test a clean copy of the commit under test (`git archive <commit> | tar -x -C <dir>`, or a fresh `git clone --no-local`) when other people edit the working tree.
- A client script that waits on text which a previous action already put on the page measures nothing: wait for the state that the new action changes (the evaluation view fetches its data when it first opens; the page writes the model name and lists its examples when its status command and examples index return; the chat echoes a question before the refusal arrives; the worker embeds a paper once and reuses it).
- Stop what you started: standalone hosts, browsers, temporary profiles, nodes, stand-ins, displays. Stop a process by its PID, never by a name pattern that other processes share.
- A test of a time bound uses an injected short bound (`runSession(…, hardStopMs)`, `createAskCommand(deadlineMs)`), not the real 110 s or 75 s.
- One heavy run at a time on a shared machine: the node build, the node journey and a fresh install do not run beside each other.

## Evidence

Test output, screenshots and logs go to `tickets/<ticket>/evidence/`; file names start with the case ID, and each text file starts with a header (command, commit, environment, date). Never commit key values; run the key scan first.
