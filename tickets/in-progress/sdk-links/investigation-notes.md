# Investigation Notes — autobyteus-77 (sdk-links)

## Investigation Meta

- Package identifier: `sdk-links` (Project Task `autobyteus-77`)
- Request / ticket: "Lead Radar and Proofline: rebuild on Application SDK 0.1.2 and release, so their links open in the browser" (Project `project_f34a9537-07d7-449a-b78f-16368f1aa619`)
- Workspace root: two repositories. This ticket folder is kept in the Proofline worktree. Lead Radar has no tickets folder, and its commits cite `autobyteus-77`.
- Repository mode: `Git` (both)
- Task worktrees / branches:
  - Proofline: `/home/autobyteus/workspace/.codex/worktrees/proofline-sdk-links`, branch `codex/sdk-links` (upstream not set yet)
  - Lead Radar: `/home/autobyteus/workspace/.codex/worktrees/lead-radar-sdk-links`, branch `codex/sdk-links` (upstream not set yet)
- Resolved base:
  - Proofline: `origin` (AutoByteus/autobyteus-proofline) `main` at `ff15308`, fetched 2026-12-07
  - Lead Radar: `origin` (AutoByteus/autobyteus-lead-radar) `main` at `06bf650`, fetched 2026-12-07
- Finalization target: `origin/main` of each repository, plus one listing pull request to `AutoByteus/autobyteus-applications` `main`
- Bootstrap result: both worktrees created from the fetched `origin/main`; the users' checkouts are untouched (`/home/autobyteus/workspace/autobyteus-proofline` and `/home/autobyteus/workspace/.codex/worktrees/autobyteus-lead-radar`, both on `main`)
- Bootstrap blocker: None
- Current solution revision ID: `SR-001`
- Authorities read (requirements reading gate, 2026-12-07): `references/requirements-engineering.md`, `references/ticket-scope.md`, `references/finding-the-cause.md`, the skill's `SKILL.md`; the projects' `DESIGN.md`, `TESTING.md` and `RELEASE.md` (Proofline and Lead Radar)
- Investigation status: requirements investigation complete; architecture investigation follows approval

## Initial Request And Clarifications

- Original request: the Task text (read with `get_project_task`, 2026-12-07). Summary:
  - Rebuild both apps with SDK and devkit 0.1.2 and release a higher version of each, through each repository's own process.
  - Open one listing pull request for both.
  - Proofline needs a code change: its source titles become real links inside a node.
  - Lead Radar's README loses its Codex line, and both READMEs state the minimum AutoByteus version.
  - Publish nothing until the manager says so.
- Clarifications received: the manager's comment relays the founder's go for the build and test work ("please do it immediately because we need to make these two applications able to work"). Publishing waits for the founder's own word.
- User-supplied facts and constraints:
  - Test on a scratch node and scratch data, never on the founder's nodes, agents, accounts or browser (node 8001 is his running node).
  - Never print, copy or commit a key.
  - Keep the product claims as shipped.
  - Rule files change only with the user's yes.
- Initial ambiguity:
  - Which rule-file sentences become wrong (found: three in Proofline; see Requirement Implications).
  - Whether Lead Radar's real-Tavily release gate applies to a dependency-only release.
  - How a listing PR can be opened before the release assets exist.

## Product And Domain Understanding

- Product area: two published AutoByteus applications and their entries in the signed application catalog.
- Affected actors: an AutoByteus owner who installs or updates either app, from the list or from a file, and clicks a link in it.
- Existing purpose of the links:
  - Lead Radar: a lead's title links to the public post; a target company's "Source" links to its evidence.
  - Proofline: every claim's source title links to the database or paper page; the sources list, the full-text papers list and the evaluation footer link to the raw results on GitHub.
- Terminology:
  - "link box": AutoByteus's own confirmation box (autobyteus-749), with Open, Cancel and "Don't ask again for <app>".
  - "inside a node": the page in the host's sandboxed iframe, with an opaque origin.
  - "standalone": the devkit's own host.

## Source Log

