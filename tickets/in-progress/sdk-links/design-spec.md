# Design Spec — autobyteus-77 (sdk-links)

## Solution And Approval Basis

- Current solution revision ID: `SR-002`
- Approved requirements baseline / revision, who approved, and approval reference: `requirements-doc.md` at SR-002. The founder (Ryan) approved DEC-001, DEC-006 and DEC-007 in this conversation on 2026-12-07, in the words quoted in those rows. The rest was decided by the Solution Designer within the direction, with the user informed.
- Behavior-defining supplements: none
- User approval of the design: `Not required` (the founder: "You have the technical judgment, so don't ask me")
- Design status: `Ready`
- Canonical investigation-notes path: `/home/autobyteus/workspace/.codex/worktrees/proofline-sdk-links/tickets/in-progress/sdk-links/investigation-notes.md`
- Authorities read (design reading gate, 2026-12-07): `references/architecture-design.md`, `references/design-principles.md`; `/home/autobyteus/workspace/.codex/worktrees/proofline-sdk-links/DESIGN.md`; `/home/autobyteus/workspace/.codex/worktrees/lead-radar-sdk-links/DESIGN.md` (no code change in Lead Radar; read for its release and schema rules)
- Conflicts or discrepancies: Proofline DESIGN.md "Page isolation" describes the plain-title and Copy link behavior this change removes. It is corrected in this change (REQ-009, DEC-006).

## Current-State Read

- **Lead Radar:**
  - The page starts through the SDK's `startApplication` (`src/frontend/app.ts:1,191`).
  - It renders leads and companies as plain `<a target="_blank" rel="noopener noreferrer">` (`src/frontend/results-renderer.ts:61,119`).
  - Its only blocker is SDK 0.1.1 in `package.json` and `package-lock.json`.
- **Proofline:**
  - The page also starts through `startApplication` (`src/frontend/app.js:5`).
  - `src/page/links.js` owns how a link that leaves the page is built.
  - It also owns a node workaround: `linksOpen` (origin check), a plain-text title inside a node (`sourceTitle`), the URL line (`urlLine`), and the Copy link button and clipboard (`copyButton`, `copyText`).
  - Consumers:
    - `dossier-view.js:22-23` (claim title, URL row);
    - `run-view.js:76` (sources list);
    - `fulltext.js:43` (full-text papers);
    - `main.js:32` (Copy button after the footer `a[data-copy]`);
    - `main.js:41` (shows the two `.node-note` paragraphs, `index.html:35,77`).
  - The CSS for the workaround is in `src/frontend/style.css:51,429-446`.
- **Proofline's release:** `ci.yml:16` pins the beta.8 engine, which devkit 0.1.2 refuses (investigation Source Log).
- **SDK 0.1.2:** inside a node, it hands any outside `http(s)` anchor click to the host, skipping in-page anchors and events already `defaultPrevented`. So the target is plain anchors, which both apps already have for standalone use.

## Task Size And Architectural Risk (Mandatory)

- Task size: `Medium`
- Size rationale:
  - Two repositories.
  - Proofline: about 6 page and frontend files, 2 test files, `package.json`/lockfile, `ci.yml`, README, DESIGN.md and TESTING.md. The change removes code more than it adds.
  - Lead Radar: `package.json`/lockfile and README only.
  - Plus the release preparation and one listing PR.
- Architectural risk: `Low`
- Risk rationale:
  - No contract, persistence, route, backend or ownership-boundary change. The backend SDK is byte-identical, and the contract versions are unchanged (investigation Source Log).
  - The sandbox is unchanged. Opening a link is the host's existing, reviewed mechanism (autobyteus-749).
  - The release steps are each repository's existing ones.
- Escalation trigger:
  - Any of these: the 0.1.2 rebuild changes backend behavior; a Lead Radar or Proofline test outside the link area fails on 0.1.2 and not on 0.1.1; the scratch node shows the SDK hand-off does not reach the box for an app's links; the update loses settings, key or data.
  - Return a `Design Impact` to the Solution Designer.

