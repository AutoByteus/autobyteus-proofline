# Delivery / Release / Deployment Report — target-dossier (Proofline)

## Release / Publication / Deployment Scope

Finalize the validated ticket into `main` of the public repository `https://github.com/ryan-zheng-teki/proofline`. No release, tag or deployment was requested or is the guide's default (`RELEASE.md`). The public demo is owned by the Solution Designer and was neither restarted nor stopped by this delivery.

## Project Release Guide

- Release guide path and revision: `Created: RELEASE.md` (repository root, first version in the delivery commit `159a207`). No guide existed; `AGENTS.md` does not exist.
- Deviations from the guide and why: `None` (the guide was written from this delivery's own steps).
- Proposed guide fixes, and whether the user agreed: `None`. Open decision named for the user: whether the project will ever carry versions or tags (none used).

## Handoff Summary

- Handoff summary artifact: `tickets/done/target-dossier/handoff-summary.md`
- Handoff summary status: `Updated`
- Delivery revision record: `tickets/done/target-dossier/delivery-revision-record.md`
- Current delivery revision ID: `DR-001`
- Notes: docs sync report `docs-sync-report.md`; follow-ups `follow-ups.md` (FU-001 … FU-009).

## Initial Delivery Integration Refresh

- Bootstrap base reference: `main` of `origin` (greenfield; no ticket branch or worktree: the work was committed directly on `main`).
- Latest tracked remote base reference checked: `origin/main` = `92b4fa21bb5d987ec537cf4114eaac77721d889f` (`git fetch origin` at 12:52 CET, again before the push).
- Base advanced since bootstrap or previous refresh: `No` (remote head equals the validated artifacts commit).
- New base commits integrated into the ticket branch: `No`
- Local checkpoint commit result: `Not needed` (working tree clean at the start; `git status --porcelain` empty).
- Integration method: `Already current`
- Integration result: `Completed`
- Post-integration executable checks rerun: `Yes`
- Post-integration verification result: `Passed` — `npm test` on `92b4fa2`: `# tests 17`, `# pass 17`, `# fail 0` (12:53 CET); `node scripts/check-secrets.mjs --keys <Nebius env file>,<Claude baseline key file>`: `checked 3 secret value(s) against 225 repo files, git history and 0 extra target(s)`, `no secret values found`, exit 0.
- No-rerun rationale: not applicable (a rerun was done although no base commit was integrated, because it is free).
- Delivery edits started only after integrated state was current: `Yes`
- Handoff state current with latest tracked remote base: `Yes`
- Blocker (if applicable): none

## Verification

- Evidence judged: `Sufficient`
- Evidence relied on: `api-e2e-execution-coverage-report.md` (Acceptance-Criteria Proof table, Cases table, scorecard: final confidence 94%, no category below 90%, the 95% default not met with the gap named: outage wording, browsers and networks the host cannot provide, live checks outside `npm test`); critical files opened (below); my own rerun of `npm test`, the key scan and the public-URL probes from other networks (`evidence/DEL-01-other-networks-public-url-check-host.log`). Real Token Factory (Nemotron), four real public databases, a real Chromium on the real public URL and a real Cloudflare tunnel were used; mocked: outages (fetch fault injection), visitor identity on private instances (header), the model endpoint inside the durable HTTP test.

| Acceptance-Criteria ID | Cases And Files Checked | What You Saw | Judgement |
| --- | --- | --- | --- |
| AC-1 invalid/empty target → readable error, no model call | API-02 `API-02-input-validation-matrix.log`; API-19; API-01 `API-01-npm-test-7eda2a2.log` | `target 41 chars POST -> 400 {"error":"Enter a gene or protein name: up to 40 letters, digits or dashes (for example KRAS)."}`; `run records before=7 after=7 (no model call/no record for invalid input)`; npm test 17 of 17 incl. http-surface "reserve no slot" | Proven |
| AC-2 three targets ≤ 90 s, six sections, ≥ 3 sources, steps visible | API-04/05/06/09/13b/15 `API-07f-final-build-alias-and-junk-matrix.log`, `API-13b-public-live-run-browser.log`, `API-15b-streaming-through-public-url-her2.log` | final build: KRAS + pancreatic cancer 24 claims in 29.3 s, `fam:4`; BRAF 24.6 s; HLA-DRB1 31.5 s; slowest of 17 real names 45.3 s with four at once; in the real browser 25.4 s, 6 steps shown at 3.0 s and done one by one; the NDJSON lines arrive one at a time through Cloudflare (`+2177ms … +10016ms`, dossier `+21931ms`) | Proven |
| AC-3 verified/unverified per claim, ≥ 80%, header count matches | API-04b `API-04b-aggregate-verification-and-cost-check.txt`; API-12 `API-13-public-browser-journeys.log` | `"claims":1021,"verified":985,"verifiedPct":96.5,"runsBelow80pct":[]`; `"flagDisagreements":0` in every row of API-07f; header count equals rendered marks in 12 of 12 example renderings (`headerMatchesMarks:true`) | Proven |
| AC-4 cost, tokens, latency, model shown = run record | API-04b, API-13b, API-04 | `costNotEqualTokensTimesPrice:0` over 53 runs; page metrics `nemotron-3-super-120b-a12b/25.0 s/$0.0099/13,866 in · 6,372 out tokens/6 tool calls/26 sources`; `recordMatchesStream: true` | Proven |
| AC-5 3 examples render without a Token Factory call | API-12 `API-13-public-browser-journeys.log` | 4 chips × 3 viewports: `"requests":["GET /examples/kras-pancreatic-cancer.json"],"modelCall":false` | Proven |
| AC-6 4th run from one IP in an hour refused; key absent from page, responses, logs, repo | API-16 `API-16-tunnel-run4-refused.log`; API-08/20; API-11 `API-11-key-leak-check.log`; my rerun | `"http":429 … Live-run limit reached (3 per hour per visitor). The example dossiers below are always available.` through a real tunnel with a real `CF-Connecting-IP`; daily cap 429; `no secret values found` over 210 repo files, history and 104 extra targets, planted-key control caught; my rerun over 225 files and history: no hits | Proven at the code defaults. See **Deployed limits** below for the demo host |
| AC-7 notice above the fold | API-13 | `"noticeAboveFold":true,"formAboveFold":true,"horizontalOverflow":false` at 1280×720 and 1920×1080; not above the fold at 390×844 (not an AC viewport; FU-004) | Proven |
| AC-8 eval table + JSON for ≥ 3 open models, public `/eval` | API-18 `API-18-eval-numbers-recompute.log`; API-13 | recomputed accuracy, cost per 1,000 and label distribution from the raw results match the published numbers (baseline and Super row `match=true`; the other rows differ only in the median convention, 1–3%); the page shows 7 model rows + 12 dossier rows | Proven |
| AC-9 public URL: incognito, 1280×720 and 1920×1080, other network | API-13, 13b, 14, 15; `DEL-01-other-networks-public-url-check-host.log` | fresh Chromium profiles on the public URL at both sizes (console clean, live run in the browser); HTTPS valid, HTTP/2, security headers; streaming not buffered; DEL-01: `"OK","200"` in 24 probe results from 21 distinct nodes on other networks in other countries for `/`, `/eval` and `/api/health` | Proven for reachability and rendering. Not tested on a phone on mobile data by a person (Safari/Firefox neither); see User check |
| AC-10 unknown target → no data or readable error, no crash | API-07 (final), API-10b `API-07f-final-build-alias-and-junk-matrix.log`; `API-03b-crash-probe-after-fix.out` | 8 of 8 junk inputs `"nodata":true` with `No data found for "hello": UniProt and Open Targets know no gene or protein by that name. Enter a gene symbol such as KRAS and check the spelling.`; 17 of 17 real names and aliases dossiers; `GET /% -> 400`, server alive; outages end with a terminal event | Proven on `7eda2a2` |

- More evidence requested (from whom, what, result): `None`. The one gap I found (AC-9 other-network) I closed myself with DEL-01.
- User check needed: `No`. API/E2E classed the other-network part of AC-9 as `Only The User Can Check` because AI-crawler fetchers get 403 from Cloudflare and the host has no second network. An independent multi-location HTTP probe service (check-host.net) is a third-party vantage point that works; its 24 results show the page, the eval page and the health endpoint reachable from other networks. What it does not show is a phone's browser rendering the page on a carrier network; Chromium at 390×844 on the public URL and Cloudflare's own edge cover that to the degree a desktop host can. The Solution Designer asked Ryan to open the link on his phone; that is welcome and not a gate for finalizing. No `DEC-*` accepted risk exists.
- Re-verification after later re-integration: `Not needed` (the remote did not move before the push; see Repository Finalization).

### Deployed limits (observation for the Solution Designer)

Since 12:53 CET the demo host runs with `TD_RATE_PER_IP_HOUR=10`, `TD_GLOBAL_PER_DAY=60` (the code defaults are 3 and 40; `GET /api/health` shows `{"perIpPerHour":10,"globalPerDay":60}`). This happened after API/E2E's validation. REQ-7 and AC-6 are written for the defaults ("default 3 live runs/hour", "4th live run from one IP in an hour"); the refusal mechanism is the same code and was proven at other values (1 per hour API-19, 2 per day API-20, 3 per hour API-16). On the demo host the 4th run in an hour is no longer refused, the 11th is. Worst-case spend at 60 runs is about $3 per day (Solution Designer, 12:53 CET). There is no `DEC-*` for this decision in the requirements doc; recording one is the Solution Designer's call. I did not run a live refusal on the public host (it would lock out the host and spend budget).

## Release Decision

- Decision: `No release`
- Decided by: the project has no versions, tags or pipelines, and `RELEASE.md` (created here) makes "none" the default; the user's request did not ask for a release. A restart of the public demo to pick up code is available but not needed: the running node process started at 11:53:37 UTC, after `92b4fa2` (11:52:39 UTC), and `git diff --name-only 7eda2a2 92b4fa2` outside `tickets/` lists only `TESTING.md` and `test/http-surface.test.js`, so it serves the validated code; my delivery commit touches documents and the ticket archive only (nothing under `public/`, `src/` or `server.js`).

## Docs Sync Result

- Docs sync artifact: `tickets/done/target-dossier/docs-sync-report.md`
- Docs sync result: `Updated`
- Docs updated: `README.md`, `DESIGN.md`, `TESTING.md`; `RELEASE.md` created
- No-impact rationale: not applicable

## Ticket State Transition

- Ticket moved to `tickets/done/target-dossier`: `Yes` (`git mv tickets/target-dossier tickets/done/target-dossier`, after verification, before the final commit; no later round is planned)
- Archived ticket path: `/home/autobyteus/workspace/accel-ai-innovate-berlin-hackathon/biomed-agent/tickets/done/target-dossier`

## Version / Tag / Release Commit

Not applicable: no version bump, tag or release commit (`package.json` stays `0.1.0`, private).

## Repository Finalization

- Bootstrap context source: Solution Designer message 2026-12-02 ~12:55 CET ("Finalization target: main of https://github.com/ryan-zheng-teki/proofline, which is already the working branch; there is no separate integration branch. Commit only paths you own"), and the ticket `handoff.md`.
- Ticket branch: none (work is on `main`)
- Ticket branch commit result: `Completed` — delivery commit `159a207` (explicit paths: `DESIGN.md`, `README.md`, `TESTING.md`, `RELEASE.md`, and `tickets/` (the rename of the ticket folder, the new delivery documents and `DEL-01`)); a record commit on top (titled "Delivery record: commit hashes and final status for target-dossier") fills in the hashes and the final status.
- Ticket branch push result: not applicable (same branch)
- Finalization target remote: `origin` = `https://github.com/ryan-zheng-teki/proofline`
- Finalization target branch: `main`
- Target advanced after verification / acceptance: `No` (`git fetch origin` before the push: `origin/main` = `92b4fa2`)
- Delivery-owned edits protected before re-integration: `Not needed`
- Re-integration before final merge result: `Not needed`
- Target branch update result: already current
- Merge into target result: not applicable (direct commit on `main`, fast-forward push)
- Push target branch result: `Completed` — `git push origin main` → `92b4fa2..159a207  main -> main`; `git ls-remote origin main` = `159a207afd4a0d57c4b106336fb89f5206852199`; the repository is public
- User's checkout of the target branch (path): `/home/autobyteus/workspace/accel-ai-innovate-berlin-hackathon/biomed-agent` is the repository's only working tree and the one the demo runs from; delivery committed in it, so it holds the delivered commit: `updated to 159a207` (HEAD = `origin/main` = `159a207`, `git status -sb` shows `## main...origin/main`). One untracked path remains that is not delivery's: `tickets/target-dossier/evidence/SD-01-public-landing.png`, a screenshot the Solution Designer wrote into the old ticket path at 13:00 CET, after the archive move; left untouched and uncommitted (the SD may move it into `tickets/done/target-dossier/evidence/`)
- Repository finalization status: `Completed`
- Blocker (if applicable): none

## Release / Publication / Deployment

- Applicable: `No`
- Method: none (`RELEASE.md`: no release; a demo restart is the operator's decision)
- Method reference / command: not applicable
- Pipelines triggered and their results: none (the repository has no CI)

| Failed Run And Job | Classification (`Platform`/`Ours`) | Log Lines That Show The Cause | Action (rerun, or handed to whom) | Result |
| --- | --- | --- | --- | --- |
| none | — | — | — | — |

- Published artifacts checked against what the release should produce: not applicable. The public demo (`https://here-function-diploma-rankings.trycloudflare.com`, node pid 39369, tunnel pid 20448) was observed read-only: `/api/health` `ok:true` with the 10/60 limits; `/`, `/eval` HTTP 200 from this host and from 21 external nodes. At 11:53 UTC the host's restart loop printed `EADDRINUSE` and restarted node every second for about 5 s while the old process released the port (`tools/run/restarts.log`); it then stayed up (`FU-006`).
- Release/publication/deployment result: `Not required`
- Release notes handoff result: `Not required`
- Blocker (if applicable): none

## Post-Finalization Cleanup

- Dedicated ticket worktree path: none (no worktree was created)
- Worktree cleanup result: `Not required`
- Worktree prune result: `Not required`
- Local ticket branch cleanup result: `Not required`
- Remote branch cleanup result: `Not required`
- Blocker (if applicable): none. Not touched on purpose: the demo's node and cloudflared processes, `tools/` (cleanup after Ryan says done, coordinated by the Solution Designer).

## Escalation / Reroute (Use Only If Final Handoff Cannot Complete)

Not applicable.

## Release Notes Summary

- Release notes artifact created before verification / acceptance: none
- Archived release notes artifact used for release/publication: none
- Release notes status: `Not required` (no release)

## Deployment Steps

None. See `RELEASE.md` Deployment for how the demo is restarted.

## Environment Or Persisted-Data Transition Notes

- Approved persisted-data decision: none (no persisted data model; `runs/` is a write-only log, gitignored)
- Delivery action required: `None`
- Result and evidence: not applicable

## Verification Checks

`npm test` 17 of 17; key scan clean; file-name checks (`RELEASE.md` commands) print nothing; public URL probes (DEL-01) 24 of 24 `OK 200`.

## Rollback Criteria

Revert the delivery commit if a document is wrong; nothing served changes with it. Rollback of the demo itself: `RELEASE.md` Rollback.

## Final Status

- Verification complete (from the evidence, or the user's check where needed): `Yes`
- Repository finalization complete: `Yes`
- Applicable release/deployment/rollout complete or not required: `Yes` (not required)
- Applicable safe cleanup complete or not required: `Yes` (not required)
- Unresolved blocker: `None`
- Successful terminal package eligible for return: `Yes`
- Terminal package sent to the Solution Designer: `Yes` — sent with `send_message_to` right after this record commit was pushed
- Terminal message/reference: the message to `/solution_designer` from the delivery engineer run (its text is the authoritative terminal completion package)
