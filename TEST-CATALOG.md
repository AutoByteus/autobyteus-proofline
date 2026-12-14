# Test Catalog

Every test of this repository belongs to one group below. A group is one product feature; its folders hold only its
tests. `others` holds the checks that read the whole code base and runs on every ticket. TESTING.md ("Choosing The
Path", "Using The Test Catalog") says how a ticket uses this catalog and where each role records its plan.

## How to use

- **Pick groups.** Read the ticket's requirements and design, then this catalog. Pick every group whose feature the
  change touches, and every group that "Changes that reach other features" names for this kind of change. Then search
  all tests for every name the change removes or renames and every changed owner; a test the search finds is a
  candidate whatever its group.
- **Their tests.** A group's folder lines are its test files. The layer folder at the start of each path gives the
  command that runs it (TESTING.md "Test Layers"): `test/<group>/` runs in `npm test`, `test/live/<group>/` in the
  gated live suite (`npm run test:live`).
- **Keep it true.** The catalog's check (`test/others/test-catalog.test.js`, run by `npm test` and CI) refuses a test
  file that no folder line covers, and every malformed line or group. A new test goes into its group's folder, with a
  name that says what it proves; a new feature gets a new group in the same ticket.

**A test file** is any file named `*.test.*` or `*.spec.*` (`js`, `jsx`, `ts`, `tsx`, `mjs`, `mts`), outside
`tickets/`, `node_modules/`, dot-folders and `dist/`, `eval/data/`.

**The format** of each group, under `## Groups`:

```markdown
### `<id>`: <title>
- Proves: <what its tests prove>
- Needed when: <which changes need it>
- Code: <where the feature's code lives>
- Folders:
  - `<repository-relative folder>/`
```

- A group id holds only `a-z`, `0-9` and `-`, and is unique. Every group has at least one folder line.
- A folder line names an existing folder, ending in `/`, and covers every test file under it, sub-folders included. All
  of those tests belong to its group, and it covers at least one.
- **Lines never nest.** A folder whose sub-folders hold tests of different groups gets no line and keeps no test file of
  its own: its tests sit in one sub-folder per group (`<folder>/<group>/`). A test added straight into such a folder
  is refused by the check; move it into its group's sub-folder, or into a folder with a line.

## Changes that reach other features

Most changes need only their own feature's groups. These kinds of change also reach the
groups listed, because tests there build, assert or read the changed thing:

1. **The error mapping or a message** (`src/backend/errors.js`): `model-and-settings`, `dossier`,
   `ask-and-full-text`, `page`.
2. **The model client or the configuration reader** (`model-client.js`, `settings.js`): `model-and-settings`,
   `dossier`, `ask-and-full-text`.
3. **The `/dossier` events or a command's result shape**: `dossier` or `ask-and-full-text`, and `page` (its
   harness plays them).
4. **The NCBI queue, a source module or the caches** (`src/backend/sources/`, `lru.js`): `sources`, `dossier`,
   `ask-and-full-text`.
5. **`src/shared/`** (bundled into the backend and the page): `model-and-settings`, `package`, `page`.
6. **A test helper** (`test/helpers/fetch.js`, `test/helpers/browser.js`): every group whose tests import it;
   `browser.js` reaches `page`, `others` and the live suite.
7. **The manifest, `package.json` or a workflow**: `package`, and the Fresh-Start Build proof (TESTING.md).
8. **A behavior removed or replaced** (a limit, a refusal, an error code, a default, the shape of an event or a
   result): every group with a test that asserts the old behavior.

## Groups

### `dossier`: A dossier run
- Proves: The `/dossier` route against a fake session (the first-frame rule, the event order, the error contract, the page closing, the hard stop, later frames, the key in no event), the run's one event channel, the pipeline ending in "no data" for an unknown target and in an outage when the gene databases cannot be reached, quote verification, the grounding rule and the input rules; live: a dossier and a chat answer through the page of a configured instance.
- Needed when: Changes to the route, the event sender, the agent's planner, fallback or writer, the tools, verification, grounding or the input rules.
- Code: `src/backend/dossier-route.js`; `src/backend/event-sender.js`; `src/backend/agent.js`; `src/backend/tools.js`; `src/backend/verify.js`; `src/backend/input.js`
- Folders:
  - `test/dossier/`
  - `test/live/dossier/`

### `sources`: Public databases
- Proves: PubMed parsing, the NCBI queue (key, pacing, HTTP 429, the link cache and its bound) and the LRU the caches use.
- Needed when: Changes to `src/backend/sources/`, `src/backend/lru.js` or `src/backend/fulltext/providers/ncbi-pmc.js`.
- Code: `src/backend/sources/`; `src/backend/lru.js`; `src/backend/fulltext/providers/ncbi-pmc.js`
- Folders:
  - `test/sources/`

### `ask-and-full-text`: Asking a question and reading full text
- Proves: A question's validation and its grounded, not-found and verified answers; the commands `ask`, `readFullText` and `status` against a fake context (results, failure codes, paper ids into the full-text cache, the question's deadline, the key in no result); JATS parsing, passages and their selection, the provider order, cap and cache, quotes verified against passage text; and the page's full-text summary taking every number from one list.
- Needed when: Changes to asking a question, the commands, full-text reading or its providers, or the page's full-text summary.
- Code: `src/backend/ask.js`; `src/backend/commands.js`; `src/backend/fulltext/`; `src/page/fulltext-summary.js`
- Folders:
  - `test/ask-and-full-text/`

### `model-and-settings`: Settings, the model and errors
- Proves: Reading the configuration and resolving secrets at use (`KEY_NOT_SET`, `KEY_UNAVAILABLE`), the Token Factory client (the key only in the Authorization header, `MODEL_UNREACHABLE`, `MODEL_ERROR`, retries, the caller's signal), how the running model is named, and the one mapping from thrown errors to codes and messages.
- Needed when: Changes to the settings, the model client, the model's name or the error mapping.
- Code: `src/backend/settings.js`; `src/backend/model-client.js`; `src/shared/model-name.js`; `src/backend/errors.js`
- Folders:
  - `test/model-and-settings/`

### `page`: The page
- Proves: The real page modules in a headless browser with a scripted application client, served as a standalone page and the way a node serves it (live run, chat, full-text status, error messages, setup hint, examples, source links, the evaluation view, the narrow layout); and the page's isolation rules, checked in the source.
- Needed when: Changes to `src/page/`, `src/frontend/` or what the page reads from the backend.
- Code: `src/page/`; `src/frontend/`
- Folders:
  - `test/page/`

### `package`: The package and its release
- Proves: The manifest declares what the backend reads, the backend exposes what the page calls, and the notices are kept; the release workflow's own steps, run for real on a small fake package (the tag check, the package file and its checksum, the entry check, the publish flags, the job and step order).
- Needed when: Changes to `application.json`, `package.json` or `.github/workflows/`.
- Code: `application.json`; `package.json`; `.github/workflows/`
- Folders:
  - `test/package/`

### `others`: Others (always run)
- Proves: The key scan flags the shape of a real key and names the file without the value; the browser helper of the page tests fails within a bound with its reason and leaves nothing behind; and the catalog's check: every test file sits under exactly one folder line and every line and group is well formed.
- Needed when: Every ticket.
- Code: `scripts/check-secrets.mjs`; `test/helpers/browser.js`; `TEST-CATALOG.md`; `test/others/test-catalog.js`
- Folders:
  - `test/others/`