## Architecture Investigation Evidence

| Source / Command / Probe | Exact Path / Reference | Observation | Design Decision Supported | Remaining Uncertainty |
| --- | --- | --- | --- | --- |
| SDK source read | frontend SDK 0.1.2 `dist/application-external-links.js`, `dist/application-startup/application-startup-coordinator.js:34,48` | The listener is installed by `startApplication`. It skips `defaultPrevented` events and links inside the page root | Plain anchors; no app call to `openExternalLink` | None |
| Code read | Proofline `src/page/chat.js:78-79` | A citation is `href="#ask-claim-…"` with `onclick: ev.preventDefault(); jumpTo(…)` | Citations are never handed to the host (defaultPrevented, and inside the page root) | None |
| Code read | Proofline `src/page/links.js:1-35`, consumers above | The workaround and its consumers | Removal plan | None |
| Code read | devkit 0.1.2 `dist/engine/autobyteus-engine-controller.js:32,153-163` | Engine minimum beta.14 for `validate`/`dev`/`start` | `ci.yml` pin, TESTING.md:9 | Not run (Read) |
| Code read | Proofline `test/release-workflow.test.js:91` | Accepts any `vX.Y.Z(-beta.N)` pin | Pin change needs no test change | None |
| Command | `gh release view v1.5.15-beta.14` | Both linux AppImages exist | CI pin and scratch node | None |

## Intended Change

- Rebuild both apps on SDK 0.1.2 with patch versions.
- Make Proofline's sources plain links everywhere, and delete its copy workaround.
- Move Proofline's CI engine to beta.14.
- Correct the READMEs and Proofline's rule files.
- Prepare both releases and the listing PR without publishing.

## Change Scope (Mandatory)

- In scope:
  - UC-001…UC-005.
  - Proofline: page link rendering (`src/page/links.js` and its consumers), `src/frontend/index.html`, `src/frontend/style.css` (workaround rules only), `test/page.test.js` and `test/isolation.test.js` (link expectations), `package.json`/`package-lock.json`, `.github/workflows/ci.yml` (`AUTOBYTEUS_RELEASE`), `README.md`, `DESIGN.md` ("Page isolation"), `TESTING.md` (lines 9, 19, 66).
  - Lead Radar: `package.json`/`package-lock.json`, `README.md` (lines 18, 37).
  - Release preparation for both, and one listing PR to `AutoByteus/autobyteus-applications`.
- Derived consumers: N/A — no stored or shared structure changes.
- Deliberately left alone:
  - Proofline's backend.
  - Proofline's `release.yml`.
  - The evaluation wording and notices (DESIGN.md: a change to them is a decision).
  - Lead Radar's code, its tests and its rule files (FU-002).
  - The AutoByteus host.
- Follow-ups: FU-001 (catalog minimum version), FU-002 (Lead Radar stale rule sentences).

## Relevant Behavior And Production-Path Map (Mandatory)

| Behavior ID | Kind | Requirement / AC IDs | Trigger | Existing Behavior | Approved Change Or Preserved Outcome | Target Path / Spine |
| --- | --- | --- | --- | --- | --- | --- |
| BEH-001 | User | REQ-001, REQ-002; AC-002 | Click a Lead Radar lead or Source | Anchor; SDK 0.1.1 has no hand-off | Rebuilt on 0.1.2: the click reaches the host | DS-001 |
| BEH-002 | User | REQ-002, REQ-003; AC-003, AC-004 | Click a Proofline source title | Plain text inside a node | An anchor everywhere; URL text, Copy link and notice gone | DS-001 |
| BEH-003 | User | REQ-002, REQ-003; AC-003, AC-004 | Click the evaluation footer link | Anchor plus Copy link | Anchor only | DS-001 |
| BEH-004 | User | REQ-003; AC-004 | Standalone click | Anchor opens a tab | Same, without URL text or Copy link | DS-002 |
| BEH-005 | Operational | REQ-004, REQ-008; AC-007, AC-008 | Update from the list or a file | Platform keeps settings, vault and app data | Preserved; verified | DS-003 |
| BEH-006 | Operational | REQ-001, REQ-006, REQ-007; AC-001, AC-006, AC-009 | Release preparation | 0.1.1, beta.8 engine | 0.1.2, beta.14 engine; no publish before the word | DS-004 |
| BEH-007 | User | REQ-005, REQ-009; AC-005 | Reading the docs | Old versions and Copy link text | Corrected | — |

