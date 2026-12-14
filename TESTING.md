# Testing

How Proofline is tested: layers, commands, environments, rules. A ticket's results and evidence stay in `tickets/in-progress/<ticket>/` while it is open and move to `tickets/done/<ticket>/` when it is delivered.

## Setup

- Node >= 22. Install with `npm ci --include=dev` (or `npm install --include=dev`): the devkit, which builds and checks the package, is a dev dependency, and `NODE_ENV=production` or npm's `omit=dev` would skip it. A read-only check such as `npm ls` in a shell that exports `NODE_ENV=production` also hides the dev packages: run it under `env -i PATH=<path> HOME=<dir> npm ls`.
- All commands run from the repository root. The evaluation harness (`eval/`) has its own `package.json` (Anthropic SDK) and is not needed for tests.
- The package check with an engine needs an AutoByteus installation: an extracted Linux AppImage (`./<file>.AppImage --appimage-extract`, then pass the `squashfs-root` folder) of release v1.5.16-beta.9 or later supporting frontend contract 7 (the devkit 0.4.1 minimum). CI downloads the linux-x64 one; on a machine, take the asset of the machine's CPU (`*linux-arm64*.AppImage` on arm64) and set `AUTOBYTEUS_INSTALLATION=<path>` or pass `--autobyteus <path>`.
- The pipeline test (`test/package/release-workflow.test.js`) needs GNU `tar` (`--sort`, `--owner`) and `sha256sum`, which the release runner and Linux have. Its four step-running tests skip, with the reason printed, only when `tar --version` does not say GNU tar (macOS ships bsdtar) or `sha256sum` is not found. Where both are present they always run: a tar that rejects the options fails a test, and where the `CI` variable is set (GitHub Actions sets it) a missing tool fails a test instead of skipping. The tools are judged by their names, never by archiving a folder: an archive of a shared folder such as `/tmp` fails with `file changed as we read it` whenever another process writes there, so a skip decided that way happens by chance while `npm test` still exits 0. After a change to this test, read `# skipped` in the summary (it is `0` on Linux) and check it under churn: `tickets/done/autobyteus-application/probes/api-17-skip-churn.sh`.
- The page tests (`test/page/page.test.js`, `test/others/browser-helper.test.js`) need Chromium or Chrome (`CHROME_BIN`, or `chromium` / `google-chrome` on the `PATH`; the runner has Chrome). Without one they skip with the reason, and where the `CI` variable is set that is a failure. A browser that is there but does not start fails the test with an Error naming the browser, the DevTools port, its exit status and the last of its stderr; the helper (`test/helpers/browser.js`) starts the browser without D-Bus (`DBUS_SESSION_BUS_ADDRESS=disabled:`, which a headless run does not use and a slow runner waits on), waits up to 45 s per start (a real start has taken more than 30 s on a slow runner), retries once, kills what it started and removes its profile on every path. A start that the retry recovers is not silent: the run prints `# browser helper: started on attempt 2 of N after: <why the first start failed>`. One such line is always there: the helper's own test fails a stand-in's first start on purpose (its reason ends `stand-in browser: the first start fails`; it asks for 3 attempts, so the real browser it then starts keeps the 45 s a page test gets). Any other `# browser helper:` line is a real recovered start: count those in a CI log to see how often a runner's browser starts badly. Chromium puts a socket in `TMPDIR` and aborts with `Socket path too long` when `TMPDIR` is longer than about 60 characters (the Error shows it): keep a scratch `TMPDIR` short. It is never a hang: a `ci` run once stalled for 15 minutes because the browser did not answer and was never killed, so `ci.yml` also gives the job (20 minutes) and the `Tests` step (10) a `timeout-minutes`.

## Test Layers

