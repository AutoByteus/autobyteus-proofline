# Docs Sync Report — proofline-followups (autobyteus-59)

Written in delivery round `DR-001` against the ticket branch head `872e0c9` (code under test `19077b6`; API/E2E's test change `0d38a4d`; the branch is current with `origin/main` `136fbfa`).

## Scope

- Ticket: `proofline-followups` (autobyteus-59): Proofline 0.2.1 follow-ups
- Trigger: API/E2E's `Pass` (`API-REV-001`, direct low-risk route, `Medium` / `Low`, final confidence 94.7%; no code review on this route) and the Solution Designer's `FU-003` row; the project's three rule files and the README were changed by the implementation and by API/E2E, so delivery's docs sync read all four against the final behavior and the reports.
- Bootstrap base reference: `origin/main` `136fbfa`
- Integrated base reference used for docs sync: `origin/main` `136fbfa` (nothing came in; the branch is 9 commits ahead of it: the Solution Designer's documents, the implementation's code and documents, and API/E2E's test change and documents)
- Post-integration verification reference: `DEL-01` (`evidence/DEL-01-rerun-checks-872e0c9.log`): `npm test` 123 tests, 123 pass, 0 skipped, three runs in a fresh clone; file names, tree scan (589 files), gitleaks (9 commits) clean; `validate` with AutoByteus 1.5.15-beta.8 and 1.5.15-beta.10; the built package equals the one built from `19077b6` (the only difference is the devkit-generated README's build-path line)

## Why Docs Were Updated

- Summary: the change made sources reachable in a node (plain titles, URL text, **Copy link**, a node notice, citations that lead to their claim), made the missing-key message name its action, made the setup note follow the key, and made the test browser start without D-Bus within 45 s. The implementation and API/E2E wrote those into `README.md`, `DESIGN.md` and `TESTING.md`; delivery checked them and corrected three pointers.
- Why this should live in long-lived project docs: the three rule files and the README are what the next change reads. The ticket's reports hold the runs and evidence.

## Long-Lived Docs Reviewed

| Doc Path | Why It Was Reviewed | Result (`Updated`/`No change`/`Needs follow-up`) | Notes |
| --- | --- | --- | --- |
| `README.md` | The user-facing description ("Use it" now says what a source looks like in a node) | `No change` by delivery (`Updated` by the implementation) | The sentence about **Copy link**, the plain title in a node and the link title standalone matches the evidence (`N-04`, `N-06`, `S-03`). Nothing else in the README depends on the change. |
| `DESIGN.md` | Architecture and conventions (`errors.js` as the one owner of every message and the action in `KEY_NOT_SET`; `setup-status.js`; the page-isolation paragraph; the citation-to-card rule) | `No change` by delivery (`Updated` by the implementation) | Read against the code and the node journey: the action names (`run`, `ask`, `readFullText`), the status read after `KEY_NOT_SET` and `KEY_UNAVAILABLE`, `self.origin` as the one isolation test (`N-01`), and "an answer's citation number always leads to its claim card" (`N-08`) are all as built. The design's data contract C1..C6 is unchanged except the message text, which it says. |
| `TESTING.md` (the testing guideline) | Browser helper (D-Bus off, 45 s bound, `attempts: 3` in the retry tests), the Page and Standalone rows, three standing rules from API/E2E (the unreadable-key seam and the vault latch; real clicks and the clipboard read from the display; remedies for slow runners checked under load against the base) | `Updated` | Read against the helper, the tests and the evidence. One discrepancy fixed by delivery: three pointers to probe scripts used `tickets/*/probes/`, which matches no folder (the scripts are two levels down). They now name the folders (below). The rule about checking a slow-runner remedy under load is the rule `FU-003` came out of; it stays as written. |
| `RELEASE.md` (the release guide) | Finalization target, release decision, checks before merging, cutting the release, rollout, recovery | `No change` | Used as written for this release (steps, below). "Checks Before Merging" step 5 (the live and node checks with the owner's key) is done after the release, by the owner, on the Solution Designer's decision `DEC-001` (Ryan: "we should first make it available in the application, then I can just put the key there… Then I can test."): a recorded deviation in the release report, not a change of the guide. The sentence "The first application release is `0.2.0`" is history and stays true. |
| `AGENTS.md` | The repository has none | `No change` | — |

## Docs Updated

| Doc Path | Type Of Update | What Changed | Why |
| --- | --- | --- | --- |
| `TESTING.md` (Setup, the pipeline-test bullet) | Correction | `tickets/*/probes/api-17-skip-churn.sh` now reads `tickets/done/autobyteus-application/probes/api-17-skip-churn.sh` | The script is in the archived ticket's folder; the old glob matches no folder. |
| `TESTING.md` (Rules, the helper bullet) | Correction | `tickets/*/probes/api-18-browser-hang.sh` now reads `tickets/done/autobyteus-application/probes/api-18-browser-hang.sh` | Same reason. |
| `TESTING.md` (Node Validation, the journey bullet) | Correction | `tickets/*/probes/api-59-node-probe.mjs` now reads `tickets/in-progress/proofline-followups/probes/api-59-node-probe.mjs` | The script is in this ticket's folder, which moves to `tickets/done/proofline-followups/` when the ticket is archived; the round that archives it changes this one path. |

## Durable Design / Runtime Knowledge Promoted

| Topic | What Future Readers Need To Understand | Source Ticket Artifact(s) | Target Long-Lived Doc |
| --- | --- | --- | --- |
| A page in a node cannot open a link | Inside the node's sandbox `self.origin` is `"null"`; the page reads it once (`links.js`), shows a source title as plain text, the URL as text and **Copy link**, and says so in a notice; standalone the title is the link. A citation number leads to its claim card in both | `design-spec.md`, `implementation-handoff.md`, `evidence/API-06-07-node-journey.log` (`N-01`..`N-10`), `API-08-standalone.log` | `DESIGN.md` (Page isolation), `README.md` (Use it); written by the implementation |
| A message about a missing key names its action | One owner (`errors.js`), one code (`KEY_NOT_SET`), an `action` that the route and the commands pass; the page reads `status` again after a key refusal | same | `DESIGN.md` (route and commands); written by the implementation |
| A headless browser in tests starts without D-Bus and may take more than 30 s on a slow runner | `DBUS_SESSION_BUS_ADDRESS=disabled:`, a 45 s start bound, a test that spends a start on purpose asks for `attempts: 3` | `design-spec.md` (Investigation Evidence), `evidence/API-02-start-times.log`, `API-05h-helper-mutations.log` | `TESTING.md` (Setup); written by the implementation |
| How to make a key unreadable on a scratch node; the node's vault then stays corrupt until it restarts | Flip the entry's `authentication_tag`, restore it afterwards, and check recovery after a restart, not after the restore | `evidence/API-06-07-node-journey.log` (`N-14`..`N-16`) | `TESTING.md` (Node Validation); written by API/E2E |
| A remedy for a slow runner is checked under load against the base | Pin the run to two CPUs, add busy loops and a file-churning process, compare with the base commit | `evidence/API-02-flake-sigterm.log` | `TESTING.md` (Rules); written by API/E2E |

## Removed / Replaced Components Recorded

| Old Component / Path / Concept | What Replaced It | Where The New Truth Is Documented |
| --- | --- | --- |
| `sourceLink` (a title that is always a link) and `showStatus`; the `Promise.reject`-then-`catch` detour in `fulltext.js` | `sourceTitle` and `urlLine` in `links.js`, `refreshSetupStatus` in `setup-status.js`, one `unread` helper | `DESIGN.md`, `implementation-handoff.md` (removal check; `IMP-06` greps the built package for them) |
| The browser helper's 30 s start bound and its D-Bus session | 45 s, `DBUS_SESSION_BUS_ADDRESS=disabled:`; the retry tests ask for 3 attempts | `TESTING.md` (Setup) |

## No-Impact Decision (Use Only If Truly No Docs Changes Are Needed)

Not used: `TESTING.md` was changed (three pointers). For `README.md`, `DESIGN.md` and `RELEASE.md` the docs impact by delivery is `No impact`: the implementation updated the first two to the final behavior, which delivery verified, and the release guide's steps are unchanged.

## Delivery Continuation

- Result: `Pass`
- Next delivery action: push the ticket branch and read its `ci` runs (`AC-006`), merge it into `main`, tag `v0.2.1`, watch the release, check the assets, open the listing pull request for 0.2.1; then wait for the manager's "Release the listing" and verify the update path (`AC-008`); Ryan's own run (`AC-009`) follows.
- Notes: nothing in the docs claims a result that has not happened. The README and the design describe the page as built; the real-model run (`AC-009`) and the update path (`AC-008`) are in the ticket's reports, not in the project documents. No follow-up from docs sync: the problems seen outside the ticket's scope (`FU-001`, `FU-002`, `FU-004`, `FU-005`) were already recorded by the implementation and API/E2E.

## Addendum, delivery round `DR-002` (2026-12-04)

- What the closing round taught the long-lived docs: `TESTING.md` gained a Node Validation bullet, **An update through the catalog** (the node offers Update only for a listing install and the signed listing offers the newest version only, so the update is tested in two steps on one node: a test listing that offers the released old file under a throwaway key, then the real signed listing; the public key goes into the data folder's `.env` as one quoted line because the settings writer cuts a multi-line value; the card's wording is "<version> available" and "Update to <version>"; run it after the listing is released, once per release that changes what an installed copy keeps), and its pointer for `api-59-node-probe.mjs` now names `tickets/done/proofline-followups/probes/` (the row above that said the archiving round would change it).
- `README.md`, `DESIGN.md`, `RELEASE.md`: no change in `DR-002` (the update changed no behavior; `RELEASE.md`'s "Watching The Rollout" already names the catalog check).
- Follow-up from this round: `FU-006` (opt-in automatic updates of catalog applications: a product request, recorded in `follow-ups.md`).
- Result: `Pass`.