## Relevant Supplemental Task Artifacts

None.

## Task Design Health Assessment (Mandatory)

- Change posture: `Behavior Change`, mostly removal.
- Current design issue found: `No`. `links.js` is the right owner of how a leaving link is built, and the workaround it held is now obsolete.
- Structural triggers:
  - `Legacy cleanup` fires: the copy workaround is replaced, so it is removed outright, with no dual path kept for older nodes (DEC-001).
  - `Vocabulary drift` fires mildly: `sourceTitle` would now always return a link, so it is renamed `sourceLink`, the name it had in 0.2.0 (`git show v0.2.0:src/page/run-view.js`).
  - Ruled out:
    - `Data contract` and `Persisted-data transition`: no shape changes.
    - `Empty indirection`: nothing is added.
    - `Behavior by absence`: no origin check remains.
- Deliberate deviations: None.
- Root cause classification: `Legacy Or Compatibility Pressure`. The workaround existed only because the platform could not open links.
- Refactor needed now: `No` beyond the removal.
- Evidence: Current-State Read; investigation Source Log.
- Design response: delete the workaround and keep one link builder.
- Refactor rationale: N/A.
- Intentional deferrals and residual risk: on AutoByteus older than beta.14, Proofline's links do nothing and there is no copy fallback (founder's decision, DEC-001). The READMEs name beta.14; FU-001 covers the catalog side.

## Terminology

- "leaving link": an `http(s)` anchor that leaves the page (`target="_blank"`, `rel="noopener noreferrer"`). No project glossary found. Proofline DESIGN.md uses "link to a source".

## Legacy Removal Policy (Mandatory)

- Obsolete paths in scope:
  - `linksOpen`, the plain-text title branch, `urlLine`, `copyButton`, `copyText`, `COPY`;
  - the `.node-note` paragraphs and their toggling;
  - `data-copy` and its handler;
  - the workaround CSS.
- Compatibility wrappers, dual paths or fallbacks kept: `None`. The fallback for nodes older than beta.14 is dropped by the founder's decision (DEC-001).

## Data Contract (Mandatory When The Change Stores Or Exchanges Data)

`Not Affected`. No stored record or boundary-crossing shape changes. The open-link envelope is the SDK's and the host's (autobyteus-749), and the apps do not build it.

## Persisted Data / State Transition Decision

`Not Affected`. Neither app changes what it stores. The update keeps the platform's records for the app (configuration, vault entry, the app's own database) as they are (REQ-008; verified by AC-007 and AC-008).

## Data-Flow Spine Inventory

| Spine ID | Scope | Related Behavior ID(s) | Start | End | Governing Owner | Why It Matters |
| --- | --- | --- | --- | --- | --- | --- |
| DS-001 | Primary End-to-End | BEH-001…003 | User clicks a leaving link inside a node | The link opens in the browser after the host's box | AutoByteus host (decision); the SDK (hand-off) | The Task's goal |
| DS-002 | Primary End-to-End | BEH-004 | User clicks a link on the standalone page | A new tab | Browser | Preserved |
| DS-003 | Primary End-to-End | BEH-005 | Owner chooses Update (or installs the file over the app) | The new version runs with the old settings, key and data | AutoByteus application packages | Preserved; verified |
| DS-004 | Primary End-to-End | BEH-006 | Changes merged on each `main` | Tags, releases and the merged listing, after the manager's word | Each repository's RELEASE.md; the catalog's release workflow | REQ-007 |