| Layer | What it proves | Command | Cost |
| --- | --- | --- | --- |
| Unit | quote verification, grounding rule, input validation, PubMed and JATS parsing, the LRU, the NCBI queue (key, pacing, HTTP 429, link cache and its bound), the model client (key only in the header, `MODEL_UNREACHABLE`, retries, the caller's signal), errors, settings, the key scan | `npm test` (node:test, `test/<group>/*.test.js`) | none |
| Backend contract | the `/dossier` route against a fake session (first-frame rule, event order, error codes, page closing during a tool call, the hard stop, later frames), the commands against a fake context (`ask`, uncached paper ids, the question's deadline, `readFullText`, `status`), the manifest against the backend; the network and the configuration are fakes with fake keys | `npm test` | none |
| Page | the real page modules in a headless browser with a scripted application client: live run, chat, full-text status, error messages (a missing key names its action: run, question, full text; the setup note follows the status), setup hint, examples, source links served twice (as a standalone page, and with the node's `sandbox` CSP header: every source is a link with `target="_blank"` and `rel="noopener noreferrer"`, citations that lead to their claim), evaluation view, the 390×844 layout. Skips with its reason when there is no Chromium or Chrome (`CHROME_BIN`); fails, never hangs, when the browser does not start. The helper's own test (`test/others/browser-helper.test.js`) runs it against stand-in browsers that never open their port or exit at once | `npm test` (`test/page/page.test.js`, `test/others/browser-helper.test.js`) | none |
| Pipeline | the release workflow's own steps, run for real on a small fake package: the tag-equals-version check, the package file (only the application and the README, owned by 0/0) with its checksum, the entry check, the `gh release create` call with both assets and `--prerelease` for a hyphenated version, the job order (`verify` first), and `ci.yml`'s step order and engine download. `gh` is a recording stand-in; nothing touches the network. Skips only without GNU tar or `sha256sum` (Setup); never on CI | `npm test` (`test/package/release-workflow.test.js`) | none |
| Package | the package builds and the AutoByteus engine accepts it | `npm run build`, then `npx autobyteus-app validate --package-root dist/importable-package --autobyteus <installation>` (CI does both) | none |
| Fresh start | the whole `ci.yml` job and the `release.yml` job steps, from a fresh clone, as the runner runs them | see Fresh-Start Build | one install and build |
| Standalone host | the README's standalone steps run literally in a fresh clone; the page loads, with no key it refuses a run and a question, each with the setup message that names it, and the saved examples and the evaluation view work. A standalone app's key and settings are saved with `autobyteus-app config` (`config set-secret nebiusApiKey --data-dir <folder>` reads the key from stdin) in the data folder `start --data-dir` uses; this layer runs without a key | `AUTOBYTEUS_INSTALLATION=<path> npm start`, then drive the printed URL | none |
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

The ticket that introduced this keeps its scripts in `tickets/done/autobyteus-application/probes/` (`workflow-steps.py`, `api-01-ci-steps.sh`, `api-02-release-steps.sh`). A step that needs GitHub (the runner, `gh` against GitHub, the release page, the listing pull request) is `Not Tested` here and is proven on the first real tag.

## Choosing The Path

**Investigate the full impact. Run the tests that prove it.** This applies from the
first round, not just to reruns. A folder name or a count of changed files is not a
test plan.

1. Compare the ticket with its base. Include added, modified, renamed and deleted
   files, configuration, schemas, fixtures and build inputs. Identify the behavior
   that changed, what disappeared and what must still work.
2. Trace each affected path from its entry point through shared code to callers,
   consumers and stored or displayed results. Search tests across layers, including
   gated tests, for the old and new behavior, not just filenames or imports. Inspect
   what each candidate drives and asserts. A changed-file filter is a starting point
   only.
3. Record the decisions in the ticket's coverage investigation before running tests.
   For each affected behavior and acceptance criterion, name the test file or case,
   the boundary it proves and the reason to **keep**, **update**, **add**, **replace**
   or **remove** coverage. Remove a test only when its guarantee is obsolete or
   covered elsewhere. For a bug fix, show the test catches the original failure
   where feasible. Where no test exists, add a regression test or explain how
   the gap will be checked. Group unaffected areas by why they are out of scope.
4. Check the map for gaps: include relevant refusals, recovery, persisted state and
   unchanged callers. Run the smallest set that directly proves those guarantees.
   Add a higher layer where the lower layer stops short of the real boundary.
   Record the selected commands, results, reused evidence and remaining gaps. A test
   not run is not a pass. Revisit the map if a failure reveals a dependency you missed.

For example, a changed request field calls for checking its producers, validation,
consumers and affected clients, including a caller that omits an optional field.
It does not by itself require every unrelated server or browser journey.

### Using The Test Catalog

Every test belongs to one group of the [test catalog](TEST-CATALOG.md). A group is one
feature; its folders hold only its tests. `others` holds the checks that read the whole
repository; it runs on every ticket. The catalog is the map for steps 2 and 3 above:

- **Step 2, find the tests.** Read the ticket's requirements and design, then the catalog. Pick
  every group whose feature the change touches, and every group that the catalog's "Changes that
  reach other features" names for this kind of change. Then search all tests, gated files
  included, for every name the change removes or renames (an event type, an error code, a command or query id, a setting id, an exported function, a page element id) and every changed owner.
  Every test the search finds is a candidate, whatever its group.
- **Step 3, record the decisions.** The groups not picked are the unaffected areas, each with its
  one-line reason. For the picked groups' tests and the search's hits, decide keep, update, add,
  replace or remove as step 3 says; a new test goes into its group's folder. A group's folder
  lines are its test files; the layer folder at the start of each path gives its command
  ([Test Layers](#test-layers)).
- **Where the record goes.** The implementation engineer writes it in the implementation handoff's
  "Test Impact Plan" before changing code. The API/E2E engineer picks the groups again on its own
  and records them in its coverage investigation's "Independent Group Pick" before it reads the
  handoff's plan, then works from the union. The code reviewer compares the picked groups with the
  diff: a test the ticket changed outside them means the plan or the catalog was wrong; fix the
  plan, and correct the catalog in the same ticket.

**What this can miss.** The catalog and the search find the tests a change reaches through a
feature or a name. They do not find a failure caused by the environment, a failure already on the
base, or a link no name or feature shows (shared data, timing, configuration): step 4's gap check
and "Expand only for a stated reason" stay for those.

### Keeping The Catalog True

The implementation engineer and the API/E2E engineer are the librarians of every test they add,
change or move; the code reviewer checks their work.

- A new test goes into its group's folder, with a name that says what it proves. A test that
  proves another group's feature moves to that group's folder.
- A new feature gets a new group in the same ticket: a folder and a catalog entry (title, what it
  proves, when it is needed, where its code lives, its folders).
- A folder line covers a folder whose tests are all one group; lines never nest. A test file in a
  folder no line covers is refused by the catalog's check (`test/others/test-catalog.test.js`, which `npm test` and CI runs), so a
  librarian adds the test to a group's folder or adds a line.
- When a group's description no longer matches what its tests prove, correct it in the ticket
  that noticed.

### What Runs

- Every change: `npm test`, whole (about 20 s; every group's `test/<group>/` and `others`). Picking groups still
  decides which tests the ticket changes, adds or removes.
- By picked group:
  - the live suite: `PROOFLINE_LIVE=1 PROOFLINE_LIVE_URL=<page URL> node --test "test/live/<group>/**/*.test.js"` for a
    picked group with a `test/live/` folder, when the change needs a real model ([Choosing The Layer](#choosing-the-layer));
  - the node journey: when the picked groups include `page`, `package` or `model-and-settings` (what only a node
    proves: the setup page, the vault, install from a file, the isolation frame, a restart);
  - the link journey: when `page` is picked and the change reaches how a source or citation link opens.

  The two journeys are not catalog tests: they live with their tickets ([Node Validation](#node-validation)).
- Whole: the node journey and the live suite once per release candidate, and for a stated reason ("After A Merge And
  Whole Suites").

## Choosing The Layer

- Input rules, verification, grounding, the NCBI queue, caches: unit tests.
- Anything in the route, the commands, the settings or the error mapping: the backend-contract tests.
- Anything in `src/page/` or `src/frontend/`: the page test, then the node. Headless Chromium alone does not prove Safari or Firefox, and a standalone host does not isolate the page, so isolation (no storage, no popups, no URL into the node) is checked in the source (`test/page/isolation.test.js`) and on the node.
- Anything in `agent.js`, `sources/*`, `model-client.js`: a live run on real and made-up targets; stubbed networks do not prove how PubMed or UniProt answer unknown tokens (PubMed turns `XYZZY1 cancer therapy` into a 1.3-million-hit query).
- Outages: fake `fetch` with a handler that fails or never answers (`test/helpers/fetch.js`), instead of blocking hosts at the network level.
- A workflow file (`.github/workflows/*`): the pipeline test, then the Fresh-Start Build proof. A pipeline test that only reads the YAML proves nothing about what the steps do: run the real `run:` blocks, and check a new one by mutation (break one thing in a scratch copy of the workflow; the test must fail).
- The setup page, the vault, install from a file, the isolation frame, a node restart: only a node proves them; the page test and the standalone host do not.
- The model service itself (what Token Factory answers, its prices, rate limits, its embeddings): only the real service proves it. A stand-in (below) proves that the application sends the right request (the key only in the header, the configured model) and handles the answers and failures it is given; it proves nothing about the real service.

## Environments, Credentials And Data

- **Tests use fake keys** (`test-key-not-real`) and assert that the value appears in no event, result, log line or URL sent to a public database. Never put a real key in a test or an evidence file. A key-scan control (see below) uses a freshly generated fake, never `test-key-not-real`, which is in the repository's tests.
- **Test vault:** the project's shared vault (`pnpm test-vault status`, in the AutoByteus workspace) holds provider keys under fixed IDs. A Nebius Token Factory key used as an application's configuration secret has no ID there (application secrets are written only through the application's configuration), so a live check cannot take its key from the vault (follow-up FU-003 of ticket autobyteus-50).
- **Live checks get their key from the application's own configuration.** The owner enters it on the setup page of the node under test (or, standalone, with `autobyteus-app config set-secret nebiusApiKey` on the data folder `start` uses); the live test then drives that instance's page and never reads, holds or prints the key. No agent reads, holds or types the real Token Factory key.
- The key scan: `node scripts/check-secrets.mjs --tree` (key-shaped values in the repository; CI runs it) and `--keys <key files> --also <files or URLs>` (exact values in the repository, its git history and extra targets; `--also` takes files, so pass the files of an unpacked package). Both print file names only. Check that a scan can fail: plant a generated fake in a scratch clone (an untracked file, a commit that is then removed, an extra file, a file of the unpacked package) and expect `LEAK in:` with the name and without the value. `gitleaks git --redact --log-opts=origin/main..HEAD` is the independent second scan; its `generic-api-key` rule flags model names such as `Llama-3.3-70B-Instruct on Nebius Token Factory` and a JSON `"key": "claude-opus-5-5-medium"`: read each finding's line and accept only those.
- The standalone host for a local check: `AUTOBYTEUS_INSTALLATION=<path> npm start` (port 43124 by default) or `node node_modules/@autobyteus/application-devkit/dist/cli.js start --port <free port> --data-dir <folder outside the repository>`. Never use the production AutoByteus port (8000); stop what you started by its PID.
- No test data to seed. `src/frontend/examples/*.json` and `src/frontend/eval-*.json` are shipped fixtures (and the evaluation view's data).

## Node Validation

Use AutoByteus 1.5.16-beta.9 or later with frontend contract 7; it installs from a file under Applications → Install from file or folder → From a file.

- **Building the node from the workspace main (only for a host change that no release carries yet).** A fresh clone of the workspace main, then the desktop job reduced to what the unpacked app needs: `pnpm install --frozen-lockfile`; `node scripts/desktop-package/prepare-build-trust.mjs build-only <dir>` with `DESKTOP_TRUST_MODE=build-only` and an empty `DESKTOP_RELEASE_PUBLIC_KEY`; in `autobyteus-web` with `AUTOBYTEUS_BUILD_FLAVOR=personal NODE_ENV=production AUTOBYTEUS_ELECTRON_LINUX_TARGET_ARCH=<arch>`: `pnpm prepare-server`, `pnpm generate:electron`, `pnpm transpile-electron`, `pnpm exec tsc -p build/tsconfig.json`, `node build/dist/build.js --linux --<arch>`. The result is `autobyteus-web/electron-dist/linux-<arch>-unpacked/autobyteus`. On the arm64 host that validated this it took about four minutes with a warm package store (the build needed a `libz.so` link on `LD_LIBRARY_PATH`); it is memory-heavy: run it alone, under `nice`, with a watchdog that stops it when free memory stays low, and never beside another heavy run.
- **Starting it.** Only through the workspace's isolated launcher: `node autobyteus-web/scripts/isolated-app/cli.mjs start --app <unpacked>/autobyteus --data-root <fresh folder>` prints JSON with `instanceId`, `controlEndpoint` and `backendUrl`; `stop <instanceId>` stops it. Run it as a separate unprivileged user in its own virtual display (`Xvnc :<n>`), never on another agent's display, and never against the production node's data or port. Attach with `playwright-core` `connectOverCDP` to the control endpoint **before** the application's frame exists, or re-create the frame with the host's Reload after opening the panel (`application-immersive-trigger`): a sandboxed frame created before the attach cannot be seen.
- **The key.** The setup page's key field is `required`, so the host disables Enter application and Reload application until it is set; the in-page refusal (no key) is therefore reachable only by removing the key while the page is open. The key is stored by `PUT /rest/applications/<id>/configuration`; the vault is encrypted (`secret_entries`, id `app-config.<uuid>`), so the key's bytes appear in no file of the data root. Nobody but the owner types the real key; tests type the fake `test-key-not-real`. To make the key unreadable on a scratch node, flip a byte of the entry's `authentication_tag` in the scratch data root's `secret_entries` (`server-data/db/production.db`) and restore it afterwards; the node's vault then marks itself corrupt until the node starts again (beta.10), so every later run is refused with `KEY_UNAVAILABLE` and recovery is checked after a restart, not after the restore.
- **Model-service stand-in.** When no real key may be used, run `tickets/done/autobyteus-application/probes/token-factory-stand-in.mjs`: a loopback service that answers `/v1/models`, chat completions (planner tool calls, a writer dossier whose quotes are taken from the sources it is sent, and one invented quote so that the verifier's `!` is exercised) and embeddings, records one line per request (`authorizationIsExpectedKey`, `keyInBody`, `keyInUrl`, the model id, counts; never the key) and takes control commands (`fail`, `hold`, `release`, `reset`). The application's base URL is a constant, so redirect at fetch level: set the node's server setting `NODE_OPTIONS=--import=file://<redirect-preload.mjs>` and `PROOFLINE_STAND_IN_URL=<stand-in url>` through GraphQL `updateServerSetting`; the application worker is spawned with the node's environment and loads the preload, which wraps `globalThis.fetch` to send only the Token Factory origin to the stand-in. The public sources (UniProt, Open Targets, PubMed, ClinicalTrials.gov, PMC) stay real. Claims it writes are labelled `[stand-in]` on the page, so a screenshot cannot be mistaken for a model's output. Criteria that need the real model stay `Accepted Unverified Risk` with the decision that accepted them; whether the owner also runs a real-model check is the owner's decision, recorded with it.
- **The journey.** `tickets/done/autobyteus-application/probes/api-node-probe.mjs` drives the whole node journey (install from the file with its SHA-256, the setup page, the vault, a restart, the frame's isolation, a dossier, no data, model errors, the page closed mid-run, full text and a question, a non-default model, where the fake key is and is not) and writes screenshots, a result file and the stand-in's records. It waits for the state each action changes; read its waits before adding a check. A newer copy with the checks for citations and key refusals is `tickets/done/proofline-followups/probes/api-59-node-probe.mjs`; its source-link, node-notice and clipboard checks describe 0.2.1 and do not apply from 0.2.2. Click with real mouse events.
- **The link journey (0.2.2 and later).** The two probes of `tickets/done/sdk-links/probes/` prove what a click on a source link does: `api-77-links-web.ts` on a scratch node with the web frontend and headless Chromium (the box, Cancel, Open in one tab with `noopener,noreferrer`, "Don't ask again", a citation that shows no box, the frame's sandbox, the page's CSP), and `api-77-desktop.ts` on a scratch desktop instance started only through the isolated launcher, as another UID in its own display, with a recording `xdg-open` first on its PATH (the system opener is never reached; the recorder holds one line per Open, and the main log names the application, never the address). The desktop probe also installs the published files first and the built ones over them (the Replace confirmation) and checks settings, key state and searches. Both are run with `vite-node` from a clone of Lead Radar that has its dependencies (they reuse its test support), with the paths named at the top of each file. Click the element with Playwright's own click (it scrolls and waits for the page to be stable; a click at a position read earlier misses when the page re-renders), and take the page's text only after its own refresh is over. A saved example has no open-access papers: a full-text paper link needs a live dossier (KRAS / pancreatic cancer), whose papers `api-77-pmc-preload.mjs` redirects to a loopback stand-in when Europe PMC and NCBI answer too slowly. The probes need the scratch frontend (`autobyteus-web` at the tag of the engine) and cost about eight minutes each.
- **An update through the catalog.** The node offers Update only for an application installed from the list (package `application-listing:<id>`), and the signed listing offers the newest version only, so the old version cannot be installed from it any more. `tickets/done/proofline-followups/probes/del-59-update-probe.mjs` therefore runs two steps on one node and one data folder: (1) point the node at a test listing that offers the released old file under a throwaway Ed25519 key (set `AUTOBYTEUS_APPLICATIONS_LISTING_URL` and `_PUBLIC_KEY` through the node's server settings, restart the node; a loopback HTTPS publisher plus `NODE_EXTRA_CA_CERTS` serves it), install the old version from the list, set the fake key and a non-default model, run one dossier through the stand-in; (2) delete the two override settings, restart the node: it now reads the real signed listing with its built-in key and downloads the real release, and the probe clicks Update and checks the version, the application's identity (same application id and package), the key still `Set` (same vault entry), the model, and a dossier on the new page. Write the public key into the data folder's `.env` as one double-quoted line with `\n` escapes: the settings writer stores a multi-line value on one line and the node then reads only the PEM's header, so the test listing shows as "could not be verified". The card says "<version> available" and its button "Update to <version>". The desktop form of the same two steps, for Proofline and Lead Radar together, with the link journey repeated on the released packages, is `tickets/done/sdk-links/probes/del-77-update-probe.ts` (run as the link-journey probes are; about three minutes). Run it after the listing is released (the maintainers' "Release the listing"), once per release that changes what an installed copy keeps (configuration, secrets, the manifest); about five minutes.
- **What a node run does not prove.** The real Token Factory service; the node of the user's own release; another operating system or CPU than the one that ran it.

## After A Merge And Whole Suites

- After the base branch is merged: `npm test`, `npm run build` and `validate` (cheap, offline); the node journey reruns only when the incoming change reaches a picked group that selects it ([What Runs](#what-runs)), or when `@autobyteus/application-*` or the engine release changed.
- Whole-suite runs: `npm test` on every change; the Fresh-Start Build proof when a build-input path changed; the node journey once per release candidate; the gated live suite once per release candidate against an instance whose owner has set the key.

**Expand only for a stated reason.** Run a whole suite when the impact spans that
suite, when investigation cannot reliably bound it (for example a shared test
bootstrap), or when a required gate explicitly calls for it. Record why a narrower
selection is insufficient and which layer needs the wider run. A change to one
layer does not automatically require every suite in another.

## Rules

- Test a clean copy of the commit under test (`git archive <commit> | tar -x -C <dir>`, or a fresh `git clone --no-local`) when other people edit the working tree.
- A client script that waits on text which a previous action already put on the page measures nothing: wait for the state that the new action changes (the evaluation view fetches its data when it first opens; the page writes the model name and lists its examples when its status command and examples index return; the chat echoes a question before the refusal arrives; the worker embeds a paper once and reuses it).
- Stop what you started: standalone hosts, browsers, temporary profiles, nodes, stand-ins, displays. Stop a process by its PID, never by a name pattern that other processes share.
- A helper that starts a process kills it on every path (a failed start, a failed test, the end of the test process) and waits until it is gone; a child that hangs ends the run as a failure with its reason, within a bound: start it with its stderr captured, bound every wait, and give the CI job and its test step a `timeout-minutes`. Test it with a stand-in that fails the way the real one can (never starts, exits at once): assert the Error's text, the time it took and that the child's pid is dead (`test/others/browser-helper.test.js`, `tickets/done/autobyteus-application/probes/api-18-browser-hang.sh`).
- A test of a time bound uses an injected short bound (`runSession(…, hardStopMs)`, `createAskCommand(deadlineMs)`), not the real 110 s or 75 s.
- A test decides to skip from what the environment is (a tool's name and version, a missing browser), never from running something that can fail by chance (an archive of a shared folder, a network call): a skip that depends on chance hides a failing check behind a green run. Read `# skipped` in the summary after changing a test that can skip, and make the CI run fail on a skip where the tool is known to be there.
- A remedy for a slow runner (a longer bound, a retry, a switch that avoids a wait) is checked under load, not only on a quiet machine: pin the run with `taskset -c <two CPUs>`, put several busy loops on the same CPUs and a process writing and deleting files in the run's `TMPDIR`, and compare the failure rate with the base commit's under the same load; a test that fails equally on the base is a pre-existing flake, recorded as a follow-up.
- One heavy run at a time on a shared machine: the node build, the node journey and a fresh install do not run beside each other.

## Evidence

Test output, screenshots and logs go to `tickets/in-progress/<ticket>/evidence/`; file names start with the case ID, and each text file starts with a header (command, commit, environment, date). Never commit key values; run the key scan first.