| Date | Source Type | Exact Source / Command / Query | Why Consulted | Relevant Finding | Follow-Up |
| --- | --- | --- | --- | --- | --- |
| 2026-12-07 | Contract | `npm pack @autobyteus/application-frontend-sdk@0.1.2` (and 0.1.1, contracts, devkit) into `/tmp/ab77-sdk`; read `dist/application-external-links.js` and `dist/application-startup/application-startup-coordinator.js` | How 0.1.2 opens links | Inside a node (studio-iframe mode), `startApplication` installs a window `click`/`auxclick` listener. It finds the `<a href>` through `composedPath` and skips `download` links, links inside the page's own root (`/application-pages/<appId>/<pageToken>/`) and events already `defaultPrevented`. For any other `http(s)` link it calls `preventDefault` and posts an open-link envelope to the parent. Standalone, links open natively. It also hands `openExternalLink` to `onBootstrapped` | Both apps call `startApplication`, so a plain `<a href target=_blank>` is enough |
| 2026-12-07 | Contract | `diff -r` of backend SDK 0.1.1 and 0.1.2 `dist/`; contracts package diff | What else changes | Backend SDK `dist/` is identical. Contracts differ only in the iframe contract (the open-link envelope) and the execution-resources `.d.ts`. Contract versions are unchanged: iframe 4, frontend SDK 6, backend definition 7, bundle 1, manifest 5 | Listing `requires` stays as it is |
| 2026-12-07 | Code | devkit 0.1.2 `dist/engine/minimum-autobyteus-version.js`, `dist/engine/autobyteus-engine-controller.js:32,153-163` | The minimum version | `MINIMUM_AUTOBYTEUS_VERSION = '1.5.15-beta.14'`. `announceAndCheck` refuses an engine older than that for `validate`, `dev`, `start` and `configure` ("This devkit needs AutoByteus 1.5.15-beta.14 or later; …") | Proofline CI pins beta.8 (next row) |
| 2026-12-07 | Code | Proofline `.github/workflows/ci.yml:16,42` | Release checks | `AUTOBYTEUS_RELEASE: v1.5.15-beta.8`, used by the `validate` step with an engine. Under devkit 0.1.2 that step fails, and `release.yml` waits for `ci.yml`, so no release could be built | Pin moves to `v1.5.15-beta.14` (this ticket) |
| 2026-12-07 | Command | `gh release view v1.5.15-beta.14 --repo AutoByteus/autobyteus-workspace` | Scratch node and CI engine | Published 2026-12-07T14:02:35Z (pre-release), with `AutoByteus_personal_linux-arm64-1.5.15-beta.14.AppImage` (this host is aarch64) and `…linux-x64…AppImage` (CI) | — |
| 2026-12-07 | Code | Proofline `src/page/links.js`, `main.js:32,41`, `run-view.js:76`, `dossier-view.js:22`, `fulltext.js:43`, `chat.js:78`, `src/frontend/index.html:35,77,123` | Every `linksOpen` use | `linksOpen = self.origin !== 'null'`. `sourceTitle` returns a `<span class="src-title">` inside a node and an `<a target=_blank>` standalone (used by the claims, the sources list and the full-text papers list). `main.js:41` shows the two `.node-note` notices when `!linksOpen`. The evaluation footer link (`index.html:123`, `a[data-copy]`) is always an `<a target=_blank>` and gets a Copy link button (`main.js:32`). Chat citations are in-page `#ask-claim-…` anchors with their own click handler | Titles become links everywhere; the notice is reworded; the footer needs no code change |
| 2026-12-07 | Code | Proofline `test/page.test.js:143-225`, `test/isolation.test.js:1-30` | Tests asserting the old behavior | The node case asserts no `a[target]` in the app view, plain titles, the old notice text and no `↗` arrow. The standalone case asserts links. `isolation.test.js:28` asserts the `target: '_blank', rel: 'noopener noreferrer'` link shape | Both rewritten to the new behavior |
| 2026-12-07 | Doc | Proofline `DESIGN.md:50`, `TESTING.md:9,19`, `README.md:13,33` | Statements that become wrong | DESIGN.md: "A link to a source opens nothing inside a node, so there a source's title is plain text …". TESTING.md:9: the engine is "release v1.5.15-beta.8 or later". TESTING.md:19: the node variant of the page test checks "no source link, Copy link, the node notice". README:13: "You need an AutoByteus release that installs applications from a file." README:33: "inside AutoByteus a page cannot open links itself: there a source's title is plain text" | Rule files need the founder's yes (DEC-006); README is product documentation |
| 2026-12-07 | Code | Lead Radar `src/frontend/app.ts:1,191` (`startApplication`), `src/frontend/results-renderer.ts:61,115,119` | Lead Radar's links | A lead title and a company's Source are plain `<a href target="_blank" rel="noopener noreferrer">`. No origin check, no notice | A rebuild is enough |
| 2026-12-07 | Doc | Lead Radar `README.md:18,37`, `RELEASE.md:19-38`, `TESTING.md:27-35,82-93,95-99`, `.github/workflows/check.yml` | Release process | README:18 names beta.10 as the minimum; README:37 is the Codex line to remove. RELEASE.md: a release only on Ryan's say-so; "Before it, one real search with a real Tavily key must pass" (DEC-021 of Lead Radar's first ticket); the file is built locally and uploaded with `gh release create`. TESTING.md: "The real-node suite runs once per release candidate", and it reads a Codex login (no Codex call). check.yml runs `validate --target package` (no engine) | DEC-007, DEC-010 |
| 2026-12-07 | Data | `ls ~/.autobyteus-test/vault` (names only); `autobyteus-server-ts/src/secret-management/catalog/provider-credential-catalog.ts` (searched for "tavily": none) | Is a validation Tavily key available? | The test vault exists. The provider catalog has no Tavily credential, so no Tavily key can come from the test vault, and keys may not come from `.env` or the environment | DEC-007 needs the founder |
| 2026-12-07 | Contract | `gh api repos/AutoByteus/autobyteus-applications/contents/applications-listing.json`; `scripts/check-listing.mjs:7,41,78,138-161` | Listing PR | The entries are Proofline 0.2.1 and Lead Radar 1.0.0, both `requires {manifestVersion 5, frontendSdkContractVersion 6, backendDefinitionContractVersion 7}`. The check downloads each `packageUrl` and compares its SHA-256 | The PR's check can pass only after publishing; DEC-008 |
| 2026-12-07 | Doc | AutoByteus `origin/personal:tickets/done/application-header-and-links-749/requirements-doc.md` (REQ-003, REQ-006, REQ-007, AC-003, AC-005, AC-006, DEC-002, DEC-003) and `follow-ups.md` (FU-749-01) | Host behavior to test against | A deliberate click on an app's `http(s)` link shows AutoByteus's box (address, Open, Cancel, "Don't ask again for <app>"). Open opens the system browser in the desktop app and a new tab in a desktop browser through remote access. "Don't ask again" is remembered per app on the node and can be taken back in Configure. AC-005: an app on the current SDK contract (6) loads and its links stay blocked. FU-749-01 expected "no code change", which is wrong for Proofline | — |
| 2026-12-07 | Doc | Proofline `tickets/done/proofline-followups/api-e2e-*.md` | How a scratch node was run in autobyteus-59 | The desktop AppImage, unpacked, ran under the workspace's isolated launcher (`autobyteus-web/scripts/isolated-app/cli.mjs`) as an unprivileged UID in its own Xvnc display with its own data root. The model service was a loopback stand-in and the key a fake. The update path went through the catalog after the release (AC-008) | Same method on beta.14 |
| 2026-12-07 | Runtime | `uname -m` → aarch64; `free -g` → 15 GB total, about 5 GB available | Scratch-node capacity | One heavy run at a time | — |