## Primary Execution Spine(s)

- DS-001: `Click on <a href target=_blank> -> SDK window listener (preventDefault, open-link envelope) -> AutoByteus host checks -> AutoByteus link box (Open / Cancel / "Don't ask again for <app>") -> system browser (desktop) or new tab (browser)`
- DS-002: `Click on <a href target=_blank> -> browser opens a new tab without opener`
- DS-003: `Applications list "Update" (or From a file) -> package import -> app replaced -> app started with its existing configuration, vault entry and data`
- DS-004: `merge to main -> release checks -> release file + .sha256 (Lead Radar local; Proofline release.yml on tag) -> listing PR (draft until the word) -> manager's word -> tag + GitHub release -> listing sha256 final -> merge -> "Release the listing"`

## Spine Narratives (Mandatory)

| Spine ID | Short Narrative | Main Domain Subject Nodes | Governing Owner | Key Off-Spine Concerns |
| --- | --- | --- | --- | --- |
| DS-001 | The app only renders a plain link. The SDK it bundles turns a click into a request to the host, and the host asks and opens | link, click, open-link request, link box | Host | The sandbox (unchanged) |
| DS-002 | Standalone, the browser opens the link itself | link | Browser | — |
| DS-003 | The platform replaces the package and keeps the app's records | package, configuration, vault entry, app data | Platform | — |
| DS-004 | Each repository's release steps, with publishing held for the manager's word | release file, tag, listing entry | Delivery, under each RELEASE.md | The secret scans |

## Spine Actors / Main-Line Nodes

The page's link builder (`src/page/links.js` `sourceLink`, and the static footer anchor), the SDK hand-off, the host's box, the browser.

## Ownership Map

- `src/page/links.js`: the one builder of a link to a source. It sets `href` through `safeHref`, `target="_blank"` and `rel="noopener noreferrer"`. Its consumers pass the URL, label and tooltip.
- The SDK owns the hand-off. The host owns the decision and the opening. The apps own neither.

## Thin Entry Facades / Public Wrappers (If Applicable)

N/A.

## Removal / Decommission Plan (Mandatory)

| Item To Remove | Why It Becomes Unnecessary | Replaced By | Notes |
| --- | --- | --- | --- |
| `linksOpen` (`links.js:7`) and its use in `main.js:7,41` | A link is a link everywhere | — | Its import in `main.js` goes too |
| Plain-text branch of `sourceTitle` (`links.js:33-35`) | Same | `sourceLink(url, label, title)` returning the anchor | Rename at the three call sites |
| `urlLine`, `copyButton`, `copyText`, `COPY` (`links.js:9-30`) | Founder: Copy link is not needed; the URL text existed for copying | — | Call sites: `dossier-view.js:23` (the whole `src-row` div), `run-view.js:76`, `fulltext.js:43`, `main.js:32` |
| `data-copy` on the footer anchor (`index.html:123`) and `main.js:32` | No Copy button | The anchor alone | — |
| Both `.node-note` paragraphs (`index.html:35,77`) | Their text is false, and nothing remains to explain | — | — |
| CSS: `.hero.compact .node-note` (in `style.css:51`), `.node-note`, `.r-notice + .node-note`, `.src-title`, `.src:has(> .src-title)::after`, `.src-row`, `.src-url`, `.src-url code`, `.copy`, `.copy:hover`, `#ft-list .src-url`, `.e-foot .copy` (`style.css:433-446`); the comment at `style.css:429-430` rewritten or removed | Dead once the markup is gone (a search for each class in `src/` finds no producer) | — | Keep `.src-item` while `run-view.js` still wraps the title in it |
| Page-test expectations for the workaround (`page.test.js:55-62` `copy`/`claimUrls`, `:77-79` `ftUrl`, `:143` `NODE_NOTE`, `:183-225`) | They assert the removed behavior | Rewritten to AC-004 | — |

