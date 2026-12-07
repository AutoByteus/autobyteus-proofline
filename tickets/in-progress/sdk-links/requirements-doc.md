# Requirements Document — autobyteus-77 (sdk-links)

## Document Status

- Status: `Ready for Approval`. DEC-006 and DEC-007 need the founder.
- Current solution revision ID: `SR-001`
- Package identifier: `sdk-links`
- Request / ticket: Project Task `autobyteus-77`, "Lead Radar and Proofline: rebuild on Application SDK 0.1.2 and release, so their links open in the browser"
- Requested by: `/project_task_manager` (run `project_task_manager_5def73d0ea524e15bf96b1b228286a1b`), relaying the founder's go
- Requirements owner: Solution Designer
- Date: 2026-12-07
- Approved by and reference: pending
- Exact approved requirements baseline / solution revision: pending (SR-001)
- Behavior-defining supplements: none

## Problem And Desired Outcome

- Problem: links inside both published apps do nothing inside AutoByteus.
  - AutoByteus 1.5.15-beta.14 (autobyteus-749) opens an app's links once the app is built with Application SDK 0.1.2.
  - Lead Radar 1.0.0 and Proofline 0.2.1 are built with 0.1.1.
  - Proofline also renders its source titles as plain text inside a node, so a rebuild alone would not give it links.
- Affected actors: an AutoByteus owner who installs or updates either app and clicks a link in it.
- Desired outcome:
  - Lead Radar 1.0.1 and Proofline 0.2.2 are built with SDK and devkit 0.1.2 and released through each repository's own process.
  - Their catalog entries are updated through one listing pull request.
  - On AutoByteus beta.14 or later, every outside link in either app shows AutoByteus's link box, and Open opens it in the browser.
- Observable definition of success: the Task's "Done when" (AC-001…AC-009).

## Relevant Current And Desired Behavior

| Behavior ID | Kind | Related Scenario IDs | Evidence-Backed Current Behavior | Desired Behavior | Intentionally Preserved Behavior | Investigation Evidence |
| --- | --- | --- | --- | --- | --- | --- |
| BEH-001 | User | SCN-001 | Lead Radar inside a node: a lead title or a company's Source opens nothing | On beta.14+, the click shows AutoByteus's link box; Open opens it in the browser | Link targets, `rel=noopener noreferrer`, the page's look; the sandbox | Source Log: `results-renderer.ts`, SDK 0.1.2 |
| BEH-002 | User | SCN-002 | Proofline inside a node: source titles are plain text; URL text and Copy link beside them; the notice says links can't open | Titles are links everywhere (claims, sources list, full-text papers). URL text and Copy link stay. The notice is reworded as a fallback hint (DEC-002) | Copy link's behavior; citations jump to their claim card; titles' text and order | `links.js`, `main.js:41`, `page.test.js:200` |
| BEH-003 | User | SCN-002 | Proofline evaluation footer link: a dead click inside a node | It opens through the link box like any source | Its Copy link button | `index.html:123`, `main.js:32` |
| BEH-004 | User | SCN-003 | Proofline standalone: titles are links that open a tab; no notice | Unchanged | All of it | `page.test.js:183` |
| BEH-005 | Operational | SCN-004 | The catalog lists Proofline 0.2.1 and Lead Radar 1.0.0 | It lists 0.2.2 and 1.0.1. An installed app is offered the update, and updating keeps its settings, key and data | `requires` unchanged; the signed-listing process (the manager runs "Release the listing") | `applications-listing.json` |
| BEH-006 | Operational | SCN-005 | Releases are built on SDK 0.1.1. Proofline CI validates with the beta.8 engine | Releases on 0.1.2. Proofline CI validates with the beta.14 engine, which devkit 0.1.2 needs | Each repository's release steps and gates; no publish before the manager's word | `ci.yml:16`, devkit `controller.js:32` |
| BEH-007 | User | SCN-006 | Lead Radar README names beta.10 and a Codex-only setup line; Proofline README names no version and says inside AutoByteus a page cannot open links | Both state AutoByteus v1.5.15-beta.14 or later. The Codex line is gone. Proofline's link paragraph describes the new behavior | All other product claims as shipped | READMEs |

