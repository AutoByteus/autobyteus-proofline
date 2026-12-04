# Implementation Handoff — Proofline 0.2.1 follow-ups (autobyteus-59)

## Upstream Artifact Package

- Upstream review applicability and handoff-rule result: direct route. Solution Designer classified the completed design Medium / Low ("Architecture Design Complete: autobyteus-59"); no independent architecture review. The handoff rule that matches this result sends it to `/api_e2e_engineer` (`task_size=Medium`, `architectural_risk=Low`, implementation-scoped validation and the lightweight self-review done).
- Requirements doc: `/home/autobyteus/workspace/.codex/worktrees/proofline-followups/tickets/in-progress/proofline-followups/requirements-doc.md` (SR-003: REQ-001..REQ-010, AC-001..AC-010)
- Investigation notes: `/home/autobyteus/workspace/.codex/worktrees/proofline-followups/tickets/in-progress/proofline-followups/investigation-notes.md`
- Solution revision record: `/home/autobyteus/workspace/.codex/worktrees/proofline-followups/tickets/in-progress/proofline-followups/solution-revision-record.md`
- Design spec: `/home/autobyteus/workspace/.codex/worktrees/proofline-followups/tickets/in-progress/proofline-followups/design-spec.md`
- Supplemental task artifacts: the designer's `handoff.md` (same folder); `follow-ups.md` (new, two rows, written by this role)
- Design review report: `N/A — not applicable`
- Architecture review revision record: `N/A — not applicable`
- Triggering rework report, revision record, or evidence, when applicable: `N/A` (first round)

## Current Implementation Summary

Proofline 0.2.1's code, tests and documents are done (REQ-001..REQ-006 and the version of REQ-007; the release, the update check, Ryan's run and FU-007 are delivery's and others).

