# Solution Revision Record — autobyteus-77 (sdk-links)

## Revision Index

| Revision ID | Phase | Trigger / Report / Round | Finding IDs | Prior Status | Current Status | Affected Behavior / Requirement IDs | Result |
| --- | --- | --- | --- | --- | --- | --- | --- |
| SR-001 | Requirements | Initial coherent baseline (Task autobyteus-77) | N/A | N/A | Ready for Approval | BEH-001…007; REQ-001…009 | Waiting for the founder on DEC-006, DEC-007 |
| SR-002 | Mixed | Founder's answers, 2026-12-07; design | DEC-001, DEC-006, DEC-007 | Ready for Approval | Approved; design Ready (Medium / Low) | BEH-002…004, BEH-007; REQ-003, REQ-005, REQ-006, REQ-009; AC-003…006 | Copy link, URL text and notice removed; rule files corrected; real-Tavily gate skipped for 1.0.1; design written |

## Revision Entries

### SR-001 — Both apps on SDK 0.1.2, Proofline titles as links

- Phase and classification: Requirements, `Initial Baseline`
- Triggering input: Project Task autobyteus-77 and the manager's comment of 2026-12-07
- Triggering finding IDs: N/A
- Prior authoritative status: N/A
- Current authoritative status: requirements `Ready for Approval`; design not started
- IDs affected: BEH-001…007, REQ-001…009, AC-001…009, SCN-001…006, DEC-001…010
- Scenario-basis changes: N/A (baseline)
- Why recorded: the first baseline brought to the founder
- Canonical sections changed: all (new)
- Supplemental artifacts: none
- Product design evidence: none
- Intended behavior changed: N/A (baseline)
- Approval impact: pending; DEC-006 and DEC-007 need the founder
- Behavior-defining supplement versions: none
- Design/review basis invalidated: N/A
- Post-design classification: N/A
- Handoff: none yet
- Downstream impact: none yet
- Remaining gaps: DEC-006, DEC-007
- Next action: the founder's answers, then approval and design

### SR-002 — The founder's answers; requirements approved; design

- Phase and classification: Mixed (`Refinement` of the requirements, then the design)
- Triggering input: the founder, in this conversation on 2026-12-07:
  - "Of course you are able to change … When it's incorrect, then it should be changed. … You have the technical judgment, so don't ask me." (DEC-006)
  - "I don't think the copy link is still needed because since now we're able to click, just the user will simply click." (DEC-001)
  - "Yes, can the version skip it for the real tavlily key? No worry, because this ticket is same." (DEC-007; he then checked that only the pre-release test search is skipped, and the app still searches for real)
- Triggering finding IDs: DEC-001, DEC-006, DEC-007
- Prior status: requirements `Ready for Approval`; no design
- Current status: requirements `Approved` (SR-002); design `Ready`
- IDs affected: BEH-002, BEH-003, BEH-004, BEH-007; REQ-003, REQ-005, REQ-006, REQ-009; AC-003, AC-004, AC-005, AC-006; DEC-001 (changed), DEC-002 (superseded), DEC-006, DEC-007 (decided)
- Scenario-basis changes: SCN-002 loses the copy alternative
- Why recorded: the intended behavior changed (Copy link, URL text and notice removed), and the design followed
- Canonical sections changed: requirements (status, problem, BEH table, REQ-003/005/006/009, AC-003…006, UI, decisions, readiness); investigation (RSK-001, Architecture Investigation Findings); design-spec.md (new)
- Supplemental artifacts: none
- Product design evidence: none
- Intended behavior changed: `Yes`
- Approval impact: approved by the founder (DEC-001, DEC-006, DEC-007, words above); the rest by the Solution Designer within the direction, with the user informed in the same conversation. Baseline: requirements-doc.md at SR-002
- Behavior-defining supplement versions: none
- Design/review basis invalidated: N/A (first design)
- Post-design classification: `task_size=Medium`, `architectural_risk=Low` (design spec)
- Handoff: `Architecture Design Complete` → `/implementation_engineer` (direct route, Medium/Low); recorded in `handoff.md`
- Downstream impact: implementation, then code review, API/E2E and delivery as the team's rules route
- Remaining gaps: DEC-010 (Codex login on beta.14) is settled by API/E2E's check or an evidence request
- Next action: implementation

