# Implementation Revision Record — target-dossier (product name: Proofline)

## Revision Index

| Revision ID | Triggering Role / Report / Round | Finding IDs | Classification | Related Revision IDs | Result |
| --- | --- | --- | --- | --- | --- |
| IR-001 | Solution Designer handoff `Architecture Design Complete`, direct route (2026-12-02 11:30 CET), amended by SR-002 and SR-003 | N/A | `Initial Baseline` | SR-001, SR-002, SR-003; ARCH-REV `N/A`; CRR `N/A`; API-REV `N/A`; DR `N/A` | Work items 1–4 and 6 of the handoff complete on `main`; item 5 (Vercel adapter) dropped by SR-002 |
| IR-002 | API/E2E crash probe; Solution Designer authorization 12:40 CET | N/A (6 request lines) | `Local Fix` | SR-001..003; API-REV not assigned | 1acbeb0: malformed URLs return 400; process guards added |
| IR-003 | API/E2E finding #2 (AC-10 failed about half the time on unknown targets), own instance, real model | API/E2E finding #2 | `Local Fix` | SR-001..003; IR-002; API-REV not assigned | 411a0e8: unknown symbols return no-data; a guard (`targetIsGrounded`) plus deterministic lookup before giving up |
| IR-004 | Solution Designer DEC-2 (12:35 CET) on API/E2E's junk-word finding (API-07s-junk-word-*.log) | API/E2E junk-word finding | `Local Fix` (decision DEC-2, option b) | SR-005; IR-003; API-REV not assigned | 7eda2a2: the typed target must match a name of the retrieved UniProt/Open Targets record; PubMed mentions no longer count |
| IR-005 | Solution Designer win-audit actions 2(b) and 4 (13:06 CET) | N/A | `Local Fix` (eval-only addition + static text) | SR-005; IR-004 | Nemotron 3.5 Super VL measured next to 3 Super (PubMedQA and 12 dossiers) without publishing; proof link on /eval |
| IR-006 | Solution Designer decision (13:16 CET): publish the 3.5 Super VL row | N/A | `Local Fix` (static data + CSS) | IR-005 | 8 rows on /eval; 7 existing rows unchanged; dossier comparison stays unpublished |
| IR-007 | Solution Designer, win-audit fairness of the headline row (13:20 CET) | N/A | `Local Fix` (eval-only rows, static data and page text) | IR-006 | Claude Opus 5.5 at default (medium) and high effort added: 80% and 82% against Nemotron's 78%; page headline compares against Claude's default effort; 10 rows published, 8 existing rows identical |
| IR-008 | Solution Designer, product-level closed comparison (13:28 CET) | N/A | `Local Fix` (eval-only script and static data) | IR-007 | Same sources, different writer: Claude's completed dossiers better grounded (99.5% vs 92.8% like for like), 19.7x cost, 1.8x latency, 3 of 12 refused (category bio, repeated); card on /eval |
| IR-009 | Solution Designer REQ-11 / DEC-5 (13:52 CET), multi-turn scope addition from Ryan (13:58 CET) | N/A | `Local Fix` (additive feature behind a flag) | IR-008 | Ask about this dossier: chat thread, 4-pair history, quotes verified against sources only; off unless TD_ASK=1 |
| IR-010 | Solution Designer, chat placement and full-text reading (14:02–14:20 host time) | N/A | `Local Fix` (additive, flagged) | IR-009 | Chat placement overlaid (docked, drawer, bottom sheet); full-text reading of open-access papers behind TD_FULLTEXT |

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

### IR-003 — Unknown targets end in "no data" instead of a dossier about unrelated papers

