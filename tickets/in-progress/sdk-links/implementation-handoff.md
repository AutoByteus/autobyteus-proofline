# Implementation Handoff — autobyteus-77 (sdk-links)

## Upstream Artifact Package

Ticket folder (`T`): `/home/autobyteus/workspace/.codex/worktrees/proofline-sdk-links/tickets/in-progress/sdk-links/`

- Upstream review applicability and handoff-rule result: independent architecture review not selected (`Medium` / `Low`); direct implementation.
- Requirements doc: `T/requirements-doc.md` (SR-003)
- Investigation notes: `T/investigation-notes.md`
- Solution revision record: `T/solution-revision-record.md`
- Design spec: `T/design-spec.md`
- Supplemental task artifacts: `T/handoff.md` (the Task's constraints and who gives the word to publish), `T/follow-ups.md`
- Design review report: `N/A — not applicable`
- Architecture review revision record: `N/A — not applicable`
- Triggering rework report: `N/A`

## Current Implementation Summary

Both apps are built on Application SDK and devkit 0.1.2. In Proofline a source's title is now a link on every page, and the URL text, Copy link and node notice are gone. Lead Radar needs no code: the new frontend SDK is the whole fix.

| Repository | Worktree | Branch | Code commit | Base (`origin/main`, unmoved) | Version |
| --- | --- | --- | --- | --- | --- |
| Proofline | `/home/autobyteus/workspace/.codex/worktrees/proofline-sdk-links` | `codex/sdk-links` | `786a8fc` | `ff15308` | 0.2.2 |
| Lead Radar | `/home/autobyteus/workspace/.codex/worktrees/lead-radar-sdk-links` | `codex/sdk-links` | `246f0ca` | `06bf650` | 1.0.1 |

Nothing is pushed. No tag, release or listing change exists. Ticket documents are committed on the Proofline branch after `786a8fc` and touch only `T`.

- Implementation cycle: `Initial`
- Implementation revision record: `T/implementation-revision-record.md`
- Current implementation revision ID: `IR-001`
- Related solution revision IDs: `SR-003`
- Related architecture-review, code-review, API/E2E and delivery revision IDs: `N/A`
- Triggering finding IDs: `N/A`

**Where the code differs from the design's letter**

1. `sourceLink` sets `title` only when given one. The design's example line passes `title: undefined` for the sources list and full-text papers, which the browser shows as the tooltip "undefined". The shipped 0.2.1 does that today (IMP-01 run A). The page test now pins it.
2. `test/manifest.test.js` pins the version, so it moved to 0.2.2 (not in the design's file list).
3. `.src-item` lost `flex-direction: column; gap: 3px`, which only stacked the URL line under the title.
4. `TESTING.md` has more corrections than the design's three lines, all sentences this change made wrong (DEC-006): the standalone layer and the live-check bullet said the devkit has no configuration command (0.1.2 has `autobyteus-app config`, IMP-07); the "Building the node (until a release has it)" bullet is retitled; the "journey" bullet no longer asks for the node-notice and clipboard checks. **API/E2E owns this file: please check these.**
5. Lead Radar's lockfile root `license` went from `UNLICENSED` to `Apache-2.0`: npm synced it to what `package.json` already says.

## Routing Classification (Mandatory)

- Task size: `Medium`
- Architecture risk: `Low`
- Design classification section / evidence reference: `T/design-spec.md`, routing classification
- Classification confirmed or changed: `Confirmed`
- Evidence and rationale: two repositories; page, build and doc changes only. Rebuilt on 0.1.2, both backends and manifests are byte-identical to the base packages (IMP-05). No test outside the link area changed result. No escalation trigger from the design fired in what I could run; the scratch-node ones are API/E2E's to see.
- Selected route: `Direct API/E2E`
- Lightweight implementation self-review completed for the direct route: `Yes`
- New design impact or escalation trigger: `None`

## Reviewed Behavior Implementation Trace

| Behavior ID | Approved Change / Preserved Outcome | Implemented Production Path / Key Files | Result / Notes |
| --- | --- | --- | --- |
| BEH-001 | Lead Radar's links show AutoByteus's box on beta.14+ | `@autobyteus/application-frontend-sdk` 0.1.2 in `ui/app.js`; no source change | The built page posts the open-link message (IMP-06). The box itself is AC-002 |
| BEH-002 | Proofline titles are links everywhere; text, order and citations unchanged | `src/page/links.js` `sourceLink`; `dossier-view.js`, `run-view.js`, `fulltext.js`; `index.html`, `style.css`, `main.js` | Done (IMP-02, IMP-06, IMP-07). Tooltips: claim cards keep the full title; the other two lists have none, instead of "undefined" |
| BEH-003 | The evaluation footer link opens through the box; no Copy link | `index.html` (`data-copy` removed), `main.js` | Done (IMP-06 step 7) |
| BEH-004 | Standalone: links open a tab; no URL text or Copy link | Same page code; the SDK leaves standalone clicks to the browser | Done: nothing takes the click on the real standalone host (IMP-07). I did not watch a tab open |
| BEH-005 | Updates keep settings, key and data | No backend, migration or manifest change | Byte-identical backends (IMP-05). The update itself is AC-007 / AC-008 |
| BEH-006 | Releases on 0.1.2; Proofline CI on the beta.14 engine | `package.json`, lockfiles, `.github/workflows/ci.yml` | Done locally (IMP-02, IMP-03, IMP-04). The GitHub runner has not run |
| BEH-007 | Both READMEs name beta.14; Codex line gone; Proofline says sources are links | Both `README.md` | Done; no other claim changed (see FU-003) |

- Changes stayed within the requirements doc's Scope Guardrail: `Yes`

## Key Files Or Areas

- Proofline: `src/page/{links,dossier-view,run-view,fulltext,main}.js`, `src/frontend/{index.html,style.css}`, `test/{page,manifest}.test.js`, `.github/workflows/ci.yml`, `package.json`, `package-lock.json`, `README.md`, `DESIGN.md`, `TESTING.md`
- Lead Radar: `package.json`, `package-lock.json`, `README.md`

## Important Assumptions

- The AutoByteus host in beta.14 accepts the SDK's open-link message and shows the box. I checked what the page sends, not what the real host does with it.

## Known Risks

- Nodes older than beta.14 can install these versions and their links do nothing; Proofline there also loses Copy link (approved, DEC-001; FU-001; AC-010).
- The Proofline CI engine step was run with the arm64 AppImage; the runner's linux-x64 engine is unverified here.

## Task Design Health Assessment Implementation Check

- Reviewed change posture: `Behavior Change`, mostly removal
- Reviewed root-cause classification: `Legacy Or Compatibility Pressure`
- Reviewed refactor decision: `No Refactor Needed` beyond the removal
- Implementation matched the reviewed assessment: `Yes`
- If challenged, routed as `Design Impact`: `N/A`
- Evidence / notes: `links.js` is now one function; nothing reads `self.origin` any more.

## Legacy / Compatibility Removal Check

- Backward-compatibility mechanisms introduced: `None`
- Legacy old-behavior retained in scope: `No`
- Dead code in the touched files and modules removed: `Yes`
- Dead code found elsewhere, added to `follow-ups.md`: `None`
- Shared structures remain tight: `Yes`
- Canonical shared design guidance reapplied: `Yes`
- Deviations from a design principle: `None`
- Size guardrails: `Yes` (the change mostly deletes)
- Notes: FU-003 (a stale Proofline README sentence that REQ-005 keeps out of scope) and FU-004 (development-dependency advisories in Lead Radar) are my follow-ups.

## Persisted Data Transition Check

- Approved decision: `Not Affected`
- Design-spec decision reference: persisted data / data contract
- Implementation follows the approved decision: `Yes`
- Direct-use evidence: backends, manifests and Lead Radar's migration are byte-identical to the base packages (IMP-05)
- Migration implementation: `N/A`
- Deviation: `None`

## Environment Or Dependency Notes

- devkit 0.1.2 refuses an engine older than 1.5.15-beta.14 for `validate`, `dev`, `start` and `config`. I used the released `AutoByteus_personal_linux-arm64-1.5.15-beta.14.AppImage` (sha256 `2ddac35b…b336f`, equal to its `release.json`).
- This shell exports `NODE_ENV=production`; installs and `npm ls` need `env -u NODE_ENV` or `env -i`.
- No real key and no Codex login were used. Standalone runs had a scratch `HOME` and data folder and the fake `test-key-not-real`.

## Checks Run

Paths of evidence are under `T/evidence/`. Probe scripts are in `T/probes/`.

| Check ID | Command Or Steps | Commit Tested | Environment | Code It Exercises | Behavior / Criteria IDs | Result | Evidence Files | Look For |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| IMP-01 | Reproduction: `node --test test/page.test.js` with the new tests on the unchanged page | `ff15308` page, `786a8fc` tests | Linux aarch64, Node 22, Chromium 156 | `src/page/`, `src/frontend/` | AC-004 | `Fail` as expected | `IMP-01-page-tests-before.log` | `copy: 12`, `urlText: 11`; node case `+ []`; tooltips `'undefined'` |
| IMP-02 | `ci.yml` verify job from a fresh clone: `npm ci --include=dev`, `npm test`, key scan, build, engine `validate` | `786a8fc` | same, beta.14 engine | all of Proofline | AC-001, AC-004, AC-006 | `Pass` | `IMP-02-proofline-fresh-ci.log` | `# pass 123`, `# fail 0`, `# skipped 0`, `Package is valid` |
| IMP-03 | `release.yml` release job from fresh clones: real tag, wrong tag, stray file, no README, pre-release | `786a8fc` | same; recording `gh` | workflows, package step | AC-006 | `Pass` | `IMP-03-proofline-release-job.log` | `S1 exit=0 … S5 exit=0`; `proofline-0.2.2.tar.gz: OK` |
| IMP-04 | Lead Radar `check.yml` steps from a fresh clone, `sha256sum -c`, `tar -tzf` | `246f0ca` | same | all of Lead Radar except the gated e2e | AC-001, AC-006 | `Pass` | `IMP-04-leadradar-fresh-start.log` | `Tests  184 passed \| 20 skipped (204)` (same as base), `Package is valid`, `lead-radar-1.0.1.tar.gz: OK`, `./LICENSE` |
| IMP-05 | `npm ls`; search the released bundles; diff against the base packages | `786a8fc`, `246f0ca` | same | released files | AC-001 | `Pass` | `IMP-05-sdk-in-release-files.log` | `open-link … = 0` base, `= 1` new; only `ui/` files differ |
| IMP-06 | Built pages in a sandboxed frame under a stand-in host; click links; record messages to the host | base and new builds | same | `ui/app.js` of both apps | BEH-001..003 | `Pass` | `IMP-06-fake-host-clicks.log` | new: `autobyteus.application.ui.open-link` for source titles, middle click, footer; `"toHost":[]` for in-page links; base: nothing |
| IMP-07 | Rendered page (plain and node CSP header, 1280×900 and 390×844); standalone host with `config set-secret` | `786a8fc` content | same, devkit `start` | page, standalone | AC-004, BEH-004 | `Pass` | `IMP-07-rendered-page.txt`, `IMP-07-node-desktop.png`, `IMP-07-node-390x844.png`, `IMP-07-standalone-desktop.png`, `IMP-07-sources-list-before-after.png` | `"overflowX":false`, `"leftovers":0`, `"setupNoteShown":false`, `"defaultPrevented":false` |
| IMP-08 | `gitleaks git --log-opts=<base>..HEAD` | Proofline `ff15308..786a8fc` (with ticket commits), Lead Radar `06bf650..246f0ca` | same | the new commits | handoff constraint | `Pass` | — | `no leaks found` |

- Base merged this round: `No`
- Not run, and why: Lead Radar's real-node suite and both scratch-node journeys (AC-002, AC-003, AC-006's suite, AC-007, AC-010) are API/E2E's; AC-008 and AC-009 follow publishing and delivery; no live model run (no real key may be used).

## Frontend Rendered-Result Check

- Affected surfaces: Proofline claim cards, sources list, full-text papers, answer claims, evaluation footer, hero and result notices.
- Approved references: requirements UI section (titles look the same in a node and standalone; no horizontal overflow at 390×844); design spec.
- Existing design system reviewed: the page's own link style (accent, underline, `↗`), unchanged.
- Preview used: `TESTING.md` Page layer (test harness, plain and with the node's CSP header) and the Standalone host layer.
- Inspected: desktop and 390×844; hero, claims, sources list open, chat with papers open, evaluation footer; link clicks, middle click, in-page jumps.
- Issues found and corrected: the "undefined" tooltip. The sources-list arrow sits against the title with no space, exactly as in 0.2.1; unchanged.
- Check IDs and limitations: IMP-06, IMP-07. Not seen: the page inside a real node, the link box, a browser actually opening.

## Downstream Coverage Hints / Suggested Scenarios

- Scratch beta.14 node: the box for a claim title, a sources-list entry, a full-text paper, an answer claim and the footer; Cancel, Open, "Don't ask again"; a citation number must not raise the box.
- Middle click reaches the same box (the SDK handles `auxclick`).
- Update 0.2.1 → 0.2.2 and 1.0.0 → 1.0.1 over saved settings and key (AC-007); the beta.13 install (AC-010).
- The older node probe `tickets/done/proofline-followups/probes/api-59-node-probe.mjs` asserts the removed notice and Copy link: those checks must be replaced.

## API / E2E / Executable Coverage Investigation And Execution Still Required

AC-001 (confirm), AC-002, AC-003, AC-004 (confirm), AC-006 (checks, including Lead Radar's real-node suite with the Tavily stand-in, DEC-007), AC-007, AC-010. Scratch nodes and scratch data only; publish nothing.
