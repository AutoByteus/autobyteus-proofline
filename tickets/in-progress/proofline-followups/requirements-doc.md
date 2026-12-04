# Requirements Document — Proofline 0.2.1 follow-ups (autobyteus-59)

## Document Status

- Status: `Approved`
- Current solution revision ID: `SR-003`
- Package identifier: `proofline-followups`
- Request / ticket: Project Task `autobyteus-59` (Project `project_f34a9537-07d7-449a-b78f-16368f1aa619`), with the manager's priorities comment (2026-12-04)
- Requested by: `/project_task_manager` (run `project_task_manager_5def73d0ea524e15bf96b1b228286a1b`), at Ryan's direction: "if they are not finished or have a follow-up that needs to be finished, then finish those and publish"
- Requirements owner: Solution Designer
- Date: 2026-12-04
- Approved by and reference: DEC-001 by Ryan, "Of course, it's in the setup page, right? … we should first make it available in the application, then I can just put the key there, right? Then I can test." (Ryan, 2026-12-04); the rest by the Solution Designer within the direction, Ryan informed in the conversation (2026-12-04)
- Exact approved requirements baseline / solution revision: this document at SR-003 (REQ-001..REQ-010, AC-001..AC-010; REQ-006 refined by the Solution Designer within the direction)
- Behavior-defining supplements: none

## Problem And Desired Outcome

- Problem:
  - Proofline's value is that every claim has a source the user can check, but inside AutoByteus a source title is a link that does nothing.
  - The missing-key message names the wrong action, and an open page does not show its setup note again after a refusal.
  - One CI test fails when a runner is slow to start a browser.
  - The real model has never run through the installed application (accepted unverified risk of autobyteus-50).
- Desired outcome:
  - Version 0.2.1 is released and offered as an update through the catalog.
  - In it, every source can be reached from inside AutoByteus, the key messages fit the action, and CI is steady.
  - The update keeps the user's settings and key.
  - The real-model run either has evidence, or is recorded as waiting with its reason.

## Relevant Current And Desired Behavior

| ID | Current | Desired | Preserved |
| --- | --- | --- | --- |
| BEH-001 | Inside a node, source titles are links that open nothing; each URL is shown as text with a `Copy` button | No dead click inside a node; every source shows its URL as selectable text with **Copy link** | Standalone, titles stay working links; the quote, its "verified" mark and the title are shown as today |
| BEH-002 | Notices say "check the quotes and open the sources" | Inside AutoByteus, the page says how to open a source (copy the link into your browser) | "A research aid, not medical advice", no patient data, "AI can be wrong" |
| BEH-003 | A missing key gives "…to run a dossier." for every action | The message names the refused action: a dossier, a question, reading full text | Where the key is entered (Proofline's settings, the setup page) |
| BEH-004 | Status is read only when the page loads | After a key refusal, the page reads the status again and shows the setup note | The note is hidden when the key is set |
| BEH-005 | The browser-helper retry test fails when a runner takes over 20 s to start Chrome | Tests do not fail because a runner is slow to start a browser | The helper's guarantees: nothing left running, reasons reported |

## Scope Guardrail (Mandatory)

### In-Scope Use Cases

- UC-001: read a dossier, an answer or the full-text list inside AutoByteus and reach each source (BEH-001, BEH-002).
- UC-002: use Proofline with no key, or after the key is removed (BEH-003, BEH-004).
- UC-003: CI on every push (BEH-005).
- UC-004: update an installed 0.2.0 to 0.2.1 from the catalog.
- UC-005: the real-model run through the installed application (FU-008), as DEC-001 decides.

### Out Of Scope

- The platform's way to open an external link (autobyteus-58 FU-002).
- The licence policy (autobyteus-52).
- The listing's "Release the listing" run (the manager's).
- A devkit release (outside this repository).

### Non-Goals

- No weakening of page isolation: no request for popups, no navigation tricks, no workaround through the backend.
- No new product claims.

### Preserved Behavior Boundary

- The quote check, the notices' existing claims, the evaluation numbers and wording, and "licence shown as the paper states it".
- The run budgets and the data contract C1..C6, except the `KEY_NOT_SET` message text.

### Prerequisites

None. FU-007 waits for a devkit release (RSK-001), recorded as waiting.

## Requirements