- Triggering role, report path, and round: API/E2E (`api_e2e_engineer`), finding #2, evidence `evidence/API-16-tunnel-run2-xyzzy1.log`, `API-16-tunnel-run3-xyzzy1.log`, `API-07-unknown-target-*.log`; code freeze exception for API/E2E findings.
- Triggering finding IDs: API/E2E finding #2 (AC-10); no ID assigned in the message.
- Classification: `Local Fix`
- Prior authoritative result: commit 1acbeb0 (code of a2c64d1) — `runAgent` returned the no-data result only when zero sources were retrieved. For an unknown symbol, UniProt, Open Targets and ClinicalTrials.gov returned 0, but multi-angle PubMed queries such as "XYZZY1 cancer therapy" are rewritten by PubMed into about 1.3 million unrelated hits, so 3 of 6 unknown-target runs produced a six-section, "verified" dossier built from unrelated papers.
- Current authoritative result: commit 411a0e8 — evidence counts as being about the target only when a UniProt or Open Targets source exists (both resolve aliases) or a retrieved title/text mentions the target as a whole word (`targetIsGrounded`, `src/verify.js`). Otherwise the agent runs its deterministic database lookup once, re-checks, and returns the no-data result without calling the writer; unrelated sources are not emitted.
- Related solution revision IDs: SR-001..SR-003 (no change); architecture-review `N/A`; code-review `N/A`; API/E2E revision ID: not assigned; delivery `N/A`
- Why this revision is recorded: AC-10 failed about half the time, and the failure breaks the product promise (a typo would give a confident, all-green dossier about something else).
- Approved behavior or requirement IDs affected: AC-10 / SC-4. REQ-4 intent (quotes verified against a source that is about the target). Valid targets unchanged.
- Implementation delta: `src/verify.js` adds `targetIsGrounded`; `src/agent.js` replaces "no sources → fallback + no-data" with "not grounded → fallback, re-check, no-data" and emits an empty `sources` event for the no-data case; the no-data message now reads `No data found for "X": UniProt, Open Targets, PubMed and ClinicalTrials.gov returned nothing that matches it. Check the spelling of the gene or protein symbol.`
- Changed files or areas: `src/verify.js`, `src/agent.js`, `test/grounding.test.js`, `test/agent-unknown-target.test.js` (stubbed-network regression test); docs: this record, the handoff Checks Run (IMP-16), `evidence/IMP-16-unknown-target-no-data.log`.
- Local validation and result: IMP-16 — XYZZY1 x6, QWERTYU9 x4, BLORPT3: 11 of 11 no-data; KRAS, HLA-DRB1, p53, HER2, PD-L1, VEGF, TREM2 produce dossiers (no false no-data); KRSA (a real term mentioned in PubMed abstracts) produces a dossier from the 9 sources that mention it; XYZZY1 alone, two runs: 3.1 s at $0.0004 (no PubMed noise that time) and 7.7 s at $0.0011, the run saved in the evidence log, where two PubMed queries returned 4 unrelated hits each and the guard still ended in no-data. `npm test` 15 pass; the regression test fails on the old agent.js and passes now; key scan 0 hits.
- Next recipient or routing: Solution Designer restarts the public server on 411a0e8; API/E2E reruns XYZZY1/QWERTYU9 several times plus KRAS, HLA-DRB1, p53 on the tunnel.
- Remaining limitations or risks: a literature-only token that a PubMed abstract happens to mention (such as KRSA) still yields a dossier from those abstracts, by design; a real target known only under a name that none of the four sources resolves or mentions as a whole word would get a "no data" result. The 12-target evaluation numbers were measured before this change; the guard does not alter the path for targets that UniProt or Open Targets resolve.

### IR-004 — Junk words end in "no data": the typed target must match the retrieved gene record