## Stakeholders, Actors, And Outcomes

| Actor / Stakeholder | Goal Or Responsibility | Required Outcome | Important Constraint |
| --- | --- | --- | --- |
| AutoByteus owner (app user) | Open a lead or a source from the app | The link opens in the browser after AutoByteus asks | On an older AutoByteus, Proofline still offers Copy link |
| Founder | Decides publishing and rule files | Nothing is published before his word; rule files change only with his yes | His nodes, agents, accounts and browser are never used |
| Project Task Manager | Coordinates; runs "Release the listing" | Told when both apps are ready to publish | — |

## Scope Guardrail (Mandatory)

### In-Scope Use Cases

| Use-Case ID | Use Case | Related Scenario IDs |
| --- | --- | --- |
| UC-001 | Open a Lead Radar link from inside AutoByteus | SCN-001 |
| UC-002 | Open a Proofline source or evaluation link from inside AutoByteus, or copy it | SCN-002, SCN-003 |
| UC-003 | Update both apps from the list (or a file), keeping settings, key and data | SCN-004 |
| UC-004 | Build, check and prepare both releases and the listing PR; publish on the manager's word | SCN-005 |
| UC-005 | Read the install requirements in both READMEs | SCN-006 |

### Out Of Scope

- The other Proofline follow-ups (autobyteus-66: FU-001…FU-004, AC-010) and auto-updates (autobyteus-67). Exception: one that turns a release check red is handled here and reported.
- Any AutoByteus host change: the link box, the checks, the desktop hand-off and the catalog's lack of a minimum-version field (FU-001).
- Lead Radar's stale sentences outside the README (FU-002).
- New link behavior in either app, such as buttons that call `openExternalLink`.

### Non-Goals

- Making links work on AutoByteus older than beta.14.
- Proving the packaged desktop window's hand-off to a real system browser (DEC-009).

### Preserved Behavior Boundary

- BEH-004 as a whole; the preserved columns of BEH-001…BEH-003, BEH-005 and BEH-006.
- Every product claim the READMEs and pages make today, except the statements about links and the minimum version (REQ-005).
- The page sandbox: no storage, no popups, no URL into the node (Proofline DESIGN.md "Page isolation"; `test/isolation.test.js`).

### Prerequisites

None. AutoByteus beta.14 and SDK 0.1.2 are published.

### Review Authority

- Every blocking `Design Impact` or implementation-correction finding must cite an approved requirement, acceptance criterion, or preserved-behavior ID that it protects.
- A finding that would introduce new product behavior, policy, threat model, migration obligation, compatibility promise, or operational contract is a `Requirement Gap`; it requires explicit user approval before becoming authoritative.
- An adjacent concern outside the approved boundary may be recorded as a non-blocking risk, recommendation, or follow-up. It is not a required design correction, unless it is a prerequisite.
- A downstream reviewer comment does not amend this requirements basis.

## Requirements

