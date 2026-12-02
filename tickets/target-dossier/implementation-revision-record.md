# Implementation Revision Record — target-dossier (product name: Proofline)

## Revision Index

| Revision ID | Triggering Role / Report / Round | Finding IDs | Classification | Related Revision IDs | Result |
| --- | --- | --- | --- | --- | --- |
| IR-001 | Solution Designer handoff `Architecture Design Complete`, direct route (2026-12-02 11:30 CET), amended by SR-002 and SR-003 | N/A | `Initial Baseline` | SR-001, SR-002, SR-003; ARCH-REV `N/A`; CRR `N/A`; API-REV `N/A`; DR `N/A` | Work items 1–4 and 6 of the handoff complete on `main`; item 5 (Vercel adapter) dropped by SR-002 |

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