- Triggering role, report path, and round: Solution Designer decision DEC-2 (12:35 CET, `solution-revision-record.md` SR-005) on API/E2E's finding; evidence `evidence/API-07s-junk-word-*.log`, `API-07r-*.log`.
- Triggering finding IDs: API/E2E junk-word finding (no ID assigned); decision DEC-2.
- Classification: `Local Fix` (implementation of the decided option b)
- Prior authoritative result: commit 4cceaba (code of 411a0e8) — evidence counted as being about the target when any UniProt or Open Targets source existed or a retrieved text mentioned the target as a whole word. UniProt's free-text fallback and Open Targets' first hit return their closest record for any word, and PubMed abstracts mention words such as "cancer" or "test", so `test`, `hello`, `asdf`, `cancer`, `12345` produced confident dossiers.
- Current authoritative result: commit 7eda2a2 — UniProt (gene, synonym, ORF and protein names) and Open Targets (approved symbol/name, symbol/name synonyms) attach the compact names of the record they retrieved to their sources; `registry.names` holds them; `targetIsGrounded(names, target)` is true only when the visitor's target, compared ignoring case, dashes, spaces and punctuation, equals one of those names. The PubMed whole-word rule of IR-003 is removed. The deterministic lookup before giving up (IR-003) stays. No-data message: `No data found for "X": UniProt and Open Targets know no gene or protein by that name. Enter a gene symbol such as KRAS and check the spelling.` Input placeholder: "Gene symbol, e.g. KRAS" (copy only).
- Related solution revision IDs: SR-005 (DEC-2); architecture-review `N/A`; code-review `N/A`; API/E2E revision ID: not assigned; delivery `N/A`
- Why this revision is recorded: a junk word must not yield a confident, "verified" dossier about the closest unrelated gene.
- Approved behavior or requirement IDs affected: AC-10 / SC-4 (unknown input ends in a readable result); REQ-8 intent (research tool, no confident nonsense). Valid targets unchanged.
- Implementation delta: new `src/sources/match.js` (`compact`, `compactAll`); `src/sources/uniprot.js` and `src/sources/opentargets.js` add `aliases` to their items (Open Targets search now also requests `object { ... on Target { approvedSymbol approvedName symbolSynonyms nameSynonyms } }`); `src/tools.js` registry keeps `names` and strips `aliases` from stored sources; `src/verify.js` `targetIsGrounded(names, target)`; `src/agent.js` uses `registry.names`; `public/index.html` placeholder.
- Changed files or areas: as listed, plus tests `test/grounding.test.js` (matcher, grounding, registry), `test/agent-unknown-target.test.js` (stubbed network: unknown symbol, junk word with closest hits from both databases, alias her-2 via ERBB2 synonym); docs: this record, handoff Checks Run IMP-17, `evidence/IMP-17-junk-words-no-data.log`.
- Local validation and result: IMP-17 — NO-DATA for test, hello, asdf, cancer, 12345, XYZZY1 (6 of 6); dossiers for KRAS 17/17, HER2 24/24, PD-L1 14/18, p53 19/19, VEGF 19/19, PD1 14/16, HLA-DRB1 18/18, insulin 21/22, TREM2 18/19 verified (no false no-data). `npm test` 17 pass; the junk-word test fails on 411a0e8 and passes on 7eda2a2; key scan 0 hits; placeholder checked at 1280x720 and 390 px.
- Next recipient or routing: Solution Designer restarts the public server on 7eda2a2; API/E2E reruns junk words, aliases and real targets on the tunnel.
- Remaining limitations or risks: a target known only from the literature (for example KRSA) now gets "no data" (a change from IR-003, by the decision); a real gene whose names neither database lists under what the visitor types would get a false no-data (none found in the 9 tested targets); a name shared by several genes (PD1 matches PDCD1, SNCA, SPATA2 in Open Targets) is grounded by any retrieved record that carries it, and Open Targets/UniProt rank decides which record the dossier uses; the 12-target evaluation and the saved examples predate this change and contain only genes that both databases resolve.

### IR-005 — Nemotron 3.5 Super VL measured (unpublished) and the proof link on /eval