## Relevant Existing Behavior And Supported Product Paths

| Behavior ID | Kind | Supported Trigger | Current Product Behavior | Current Outcome / Invariants | Evidence | Confidence |
| --- | --- | --- | --- | --- | --- | --- |
| BEH-001 | User | Click a lead title or a company's Source in Lead Radar 1.0.0 inside a node | The sandbox blocks the new tab, and the SDK 0.1.1 page has no link hand-off | Nothing opens, on every AutoByteus version | 749 BEH-002; `results-renderer.ts` | Read |
| BEH-002 | User | A Proofline 0.2.1 source inside a node | The title is plain text with its URL and Copy link beside it; a notice says links can't open | The user copies the URL into a browser | `links.js`; `page.test.js:200` (passes on 0.2.1) | Read; tested by 0.2.1's page test and node journey |
| BEH-003 | User | Proofline's evaluation footer link inside a node | An `<a target=_blank>` that opens nothing, with Copy link beside it | A dead click | `index.html:123`, `main.js:32` | Read |
| BEH-004 | User | A Proofline source standalone | The title is a link that opens a new tab; URL text and Copy link are there too; no notice | Works | `page.test.js:183`; autobyteus-59 API-08 | Tested |
| BEH-005 | Operational | Install or update from the list or a file | The catalog offers a higher `version`; installing the file over an existing app keeps its settings, vault key and data | autobyteus-59 AC-008 (0.2.0 → 0.2.1) | Proofline `follow-ups` ticket | Tested once |
| BEH-006 | Operational | Building a release | Proofline: `release.yml` on tag, after `ci.yml` (validate with the beta.8 engine). Lead Radar: built locally, `gh release create` | Both work on SDK 0.1.1 | RELEASE.md (both) | Read |

