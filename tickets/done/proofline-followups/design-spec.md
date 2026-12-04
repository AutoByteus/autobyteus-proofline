# Design Spec — Proofline 0.2.1 follow-ups (autobyteus-59)

## Solution And Approval Basis

- Current solution revision ID: `SR-003`
- Approved requirements: requirements-doc.md at SR-003. DEC-001 is Ryan's; the rest are the Solution Designer's within the direction. REQ-006 was refined in SR-003, see below.
- User approval of the design: `Not required`
- Design status: `Ready`
- Investigation notes: `/home/autobyteus/workspace/.codex/worktrees/proofline-followups/tickets/in-progress/proofline-followups/investigation-notes.md`
- Authorities read: `references/architecture-design.md`, `references/design-principles.md`, and the repository's `DESIGN.md` (at `136fbfa`).
- Project principle conflicts: none.
  - DESIGN.md "Page isolation" says "each source URL is also shown as text with a copy button". This change refines that sentence; it describes the code and adds no new rule.

## Current-State Read

- `src/page/links.js` already owns how a source is shown.
  - `urlLine(url)`: `<code>` text plus `copyButton` labelled "Copy".
  - `sourceLink(url, label, title)`: `<a target="_blank">`.
  - Its users are `dossier-view.js` l.22-23 (claims), `run-view.js` l.76 (the sources list), `fulltext.js` l.31 (papers) and `chat.js` l.67 (the inline citation numbers).
  - `main.js` l.44 adds a copy button after each `a[data-copy]` (the evaluation footer link).
- Missing key:
  - `settings.resolveKey` throws `ProoflineError('KEY_NOT_SET'|'KEY_UNAVAILABLE')` (`settings.js` l.14).
  - `errors.js` l.6 has one `KEY_NOT_SET` message, used by `dossier-route.js` l.36 and `commands.js` l.15.
- Page refusals:
  - `live-run.js` l.23 `fail(e.message)`;
  - `chat.js` l.102 shows `data.message`;
  - `fulltext.js` l.25/37 turns every `{ok:false}` into a fixed "could not be read" text.
  - `main.js showStatus()` reads `status` once at boot.
- Browser start:
  - `test/helpers/browser.js` `launchBrowser`: `startTimeoutMs` 30 s, 2 attempts.
  - `test/browser-helper.test.js` l.163 and l.180 (two tests) spend the first attempt on a stand-in that fails on purpose. They leave the real Chrome one attempt with a **20 s** bound, while page tests get 2 × 30 s.
  - DEL-13 shows a real start taking more than 30 s on a slow runner.

## Architecture Investigation Evidence

