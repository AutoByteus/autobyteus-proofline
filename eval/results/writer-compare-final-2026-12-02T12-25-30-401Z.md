# Same sources, different writer (2026-12-02)

The same 12 targets, the same saved sources, the same writer prompt and the same quote check; only the writer model differs. Writer calls only (retrieval and planning excluded). Claude Opus 5.5 at low effort, no temperature; refusals count as failures.

On the targets Claude completed, its quotes are better grounded: **99.5%** of its 221 claims verified against the source text, against **92.8%** for Nemotron 3 Super on the same 9 targets (94.4% over all 12). That costs 19.7x more per completed dossier ($0.1178 vs $0.0060) and takes 1.8x as long (median 20.8 s vs 11.3 s), and the Anthropic API refused **3 of 12** requests (APOE, BRAF, CD274) with stop_reason `refusal`, category `bio`; all 3 refused again on a rerun. A refusal means no dossier, so it is counted as a failure; refused requests are still billed (all attempts: $0.1070 per dossier, 17.5x Nemotron).

| Writer | Dossiers completed | Claims verified | Writer cost per dossier | Writer latency median / p90 |
| --- | --- | --- | --- | --- |
| Nemotron 3 Super (low reasoning effort, as in the app), all 12 targets | 12 of 12 | 221 of 234 (94.4%) | $0.0061 | 12.1 s / 17.3 s |
| Nemotron 3 Super, only the 9 targets Claude completed | 9 of 9 | 167 of 180 (92.8%) | $0.0060 | 11.3 s / 15.3 s |
| Claude Opus 5.5 (effort low, no temperature; $4 / $20 per 1M tokens) | 9 of 12 | 220 of 221 (99.5%) | $0.1070 all attempts, $0.1178 completed only | 20.8 s / 23.2 s |

Refusals (counted as failures): APOE: stop_reason `refusal`, category `bio`, repeated on rerun: true; BRAF: stop_reason `refusal`, category `bio`, repeated on rerun: true; CD274: stop_reason `refusal`, category `bio`, repeated on rerun: true. The API's explanation text only suggests configuring a fallback model; none is configured here.

Setup: max_tokens 8000; 3 requests in flight; prices: Nemotron live Token Factory prices, Claude list price. The first attempt did not record stop_details; the three refused requests were rerun once with stop_details recorded. Full per-target results: `writer-compare-2026-12-02T12-20-34-026Z.json` and `writer-compare-2026-12-02T12-24-51-795Z.json`; the merged record is `writer-compare-final-2026-12-02T12-25-30-401Z.json`. Not a claim about Claude in general: one prompt, one effort setting, 12 targets.