## Return Or Event Spine(s) (If Applicable)

N/A. The host's box result does not return to the app.

## Bounded Local / Internal Spines (If Applicable)

N/A.

## Off-Spine Concerns Around The Spine

| Off-Spine Concern | Related Spine ID(s) | Serves Which Owner | Responsibility | Why It Exists | Risk If Misplaced |
| --- | --- | --- | --- | --- | --- |
| `safeHref` (`src/page/dom.js`) | DS-001, DS-002 | `links.js` | Only `http(s)` URLs become an `href` | The model's text must never become a script link | Unchanged |

## Ownership Boundaries

The apps render anchors and nothing more. They do not call `openExternalLink`, test the origin, or reproduce the host's checks.

## Boundary Encapsulation Map

| Authoritative Boundary | Internal Owned Mechanism(s) | Upstream Callers | Forbidden Bypass Shape | If Too Thin, Fix By |
| --- | --- | --- | --- | --- |
| `links.js` `sourceLink` | `safeHref`, the target and rel attributes | `dossier-view`, `run-view`, `fulltext` | Building a source anchor by hand in a view | Extending `sourceLink` |

## Dependency Rules

- Views import `sourceLink` from `links.js`. Only `src/frontend/app.js` imports the SDK (`isolation.test.js` keeps checking it).
- No new collaborators, bindings or singletons: `None`.

## Interface Boundary Mapping

| Interface | Subject Owned | Responsibility | Accepted Identity Shape(s) | Notes |
| --- | --- | --- | --- | --- |
| `sourceLink(url, label, title?)` | A source's link | Return the anchor | URL string, label text, optional tooltip | Was `sourceTitle`, same arguments |

## Interface Boundary Check

| Interface | Responsibility Is Singular? | Identity Shape Is Explicit? | Ambiguous Selector Risk | Corrective Action |
| --- | --- | --- | --- | --- |
| `sourceLink` | Yes | Yes | Low | — |

## Main Domain Subject Naming Check

| Node / Subject | Current / Proposed Name | Natural? | Same Meaning Everywhere? | Drift Risk | Corrective Action |
| --- | --- | --- | --- | --- | --- |
| Source link builder | `sourceTitle` → `sourceLink` | Yes | Yes | Low | Rename (it always returns a link) |

## Existing Capability / Subsystem Reuse Check

| Need / Concern | Existing Capability Area | Decision | Why | If New, Why Not Existing |
| --- | --- | --- | --- | --- |
| Opening a link inside a node | SDK 0.1.2 and host (749) | Reuse | It is the platform's mechanism | — |

## Subsystem / Capability-Area Allocation

| Subsystem | Owns | Spine | Owner Served | Decision | Notes |
| --- | --- | --- | --- | --- | --- |
| Proofline page (`src/page`, `src/frontend`) | Link rendering | DS-001, DS-002 | — | Reuse | Removal only |
| Release tooling (both repos) | Version, dependencies, CI engine | DS-004 | — | Reuse | — |

## Draft File Responsibility Mapping

See Final.

## Reusable Owned Structures Check

None. Nothing is repeated or extracted.

## Shared Structure Tightness Check

N/A.

## Final File Responsibility Mapping