## Relevant Codebase And Technical Facts

| Path / Component / Contract | Current Responsibility | Requirement Implication | Design Question |
| --- | --- | --- | --- |
| Frontend SDK 0.1.2 `application-external-links.js` | Routes outside-link clicks inside a node to the host | Plain anchors suffice; no app code needs to call `openExternalLink` | None |
| Proofline `src/page/links.js` | Decides title vs. span by origin; makes URL lines and Copy buttons | Titles become links everywhere; origin detection is needed only for the notice | Name and placement of the origin check |
| Proofline `.node-note` (two in `index.html`) and the `.src-title` CSS | Explain the dead links | The notice is reworded; `.src-title` may become unused | Remove dead CSS |
| Proofline `ci.yml` `AUTOBYTEUS_RELEASE` | Engine for `validate` | Must be beta.14 or later | — |
| Lead Radar `package-lock.json` | Locks SDK 0.1.1 into the bundle | Bump to `^0.1.2` and relock | — |
| Proofline `package-lock.json` | Same | Same | — |

## Structural And Payload Surface Inventory

### Payload Or Content Surfaces

- Release files: `proofline-0.2.2.tar.gz` (+ `.sha256`) built by `release.yml`; `lead-radar-1.0.1.tar.gz` (+ `.sha256`) built locally.
- The catalog entries in `applications-listing.json`: `version`, `packageUrl` and `sha256` change; `requires` stays.
- Evidence paths: Source Log rows above.

### Structural Surfaces

- No route, API, persistence or backend change. The backend SDK is byte-identical.
- The page's link rendering in Proofline only.

### Potential Structural Impacts

- API or external-contract change: none. The contract versions are unchanged.
- Persistence schema: none. Neither app adds a migration.
- Security or privacy boundary: the page sandbox is unchanged. Opening a link is the host's decision (749's checks and box).
- Concurrency or lifecycle: none.
- Deployment: the Proofline CI engine pin; the catalog update.
- Confirmed absent: backend, schema, manifest settings.

## Runtime, Probe, Or Reproduction Findings

| Method / Command | Scenario | Observation | Established | Requirement Implication | Artifact |
| --- | --- | --- | --- | --- | --- |
| Read of the devkit check (`semver.lt(installed, minimumVersion)` → throw) | `validate` with the beta.8 engine under devkit 0.1.2 | Refused | Read (not run) | Proofline CI pin moves (REQ-006) | devkit `dist/engine/autobyteus-engine-controller.js:32` |
| Origin probe from autobyteus-59 (`self.origin` in the node's CSP sandbox) | Inside a node | `"null"` | Measured earlier (autobyteus-59 IMP-04 / API-10 `"origin": "null"`) | Inside-node detection stays valid | `tickets/done/proofline-followups/` |

- Temporary diagnostics: None.
- Reproduction for implementation to start from: `test/page.test.js` (node case). Once the expectations are rewritten to the approved behavior, it fails on the current code; the change turns it green.

## Stakeholder And User Evidence

| Source / Actor | Need, Problem, Or Constraint | Evidence Strength | Requirement Implication | Open Question |
| --- | --- | --- | --- | --- |
| Founder (relayed by the manager) | "we need to make these two applications able to work" | Direct quote | Links must open in both apps | — |
| Founder, autobyteus-59 DEC-012 | "I trust the API E2E. I don't test myself." | Direct quote | API/E2E's scratch-node evidence is the proof; his own app is his to confirm | — |
| Task constraint | Rule files change only with the user's yes | Task text | DEC-006 | Founder's yes |

## External Contracts, Standards, And Dependencies

| Contract / Dependency | Version / Authority | Relevant Behavior Or Constraint | Evidence | Unknown / Risk |
| --- | --- | --- | --- | --- |
| Application frontend SDK | 0.1.2 (npm) | Link hand-off inside a node | Source Log | — |
| AutoByteus host | 1.5.15-beta.14 (autobyteus-749) | Box, Open, "Don't ask again", system browser or new tab | 749 requirements | The packaged desktop window's hand-off to a real system browser cannot be observed safely here |
| Devkit | 0.1.2 | Engine minimum beta.14 | Source Log | — |
| Catalog | `AutoByteus/autobyteus-applications` | `requires` by contract versions only; no minimum AutoByteus version field | listing doc, `check-listing.mjs` | Nodes older than beta.14 are offered the update, and links do nothing there (FU-001) |

## Persisted Data And State Facts

- Affected stored subject: none written by this change. An update must keep each app's saved settings, its vault key and its own data (Lead Radar's searches; Proofline keeps no run log, D-09).
- Readers and writers: unchanged. Neither app adds a schema migration.
- Required: settings, key and data survive the update from 1.0.0 / 0.2.1.
- Acceptable loss: none.
- Remaining evidence gap: the update over a real install (scratch node, AC-007).