- Triggering role, report path, and round: Solution Designer, `win-audit.md` actions 2(b) and 4 (13:06 CET).
- Triggering finding IDs: N/A
- Classification: `Local Fix` (eval-only addition and static text; no app code change)
- Prior authoritative result: commit 973f3f8 — `/eval` and the results files cover 7 model settings and 12 dossiers on Nemotron 3 Super only.
- Current authoritative result: new eval files only; `public/eval-results.json` and `public/eval-dossiers.json` are byte-identical to before (md5 checked). `/eval` has one added line linking to `github.com/ryan-zheng-teki/proofline/tree/main/eval/results` (served from disk by the running public server; checked without a restart).
- Related solution revision IDs: SR-005; architecture-review `N/A`; code-review `N/A`; API/E2E revision ID: not assigned; delivery `N/A`
- Why this revision is recorded: audit action 2(b) (a model the Nebius pack recommends) and action 4 (proof link).
- Approved behavior or requirement IDs affected: REQ-9 / AC-8 (evaluation, proof link). No app behavior change.
- Implementation delta: `eval/pubmedqa.js` new row `nemotron-35-super-vl` and `--no-publish`; `eval/dossiers.js` `--no-publish`, per-model output names when `TD_MODEL` is set, `model` and `notes` in the report, and an eval-only fetch shim that swaps `reasoning_effort` for `enable_thinking: false` on the writing call for 3.5 Super VL only; `public/eval.html` and `public/style.css` proof line.
- Changed files or areas: as listed; results `eval/results/2026-12-02T12-06-49-817Z.{json,md}` (8-row combined report), `raw-nemotron-35-super-vl-n100-s7-v1.json`, `dossiers-nemotron-3-5-super-vl-*.json`, `dossier-runs-nemotron-3-5-super-vl/`, `nemotron-35-super-vl-comparison.md`.
- Local validation and result: PubMedQA row 70% (60–78), 98% quotes verified, $1.08 per 1,000, 3.7 s median, 0 failures; 12-target dossiers 11 of 12 in the batch (BTK: provider HTTP 529) and 12 of 12 with the BTK rerun: 253 of 262 verified; measurement finding: `reasoning_effort: low` is not honored by 3.5 Super VL (empty answers), `enable_thinking: false` works. Key scan 0 hits. Spend about $0.45.
- Next recipient or routing: Solution Designer decides what to publish; using 3.5 Super VL in the app needs a per-model thinking control (not done).
- Remaining limitations or risks: the dossier comparison is not like for like (3 Super writes at low effort, 3.5 VL with thinking off via the shim); 3.5 VL's dossier run used a request shim, not the shipped app path.

### IR-006 — The Nemotron 3.5 Super VL row is published on /eval

- Triggering role, report path, and round: Solution Designer decision of 13:16 CET (keep Nemotron 3 Super in the product; publish the added row; leave the dossier comparison unpublished; write the fallback down).
- Triggering finding IDs: N/A
- Classification: `Local Fix` (static data and CSS only; no app code)
- Prior authoritative result: IR-005 — the row existed only in unpublished eval files.
- Current authoritative result: commit e64b415 — `public/eval-results.json` has 8 models; the new row is labeled "Nemotron 3.5 Super VL (Nebius-recommended) · default reasoning"; the 7 existing rows are identical in every field to the previously published JSON (compared per row), header fields identical except `generatedAt`; `public/eval-dossiers.json` unchanged (same md5).
- Related solution revision IDs: SR-005/DEC decisions of 13:16 CET; architecture-review `N/A`; code-review `N/A`; API/E2E `N/A`; delivery `N/A`
- Why this revision is recorded: the row is part of the model-choice evidence; the label and the 8-row table are what judges see.
- Approved behavior or requirement IDs affected: REQ-9 / AC-8. No app behavior change.
- Implementation delta: label change in `eval/pubmedqa.js`; rerun from the cache (no model calls) published the combined report; `public/style.css` lets long model names wrap (max column width 250 px) so Latency and Failed stay visible at 1280 px; fallback section in `eval/results/nemotron-35-super-vl-comparison.md`; README wording.
- Changed files or areas: `eval/pubmedqa.js`, `public/eval-results.json`, `public/style.css`, `README.md`, `eval/results/2026-12-02T12-14-00-109Z.{json,md}`, `eval/results/nemotron-35-super-vl-comparison.md`.
- Local validation and result: per-row byte comparison 7 of 7 identical; public URL serves 8 models and a rendered /eval with 8 rows and the proof line; table fits at 1280 and 1920 px; key scan 0 hits; no restart.
- Next recipient or routing: none; fallback documented.
- Remaining limitations or risks: the saved example dossiers and the 12-target table remain Nemotron 3 Super outputs; the 3.5 VL dossier comparison is unpublished because it used an evaluation-only request shim.

