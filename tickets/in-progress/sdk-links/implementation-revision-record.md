# Implementation Revision Record — autobyteus-77 (sdk-links)

## Revision Index

| Revision ID | Triggering Role / Report / Round | Finding IDs | Classification | Related Revision IDs | Result |
| --- | --- | --- | --- | --- | --- |
| IR-001 | Solution Designer, Architecture Design Complete | N/A | `Initial Baseline` | `SR-003` | Implemented; ready for API/E2E |

## Revision Entries

### IR-001 — Both apps on SDK 0.1.2; Proofline's sources are links again

- Triggering role, report path, and round: Solution Designer, `design-spec.md`, initial round
- Triggering finding IDs: `N/A`
- Classification: `Initial Baseline`
- Prior authoritative result: `N/A`
- Current authoritative result: Proofline `786a8fc` (0.2.2) and Lead Radar `246f0ca` (1.0.1) on `codex/sdk-links`; task size `Medium`, architectural risk `Low`, confirmed
- Related solution revision IDs: `SR-003`
- Related architecture-review, code-review, API/E2E and delivery revision IDs: `N/A`
- Why this baseline is recorded: the first implementation handoff
- Approved behavior or requirement IDs affected: BEH-001…BEH-007; REQ-001, REQ-002, REQ-003, REQ-004 (version), REQ-005, REQ-006, REQ-009
- Implementation delta: SDK and devkit `^0.1.2` in both; Proofline's `links.js` reduced to `sourceLink`; URL rows, Copy link, node notice and their styles removed; a link without a tooltip no longer shows "undefined"; CI engine pin beta.14; README, DESIGN.md and TESTING.md wording
- Changed files or areas: see `implementation-handoff.md`, "Key Files Or Areas"
- Local validation and result: IMP-01 failed as expected before the change; IMP-02…IMP-08 pass
- Next recipient or routing: direct API/E2E
- Remaining limitations or risks: no real AutoByteus node, link box or browser opening seen; Lead Radar's real-node suite not run; the x64 CI engine unverified