| ID | Requirement | Behavior | Priority | Source |
| --- | --- | --- | --- | --- |
| REQ-001 | Inside AutoByteus, no source is a link that does nothing. This covers claims, the sources list, full-text papers, and answer citations. Each source shows its title, its URL as selectable text, and a **Copy link** button. An answer's citation numbers take the reader to that claim's card in the page. Standalone, titles stay links that open the source | BEH-001 | Must | Task comment (1) |
| REQ-002 | Inside AutoByteus, the page's notices say how to open a source: copy its link and paste it into a browser. Standalone, the notices stay as shipped | BEH-002 | Must | Task comment (1) |
| REQ-003 | Page isolation is unchanged. The page asks for nothing the sandbox does not grant, and no source is opened through the backend | BEH-001 | Must | Task comment (1) |
| REQ-004 | The missing-key message names the refused action. For example: "Enter your Nebius Token Factory API key in Proofline's settings (the setup page) to ask a question." The same applies to running a dossier and reading full text. The full-text area shows that message, not its generic "could not be read" text | BEH-003 | Must | FU-006 |
| REQ-005 | After any key refusal (`KEY_NOT_SET` or `KEY_UNAVAILABLE`), the page reads the status again and shows or hides the setup note to match | BEH-004 | Must | FU-006 |
| REQ-006 | No test fails because a runner is slow to start a browser. A test that spends a start attempt on purpose still gives the real browser the same start budget a page test gets, and that budget covers the slowest start seen (more than 30 s, DEL-13). A known cause of slow starts (D-Bus waits) is removed where it is cheap (SR-003) | BEH-005 | Must | FU-009 |
| REQ-007 | Version 0.2.1 is released through the repository's release process (tag `v0.2.1`, package file and SHA-256). A listing PR offers `autobyteus/proofline` 0.2.1; the manager is told to run "Release the listing" | — | Must | Task; Ryan "finish those and publish" |
| REQ-008 | On a beta.10 test node with 0.2.0 installed and configured with a fake key: the catalog shows "Update available"; the update installs 0.2.1; afterwards the key state is still `SET` and the model setting is unchanged | — | Must | Task comment (4) |
| REQ-009 | The real-model run (FU-008) is Ryan's own check after 0.2.1 is in the catalog (DEC-001). He updates or installs Proofline on his beta.10, enters his key on the setup page, and runs a dossier, a question and a full-text read. Delivery asks him for the result once the catalog offers 0.2.1 and records it, with a dossier showing at least one verified quote. Until he reports, it is recorded as waiting for his run | — | Must | Task done-when |
| REQ-010 | FU-007 (a keyed standalone run and the live suite) is recorded as waiting for a devkit release with `config` on npm. It runs if one is published before delivery | — | Should | Task item 2 |

## Acceptance Criteria

| ID | Requirement | Expected outcome | Evidence |
| --- | --- | --- | --- |
| AC-001 | REQ-001, REQ-003 | On a beta.10 node: clicking any source title or citation does not leave a dead click. Every source shows its URL text and Copy link, and the copied text equals the source URL. A citation number moves to its claim. Standalone: titles open the source | Page test (isolated origin), node screenshots |
| AC-002 | REQ-002 | The "how to open a source" notice is shown on a node and not on standalone; the other notice text is unchanged | Page test; text diff |
| AC-003 | REQ-003 | The sandbox attributes and CSP are unchanged; the page opens no window and makes no navigation | Page test (no `window.open`, no top navigation); node check |
| AC-004 | REQ-004 | With no key: a run, a question and a full-text read each show a message naming that action | Backend contract tests; page test |
| AC-005 | REQ-005 | An open page whose key is removed shows the setup note right after the first refusal; after the key is set again and a status refresh, the note is hidden | Page test; node check |
| AC-006 | REQ-006 | The retry tests leave the real browser the full start budget; the bound covers the slowest start seen; CI is green on several consecutive runs | Tests; CI run list |
| AC-007 | REQ-007 | Release `v0.2.1` with its assets and SHA-256; the listing PR's check is green | Release page; PR |
| AC-008 | REQ-008 | "Update available" shown; after the update, the version is 0.2.1, key `SET` and the model unchanged | Node evidence |
| AC-009 | REQ-009 | A real dossier with at least one verified quote, an answer and a full-text read, through the installed application; no agent handles the key | Ryan's report (screenshots if he sends them); otherwise recorded as waiting |
| AC-010 | REQ-010 | FU-007 is run, or recorded as waiting with the npm version seen | Ticket record |

