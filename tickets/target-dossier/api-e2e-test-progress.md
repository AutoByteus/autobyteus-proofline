# API/E2E Test Progress

Own progress log (rows are only added). Times are UTC (CET = UTC+1; the real clock reads 12:2x CET at the start of the round).

- Execution coverage report: `/home/autobyteus/workspace/accel-ai-innovate-berlin-hackathon/biomed-agent/tickets/target-dossier/api-e2e-execution-coverage-report.md`
- Planned cases: `api-e2e-coverage-investigation.md` Planned Cases (same case IDs)

| Time | Case ID | Event | Result | Note |
| --- | --- | --- | --- | --- |
| 11:18 | API-03 | Started | - | raw-socket probe of malformed URLs on own instance :8788 |
| 11:19 | API-03 | Checkpoint | Fail | `GET /%`, `//`, `/eval%zz`, `/examples/%ff.json`, `/api/run%zz`, `http://[` kill the node process (exit 1); SD alerted 11:2x. Output `evidence/API-03-crash-probe.out` |
| 11:21 | API-03 | Checkpoint | - | durable test `test/http-surface.test.js` written; FAILS 3/3 on committed code a7f9a80 (`API-03a`), passes on the implementation engineer's uncommitted fix in the working tree. Re-run on the fix commit once the implementation engineer reports it |
| 11:22 | API-03 | Completed | Pass (after fix) | fix commit 1acbeb0 by the implementation engineer; `API-03b` probe 10/10 ok (400 for the six crashing lines and `//`), `API-03c` npm test 11/11 on a clean archive of 1acbeb0, `API-03d` one post-fix probe through the public URL: `/%`, `//`, `/eval%zz` → 400, health 200 afterwards, no restart in `restarts.log`. The round's earlier Fail (API-03, commit a7f9a80/85141a7) is resolved |
| 11:20 | API-14 | Completed | Pass | public URL pages/headers/404s (`API-14-public-url-http-surface.log`) |
| 11:22 | env | Checkpoint | - | own instances on a clean archive of 1acbeb0 in /tmp/api-e2e/fixcopy: A :8788 (limits 100/500), B :8789 (defaults, header logging), C :8790 (max concurrent 2); own quick tunnel to B: https://retained-auckland-norman-ntsc.trycloudflare.com |
| 11:24 | API-04 | Completed | Pass | KRAS+pancreatic cancer on own instance A, 37.8 s, 19 claims/18 verified, independent verifier agrees (`API-04-live-run-kras-pancreatic-cancer.log`) |
| 11:25 | API-05a/05b/06a-d | Completed | Pass | BRAF+melanoma 21.9 s 18/18; HLA-DRB1 30.3 s 22/22; kras 28.2 s 18/20; p53 26.2 s 16/16; KRAS+migraine 14.5 s 16/17 (states no evidence); TP53+Crohn's 19.2 s 21/21 |
| 11:25 | API-02 | Completed | Pass | 23 requests, all 4xx with readable messages (`API-02-input-validation-matrix.log`) |
| 11:26 | API-15/16 | Completed | Pass | own tunnel: steps arrive at 2370, 2479, 4873, 5653, 6395, 7776 ms (not buffered); 4th run → 429 limit text; server saw cf-connecting-ip (non-loopback) with socket ::1 |
| 11:28 | API-07 | Completed | Fail | unknown targets: 3 of 6 completed runs returned a full "verified" dossier built from unrelated PubMed papers (XYZZY1, QWERTYU9), 3 returned correct no-data. Reported to implementation engineer 11:30 (finding #2) |
| 11:28 | API-08 | Checkpoint | Pass (part) | instance A (default concurrency 4): 6 simultaneous runs → 2 refused in <60 ms by the busy cap while 4 ran |
| 11:30 | API-07 | Checkpoint | - | finding #2 sent to implementation engineer (fixed `411a0e8`) |
| 11:32 | env | Checkpoint | - | own instances moved to `411a0e8`; at 11:38:53 the SD's public restart killed my instances (they share the command line `node server.js`): API-09 first attempt invalidated (files renamed `API-09x-INVALIDATED-*`) |
| 11:34 | API-08, API-17 | Completed | Pass | busy 429 at 36 ms, slot freed after abort, server alive |
| 11:35 | API-10 | Completed | Pass (F1 valid; F2-F7 first pass invalid, rerun 11:37) | outage matrix on `411a0e8` |
| 11:38 | API-07 | Checkpoint | Fail (partial) | junk words (`test`, `hello`, `asdf`, `cancer`, `12345`) still produce dossiers on `411a0e8`; DEC-2 (option b) from SD; fixed `7eda2a2` |
| 11:40 | env | Checkpoint | - | own instances restarted on `7eda2a2` (absolute script path); `npm test` 17/17 (`API-01-npm-test-7eda2a2.log`) |
| 11:42 | API-07, API-09 | Completed | Pass | 17 real names dossiers, 8 junk no-data, batches of 4 simultaneous visitors, slowest 45.3 s |
| 11:44 | API-14b, API-13 | Completed | Pass | public URL on `7eda2a2`: pages, 3 viewports, examples, deep link, `/eval`, console clean |
| 11:46 | API-13b, API-15b | Completed | Pass | public live run in browser 25.4 s 23/23; stream timing through the public tunnel |
| 11:47 | API-19, API-10b | Completed | Pass / Pass with observation O-3 | UI error states; outage matrix on the final build |
| 11:48 | API-11 | Completed | Pass | key scan 210 repo files + git history + 104 extra targets |
| 11:50 | API-18, API-20 | Completed | Pass | eval numbers recomputed; global daily cap |
| 11:55 | all | Completed | Pass | reports written; commit/push and handoff next |