### IR-007 — Claude Opus 5.5 at default and high effort, and a fairer headline

- Triggering role, report path, and round: Solution Designer, priority change of 13:20 CET (a skeptical judge compares Nemotron at default reasoning with Claude at low effort).
- Classification: `Local Fix` (eval-only rows, static data and page text; no app code)
- Prior authoritative result: commit 62d208d / e64b415 — 8 rows, Claude only at low effort (76%), headline "tie".
- Current authoritative result: commit 9c4aa28 — 10 rows; Claude Opus 5.5 at default effort (medium, sent explicitly): 80% (71–87), 100% quotes, $6.18 per 1,000, 1.7 s median; at high effort: 82% (73–88), $7.01, 2.2 s; both 0 failures, max_tokens 16,000. The 8 existing rows are identical in every field (compared per row against the previously published JSON); only the closed-baseline note changed. Headline cards compare Nemotron 3 Super (default reasoning) with Claude at default effort: "12.6× cheaper", "78% vs 80%", "2.2 s vs 1.7 s", with the plain sub-line "Claude is 2–4 points ahead at default and high effort (80%, 82%) and 2 points behind at low effort (76%); at n=100 the intervals overlap, so the differences are not significant." The word "tie" is removed from the page.
- Implementation delta: `eval/baseline.js` effort is a per-call parameter; `eval/pubmedqa.js` two new closed rows; `public/eval.js` card logic, `public/eval.html` sentence; `public/eval-results.json` republished.
- Local validation and result: per-row identity check 8 of 8; public URL renders 10 rows and the three cards; key scan 0 hits; Claude spend about $1.3.
- Remaining limitations or risks: the effort settings are the only knob varied; n=100.

### IR-008 — Same sources, different writer (Nemotron 3 Super vs Claude Opus 5.5)

- Triggering role, report path, and round: Solution Designer, win-audit action 6 (13:10 CET) and the decision of 13:28 CET to publish with refusals counted.
- Classification: `Local Fix` (eval-only scripts and static data; no app code)
- Prior authoritative result: commit 9c4aa28 — no product-level closed comparison.
- Current authoritative result: commit 2987e25 — `eval/writer-compare.js` runs both writers on the saved sources of the 12 published dossier runs with the app's writer prompt (copied and checked against `src/agent.js` at start) and `src/verify.js`; `eval/writer-compare-final.js` merges the full run with the rerun of the three refused requests; `public/eval-writers.json` feeds the new /eval card. Result: Nemotron 3 Super 12 of 12 completed, 221 of 234 quotes verified (94.4%), $0.0061, median 12.1 s; on the 9 targets Claude completed 167 of 180 (92.8%), $0.0060, 11.3 s. Claude Opus 5.5 (effort low, no temperature): 9 of 12 completed, 220 of 221 verified (99.5%), $0.1178 per completed dossier ($0.1070 per attempt, refusals billed), median 20.8 s. The Anthropic API refused 3 of 12 (APOE, BRAF, CD274): stop_reason `refusal`, stop_details category `bio`; all three refused again when rerun.
- Implementation delta: `eval/baseline.js` returns `stop_details`; the two scripts; results under `eval/results/writer-compare-*`; page card.
- Local validation and result: the writer prompt and cleaning code match `src/agent.js` (checked by the script at start); public URL renders the card; key scan 0 hits; Claude spend about $1.6 ($1.28 + $0.26).
- Remaining limitations or risks: one prompt, one Claude effort setting, 12 targets; the first attempt did not capture stop_details (the rerun did); latency measured with three requests in flight.

### IR-009 — "Ask about this dossier" (REQ-11), multi-turn, flagged