## Product Design Request Context

- Product Design request in the current input: `Not stated`.

## Product Design Findings

- N/A — no Product Design request.

## Supplemental Artifact Inventory

| Artifact Path | Owner | Purpose | Scope | Related IDs | Status | Approval |
| --- | --- | --- | --- | --- | --- | --- |
| `/tmp/ab77-sdk/` | Solution Designer | Unpacked SDK, contracts and devkit 0.1.1 / 0.1.2 for reading | Evidence only | — | Scratch; deleted at the end | N/A |

## Assumptions, Unknowns, And Risks

| ID | Type | Description | Why It Matters | Resolution / Owner | Status |
| --- | --- | --- | --- | --- | --- |
| RSK-001 | Risk | Nodes older than beta.14 are offered the update. There the SDK's posted link message is ignored, so a click does nothing, as before | The catalog cannot gate by AutoByteus version | The READMEs name beta.14; FU-001. Proofline's Copy link was removed by the founder's decision (requirements DEC-001, SR-002), so there is no fallback on older nodes | Open (follow-up) |
| UNK-001 | Unknown | Whether Lead Radar's real-node suite still needs a Codex login on beta.14 (autobyteus-55 is fixed since beta.13) | The founder's accounts must not be used | API/E2E; DEC-010 | Open |
| RSK-002 | Risk | Proofline's release file is built by CI at tag time, and its SHA-256 is not reproducible | The listing PR's `sha256` is known only after publishing | DEC-008 | Decided |

## Requirement Implications

- Proofline needs a code change, despite FU-749-01: the titles inside a node must be anchors.
- Proofline's release cannot pass its own CI on devkit 0.1.2 without moving the engine pin to beta.14. This is part of this ticket: without it, the ticket's release cannot be built.
- Three statements in Proofline's rule files become wrong (DESIGN.md:50, TESTING.md:9 and :19), and they need the founder's yes.
- The Lead Radar real-Tavily gate cannot be met from the test vault. Either it does not apply to a dependency-only release, or the founder provides a validation key. This is the founder's decision.

## Architecture Investigation Findings

2026-12-07, after SR-002 approval (design reading gate: `references/architecture-design.md`, `references/design-principles.md`, Proofline and Lead Radar `DESIGN.md`):

| Source | Observation | Established |
| --- | --- | --- |
| Proofline `src/page/chat.js:78-79` | A citation is `href="#ask-claim-…"` with `onclick: ev.preventDefault(); jumpTo(…)`. The SDK listener skips `defaultPrevented` events and links inside the page root, so citations never reach the host | Read |
| Proofline `src/page/links.js`, `dossier-view.js:22-23`, `run-view.js:76`, `fulltext.js:43`, `main.js:7,32,41`, `index.html:35,77,123`, `style.css:51,429-446` | The complete footprint of the copy workaround (the design's Removal plan) | Read (search for `copy`, `urlLine`, `src-url`, `node-note`, `src-title` in `src/` and `test/`) |
| `git show v0.2.0:src/page/run-view.js` | 0.2.0 named the builder `sourceLink` and already had `urlLine` | Read |
| Proofline `test/release-workflow.test.js:91` | The CI pin is matched by a pattern, not a fixed version | Read |
| Lead Radar `pnpm-workspace.yaml`, `package-lock.json:12-36` | npm lockfile at SDK 0.1.1; pnpm file only approves esbuild's build script | Read |

## Notes For Architecture Design

- Map SCN-001…SCN-005 to: Proofline `links.js` / `main.js` / `index.html` / CSS; both `package.json` and lockfiles; Proofline `ci.yml`; both READMEs; the release and listing steps.
- Verify the in-page citation anchors (`#ask-claim-…`) are never handed to the host: they resolve inside the page root, and their handler prevents the default.