| File | Owner / Boundary | Concrete Concern | Change |
| --- | --- | --- | --- |
| Proofline `src/page/links.js` | Link builder | `sourceLink` only; header comment rewritten (inside a node the SDK hands the click to AutoByteus) | Modify (shrinks to about 10 lines) |
| Proofline `src/page/dossier-view.js` | Claim card | Uses `sourceLink`; the URL row is removed | Modify |
| Proofline `src/page/run-view.js` | Sources list | Uses `sourceLink`; no URL line | Modify |
| Proofline `src/page/fulltext.js` | Full-text list | Uses `sourceLink`; no URL line | Modify |
| Proofline `src/page/main.js` | Page start | Drops the copy and notice wiring and the `links.js` import | Modify |
| Proofline `src/frontend/index.html` | Markup | Drops both `.node-note` paragraphs and `data-copy` | Modify |
| Proofline `src/frontend/style.css` | Styles | Drops the rules in the Removal plan | Modify |
| Proofline `test/page.test.js` | Page test | Node and standalone cases assert AC-004; the live-run and chat cases drop the `copy`/`claimUrls`/`ftUrl` counts and assert links instead | Modify |
| Proofline `test/isolation.test.js` | Isolation rules | Keeps the `target`/`rel` check (the `links.js` regex still matches); header comment updated if it names the copy workaround | Modify if needed |
| Proofline `package.json`, `package-lock.json` | Build | `^0.1.2` for the three packages; `version` 0.2.2 | Modify |
| Proofline `.github/workflows/ci.yml` | CI | `AUTOBYTEUS_RELEASE: v1.5.15-beta.14` | Modify |
| Proofline `README.md` | Product docs | Line 13: "You need AutoByteus v1.5.15-beta.14 or later, which installs applications from a file." Line 33: a source's title is its link; inside AutoByteus it opens in your browser after AutoByteus asks. The "Each source's URL … Copy link … paste" sentences are removed | Modify |
| Proofline `DESIGN.md` | Rules | "Page isolation": the wording below | Modify |
| Proofline `TESTING.md` | Rules | Lines 9, 19 and 66: the wording below | Modify |
| Lead Radar `package.json`, `package-lock.json` | Build | `^0.1.2` for the three packages; `version` 1.0.1 | Modify |
| Lead Radar `README.md` | Product docs | Line 18: "AutoByteus v1.5.15-beta.14 or later"; line 37 (Codex/autobyteus-55) removed with its blank line | Modify |

**Rule-file wording (DEC-006):**