## Relevant Scenarios And Journeys

| ID | Actor | Trigger | Outcome | Validity |
| --- | --- | --- | --- | --- |
| SCN-001 | Node user | reads a claim and wants its source | copies the link and opens it in a browser | Supported Normal Scenario |
| SCN-002 | Node user | runs, asks or reads full text without a key | is told what was refused and where to enter the key; the note appears | Supported Normal Scenario |
| SCN-003 | Node user with 0.2.0 | opens Applications | updates to 0.2.1 with settings kept | Supported Normal Scenario |
| SCN-004 | Maintainer | pushes | CI is green unless the code is wrong | Supported Normal Scenario |

## UI, Interaction, And Experience Requirements

- Applicable: Yes. Small wording and control changes in the existing page; no Product Design requested.
- Wording decided by the Solution Designer (DEC-003): button "Copy link" → "Copied". Node notice: "Links can't open from inside AutoByteus: use Copy link and paste it into your browser."

## Data Continuity And Acceptable Loss

- Persisted data affected: Yes, through the update. The configuration values and the secret must survive the update (REQ-008). No loss is acceptable.

## External Contracts And Dependencies

- Page sandbox (docs l.468). The catalog's update path (autobyteus-46; first use). The listing's release run (manager). Beta.10. npm devkit 0.1.1.

## Decisions

| ID | Question | Options | Reasoning and recommendation | Owner | Status |
| --- | --- | --- | --- | --- | --- |
| DEC-001 | How does the real-model run (FU-008) get a real key into an installed Proofline? | (a) Ryan enters the key on the setup page of Proofline on his own beta.10 and runs one dossier, one question and one full-text read himself (about 5 minutes). (b) Ryan creates a key and saves it himself in a file he chooses, outside any repository, readable only by him. API/E2E's script passes that file to a test node's Proofline configuration without printing it, runs the checks, and then removes the node; the file stays with Ryan, and he may revoke the key afterwards. (c) Keep it waiting as an accepted risk | Ryan said he does not test himself, so (b) fits him best. It follows the test vault's precedent: an owner-private file the user chooses, which agents never pick or print. It costs under $1. (a) involves no agent with a key, but needs his time. **Recommend (b).** Credentials, so Ryan decides | Ryan | Decided: (a) Ryan enters the key on the setup page himself after the release, and tests. "Of course, it's in the setup page, right? … we should first make it available in the application, then I can just put the key there, right? Then I can test." (Ryan, 2026-12-04) |
| DEC-002 | FU-007 without a published devkit `config` | wait / use the devkit built from the beta.10 tag | `config` is meant for developers using the published devkit, and a build from the tag proves nothing about a release. Wait, and record it (REQ-010) | Solution Designer | Decided |
| DEC-003 | Wording and placement of the copy control and the node notice | — | The control sits next to each source's URL, as today, with the label "Copy link". The notice is one sentence under the existing notices, shown only inside AutoByteus | Solution Designer | Decided |
| DEC-004 | What a source title does inside a node | plain text / a link that copies / a link left dead | Plain title text next to the URL and Copy link: no dead click, and no surprising copy on a click. Standalone keeps the link | Solution Designer | Decided |

## Traceability

| REQ | AC | Scenario |
| --- | --- | --- |
| REQ-001, REQ-003 | AC-001, AC-003 | SCN-001 |
| REQ-002 | AC-002 | SCN-001 |
| REQ-004, REQ-005 | AC-004, AC-005 | SCN-002 |
| REQ-006 | AC-006 | SCN-004 |
| REQ-007, REQ-008 | AC-007, AC-008 | SCN-003 |
| REQ-009 | AC-009 | — |
| REQ-010 | AC-010 | — |

## Architecture Phase Input

- Verify that the page can tell it is isolated (UNK-002).
- Measure the slow Chrome start's cause where possible (UNK-001).
- The update path's configuration continuity (REQ-008) is a platform behavior to observe, not to build.

## Readiness Check

- Relevant current behavior is evidence-backed: Yes
- Desired and preserved behavior are explicit: Yes
- Scope and non-goals are clear: Yes
- Requirements and acceptance criteria are testable and traceable: Yes
- Open: none (DEC-001 decided by Ryan)
