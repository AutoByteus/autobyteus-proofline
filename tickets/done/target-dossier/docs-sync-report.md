# Docs Sync Report — target-dossier (Proofline)

## Scope

- Ticket: `target-dossier` (Task `accel-ai-innovate-berlin-hackathon-2`), `task_size` Medium, `architectural_risk` Low, direct low-risk route (no architecture review, no code review; API/E2E passed).
- Trigger: API/E2E `Pass` handoff, 2026-12-02 ~12:50 CET (final build `7eda2a2`, artifacts commit `92b4fa2`).
- Bootstrap base reference: `main` (greenfield, first commit 2026-12-02 ~10:2x CET).
- Integrated base reference used for docs sync: `origin/main` = `92b4fa21bb5d987ec537cf4114eaac77721d889f` (fetched at 12:52 CET; identical to the local `main` HEAD, nothing to integrate).
- Post-integration verification reference: `npm test` on that state, 17 of 17 pass (12:53 CET); key scan on repository and history, `no secret values found`.

## Why Docs Were Updated

- Summary: three fixes landed after the first implementation handoff (crash on malformed URLs `1acbeb0`, unknown symbols `411a0e8`, junk words `7eda2a2`) and API/E2E added `TESTING.md`. The long-lived docs described the earlier state (3 example dossiers instead of 4, no grounding rule, no statement of the malformed-URL rule, ticket paths that move on archiving) and the project had no release guide.
- Why this should live in long-lived project docs: a future change to `server.js`, `src/agent.js` or the limits has to follow the grounding rule, the untrusted-request-line rule and the run bounds, and a delivery needs the finalization and demo-restart rules.

## Long-Lived Docs Reviewed

| Doc Path | Why It Was Reviewed | Result | Notes |
| --- | --- | --- | --- |
| `DESIGN.md` | project design document; three behavior-changing commits since it was written | Updated | grounding rule, request-line rule, run bounds and limits knobs, known no-data wording gap, quote-length note |
| `TESTING.md` | testing guideline created by API/E2E in this ticket | Updated | ticket paths now point to `tickets/done/target-dossier/…`; two ticket-story parentheticals removed; note that the demo host runs other limit values than the defaults |
| `RELEASE.md` | release guide | Created | the project had none; first version from this delivery's finalization and the demo-host practice (see release/deployment report) |
| `README.md` | public front page; the API/E2E report recorded "3 saved example dossiers" while 4 exist | Updated | 4 examples, grounding sentence, limit knobs, doc pointers, layout lines |
| `AGENTS.md` | the project documents say to add a one-line pointer when one exists | No change | the repository has no root `AGENTS.md`; the README now points to the three documents instead |
| `.env.example` | documents configuration | No change | keys unchanged; limit knobs are optional and now described in `README.md`/`DESIGN.md` |

## Docs Updated

| Doc Path | Type Of Update | What Changed | Why |
| --- | --- | --- | --- |
| `README.md` | Correction + addition | input described as gene symbol or protein name; grounding sentence under How it works; limits are defaults and env-configurable, `/api/health` shows the values in force; `npm test` described as unit and HTTP-surface; pointer to DESIGN/TESTING/RELEASE; layout: `limits.js`, `match.js`, `test/`, `scripts/`, 4 examples, 12-target evaluation | API/E2E docs-sync note ("3" vs 4); final behavior |
| `DESIGN.md` | Addition | rules: untrusted request line (400/500, log-only guards), run bounds and limits knobs (no hard per-run token cap), grounding rule, outage must not read as unknown target (known gap), quote length not enforced | `1acbeb0`, `411a0e8`, `7eda2a2`, DEC-1, DEC-2, API/E2E O-2/O-3 |
| `TESTING.md` | Correction | archived ticket paths; removed incident stories; limit values are set explicitly in tests | paths move with the archive; project documents hold rules, not incident stories |
| `RELEASE.md` | New | finalization target and rules (direct to `main`, stage explicit paths, never force, key scan, stable cited paths, cross-OS file names with commands), release decision (none; demo restart is the operator's), checks before pushing, rollout watch, recovery, rollback, deployment of the demo | no guide existed |

## Durable Design / Runtime Knowledge Promoted

| Topic | What Future Readers Need To Understand | Source Ticket Artifact(s) | Target Long-Lived Doc |
| --- | --- | --- | --- |
| Target grounding | evidence counts only when a retrieved UniProt/Open Targets record is known by the target name; PubMed and closest-hit gene lookups alone produce confident dossiers about junk | `requirements-doc.md` DEC-2, `solution-revision-record.md` SR-005, API-07 rows | `DESIGN.md` Conventions, `README.md` |
| Untrusted request line | one malformed URL killed the process; the server answers 400 and guards only log | execution report API-03, `test/http-surface.test.js` | `DESIGN.md` Architecture |
| Per-run bounds without a hard token cap | spend is bounded by caps, not by a per-run token cap | `requirements-doc.md` DEC-1 | `DESIGN.md` Architecture, `README.md` |
| Demo deployment | node behind a Cloudflare quick tunnel; restart node only, never the tunnel; no `pkill -f "node server.js"`; limits are env knobs and in memory | solution-designer note, `solution-revision-record.md` SR-002, API/E2E O-7 | `RELEASE.md` Deployment, Recovery |
| Finalization in a shared checkout | several agents commit in one checkout; stage explicit paths | solution-designer note | `RELEASE.md` Finalization Target |

## Removed / Replaced Components Recorded

| Old Component / Path / Concept | What Replaced It | Where The New Truth Is Documented |
| --- | --- | --- |
| Vercel adapter (`api/`, `vercel.json`) in the design spec | Cloudflare quick tunnel to `server.js` (SR-002, D-5) | `DESIGN.md` Architecture, `RELEASE.md` Deployment; the design spec keeps its history. The stale comment in `src/limits.js` is `FU-008` |
| "3 saved example dossiers" | 4 saved examples (EGFR, KRAS, LRRK2, PCSK9) | `README.md` |
| Hard per-run token cap (REQ-2/REQ-7 first wording) | per-run bounds on tool calls, time and per-call output tokens, plus caps (DEC-1) | `DESIGN.md` Architecture |

## No-Impact Decision (Use Only If Truly No Docs Changes Are Needed)

Not used: docs were updated.

## Delivery Continuation

- Result: `Pass`
- Next delivery action: verification record, archive, commit, push, user's checkout, report.
- Notes: problems outside this ticket are in `follow-ups.md` (FU-001 … FU-009). The deployed limit values (10 per hour per visitor, 60 per day, set by the Solution Designer at 12:53 CET) differ from the defaults in `README.md` and `DESIGN.md` on purpose: they are the host's setting, recorded in the release/deployment report and in `RELEASE.md` as an override the host may make.