### SR-003 — The manager's two points: who gives the word, and older nodes

- Phase and classification: Requirements, `Refinement` (evidence and reporting; no change to the app's behavior)
- Triggering input: `/project_task_manager`, 2026-12-07:
  - "(1) The publishing hold stands, and the founder's own word counts wherever he says it … ('Release the listing' stays mine)."
  - "(2) … can AutoByteus older than beta.14 still install or update to Proofline 0.2.2 and Lead Radar 1.0.1? … If it can, say so in your ready-to-publish report."
- Prior status: Approved (SR-002); design Ready
- Current status: Approved (SR-003); design unchanged
- IDs affected: REQ-007 (who gives the word), AC-009 (report content), AC-010 (new: install on a beta.13 scratch node, recorded as a fact)
- Answer given now (Read): yes. The listing's `requires` keeps contract values 5/6/7, which SDK 0.1.2 did not raise. A node offers Install/Update unless an entry names an unknown key or value (`application_listing.md:53`), and a higher `version` is offered as an update (`:50`). The devkit's beta.14 minimum is checked only by the devkit's own commands. So nodes that list apps today will be offered both updates. There, Proofline's clicks do nothing (the SDK prevents the default and the old host ignores the message), and Copy link is gone; Lead Radar's links did nothing there before either. AC-010 measures it.
- Intended behavior changed: `No` (the app's behavior is unchanged; one evidence AC and a reporting duty added)
- Approval impact: within the direction (the manager's request); user informed through the ready-to-publish report
- Design impact: none; API/E2E scope gains AC-010 (one more scratch-node install, beta.13 AppImage)
- Handoff: none needed now; implementation continues. The handoff file notes AC-010 for API/E2E and AC-009's report content for delivery
- Next action: implementation

### SR-004 — The founder drops AC-010's run (DEC-011)

- Phase and classification: Requirements, `Refinement` (evidence; no change to the app's behavior)
- Triggering input: `/api_e2e_engineer`, 2026-12-07, relaying the founder's words in its conversation when it began fetching the beta.13 engine: "why do you need to download the early version? ... you should test the latest."
- Prior status: Approved (SR-003)
- Current status: Approved (SR-004); design unchanged
- IDs affected: AC-009 (the older-version effect is stated as expected from reading, not tried), AC-010 (not run), DEC-011 (new)
- Intended behavior changed: `No`
- Approval impact: the founder's decision (DEC-011); recorded, no further approval needed
- Design impact: none. API/E2E validates on beta.14 only
- Other: FU-002's "why outside" text no longer cites the superseded rule-file rule
- Handoff: none; the API/E2E round continues, and API/E2E carries "not tried, by the user's instruction" into its report
- Next action: API/E2E's result

### SR-005 — The founder keeps the ticket to the links (DEC-012)

- Phase and classification: Requirements, `Refinement` (scope held; no change to the app's behavior)
- Triggering input:
  - `/project_task_manager`, 2026-12-07: fix FU-005 (Lead Radar's run-follow race, real-node case API-17) in 1.0.1, with a controlled-delay proof, an independent review and five green runs.
  - The founder in this conversation, before any fix started: "We just want to test whether the link is clickable. Can it be clicked or not? Why just so many stuff? … we just want to make the application use the latest one SDK".
- Prior status: Approved (SR-004)
- Current status: Approved (SR-005); design unchanged
- IDs affected: AC-006 (API-17 may fail as on 1.0.0); DEC-012 (new)
- Investigation done before the founder's word (kept in case FU-005's Task uses it). A fix needs no platform change:
  - `ApplicationStartAgentInput.initialInput` is optional, and `agentExecution.sendInput` exists (contracts 0.1.2 `index.d.ts:119-124,162-174`).
  - The node posts an initial input exactly as it posts later input (`application-orchestration-host-service.ts:231-241,308-321,434-450`).
  - So Lead Radar can start the run without input, subscribe, then send the first message.
  - Proofline does not use `agentExecution` at all (no file in `src/` mentions it), so it has no such race.
- Intended behavior changed: `No`
- Approval impact: the founder's decision; it overrides the manager's request
- Design impact: none
- Handoff: none; API/E2E's round continues with API-17 recorded as pre-existing (FU-005), and delivery follows
- Next action: API/E2E's result
