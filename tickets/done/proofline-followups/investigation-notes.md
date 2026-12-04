# Investigation Notes — Proofline 0.2.1 follow-ups (autobyteus-59)

## Investigation Meta

- Package: `proofline-followups`; Project Task `autobyteus-59` (Project `project_f34a9537-07d7-449a-b78f-16368f1aa619`)
- Repository: `AutoByteus/autobyteus-proofline`.
  - Worktree: `/home/autobyteus/workspace/.codex/worktrees/proofline-followups`.
  - Branch: `codex/proofline-followups`, from `origin/main` = `136fbfa`; no upstream set.
  - Finalization target: `origin/main`.
- Authorities read: solution-designer skill; `references/requirements-engineering.md`; the Task with its manager comment (2026-12-04); autobyteus-50's archived ticket (`tickets/done/autobyteus-application/`: follow-ups, DEL-13); the repository's `DESIGN.md`.
- Date: 2026-12-04

## Source Log

| Source | What it shows |
| --- | --- |
| `src/page/links.js` | `urlLine(url)` already shows each URL as `<code>` text plus a `Copy` button (autobyteus-50 D-07). `sourceLink` is an `<a target="_blank">` |
| `src/page/dossier-view.js` l.22-23, `run-view.js` l.76, `fulltext.js` l.31 | Claims, the sources list and the full-text papers show the title link and then the URL line with Copy |
| `src/page/chat.js` l.67-73 | Answer: inline cite numbers are `sourceLink`s; the claim cards below use `renderClaim`, so they carry the URL line |
| `src/frontend/index.html` l.34, l.75 | Notices: "…check the quotes." and "…check the quotes and open the sources." Nothing says that links cannot open inside AutoByteus |
| docs/custom-application-development.md (origin/personal, l.468) | In the node, the page's sandbox grants no popups and no top-level navigation. The origin is opaque (`null`) also when the URL is opened another way. Clipboard on a user action works |
| `src/backend/errors.js` l.6 | `KEY_NOT_SET` has one message, "…to run a dossier.", which the route, `ask` and `readFullText` all use |
| `src/page/main.js` `showStatus()` | `status` is read once at boot. `setup-note` is hidden when `keyState === 'SET'`, and nothing reads it again |
| `src/page/chat.js` l.102, `live-run.js` l.23, `fulltext.js` l.37 | Refusals: chat shows `data.message`; the run shows `e.message`; full text shows its own fixed "could not be read" text and drops the code |
| `test/browser-helper.test.js` l.163-190, `test/helpers/browser.js` | The retry test makes the first start a stand-in and the second a REAL Chrome (20 s bound); real page tests use 30 s × 2 attempts |
| DEL-13 (ci 47270799219) | The real Chrome's stderr carries `dbus/bus.cc … Failed to connect` lines stamped 05:02:25–05:02:32, then `DevTools listening` late. The run was 57 s against 28–35 s on others. A page test's real browser also needed its retry in that run |
| `git tag`, `npm view` (2026-12-04) | `v1.5.15-beta.10` (9ffd975a3b) carries autobyteus-46 and the engine side of `config` (devkit source in the tag). npm `@autobyteus/application-devkit` still only has `0.1.1`, without `config` |
| Task comment (manager) | 0.2.0 is published in the signed listing; Ryan runs beta.10. Update path: a 0.2.1 listing PR with a higher version; the manager runs "Release the listing" |

## Relevant Existing Behavior

| ID | Behavior | Evidence | Established |
| --- | --- | --- | --- |
| BEH-001 | Inside a node, every source title (claims, sources list, full text, chat cite numbers) is a link that does nothing when clicked: the sandbox has no popups. The URL text and its `Copy` button next to it work | links.js; docs l.468 | Read (autobyteus-50 API/E2E saw the page in the isolation frame) |
| BEH-002 | The notices tell the user to "open the sources" and do not say how, inside AutoByteus | index.html | Read |
| BEH-003 | A missing key refuses a chat question or a full-text read with "…to run a dossier." | errors.js; autobyteus-50 evidence API-12 | Observed (FU-006) |
| BEH-004 | After a refusal for a missing key, an open page does not show its setup note when the key was removed after the page loaded | main.js; API-05/API-11 log (`setup note shown after the refusal: false`) | Observed (FU-006) |
| BEH-005 | The browser-helper retry test fails when a runner takes over 20 s to start a real Chrome | DEL-13 | Observed (1 of 9 runs) |

## Assumptions, Unknowns, And Risks

| ID | Type | Description | Status |
| --- | --- | --- | --- |
| UNK-001 | Unknown | Why Chrome starts slowly on the runner. Locally, `DBUS_SESSION_BUS_ADDRESS=disabled:` cuts the dbus lines from 26 to 8 and the start from 0.21 s to 0.11 s. The runner's slowness is general (57 s against 28–35 s for the whole suite). The retry test gave its real start only 20 s with no retry left | Partly resolved (design-spec evidence) |
| UNK-002 | Unknown | Whether the page can tell that it is isolated | Resolved. Probe: with the node's CSP sandbox header, `self.origin` is `"null"`; without it, the URL's origin. The bootstrap has no host field |
| RSK-001 | Risk | FU-007 needs a devkit release with `config` on npm. That is a release decision outside this repository | Waiting |
| RSK-002 | Risk | FU-008 needs a real key in an installed Proofline. No agent has handled the key so far (autobyteus-50 DEC-003) | Needs user (DEC-001) |