| Requirement ID | Requirement | Related Behavior IDs | Priority | Rationale | Feasibility Evidence | Source / Decision |
| --- | --- | --- | --- | --- | --- | --- |
| REQ-001 | Both apps are built with `@autobyteus/application-frontend-sdk`, `-backend-sdk` and `-devkit` 0.1.2 (`^0.1.2`, lockfile at 0.1.2). The released files contain the 0.1.2 frontend SDK | BEH-001, BEH-002, BEH-006 | Must | 0.1.2 carries the link hand-off | SDK source read (Source Log) | Task 1 |
| REQ-002 | Inside a node on beta.14+, a click on any outside `http(s)` link in either app (Lead Radar: lead title, company Source; Proofline: claim source title, sources list, full-text papers, evaluation footer) reaches AutoByteus. AutoByteus shows its link box, and Open opens the link in the browser | BEH-001…BEH-003 | Must | The Task's goal | 749 delivered and tested the host side; the SDK listener covers plain anchors | Task; DEC-001 |
| REQ-003 | Proofline shows each source's title as a link inside a node and standalone. Each source keeps its URL as selectable text with Copy link, and the evaluation footer keeps its Copy link. Inside a node only, the page shows the fallback note of DEC-002 in place of the old notice. A citation number still leads to its claim card and opens nothing | BEH-002, BEH-003, BEH-004 | Must | Links must work; older nodes still need a way to open a source | N/A | Task; DEC-001, DEC-002 |
| REQ-004 | Proofline is released as 0.2.2 and Lead Radar as 1.0.1, each through its own repository's release process. The listing entries carry these versions, their `packageUrl` and `sha256`, and unchanged `requires` | BEH-005, BEH-006 | Must | A higher version is offered as an update | Listing doc, `check-listing.mjs` | Task 1–2; DEC-003, DEC-008 |
| REQ-005 | Both READMEs state that the app needs AutoByteus v1.5.15-beta.14 or later. Lead Radar's README loses the line "Until AutoByteus fixes it (autobyteus-55) …". Proofline's README describes the links as they now behave. No other product claim changes | BEH-007 | Must | The Task; devkit minimum | devkit source | Task 3; DEC-004 |
| REQ-006 | Each repository's own release checks pass on the release commit. For Proofline this includes CI's `validate` with an engine of at least beta.14 | BEH-006 | Must | devkit 0.1.2 refuses an older engine | devkit `controller.js:32` (Read) | DEC-005, DEC-007 |
| REQ-007 | Nothing is published before the manager's word: no release tag pushed, no GitHub release, no listing merge. The listing PR is open and both release files are ready, and the manager is told "ready to publish" | BEH-005, BEH-006 | Must | The Task's first instruction | N/A | Task |
| REQ-008 | Updating an installed Lead Radar 1.0.0 to 1.0.1 and Proofline 0.2.1 to 0.2.2 keeps each app's saved settings, the key entered on its setup page and its data | BEH-005 | Must | Users must not lose work or reconfigure | autobyteus-59 AC-008 did it for 0.2.0 → 0.2.1 | Task "Done when" |
| REQ-009 | Proofline's rule files say what the page now does (DESIGN.md "Page isolation"; TESTING.md engine version and the page test's node variant), in the founder-approved wording | BEH-002, BEH-006 | Must, if the founder says yes | A rule that describes removed behavior misleads the next change | N/A | DEC-006 (Needs user) |

## Acceptance Criteria

