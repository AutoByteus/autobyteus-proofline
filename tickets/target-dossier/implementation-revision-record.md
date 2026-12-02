# Implementation Revision Record — target-dossier (product name: Proofline)

## Revision Index

| Revision ID | Triggering Role / Report / Round | Finding IDs | Classification | Related Revision IDs | Result |
| --- | --- | --- | --- | --- | --- |
| IR-001 | Solution Designer handoff `Architecture Design Complete`, direct route (2026-12-02 11:30 CET), amended by SR-002 and SR-003 | N/A | `Initial Baseline` | SR-001, SR-002, SR-003; ARCH-REV `N/A`; CRR `N/A`; API-REV `N/A`; DR `N/A` | Work items 1–4 and 6 of the handoff complete on `main`; item 5 (Vercel adapter) dropped by SR-002 |
| IR-002 | API/E2E crash probe; Solution Designer authorization 12:40 CET | N/A (6 request lines) | `Local Fix` | SR-001..003; API-REV not assigned | 1acbeb0: malformed URLs return 400; process guards added |

## Revision Entries

### IR-001 — Initial implementation baseline

- Triggering role, report path, and round: Solution Designer, `tickets/target-dossier/handoff.md`, initial round.
- Triggering finding IDs: N/A
- Classification: Initial Baseline
- Prior authoritative result: N/A
- Current authoritative result: the code on `main` of `biomed-agent/` (public mirror `github.com/ryan-zheng-teki/proofline`) at the commit named in `implementation-handoff.md`.
- Related solution revision IDs: SR-001 (design), SR-002 (hosting: Cloudflare tunnel, Claude Opus 5.5 baseline), SR-003 (name Proofline, public repo)
- Related architecture-review revision IDs: N/A (direct route)
- Related code-review revision IDs: N/A
- Related API/E2E revision IDs: N/A
- Related delivery revision IDs: N/A
- Why this baseline is recorded: first implementation of the whole greenfield app.
- Approved behavior or requirement IDs affected: REQ-1..REQ-10, AC-1..AC-10 (UC-1..UC-5). REQ-10 / AC-9 (public URL) depends on the tunnel the Solution Designer sets up.
- Implementation delta (by work item of the handoff):
  1. Agent + streaming page: `src/agent.js`, `src/tools.js`, `src/sources/*`, `src/nebius.js`, `src/verify.js`, `src/cost.js`, `src/handlers.js`, `server.js`, `public/index.html|app.js|style.css`.
  2. Eval + `/eval`: `eval/pubmedqa.js`, `eval/dataset.js`, `eval/baseline.js` (+ `eval/package.json`, eval-only Anthropic SDK), `public/eval.html|eval.js|eval.css`, results in `eval/results/` and `public/eval-results.json`.
  3. Limits and key-leak check: `src/limits.js`, `scripts/check-secrets.mjs`, CSP/nosniff headers in `server.js`.
  4. Examples: `public/examples/*.json` (three saved real runs) with `index.json`.
  5. Vercel adapter: dropped by SR-002; server.js serves everything on `PORT`, client IP from `CF-Connecting-IP`.
  6. Polish: writing-status event, Proofline name (SR-003), README.
- Changed files or areas: whole repository (greenfield). Tests: `test/*.test.js`.
- Local validation and result: see `implementation-handoff.md` Checks Run (IMP-01..IMP-08), evidence in `tickets/target-dossier/evidence/`.
- Next recipient or routing: direct route, Small/Medium + Low: API/E2E (recipient from `get_handoff_rules`).
- Remaining limitations or risks: in-memory limits reset on server restart; the public URL, incognito and other-network checks (AC-9) are not done by implementation; PubMed has no key (3 req/s), so simultaneous visitors share one serialized queue.

### IR-002 — Malformed request lines no longer crash the server

- Triggering role, report path, and round: API/E2E (`api_e2e_engineer`), crash probe `/tmp/api-e2e/crash-probe.out`, round 1; fix authorized by the Solution Designer at 12:40 CET (feature freeze lifted for this fix only).
- Triggering finding IDs: API/E2E report of 6 crashing request lines (`/%`, `/%E0%A4%A`, `/eval%zz`, `/examples/%ff.json`, `/api/run%zz`, `http://[`) and `//` (no finding ID assigned in the report).
- Classification: `Local Fix`
- Prior authoritative result: commit 8d66fa6 — `decodeURIComponent` sat outside the try block of the async `serveStatic` (unhandled rejection) and `new URL(req.url, …)` was unguarded, so one raw request ended the process.
- Current authoritative result: commit 1acbeb0 — malformed URLs and escapes answer HTTP 400, handler errors are caught and answered 500, process-level guards log name and message only and keep serving.
- Related solution revision IDs: SR-001..SR-003 (no change); architecture-review `N/A`; code-review `N/A`; API/E2E revision ID: not assigned in the report; delivery `N/A`
- Why this revision is recorded: unauthenticated denial of service of the public demo server by one request.
- Approved behavior or requirement IDs affected: REQ-10 / AC-9 (public URL stays up), responsible design (robustness). No behavior change for valid requests.
- Implementation delta: `server.js` — new `badRequest`, `pathnameOf`, `route`; `serveStatic(pathname, res)` decodes inside try; the request handler wraps `route()` in `.catch`; `process.on('uncaughtException' | 'unhandledRejection')` guards. `README.md` — per-run limits wording (tool calls 8, time 45 s planning / 110 s hard stop, output tokens per call 4,000 planner / 8,000 writer; spend bounded by per-visitor, daily and concurrency caps).
- Changed files or areas: `server.js`, `README.md`; docs `tickets/target-dossier/implementation-revision-record.md`, `evidence/IMP-15-malformed-requests.log`.
- Local validation and result: IMP-15 (all 6 inputs plus `//` → 400; traversal, NUL, `/api%2Frun` → 404; normal pages 200; server alive, log without exceptions); API/E2E probe 10 of 10 ok; `test/http-surface.test.js` (API/E2E's, untracked at the time) 3 pass on the fix and 0 of 3 on 8d66fa6's server.js; `npm test` 11 pass; key scan 0 hits.
- Next recipient or routing: Solution Designer restarts the public server on 1acbeb0; API/E2E re-validates the public URL.
- Remaining limitations or risks: the process guards keep the process alive after an unexpected exception; the Solution Designer also runs an auto-restart loop around the server. `TD_RUN_TOKEN_CAP` remains a soft planning guard (decision recorded by the Solution Designer: no code change).
