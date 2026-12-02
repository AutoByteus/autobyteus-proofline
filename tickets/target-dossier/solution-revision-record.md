# Solution Revision Record — target-dossier

## SR-001 — 2026-12-02 11:30 CET
- Trigger: Task accel-ai-innovate-berlin-hackathon-2 rewritten (Ryan ~11:30 CET: biomedical evidence agent; Lead Radar dropped); manager ~11:28: standalone web app decided by Ryan.
- Prior status: N/A (earlier Lead Radar plan was never authored to files; dropped).
- Requirements: SC-1..5, UC-1..5, REQ-1..10, AC-1..10 created; Approved by Solution Designer within Ryan's direction, Ryan informed in the step-1 report. Open Needs-user: Q1 (closed baseline credit), Q2 (Vercel account steps), Q3 (public GitHub repo) — none blocks starting the build.
- Design: design-spec.md created; DESIGN.md created. task_size Medium, architectural_risk Low → direct implementation.
- Gaps: closed baseline and hosting depend on Q1/Q2 answers.

## SR-002 — 2026-12-02 ~11:45 CET
- Trigger: Ryan's answers in conversation: Q1 yes (Claude API credit for the closed baseline; Ryan saves a key to /home/autobyteus/workspace/accel-ai-innovate-berlin-hackathon/.env.baseline); hosting = Cloudflare tunnel, not Vercel (D-5). Ryan asked about an AutoByteus SDK build: standalone host exists (docs/custom-application-development.md), but packages unpublished on npm (checked 11:34 CET) and standalone hosts read secrets as `Not set`; recommendation kept: plain web app today, SDK port after the event.
- Design impact: drop the Vercel adapter (api/, vercel.json); add tunnel run + CF-Connecting-IP for rate limits. Requirements otherwise unchanged; REQ-10 unchanged (public HTTPS URL).
- Open: Q3 public GitHub repo.

## SR-003 — 2026-12-02 11:53 CET
- Trigger: Ryan delegated the name and the GitHub repo choice ("you can decide").
- Decisions (SD): product name **Proofline** (web search found only a minor same-name construction-tool listing; working name for today, no trademark check). Public repo https://github.com/ryan-zheng-teki/proofline created and main pushed 11:53 after a whole-history key scan (0 hits for Nebius, Tavily and Claude keys).
- Requirements unchanged (naming only). Q3 resolved.

## SR-004 — 2026-12-02 12:18 CET
- Trigger: implementation engineer 12:27 (no hard per-run token cap implemented; soft guard only) and API/E2E ~12:15 (a malformed URL crashes the server: `GET /%`, `GET //`).
- Requirements: REQ-2/REQ-7 restated (DEC-1): per-run bounds are tool calls, time and per-call output tokens; spend bounded by per-IP/daily/concurrency caps. Intent unchanged (spend protection, Task constraint); decided by SD within direction.
- Crash: implementation correction against REQ-10/AC-9 (availability); fix authorized during the freeze (guard URL parsing, process-level guards, API/E2E regression test). Operational safety net: public server under an auto-restart loop (tools/run/serve-loop.sh) from 12:17 CET.

## SR-005 — 2026-12-02 12:34 CET
- Trigger: API/E2E finding #2 (AC-10 fake symbols, fixed in 411a0e8, public server restarted 12:31) and the junk-word gap (DEC-2).
- Requirements: AC-10 intent clarified, not changed: input that does not resolve to a target must end in no-data, not a dossier about unrelated entries. Implementation correction, time-boxed.
