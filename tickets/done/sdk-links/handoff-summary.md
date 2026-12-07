# Handoff Summary — autobyteus-77 (sdk-links)

Delivery round `DR-002`: **Delivery Completed**. Details: `release-deployment-report.md`.

## What was delivered

Links inside both apps open: in AutoByteus 1.5.15-beta.14 or later, a click shows AutoByteus's **Open link?** box and **Open** opens the browser. Proofline's URL text, Copy link buttons and notice are gone; a source's title is its link. Both are built with Application SDK and devkit 0.1.2.

## Where it stands (2026-12-07)

- **Proofline 0.2.2:** https://github.com/AutoByteus/autobyteus-proofline/releases/tag/v0.2.2
- **Lead Radar 1.0.1:** https://github.com/AutoByteus/autobyteus-lead-radar/releases/tag/v1.0.1
- **Catalog:** offers both (listing pull request #4; "Release the listing" run `47885219486`).
- **Checked after publishing:** installed 0.2.1 / 1.0.0 update from the catalog with settings, keys and the saved search kept; the link box works with the released packages.

## Classification and route

`Medium` / `Low`, `Direct Low-Risk`; no architecture review, no code review.

## Known limits

- Older AutoByteus is still offered these versions and links do nothing there; Proofline's Copy link is gone. Read from the code, not tried (`DEC-011`, `FU-001`).
- Lead Radar's real-node case API-17 is red, as on 1.0.0 (`DEC-012`, `FU-005`).
- The founder's own default browser was not reached: the check records what AutoByteus hands to the system opener (`DEC-009`).

## Follow-ups

`follow-ups.md`: `FU-001`..`FU-004` and `FU-006` (not urgent), `FU-005` (urgent, already sent).

## Where things are

- Ticket folder: `tickets/done/sdk-links/` on Proofline `main` (the user's checkout `/home/autobyteus/workspace/autobyteus-proofline`).
- Releases: tags `v0.2.2` (`5b6952b`) and `v1.0.1` (`246f0ca`).
