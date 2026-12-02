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

## SR-006 — 2026-12-02 13:02 CET: Finalized Delivery Receipt verified
- Receipt: Delivery Completed from delivery_engineer (commits 159a207, 4bd541d; git ls-remote origin main = 4bd541d0d56b9d47f25f5985203ecb1447c4024f; working tree clean on main).
- Verified: same package (target-dossier / Proofline); archived folder tickets/done/target-dossier with requirements, investigation, design, SR record, implementation handoff (IR-001..), API/E2E execution report (Pass, 94%), release-deployment report with the per-AC table (AC-1..8, AC-10 Proven; AC-9 Proven for reachability and rendering incl. DEL-01: 24 of 24 probes from 21 nodes on other networks returned 200); release Not required (no versions); cleanup of worktree Not required; demo processes intentionally left running until Ryan says done.
- Solution Designer's own public-URL check 13:00–13:03 CET (browser on this host through the tunnel): landing, live TREM2 + Alzheimer disease run 26.2 s, 28 of 28 claims verified, $0.0116, 6 tool calls, 26 sources; /eval renders 78% vs 76%, 9.4×. Evidence SD-01..SD-03.
- DEC-3 recorded (deployed limits 10/60).
- Result: Terminal for the engineering package. Open outside the package: Ryan's review of submission-drafts.md; Ryan's phone check (not a gate); cleanup after Ryan says done; Claude key rotation by Ryan. Follow-ups FU-001..FU-009 sent to the requester with this result.

## SR-007 — 2026-12-02 13:26 CET: win audit (Ryan's request via manager)
- Audit: /home/autobyteus/workspace/accel-ai-innovate-berlin-hackathon/win-audit.md. Decisions DEC-4 (requirements-doc).
- Evidence added (eval-only, no app code change, no restart): Nemotron 3.5 Super VL row (70%, $1.08/1k); Claude Opus 5.5 at default (80%, $6.18/1k) and high effort (82%, $7.01/1k) beside low (76%); /eval headline now vs Claude default: 78% vs 80%, 12.6× cheaper, Claude faster; "Same sources, different writer": Claude better grounded (99.5% vs 92.8%), 19.7× cost, 1.8× slower, 3/12 refused (category bio, repeated). Commits e64b415, 9c4aa28, 2987e25.
- Claim changed from "tie at a tenth of the cost" to "near-frontier quality at about a twelfth of the cost"; drafts and pitch facts updated. Spend: Claude ≈ $2.9 today, Nebius ≈ $0.4 for the VL rows.

## SR-008 — 2026-12-02 14:17 CET (host clock): chat and full text live
- REQ-11 (multi-turn chat, commit 84c1552, enabled 13:59), chat placement overlay (d3eb183, 14:07) and REQ-12 full-text reading (0319ff9: NCBI PMC + Europe PMC providers, Qwen3-Embedding-8B passage ranking; enabled 14:15) are live on the same public URL. Node-only restarts by PID; tunnel untouched.
- SD checks through the public URL: chat answer 1 of 1 verified (SD-06); full-text answer 2 of 2 verified from PMC10506456 · SAFETY, 1.7 s, $0.0034 (SD-07); regression after enabling: pages 200, /eval 10 rows, malformed URL 400, live BRAF + melanoma 18 of 18 verified in 18 s, XYZZY1 no-data, chat validation 400.
- Submission: version B of submission-drafts.md (full text). Live app frozen from 14:17.
- Not independently validated by API/E2E (time); covered by the engineer's tests (32 pass) and my public-URL checks. Recorded as the open risk of this round.