| Acceptance-Criteria ID | Related Requirement IDs | Related Behavior / Scenario IDs | Preconditions / Trigger | Observable Expected Outcome | Important Alternate Or Failure Outcome | Verification Intent |
| --- | --- | --- | --- | --- | --- | --- |
| AC-001 | REQ-001 | BEH-006 | The release commit of each repository | `npm ls` shows the three packages at 0.1.2; the built page bundle contains the 0.1.2 link hand-off | — | Implementation and API/E2E: `npm ls`; a search of the built bundle |
| AC-002 | REQ-002 | SCN-001 | Lead Radar 1.0.1 installed from the built file on a scratch beta.14 node; a search with stand-in model and Tavily has produced leads | A click on a lead title shows AutoByteus's box with the lead's address. Cancel opens nothing. Open opens it once (the desktop's system-browser request is observed by a recording stand-in, DEC-009; a desktop browser through remote access opens one tab). After "Don't ask again for Lead Radar", the next link (a company's Source) opens without the box | The Lead Radar page stays as it was | API/E2E, scratch node (Project Desktop Validation and Browser) |
| AC-003 | REQ-002, REQ-003 | SCN-002 | Proofline 0.2.2 installed from the built file on a scratch beta.14 node; a saved example dossier and a full-text read | The same box, Open and "Don't ask again for Proofline" outcomes for a claim's source title, a sources-list entry, a full-text paper and the evaluation footer link. Copy link copies the URL. A citation number leads to its claim card, and the box does not appear | — | API/E2E, scratch node |
| AC-004 | REQ-003 | SCN-002, SCN-003 | Proofline's page test, served as a node serves it (sandbox CSP header) and as a standalone page | Node: every source title is an `<a target=_blank rel="noopener noreferrer">` with its URL; URL text and Copy link are present; the note of DEC-002 shows. Standalone: as today, with no note. Citations open nothing and leave the page | — | `npm test` (`test/page.test.js`, `test/isolation.test.js`) |
| AC-005 | REQ-005 | SCN-006 | Both READMEs on the release commits | Both name v1.5.15-beta.14 or later. The Codex line is gone. Proofline's link paragraph matches AC-003/AC-004. A diff shows no other claim changed | — | Code review; delivery's docs sync |
| AC-006 | REQ-004, REQ-006, REQ-007 | SCN-005 | Release commits ready | Each repository's release checks pass. Proofline: `ci.yml` green with the beta.14 engine. Lead Radar: RELEASE.md "Checks Before Tagging", including the real-node suite. The release files are built and checked (`sha256sum -c`, `tar -tzf`). One listing PR updates both entries and is not merged. No tag is pushed and no release exists | A red check releases nothing | API/E2E for the checks; delivery for the preparation; `gh release list` and `git ls-remote --tags` show no new tag |
| AC-007 | REQ-008 | SCN-004 | Before publishing, on a scratch beta.14 node: Lead Radar 1.0.0 and Proofline 0.2.1 installed from their published files, a fake key entered, a non-default setting saved, Lead Radar searches kept | After installing 1.0.1 / 0.2.2 from the built file over them: the settings, the key's presence (never its value) and the searches are still there, and the app works | — | API/E2E, scratch node (file route as the proxy for the list) |
| AC-008 | REQ-002, REQ-004, REQ-008 | SCN-001, SCN-002, SCN-004 | After publishing and "Release the listing", on a scratch node of beta.14 or newer with 1.0.0 / 0.2.1 from the list | The list offers the update. Updating keeps settings, key and data. AC-002/AC-003's box, Open and "Don't ask again" outcomes hold with the released packages | — | Delivery, scratch node, after the manager's word |
| AC-009 | REQ-007 | SCN-005 | Before publishing | The manager is told both apps are ready, with the listing PR URL and what remains for publishing | — | Delivery's message; the handoff record |

## Relevant Scenarios And Journeys

| Scenario ID | Kind | Actor | Goal | Trigger | Starting Condition | Steps | Expected Outcome | Alternate / Error | Validity | Evidence | Related IDs |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| SCN-001 | User | Owner | Open a lead's post | Click a lead title or Source in Lead Radar | beta.14+ node, results shown | Click → AutoByteus box → Open | Opens in the browser; trusted later with "Don't ask again" | Cancel/Esc: nothing opens. On an older node: nothing opens (as today) | Supported Normal Scenario | 749 REQ-003, REQ-006, REQ-007 | REQ-002; AC-002, AC-008 |
| SCN-002 | User | Owner | Open or copy a Proofline source | Click a title or the footer link; or Copy link | beta.14+ node, a dossier or the evaluation view shown | Click → box → Open; or Copy link → paste | Opens in the browser; the copy holds the URL | On an older node a click does nothing, and the note points to Copy link | Supported Normal Scenario | Task; 749 | REQ-002, REQ-003; AC-003, AC-004 |
| SCN-003 | User | Developer or user | Proofline standalone | Click a title | devkit standalone host | Click | Opens a new tab, as today | — | Supported Normal Scenario | autobyteus-59 API-08 | REQ-003; AC-004 |
| SCN-004 | Operational | Owner | Update both apps | "Update available" in the list (or a file over the app) | 1.0.0 / 0.2.1 installed and configured | Update | New version; settings, key and data kept | — | Supported Normal Scenario | autobyteus-59 AC-008 | REQ-004, REQ-008; AC-007, AC-008 |
| SCN-005 | Operational | Team, manager | Prepare and publish | The ticket; the manager's word | Changes merged | Checks → files → listing PR → word → tags, releases, listing merge, "Release the listing" | Both published; catalog updated | A red check releases nothing | Supported Normal Scenario | Both RELEASE.md | REQ-004, REQ-006, REQ-007; AC-006, AC-009 |
| SCN-006 | User | Reader | Know what AutoByteus is needed | README | — | Read | beta.14 or later | — | Supported Normal Scenario | Task 3 | REQ-005; AC-005 |

## UI, Interaction, And Experience Requirements

- Applicable: `Yes`, limited to Proofline's source titles and the node note.
- Linked UI/UX or interaction supplement: N/A — not applicable (no Product Design request).
- Product design fields (runnable reference, specification, ticket, revision, confirmation, visual baseline): N/A — not applicable.
- Normative details:
  - Inside a node, source titles look as they do standalone today: accent colour, underline and the `↗` mark.
  - The URL line and Copy link are unchanged.
  - The note's text is DEC-002's, in the same two places and styles as today's notice.
- Required states: inside a node with the note; standalone without it; the 390×844 layout keeps no horizontal overflow (as today's page test checks).
- Product decisions that need the user: none beyond DEC-006 and DEC-007.

## Quality And Non-Functional Requirements

| Quality ID | Related IDs | Area | Measurable Requirement Or Constraint | Conditions / Scope | Verification Intent |
| --- | --- | --- | --- | --- | --- |
| QR-001 | REQ-002, REQ-003 | Security | The page sandbox is unchanged: no storage, no popups, no URL into the node. Links keep `rel="noopener noreferrer"` | Both apps | `test/isolation.test.js`; the scratch-node frame check |
| QR-002 | REQ-007, AC-007 | Security | No key is printed, copied or committed. Scratch nodes use fake keys. The secret scans pass | All testing and release work | `check-secrets` (Proofline), `check_secrets.sh` (Lead Radar); review |
| QR-003 | AC-002, AC-003, AC-007 | Operability | Only scratch nodes, data and browsers; never node 8001 or the founder's accounts, agents or browser | All runtime checks | API/E2E environment record |

## Data Continuity And Acceptable Loss

- Persisted or external data affected: `No` change in form. Updates must carry the data over.
- Must be preserved: each app's settings, its vault key, and Lead Radar's saved searches, leads and drafts.
- Acceptable loss: none.
- Constraints: no schema migration is added, and the released schema is not edited (Lead Radar DESIGN.md).
- Unknowns: none. Proven by AC-007 and AC-008.

## External Contracts And Dependencies

| Contract / Dependency | Required Behavior Or Constraint | Evidence / Authority | Uncertainty Or Risk |
| --- | --- | --- | --- |
| Frontend SDK 0.1.2 | Hands outside-link clicks to the host inside a node | npm package source | — |
| AutoByteus 1.5.15-beta.14 | Box, Open, "Don't ask again" | autobyteus-749 | The packaged window's real system-browser hand-off is not observable here (DEC-009) |
| Catalog `requires` | Contract versions only | listing doc | Older nodes are offered the update (FU-001) |

## Supplemental Artifacts

None.

## Assumptions

| Assumption ID | Assumption | Why It Is Necessary | Validation Plan / Owner | Status |
| --- | --- | --- | --- | --- |
| ASM-001 | AutoByteus beta.14's host side works as 749 delivered it | This ticket only rebuilds the apps | AC-002, AC-003 on a scratch node | Open |

## Decisions

| Decision ID | Question | Why It Matters | Options / Evidence | Reasoning And Recommendation | Decision Owner | Status |
| --- | --- | --- | --- | --- | --- | --- |
| DEC-001 | How do Proofline's titles behave inside a node? | The Task's core change | (a) always a link, with URL text and Copy link kept everywhere; (b) a link plus a button that calls `openExternalLink` | SDK 0.1.2 handles plain anchors, and the standalone page already shows links with URL text and Copy link. (a) makes one rendering for both places and keeps a fallback for older nodes. (b) adds code for nothing. **(a)** | Solution Designer | Decided |
| DEC-002 | What does the node notice say now? | Today's text ("Links can't open …") becomes false on beta.14 | (a) remove it; (b) reword it as a fallback: "If a link does not open, use Copy link and paste it into your browser." | On beta.14 the box explains itself. On an older node (still offered the update, FU-001) a click does nothing, and the note is the only hint. One short sentence costs little. **(b)**, inside a node only, in today's two places | Solution Designer | Decided |
| DEC-003 | Versions | A higher version is needed for the update | Patch: Proofline 0.2.2, Lead Radar 1.0.1 | A dependency and a link fix, no new feature or setting. **Patch** | Solution Designer | Decided |
| DEC-004 | What do the READMEs say about versions? | Task 3 | Name beta.14 alone, or add "older versions install but links do not open" | The second is not proven (nobody ran 0.1.2 builds on beta.10–13), and it invites use there. **"AutoByteus v1.5.15-beta.14 or later"** in both | Solution Designer | Decided |
| DEC-005 | Proofline CI engine pin | devkit 0.1.2 refuses the pinned beta.8 engine, so the release workflow would fail | Move `AUTOBYTEUS_RELEASE` to `v1.5.15-beta.14` | A workflow file, not a rule file; without it no release can be built. **Move it** | Solution Designer | Decided |
| DEC-006 | Proofline rule files say what links no longer do | "Rule files change only with the user's yes" | Exact wording below (option a), or leave them stale (b) | A rule that describes removed behavior misleads the next change. **(a)** | Founder | Needs user |
| DEC-007 | Lead Radar RELEASE.md: "Before it [a release], one real search with a real Tavily key must pass" | The test vault has no Tavily key, and keys may not come from `.env` or the environment | (a) The gate was met for 1.0.0; 1.0.1 changes no backend code, prompt or tool (backend SDK byte-identical). The real-node suite (Tavily stand-in) and the scratch-node checks run; the real search is not rerun. (b) The founder adds a validation Tavily key to the test vault, and a real model runs one search: about 25 Tavily credits, plus a model that does not use his accounts | Its own rule reads as every release, but its reason (the app cannot work without Tavily) concerns the first release, and nothing Tavily-facing changes. **(a)** | Founder | Needs user |
| DEC-008 | How can the listing PR be opened before publishing? | Proofline's file is built by `release.yml` at tag time, and its SHA-256 is not reproducible. The listing check downloads each `packageUrl` | Open the PR now with both entries and the planned `packageUrl`s. Lead Radar's `sha256` is final (the checked local file is the one uploaded). Proofline's is replaced by the published `.sha256` after its workflow runs. The PR's check passes only after publishing | Meets "opened but not merged" without changing Proofline's release process. **This** | Solution Designer | Decided |
| DEC-009 | Evidence for "Open opens the default browser" | The founder's browser and display are off limits | The scratch desktop node's system-browser request is observed through a recording stand-in (the isolated instance's own browser handler or 749's seam). A desktop browser through remote access shows the new tab | 749 proved the host's hand-off. This ticket proves the apps reach it. **Not exercised:** the packaged window handing a URL to a real default browser. The founder confirms his own app | Solution Designer | Decided |
| DEC-010 | Lead Radar's real-node suite reads a Codex login | The founder's accounts are off limits | Use a synthetic login file (`LEAD_RADAR_E2E_CODEX_AUTH`) if the node's readiness check accepts it, or a native-runtime slot if beta.14 allows it without Codex. Otherwise API/E2E asks for an evidence decision. The host's `~/.codex/auth.json` is not used | Keeps the suite without touching an account. **This** | Solution Designer | Decided |

**DEC-006 proposed wording (option a):**

- Proofline `DESIGN.md`, "Page isolation", replace from "A link to a source opens nothing inside a node, …" to the end of the bullet with:
  > Every source's title is a link (`target="_blank"`, `rel="noopener noreferrer"`). Inside a node, the Application SDK hands the click to AutoByteus, which asks before it opens the link in the browser (AutoByteus 1.5.15-beta.14 or later). Every source also shows its URL as text with a **Copy link** button, the fallback where a link does not open. Inside a node the page says so (it reads `self.origin`, which is `"null"` in the node's sandbox, once, in `src/page/links.js`). An answer's citation number always leads to its claim card in the page, which holds the title, the quote and the link.
- Proofline `TESTING.md:9`: "of release v1.5.15-beta.8 or later" → "of release v1.5.15-beta.14 or later (devkit 0.1.2 refuses an older one)".
- Proofline `TESTING.md:19`: "(no source link, Copy link, the node notice, citations that lead to their claim)" → "(source links, Copy link, the node note, citations that lead to their claim)".
- Lead Radar: no rule-file change.

## Traceability

| Requirement ID | Use-Case IDs | Behavior IDs | Acceptance-Criteria IDs | Scenario IDs | Supplemental Evidence |
| --- | --- | --- | --- | --- | --- |
| REQ-001 | UC-004 | BEH-006 | AC-001 | SCN-005 | — |
| REQ-002 | UC-001, UC-002 | BEH-001…003 | AC-002, AC-003, AC-008 | SCN-001, SCN-002 | — |
| REQ-003 | UC-002 | BEH-002…004 | AC-003, AC-004 | SCN-002, SCN-003 | — |
| REQ-004 | UC-003, UC-004 | BEH-005, BEH-006 | AC-006, AC-008 | SCN-004, SCN-005 | — |
| REQ-005 | UC-005 | BEH-007 | AC-005 | SCN-006 | — |
| REQ-006 | UC-004 | BEH-006 | AC-006 | SCN-005 | — |
| REQ-007 | UC-004 | BEH-005, BEH-006 | AC-006, AC-009 | SCN-005 | — |
| REQ-008 | UC-003 | BEH-005 | AC-007, AC-008 | SCN-004 | — |
| REQ-009 | UC-002, UC-004 | BEH-002, BEH-006 | AC-005 (docs sync) | — | DEC-006 |

## Architecture Phase Input

- Approved scenarios: SCN-001…SCN-006.
- Constraints:
  - The sandbox is unchanged.
  - No publishing before the word.
  - No key handling beyond fake keys.
  - The founder's systems are untouched.
  - Rule files change only per DEC-006.
- Deferred to design:
  - how `links.js` keeps the origin check for the note only;
  - removal of CSS that becomes unused;
  - the test rewrite;
  - the order of changes in the two repositories.
- Facts to verify:
  - In-page citation anchors are not handed to the host.
  - The 0.1.2 bundle is what gets packed.
  - Lead Radar's real-node suite runs on beta.14 without a real Codex login.
- Risks: RSK-001 (older nodes), RSK-002 (Proofline `sha256` after publishing).

## Readiness Check

### Content Ready For Approval

- Relevant current behavior is evidence-backed: `Yes`
- Desired and preserved behavior are explicit: `Yes`
- Scope and non-goals are clear: `Yes`
- Requirements and acceptance criteria are testable and traceable: `Yes`
- Applicable scenarios are covered with validity and evidence: `Yes`
- Product design and supplemental evidence is integrated consistently: `N/A`
- Applicable UI/UX approval and final visual-reference basis are recorded: `N/A`
- Material assumptions and decisions are visible, each decision with reasoning and recommendation: `Yes`
- Content ready for approval: `Yes`
- Remaining content blocker: none; DEC-006 and DEC-007 await the founder

### Approved Basis Ready For Design

- Approval recorded: `No`
- Exact requirements and supplement approval basis recorded: `No`
- Approved requirements package ready for architecture design: `No`
- Remaining blocker: the founder's answers to DEC-006 and DEC-007