- Proofline `DESIGN.md`, "Page isolation": replace from "A link to a source opens nothing inside a node, …" to the end of the bullet with:
  > A link that leaves the page (a source's title, the evaluation footer) is an `<a target="_blank" rel="noopener noreferrer">`, built for sources by `sourceLink` in `src/page/links.js`. Inside a node, the Application SDK hands its click to AutoByteus, which asks before it opens the link in the browser (AutoByteus 1.5.15-beta.14 or later); the page does nothing of its own for it. An answer's citation number always leads to its claim card in the page, which holds the title, the quote and the link.
- Proofline `TESTING.md:9`: "of release v1.5.15-beta.8 or later" → "of release v1.5.15-beta.14 or later (devkit 0.1.2 refuses an older one)".
- Proofline `TESTING.md:19`: "(no source link, Copy link, the node notice, citations that lead to their claim)" → "(every source is a link with `target="_blank"` and `rel="noopener noreferrer"`, citations that lead to their claim)".
- Proofline `TESTING.md:66`: replace the sentence about no release carrying `autobyteus-46` with: "Use AutoByteus 1.5.15-beta.14 or later, the version the package needs; it installs from a file under Settings → Applications → Install it yourself → From a file."

## Applied Patterns (If Any)

None.

## Target Subsystem / Folder / File Mapping

As in Final File Responsibility Mapping. No file is added, moved or deleted.

## Folder Boundary Check

N/A. The layout is unchanged.

## Concrete Examples / Shape Guidance

| Topic | Good Example | Bad / Avoided Shape | Why |
| --- | --- | --- | --- |
| The link builder | `export const sourceLink = (url, label, title) => el('a', { href: safeHref(url), target: '_blank', rel: 'noopener noreferrer', textContent: label, title });` | Keeping `self.origin` checks, or calling `openExternalLink` from a click handler for anchors the SDK already handles | The SDK and host own opening; the app only renders |
| A claim card's source row | `el('div', { className: 'src' }, citeN, fam, sourceLink(c.url, shortTitle(c.sourceTitle), c.sourceTitle))` with no `src-row` after it | A hidden URL row "for older nodes" | No dual path (DEC-001) |

## Backward-Compatibility Rejection Log (Mandatory)

| Candidate | Why Considered | Decision | Clean-Cut Replacement |
| --- | --- | --- | --- |
| Keep Copy link and URL text for nodes older than beta.14 | Older nodes are still offered the update (FU-001) | Rejected (founder, DEC-001) | Plain links; READMEs name beta.14 |
| Keep the origin check to show a note inside a node | Same | Rejected | — |

## Derived Layering (If Useful)

N/A.

## Change / Refactor Sequence

1. **Proofline, on `codex/sdk-links` (worktree `/home/autobyteus/workspace/.codex/worktrees/proofline-sdk-links`):**
   1. Set the three dependencies to `^0.1.2`, `npm install`, then `npm version --no-git-tag-version 0.2.2`.
   2. Rewrite the page tests to AC-004 first: they fail on the current code.
   3. Make the page, markup and CSS changes; the tests turn green.
   4. Move the `ci.yml` pin; update README, DESIGN.md and TESTING.md.
   5. Run `npm test`, `node scripts/check-secrets.mjs --tree`, `npm run build`, and `validate` against an extracted beta.14 engine (arm64 here).
2. **Lead Radar, on `codex/sdk-links` (worktree `/home/autobyteus/workspace/.codex/worktrees/lead-radar-sdk-links`):**
   1. Set the dependencies to `^0.1.2`, `npm install`, `npm version --no-git-tag-version 1.0.1`.
   2. Update the README.
   3. Run typecheck, `npm test`, build, `validate --target package`, `package:release`, `scripts/check_secrets.sh`.
3. **Both:** confirm AC-001. `npm ls` shows 0.1.2, and the built frontend bundle contains the open-link envelope type from contracts 0.1.2.
4. **Release preparation and publishing (after API/E2E):**
   1. Delivery merges each branch to `main` and pushes `main` only.
   2. Delivery builds and checks the Lead Radar release file from `main` (RELEASE.md), and keeps that file.
   3. Delivery opens one draft listing PR, as DEC-008 describes.
   4. Delivery tells the manager "ready to publish" (AC-009) and waits.
   5. After the word: tags and releases (Proofline's through `release.yml`); Proofline's `sha256` set from the published `.sha256`; merge the listing PR; the manager runs "Release the listing"; AC-008.

## Key Tradeoffs

- No fallback on older nodes, in exchange for a simpler page and the founder's direction. Mitigated by the README minimum and FU-001.
- Bumping the version on the branch (rather than only on `main` at release) lets the scratch node test an update with the real version numbers. RELEASE.md's "set version on the commit to release" still holds, because the merged commit is the one released.

## Risks

- RSK-001 (older nodes: links do nothing; FU-001).
- RSK-002 (Proofline `sha256` known only after publishing; DEC-008).
- The Lead Radar real-node suite's Codex-login need on beta.14 (DEC-010).
- Host memory: one heavy run at a time (about 5 GB free).

## Guidance For Implementation

- Reproduction to start from: `test/page.test.js`. With its node and standalone cases rewritten to AC-004, it fails on the current code (it finds `.src-title`, `.copy` and `.node-note`). The change turns it green. Run it with Chromium present (`CHROME_BIN` or the system Chromium), or it skips.
- Keep `links.js`'s exact `target: '_blank', rel: 'noopener noreferrer'` spelling: `isolation.test.js:28` matches it.
- Do not touch the evaluation wording, the notices or any backend file.
- Never use a real key. The founder's Codex login (`~/.codex/auth.json`) is not to be used (DEC-010).
- Commit only your own paths (`git add -- <paths>`, `git commit --only -- <paths>`), with your role in the message and the co-author line. Do not push a tag.
