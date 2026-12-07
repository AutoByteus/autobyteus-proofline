# Handoff Summary — autobyteus-77 (sdk-links)

Delivery round `DR-001`. Details: `release-deployment-report.md`.

## What this ticket delivers

Links inside both apps open: in AutoByteus 1.5.15-beta.14 or later, a click shows AutoByteus's **Open link?** box and **Open** opens the browser. Proofline's URL text, Copy link buttons and notice are gone; a source's title is its link. Both are built with Application SDK and devkit 0.1.2.

## Where it stands (2026-12-07)

- **Proofline 0.2.2 released:** https://github.com/AutoByteus/autobyteus-proofline/releases/tag/v0.2.2
- **Lead Radar 1.0.1 released:** https://github.com/AutoByteus/autobyteus-lead-radar/releases/tag/v1.0.1
- **Catalog:** listing pull request #4 merged (`5ef62dad70`). The signed catalog offers the new versions only after the manager runs "Release the listing" (asked).
- **Still to do:** `AC-008` after that step (update from the list keeps settings, key and data; the link box with the released packages), then archive and clean up.

## Classification and route

`Medium` / `Low`, `Direct Low-Risk`; no architecture review, no code review.

## Known limits

- Older AutoByteus is still offered these versions and links do nothing there; Proofline's Copy link is gone. Read from the code, not tried (`DEC-011`, `FU-001`).
- Lead Radar's real-node case API-17 is red, as on 1.0.0 (`DEC-012`, `FU-005`).
- The founder's own default browser was not reached (`DEC-009`).

## Follow-ups

`follow-ups.md`: `FU-001`..`FU-004` and `FU-006` (not urgent), `FU-005` (urgent, already sent).

## Where things are

- Ticket folder (in progress): `/home/autobyteus/workspace/.codex/worktrees/proofline-sdk-links/tickets/in-progress/sdk-links/`
- Branches `codex/sdk-links` in both repositories; worktrees `proofline-sdk-links` and `lead-radar-sdk-links`.