| Premise | Result | Established |
| --- | --- | --- |
| The page can tell it is isolated | Chromium 2026-12 with a page served with `Content-Security-Policy: sandbox allow-scripts allow-forms allow-modals` (the node's header, docs l.468): `self.origin` = `"null"`, `location.origin` = the URL's origin. Without the header: `self.origin` = the URL's origin. The docs say the node's page has origin `null` in the iframe and when opened directly | Measured (local probe, removed) |
| The runtime bootstrap names the host | `ApplicationRuntimeBootstrap` has only `application` and `transport` (`application-sdk-contracts/dist/application-runtime-bootstrap.d.ts`) | Read: no host field, so the origin is the signal |
| D-Bus slows Chrome's start | Locally: DevTools in 0.21 s with 26 dbus error lines, 0.11 s with `DBUS_SESSION_BUS_ADDRESS=disabled:` and 8 lines. On the runner, the dbus lines span 7 s before a start of more than 30 s (DEL-13) | Measured locally; on the runner inferred, not proven |
| Why the retry test failed | It gives the one real start 20 s with no retry left; the slow run needed more than 30 s | Read (test l.166, l.183; DEL-13) |

## Task Size And Architectural Risk

- Task size: `Medium`. About 12 source and test files within the existing owners (page links, page status, error messages, browser helper), plus the version bump, docs and release.
- Architectural risk: `Low`.
  - The page isolation is unchanged; the page asks for nothing new.
  - The data contract changes only the text of one message.
  - There is no persistence change, and no new owner or route.
  - The release goes through the existing pipeline.
  - The update path's preservation of settings is the platform's behavior, which this ticket observes (REQ-008).
- Escalation trigger: any need to change the sandbox, the manifest, the backend contract beyond the message text, or the release workflow.

## Requirement Refinement (SR-003)

REQ-006 said the retry test should not depend on a real browser's start time. A stand-in for a working browser would need a DevTools HTTP endpoint and a WebSocket server, which Node does not have built in. Proofline allows no npm dependencies, so that is a larger test fixture than the problem warrants.

Refined, within the direction (the manager offered "a longer bound, or a stand-in"):

> A test that spends a start attempt on purpose still gives the real browser the same start budget a page test gets, and that budget covers the slowest start seen.

## Change Scope

- In scope: REQ-001..REQ-010.
- Files:
  - Page: `src/page/links.js`, `dossier-view.js`, `run-view.js`, `fulltext.js`, `chat.js`, `live-run.js`, `main.js`; new `src/page/setup-status.js`.
  - Frontend: `src/frontend/index.html`, `style.css` (only if needed).
  - Backend: `src/backend/errors.js`, `commands.js`, `dossier-route.js`.
  - Tests: `test/helpers/browser.js`, `test/browser-helper.test.js`, and the page and backend tests.
  - Version: `package.json` and `package-lock.json` (0.2.1).
  - Docs: `DESIGN.md` (the isolation sentence, the key message), `README.md` (if it quotes the messages), `TESTING.md` (if it states the browser bounds).
- Left alone:
  - the pipeline, the sources and the quote check;
  - the evaluation view and its wording;
  - the manifest and configuration fields;
  - the workflows and the sandbox.
- Follow-ups found during design: none new. FU-007 is carried, waiting for npm.

## Data Contract

Only one text changes. The `KEY_NOT_SET` message now depends on the refused action; the code is unchanged.

| Surface | `code` | `message` |
| --- | --- | --- |
| `/dossier` `error` event (C2) | `KEY_NOT_SET` | "Enter your Nebius Token Factory API key in Proofline's settings (the setup page) to run a dossier." (as today) |
| `ask` (C3) | `KEY_NOT_SET` | "…(the setup page) to ask a question." |
| `readFullText` (C4) | `KEY_NOT_SET` | "…(the setup page) to read full papers." |

- `KEY_UNAVAILABLE` keeps its one message, which is not action-specific.
- Reader: the page, which already shows `message` for runs and questions. For full text it now shows `message` on a key code (below).
- Walk: a saved example, then a question, with no key.
  1. `readFullText` returns `{ok:false, code:'KEY_NOT_SET', message:'…to read full papers.'}`; the full-text area shows that message.
  2. `ask` returns `'…to ask a question.'`; the chat shows it.
  3. The page refreshes the status, and the setup note appears.
- Persisted data: `Not Affected`. The update keeps the platform-owned configuration (REQ-008, observed).

## Spines

| ID | Spine |
| --- | --- |
| DS-001 | render a source (claim / sources list / full-text paper) → `links.js sourceView(url, title)` → isolated? plain title : link → URL text + Copy link |
| DS-002 | answer → `chat.js answerCard` → citation number → in-page jump to claim card `#ask-claim-<n>` |
| DS-003 | run / ask / readFullText → `settings.resolveKey` throws `KEY_NOT_SET` → route or command → `toProoflineError(err, {action})` → `{code, message for that action}` → page shows `message` → `setup-status.refreshSetupStatus()` → `query('status')` → setup note shown or hidden |
| DS-004 | `launchBrowser` → `startBrowser` (env without D-Bus) → `connect` within `startTimeoutMs` (default 45 s) → retry |

## Ownership And Interfaces

| Owner | Owns | Interface |
| --- | --- | --- |
| `src/page/links.js` | how a source is shown, and whether links can open | `linksOpen` (`self.origin !== 'null'`, read once), `sourceTitle(url, label, title)` (a link when `linksOpen`, else a `<span>` with the title), `urlLine(url)` (URL text + **Copy link** button), `copyButton(text)`. `sourceLink` is replaced by `sourceTitle` |
| `src/page/setup-status.js` (new; from `main.js showStatus`) | reading `status` and showing the setup note and the model lines | `refreshSetupStatus()`, `isKeyRefusal(code)` (`KEY_NOT_SET`, `KEY_UNAVAILABLE`) |
| `main.js` | boot: calls `refreshSetupStatus()` and shows the node notice when `!linksOpen` | — |
| `live-run.js`, `chat.js`, `fulltext.js` | their refusals: show `message`; when `isKeyRefusal(code)`, call `refreshSetupStatus()` | — |
| `src/backend/errors.js` | every message, including the action-specific `KEY_NOT_SET` | `toProoflineError(err, {deadline, timeoutMessage, pageClosed, action})`, with `action` ∈ `'run'`, `'ask'`, `'readFullText'` |
| `dossier-route.js`, `commands.js` | name their action when mapping an error | pass `action` |
| `test/helpers/browser.js` | starting a browser | default `startTimeoutMs` 45 000; spawn env adds `DBUS_SESSION_BUS_ADDRESS=disabled:` |

- `isKeyRefusal` lives with the status owner: the refusal triggers its refresh, and one list of key codes is kept in one place.
- The node notice is markup in `index.html`, `hidden` by default; `main.js` shows it. The label "Copy link" and the notice text are DEC-003.
- Inside a node the citation numbers become in-page jumps; standalone they also jump. One behavior: a citation always leads to its claim card, which holds the title, the quote and the link.
- `copyButton` keeps its fallback (`execCommand`). The docs say the clipboard works on a user action in the sandbox.

## Shape

```js
// src/page/links.js
export const linksOpen = self.origin !== 'null'; // inside a node the page has an opaque origin and no popups (docs l.468)
export const sourceTitle = (url, label, title) => (linksOpen
  ? el('a', { href: safeHref(url), target: '_blank', rel: 'noopener noreferrer', textContent: label, title })
  : el('span', { className: 'src-title', textContent: label, title }));
export const urlLine = (url) => el('span', { className: 'src-url' }, el('code', { textContent: url }), copyButton(url)); // button: "Copy link" → "Copied"

// src/backend/errors.js
const KEY_NOT_SET_FOR = { run: 'run a dossier', ask: 'ask a question', readFullText: 'read full papers' };
// toProoflineError: a ProoflineError KEY_NOT_SET gets `Enter your … (the setup page) to ${KEY_NOT_SET_FOR[action]}.`
```

## Tests

- **Page tests** (`test/page.test.js` with the scripted client), run once in a normal page and once served with the node's CSP sandbox header:
  - isolated: no `a[target=_blank]` for sources; each source has its URL text and Copy link; the notice is shown;
  - normal: the links are present and the notice is hidden;
  - a citation click moves to its claim;
  - a key refusal shows the action's message and the setup note, for a run, a question and full text;
  - after the client's status turns `SET`, a refresh hides the note.
- **Backend tests:** the three `KEY_NOT_SET` messages, one per action; `KEY_UNAVAILABLE` unchanged.
- **Browser helper tests:**
  - the two retry tests use `attempts: 3` and the default bound, so the real browser keeps 2 × 45 s;
  - a test that the spawn env carries `DBUS_SESSION_BUS_ADDRESS=disabled:`, using a stand-in that prints its env.
- `test/isolation.test.js` keeps passing: nothing new is asked of the sandbox, and `window.open` is not used.

## Removal

- `sourceLink` is replaced by `sourceTitle`, and its call sites move.
- `showStatus` moves out of `main.js` into `setup-status.js`.
- The fixed "could not be read" text stays for non-key failures only.

## Change Sequence

1. Backend: the action-specific messages and tests.
2. Page: `links.js`, `setup-status.js`, the call sites, the notice, the citation jumps, and the page tests.
3. Browser helper and its tests.
4. Version 0.2.1; DESIGN.md, README and TESTING.md where they state the changed texts or bounds.
5. Release (delivery): tag `v0.2.1`, the listing PR, and a message to the manager.
   - Then the update check on a beta.10 test node (REQ-008).
   - Then ask Ryan for his real-model run (REQ-009).

## Risks

- The update path is used for the first time; a failure there is a platform finding for the manager, not a Proofline fix.
- FU-007 waits for npm.
- The real-model run waits for Ryan (DEC-001).