- **Sources inside a node.** `src/page/links.js` reads `self.origin` once (`linksOpen`). Where it is `"null"` (the node's sandbox), a source's title is plain text (`sourceTitle`), never a link that opens nothing; every source shows its URL as selectable text with a **Copy link** button (`urlLine`) in the claims, the sources list and the full-text papers. Standalone, titles stay links (new tab, `noopener noreferrer`) and the URL line is there too. A node-only notice (one sentence under each existing notice) says to paste the link into a browser. An answer's citation number jumps to its claim card in the page, in a node and standalone.
- **Key messages.** `KEY_NOT_SET` names the refused action: "…(the setup page) to run a dossier." / "…to ask a question." / "…to read full papers." The code and `KEY_UNAVAILABLE` are unchanged. The full-text area shows that message on a key refusal (its fixed "could not be read" text stays for every other failure). After a key refusal (`KEY_NOT_SET`, `KEY_UNAVAILABLE`) from a run, a question or a full-text read, the page reads `status` again (`src/page/setup-status.js`), so the setup note appears or goes to match the key.
- **Browser start.** `test/helpers/browser.js` starts the browser with `DBUS_SESSION_BUS_ADDRESS=disabled:` and a default start bound of 45 s. The two retry tests spend a start on purpose with `attempts: 3` and the default bound, so the real browser keeps 2 × 45 s, as a page test does.
- **Version** 0.2.1; `DESIGN.md`, `README.md`, `TESTING.md` state the changed texts and bounds.

- Implementation cycle: `Initial`
- Implementation revision record: `/home/autobyteus/workspace/.codex/worktrees/proofline-followups/tickets/in-progress/proofline-followups/implementation-revision-record.md`
- Current implementation revision ID: `IR-001`
- Related solution revision IDs: `SR-003`
- Related architecture-review revision IDs: `N/A`
- Related code-review revision IDs: `N/A`
- Related API/E2E revision IDs: `N/A`
- Related delivery revision IDs: `N/A`
- Triggering finding IDs: `N/A`

## Routing Classification (Mandatory)

- Task size (`Small`/`Medium`/`Large`): `Medium`
- Architecture risk (`Low`/`High`): `Low`
- Design classification section / evidence reference: `design-spec.md` "Task Size And Architectural Risk"
- Classification confirmed or changed: `Confirmed`
- Evidence and rationale for confirmation or change: 25 files, 303 insertions and 74 deletions (`evidence/IMP-05-scope-and-preservation.log`), all inside the owners the design names; one new module (`setup-status.js`, 20 lines), which is the design's. The data contract changed only in one message text (the same codes and the same `MESSAGES` keys); no change to the manifest, the configuration fields, the workflows, the route set, the sandbox, or the pipeline (all "unchanged" in IMP-05). Nothing found during implementation touches an escalation trigger.
- Selected route (`Direct API/E2E`/`Code Review`/`Solution Designer`): `Direct API/E2E`
- Lightweight implementation self-review completed for the direct route: `Yes`. I re-read the whole source diff against `DESIGN.md` and the design principles: one owner for each of what the page shows of a source (`links.js`), the status (`setup-status.js`) and every message (`errors.js`); dependencies point one way (`setup-status.js` imports only `dom`, `state` and the shared model name; no cycle); no dead code left (`sourceLink` and `showStatus` removed; the `reject`-then-`catch` detour in `fulltext.js` replaced by one `unread` helper); no new storage, popup, navigation, transport or absolute URL (`test/isolation.test.js` passes; IMP-05 scans for the forbidden calls); every new behavior has a test that fails when the line is broken (IMP-02). Two things the review changed: a guard `Object.hasOwn(KEY_NOT_SET_FOR, action)` instead of `in` (an inherited property name could not pass as an action), and the two CSS touches after looking at the screenshots (below).
- New design impact or escalation trigger: `None`

## Reviewed Behavior Implementation Trace

| Behavior ID | Approved Change / Preserved Outcome | Implemented Production Path / Key Files | Result / Notes |
| --- | --- | --- | --- |
| BEH-001 | No dead click inside a node; each source shows its URL as text with **Copy link**; standalone titles stay links; quote, verified mark and title shown as today | `src/page/links.js` (`linksOpen`, `sourceTitle`, `urlLine`, label), `dossier-view.js` (claims), `run-view.js` (sources list), `fulltext.js` (papers), `chat.js` (citations), `style.css` (`.src-title`, no ↗ on a plain title) | Page tests 8 and 9 (normal and sandboxed page); IMP-04 screenshots; standalone host IMP-07 (21 title links, 21 URL texts, label "Copy link") |
| BEH-002 | Inside AutoByteus the page says how to open a source; standalone the notices stay as shipped | `src/frontend/index.html` (two `.node-note` paragraphs, `hidden`), `src/page/main.js` (`note.hidden = linksOpen`) | The two existing notices are unchanged byte for byte (IMP-05: the diff of `index.html` has only the two added lines; the sentence counts); shown in the sandboxed page, hidden in the normal one (tests 8, 9) |
| BEH-003 | The missing-key message names the refused action; where to enter the key is unchanged | `src/backend/errors.js` (`KEY_NOT_SET_FOR`, `toProoflineError(err, {action})`), `commands.js` (`'ask'`, `'readFullText'`), `dossier-route.js` (`'run'`) | `test/errors.test.js`, `commands.test.js`, `dossier-route.test.js`; page test 10 uses the backend's own messages; the real backend under the standalone host gives all three (IMP-07) |
| BEH-004 | After a key refusal the page reads the status again; the note is hidden when the key is set | `src/page/setup-status.js` (`refreshSetupStatus`, `isKeyRefusal`), called from `live-run.js`, `chat.js`, `fulltext.js`; boot in `main.js` | Page test 10 (run, full text, question, KEY_NOT_SET and KEY_UNAVAILABLE, the note up and down; a non-key failure does not read the status); IMP-02 M6..M10 |
| BEH-005 | Tests do not fail because a runner is slow to start a browser; the helper's guarantees stay | `test/helpers/browser.js` (env, 45 s), `test/browser-helper.test.js` (`attempts: 3` + default bound; env test) | Helper tests 1..12 pass; the "nothing left running" tests are untouched and pass. The cause on the runner is inferred, not proven (design: Investigation Evidence) |
| REQ-003 | Page isolation unchanged | no new storage, popup, navigation, transport or absolute URL; `target: '_blank'` only in `links.js`; no `window.open` | `test/isolation.test.js` (5 tests); page tests 8, 9 stub `window.open` and compare `location.href` before and after a citation click: 0 opened, not moved; IMP-05 scan |
| Preserved | Pipeline, sources, quote check, evaluation view and wording, manifest and configuration, workflows, run budgets, contract C1..C6 except one message text | not touched | IMP-05: every listed path "unchanged"; same `MESSAGES` keys |

- Changes stayed within the requirements doc's Scope Guardrail: `Yes`

## Key Files Or Areas

- `src/page/links.js`, `src/page/setup-status.js` (new), `src/page/{chat,fulltext,live-run,main,dossier-view,run-view}.js`, `src/frontend/{index.html,style.css}`
- `src/backend/{errors,commands,dossier-route}.js`
- `test/page.test.js`, `test/page/harness-entry.js`, `test/{errors,commands,browser-helper,manifest}.test.js`, `test/helpers/browser.js`
- `package.json`, `package-lock.json`, `DESIGN.md`, `README.md`, `TESTING.md`

## Important Assumptions

- **Decisions made while implementing, all inside the design:**
  1. A claim card in an answer has the id `ask-claim-<answer number>-<n>`, not `ask-claim-<n>` as the design sketched. Two answers in one thread would repeat `ask-claim-1`. A citation is an `<a href="#ask-claim-…">` whose click scrolls to the card, focuses it (`tabindex="-1"`) and does not change the address (`preventDefault`; `main.js` reads `#eval` from it).
  2. The node notice is one sentence in two places, under the hero notice (hidden in the compact hero like that notice) and under the results notice, both `class="node-note"`. DEC-003's text is exact: "Links can't open from inside AutoByteus: use Copy link and paste it into your browser."
  3. The cited claim card gets a faint tint while it has focus (`.chat-thread .claim:focus`), so the jump is visible when the card was already on screen.
  4. A plain title uses `.src:has(> .src-title)::after { content: none }` to drop the ↗ that promises a link. In a browser without `:has` the arrow stays after a plain title (cosmetic; the node's browser has `:has`).
  5. `copyButton`'s label is "Copy link" everywhere, so the evaluation footer's button also reads "Copy link".
  6. `test/manifest.test.js` pinned the package version: it now pins 0.2.1. The release-workflow tests use a fixture package at 0.2.0 on purpose and are unchanged.
- `self.origin` is `"null"` in the node's frame: measured by the designer with the node's CSP header and re-measured here in the page test (test 9 asserts it). A real frame in a real node is the end proof (API/E2E).
- `RELEASE.md` is not touched: the release steps are delivery's.

## Known Risks

- The clipboard inside the node's real sandboxed frame is not proven here: the page tests stub `navigator.clipboard.writeText`, and a headless page cannot show the real permission. The docs say the clipboard works on a user action; the page falls back to `execCommand('copy')` and to "Select the link and copy it". Only a node proves it.
- The D-Bus cause of slow browser starts is inferred from DEL-13 and a local measurement, not proven on the runner. The bound (45 s) is the guard whatever the cause; no test pins the number (IMP-02 M17).
- The evaluation footer link is still a dead click inside a node (FU-001), and the setup note's fixed sentence names only "run a dossier" (FU-002). Both are in `follow-ups.md`.
- `test/page.test.js` is 273 lines (the project's size rule is under 300). The next page test should go into its own file.

## Task Design Health Assessment Implementation Check

- Reviewed change posture: the design carries no separate assessment; it extends the owners that exist (`links.js`, `errors.js`, `browser.js`) and moves one function into one new owner.
- Reviewed root-cause classification: the dead title links, the action-blind message and the single status read are all gaps in the owners of those concerns, not a symptom elsewhere.
- Reviewed refactor decision (`Refactor Needed Now`/`No Refactor Needed`/`Deferred`): `No Refactor Needed` beyond the design's removals (`sourceLink`, `showStatus`).
- Implementation matched the reviewed assessment (`Yes`/`No`): `Yes`
- If challenged, routed as `Design Impact` (`Yes`/`No`/`N/A`): `N/A`
- Evidence / notes: IMP-05.

## Legacy / Compatibility Removal Check

- Backward-compatibility mechanisms introduced: `None`
- Legacy old-behavior retained in scope: `No`
- Dead code in the touched files and modules removed (Core Principle 7): `Yes` (`sourceLink`, `showStatus`, the `Promise.reject` detour in `fulltext.js`; IMP-06 greps the built package for `sourceLink` and the old label: 0 files)
- Dead code found elsewhere, added to `follow-ups.md`: None
- Shared structures remain tight (no one-for-all base or overlapping parallel shapes introduced): `Yes`
- Canonical shared design guidance was reapplied during implementation, and file-level design weaknesses were routed upstream when needed: `Yes`
- Deviations from a design principle decided during implementation, each with the principle and why the reason holds for this case: `None`
- Changed source implementation files stayed within proactive size-pressure guardrails: `Yes` (the largest changed source file is `src/page/chat.js`, 148 lines; the project's limit is 300)
- Notes: none.

## Persisted Data Transition Check (When Applicable)

- Approved decision: `Not Affected`
- Design-spec decision reference: `design-spec.md` "Data Contract" (Persisted data: `Not Affected`; the update keeps the platform-owned configuration, REQ-008, observed by delivery)
- Implementation follows the approved decision without an unapproved migration or version-specific runtime fallback: `Yes`
- Direct-use evidence or discard/rebuild result, when applicable: no stored value, field or key is read or written differently; `settings.js` is unchanged (IMP-05).
- Migration implementation and focused checks, only when `Migration Required`: `N/A`
- Deviation from the reviewed transition decision: `None`

## Environment Or Dependency Notes

- Clean copy of the commit for every check: `git archive 19077b6 | tar -x -C /tmp/proofline-clean-59`, then `npm ci --include=dev` (the shell has `NODE_ENV=production`, so the commands that need devDependencies run under `env -u NODE_ENV`). Linux aarch64 container, Node v22.23.5, npm 10.9.9, Chromium from the PATH.
- The engine for `validate` and the standalone host is AutoByteus **1.5.15-beta.10** (the node release this ticket targets), downloaded from the release page into `/tmp/proofline-engine-b10`, SHA-256 `5baf851c…1511` equal to its `release.json` (IMP-03). `/tmp` is shared and may be wiped: download again with `gh release download v1.5.15-beta.10 --repo AutoByteus/autobyteus-workspace --pattern 'AutoByteus_personal_linux-arm64-1.5.15-beta.10.AppImage*'` and `--appimage-extract`.
- `node scripts/check-secrets.mjs --tree` needs a git checkout (it lists files with git): it ran in the worktree, not in the archive copy.
- Scripts I used for the evidence are in `/tmp/proofline-evid59/` (outside the repository): `shots.mjs`, `focus.mjs`, `standalone.mjs`, `mutate.sh`.

## Checks Run

All on commit `19077b67dafde4147b875920fa549ddc642d3baa`, in a clean copy unless the row says otherwise. Evidence files are in `evidence/` of this folder.

| Check ID | Command Or Steps | Commit Tested | Environment | Code It Exercises | Behavior / Criteria IDs | Result (`Pass`/`Fail`) | Evidence Files | Look For |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| IMP-01 | `env -u NODE_ENV npm test` | `19077b6` | Linux aarch64, Node 22.23.5; Chromium | whole repository: backend, page (real page modules in a headless browser, scripted client), helper, isolation, manifest, release workflow | BEH-001..BEH-005, REQ-001..REQ-006, AC-001..AC-006 (page and backend parts) | Pass | `IMP-01-npm-test.full.log`, `IMP-01-npm-test.excerpt.txt` | `# tests 123`, `# pass 123`, `# fail 0`, `# skipped 0`; the three new page subtests ("a page with its own origin", "inside a node", "a key refusal names the refused action"); the new helper test ("the browser starts without D-Bus"); the one `# browser helper: started on attempt 2 of 3 after: …the first start fails` line is the helper's own test (no other `# browser helper:` line = no recovered start in this run) |
| IMP-02 | `/tmp/proofline-evid59/mutate.sh`: 17 one-line changes of production code (or the helper) in a scratch copy, the named test file run, the file restored and compared with the commit | `19077b6` | same | the lines the new tests must catch | BEH-001..BEH-005 | Pass (15 caught; 2 explained) | `IMP-02-mutations.log` | "15 of 17 mutations are caught"; M13 equivalent mutant (no `action` gives the run message); M17 the 45 s number is not pinned on purpose; every row ends `restored` |
| IMP-03 | `env -u NODE_ENV npm run build`; `npx autobyteus-app validate --package-root dist/importable-package --autobyteus /tmp/proofline-engine-b10/squashfs-root` | `19077b6` | beta.10 engine | the built package | REQ-003; preserved manifest | Pass | `IMP-03-build-validate.log` | `Using AutoByteus 1.5.15-beta.10`, `Package is valid: …/dist/importable-package`, `validate exit=0` |
| IMP-04 | `shots.mjs` and `focus.mjs`: the harness page served normally and with the node's `Content-Security-Policy: sandbox allow-scripts allow-forms allow-modals`, at 1280×900 and 390×844: hero, claims, sources list, notice, chat answer, a citation click | `19077b6` | headless Chromium | page, markup, style | BEH-001, BEH-002, AC-001 (page part), AC-002 | Pass | `IMP-04-rendered-dom-report.txt`, `IMP-04-node-desktop-{1-hero,2-claims,3-sources-notice,5b-citation-focus}.png`, `IMP-04-node-mobile-{1-hero,2-claims,4-chat}.png`, `IMP-04-normal-desktop-{2-claims,3-sources-notice}.png`, `IMP-04-normal-mobile-3-sources-notice.png` | in the report: `node-*` `"origin": "null"`, `"srcTitles": 8`, `"nodeNotesShown": 1`, `"anchorsTarget": 1` (the evaluation footer link, FU-001), `"overflowX": false`; `normal-*` `"srcTitles": 0`, `"nodeNotesShown": 0`, `"anchorsTarget": 9`; `browser console problems: []`; the focus report `"bg":"rgb(230, 244, 241)"` |
| IMP-05 | `git diff 136fbfa 19077b6` over the changed and the preserved paths; notice sentences counted; `MESSAGES` keys compared; scan for forbidden calls | `19077b6` | worktree (git) | scope and preservation | REQ-003, preserved behavior, AC-002 (text diff), AC-003 | Pass | `IMP-05-scope-and-preservation.log` | every preserved path `unchanged`; `index.html` diff: two `+` lines, no `-` line; `same MESSAGES keys`; `lines changed in src/backend/index.js (composition): 0`; no forbidden call; `target: '_blank'` only in `links.js` |
| IMP-06 | key scan of the repository (`node scripts/check-secrets.mjs --tree`) and of the built package; file names; contents of the built package | `19077b6` | worktree and clean copy | whole repository, `dist/importable-package` | secrets rule | Pass | `IMP-06-scans-and-package.log` | `no secret values found`; `checked 16 package files; key-shaped values: 0`; file-name markers empty; the bundle carries `run a dossier`, `ask a question`, `read full papers`, `action: "ask"`, `action: "readFullText"`, `action: "run"`; `sourceLink` 0 files |
| IMP-07 | the devkit's standalone host on the beta.10 engine (`cli.js start --port 43187 --data-dir <scratch>`), real backend, **no key**; `standalone.mjs` drives the page: a run, a saved example, its full text, a question | `19077b6` | host started and stopped by PID | the devkit bundle of the page, the real backend, the real status query | BEH-003, BEH-004, AC-004 (real backend, no key) | Pass | `IMP-07-standalone-no-key.log`, `IMP-07-standalone-{1-boot,2-run-refused,3-question-refused}.png` | `run refused: {"error":"Enter your … (the setup page) to run a dossier."…}`; `full text: {"ftStatus":"Enter your … to read full papers."}`; `question refused: {"note":"!Enter your … to ask a question.",…"setupNoteShown":true}`; `"titleLinks":21`, `"urlTexts":21`, `"copyLabels":["Copy link"]`; `console problems: []` |

- Base merged this round: `No`
- Not run, and why (left to API/E2E, gated, needs a live system):
  - The node journey on a beta.10 node (the real sandboxed frame, the real clipboard in it, a citation click, the notice, the key removed and set again while the page is open; AC-001, AC-003, AC-005 node parts). `TESTING.md` "Choosing The Layer": `src/page/` and `src/backend/` changed.
  - The update path from 0.2.0 (REQ-008), the release, the listing PR (REQ-007), Ryan's real-model run (REQ-009, DEC-001), FU-007 (REQ-010): delivery and others.
  - AC-006 "CI is green on several consecutive runs": needs the push and CI runs.
  - A keyed run of any kind: no agent holds a key; the page tests use the backend's messages and a scripted client.

## Frontend Rendered-Result Check (When Applicable)

- Affected surfaces / journeys: the dossier (claims), the sources list, the full-text list, the chat answer with its citations, the hero and results notices, the setup note, the full-text status line.
- Approved UI/UX, interaction, requirement, or design references: REQ-001, REQ-002, DEC-003 (button "Copy link", the notice sentence), DEC-004 (plain title in a node). No Product Design.
- Existing design system, shared components, and adjacent product surfaces reviewed: the shipped `style.css` (the `.src`, `.copy`, `.src-url`, `.notice`, `.r-notice`, `.setup-note` rules), the existing citation chip (`.cite`) and claim card.
- Testing guideline or development / preview instructions and rendered surface used: `TESTING.md` page test layer; the page test harness bundled by esbuild and served over HTTP twice (normal and with the node's sandbox header); the devkit standalone host for the real bundle.
- States, layouts, viewports, and interactions inspected: standalone and sandboxed page; 1280×900 and 390×844; hero, claim cards (verified and unverified), sources list, the end of the page with both notices, the chat answer, the citation click (with and without focus emulation), the key refusal on a run, a full-text read and a question.
- Visual or interaction issues found and corrected: (1) the node notice sat under the hero notice without its indent: it is now aligned with the notice's text (22 px, the icon and its gap); (2) the cited claim's tint filled the card edge to edge, so the ✓ touched the edge: a 6 px spread of the same tint now surrounds it without moving the layout; (3) a plain title wraps instead of being cut with an ellipsis, because a title with no link should stay readable (the full title is also its tooltip).
- Check IDs with the supporting evidence, and remaining unverified states or limitations: IMP-04, IMP-07. Not verified: the page inside a real node frame; Safari and Firefox (headless Chromium only, as `TESTING.md` says); a screen reader (the citation anchor has an `aria-label` "Source n: <title>"; not read aloud here).

## Downstream Coverage Hints / Suggested Scenarios

- **Node, beta.10, the package built from `19077b6` (or the release):**
  - Open a dossier (a saved example is enough, no key needed): every claim and every entry of the sources list shows a plain title, the URL as text and "Copy link". Click each title: nothing opens and nothing looks like a link. Press "Copy link" and paste: the text equals the URL (the real clipboard in the frame is the thing only the node proves).
  - The notice "Links can't open from inside AutoByteus: use Copy link and paste it into your browser." is shown under the results notice (and under the hero notice on the first screen), and is not shown when the same files run standalone.
  - Ask a question with a key set (fake key, scripted model service as the node journey does): the answer's number leads to its claim card; the card holds title, quote, URL text and Copy link.
  - No key, or the key removed while the page is open: a run, a full-text read and a question each show a message naming their action; the setup note shows after the first refusal; after the key is entered again and the next refusal, it is hidden (`KEY_UNAVAILABLE` is the easy way to get a refusal with the key set: a vault that cannot be read).
  - The sandbox is unchanged: the frame's `sandbox` attributes and the CSP header; no popup, no navigation.
- **Standalone** (`cli.js start`): titles are links that open the source in a new tab; the notice is not shown.
- The earlier node journey (`tickets/done/autobyteus-application/probes/api-node-probe.mjs`) does not assert the changed texts (I grepped it and the live test for the old message and label: no match), but it exercises the page: rerun it.
- Do not edit this ticket's durable tests to fit the code; if one is wrong, route it back.

## API / E2E / Executable Coverage Investigation And Execution Still Required

Required (not done here): the node journey of "Downstream Coverage Hints" on beta.10 with the package from this commit; the CI result on the pushed branch (several consecutive runs for AC-006); the update-path check, release and listing are delivery's (REQ-007, REQ-008). Ryan's own real-model run (REQ-009) and FU-007 wait as recorded in the requirements.