- Triggering role, report path, and round: Solution Designer, REQ-11 / DEC-5 (13:52 CET) with the multi-turn scope addition (13:58 CET).
- Classification: `Local Fix` (additive feature behind `TD_ASK=1`; flag off is the previous behavior)
- Prior authoritative result: commit 752e38a — no question box.
- Current authoritative result: see the commit named in the report to the Solution Designer. `POST /api/ask` (404 unless `TD_ASK=1`): validation (question 3–300 characters, at most 40 sources with texts clipped to 2,400 characters, https URLs, ids like S3, body at most 150 KB, history at most 4 pairs each clipped to 600 characters; 400 without a model call), own limits (20 per network per hour, 300 per day, 4 at once), one Nemotron 3 Super call at low reasoning (max_tokens 3,000; low effort did not return empty), quotes verified with `src/verify.js` against the source texts only (unverified claims kept and flagged, unknown source ids dropped), `notFound` handling; `/api/health` reports `ask`. UI: thread under the dossier, last 4 pairs sent as history, at most 10 questions per dossier per page view, box shown only when health says `ask:true` and every source carries its text.
- Implementation delta: new `src/ask.js`, `src/input.js` (validateInput moved, re-exported from handlers.js); `src/config.js`, `src/limits.js`, `src/handlers.js`, `server.js` additions; `src/nebius.js` retries HTTP 529 (provider overloaded; seen failing a live eval run and an ask request; also benefits live runs); `public/index.html`, `app.js`, `style.css`; `test/ask.test.js`; README and `.env.example`.
- Local validation and result: 24 unit and HTTP tests pass; real-model self-check on the KRAS example (27 sources with texts): approved inhibitors 2 of 2 verified, price question and a junk question give notFound, "hi" gives 400, follow-up with history resolves "those" (2 of 2 verified; 8 claims, 7 verified without history); about $0.003 per question; real browser thread test; flag off: `ask:false`, `/api/ask` 404, section hidden.
- Remaining limitations or risks: the endpoint verifies against the sources the client sends (no server-side session), so a caller can use it as a small text-grounded Q&A endpoint with their own text; bounded by the limits and the 300-character question; answers are only as good as the retrieved abstracts and records, not full papers.

### IR-010 — Chat placement (overlaid) and full-text reading (REQ-12), both flagged

- Triggering role, report path, and round: Solution Designer, 14:02 and 14:04–14:20 host time (placement constraint update; full-text design note; deadline moved to 14:40).
- Classification: `Local Fix` (additive; the page and the API are unchanged with the flags off)
- Prior authoritative result: commit 84c1552 — the chat sat at the bottom of the dossier; no full text.
- Current authoritative result: commit d3eb183 (placement: docked panel at 1560 px and wider, floating button with a right drawer at 1100–1559 px, bottom bar with a bottom sheet below 1100 px; the dossier column measured identical with and without the chat) and the full-text commit named in the report to the Solution Designer: `src/fulltext/` (`index.js` owner, `providers/ncbi-pmc.js`, `providers/europepmc.js`, `jats.js`, `embed.js`), `POST /api/fulltext` (404 unless `TD_ASK=1` and `TD_FULLTEXT=1`, counted under the ask limits, 20 s time-box with partial results, at most 6 papers), `fulltext` paper ids accepted by `/api/ask`, passages added as sources F1…, chat status line "Read N full papers (M passages) · licence shown per paper" with the paper list and licences, health `fulltext`.
- Local validation and result: 32 tests pass (parser, passage splitting, nearest-passage selection, provider order / cap / cache, quotes verified against passage text only, endpoint flag and limits); real services on the KRAS example: 6 papers and 407 passages read in 11.5 s, licences taken from each paper's XML; "What were the most common grade 3 or 4 adverse events with sotorasib, and how many patients had to reduce the dose?" is not answerable from the abstracts (notFound) and is answered from the PMC SAFETY section with 2 of 2 quotes verified ($0.0034); real-browser run of the same flow.
- Remaining limitations or risks: only open-access and author-manuscript text that PubMed Central or Europe PMC serve in XML; most 2026 papers are not there yet; Europe PMC's full-text download was slow in a probe (limited to 8 s); passages are ranked by embeddings of the question (and the question before it), so a vague follow-up can pick weak passages; the paper cache is in memory and lost on restart (the client then simply gets no passages for the ask).
