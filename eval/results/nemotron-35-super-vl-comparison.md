# Nemotron 3.5 Super VL next to Nemotron 3 Super (2026-12-02)

Same prompt, n=100, seed 7 for PubMedQA-L; same 12 targets and the same agent for the dossier run. Nothing under public/ was changed.

## PubMedQA-L (100 expert-labeled questions)

| Model | Accuracy (95% CI) | Quotes verified | $ / 1,000 answers | Latency median / p90 | Failures |
| --- | --- | --- | --- | --- | --- |
| Nemotron 3 Super · default reasoning | 78% (69%–85%) | 98% | $0.49 | 2.2 s / 3.3 s | 0 |
| Nemotron 3 Super · low reasoning | 65% (55%–74%) | 96% | $0.26 | 1.2 s / 1.9 s | 0 |
| Nemotron 3.5 Super VL · default reasoning | 70% (60%–78%) | 98% | $1.08 | 3.7 s / 7.1 s | 0 |

Default reasoning did not fail for 3.5 Super VL, so no low-reasoning row was added (and `reasoning_effort: low` is not honored by this model, see below).

## Dossiers on 12 real targets (the real agent)

| Model | Runs completed | Claims verified | Median time | Slowest | Mean cost per dossier |
| --- | --- | --- | --- | --- | --- |
| Nemotron 3 Super (writer at low reasoning effort) | 12 of 12 | 222 of 236 (94.1%) | 21.9 s | 27.6 s | $0.0099 |
| Nemotron 3.5 Super VL (writer with thinking off, see below) | 12 of 12 (BTK rerun after an HTTP 529) | 253 of 262 (96.6%) | 27.1 s | 48.0 s | $0.0073 |

In the batch run itself, 11 of 12 completed (BTK failed with a provider HTTP 529, which the client does not retry); the BTK rerun alone gave 22 of 25 verified, 38.6 s, $0.0079. The table merges it in. Batch-only figures: 231 of 237 verified, median 27.1 s, slowest 48.0 s, mean $0.0072.

## Thinking control differs by model (measured on the same writer prompt, max_tokens 8000)

| Setting | Nemotron 3 Super | Nemotron 3.5 Super VL |
| --- | --- | --- |
| default | empty answer (all 8,000 tokens reasoning) | works: 3,715 tokens, 12.8 s |
| `reasoning_effort: low` | works (about 50 reasoning tokens) | FAILS: empty answer, 8,000 tokens reasoning |
| `chat_template_kwargs.enable_thinking: false` | not tested | works: 1,588 tokens, 3.9 s, no reasoning |

So the app as shipped (writer sends `reasoning_effort: low`) cannot use 3.5 Super VL: it would return no dossier. The evaluation run used an eval-only request shim (see `eval/dossiers.js`); the app code is unchanged. Using 3.5 Super VL in the app would need a per-model thinking control in `src/nebius.js` / `src/agent.js`.

## Fallback if an organizer says Nemotron 3 Super is not an approved model

The product stays on `nvidia/nemotron-3-super-120b-a12b` (decision of the Solution Designer, 2026-12-02 13:16 CET). The 3.5 Super VL row is published on /eval, labeled "Nebius-recommended"; the dossier comparison above is not published on the page because it used the shim.

To switch the product to `nvidia/Nemotron-3.5-Super-VL` (about 10 minutes, then a re-run of the alias and junk-word matrix):

1. In `src/nebius.js`, add a per-model thinking control: for this model the writing call (the one that now sends `reasoning_effort: "low"`) must send `chat_template_kwargs: { enable_thinking: false }` instead, because `reasoning_effort: low` is not honored by this model (empty answer after 8,000 reasoning tokens). The planner call keeps default reasoning (it worked in the 12-target run). Everything else in `src/agent.js` stays as is.
2. Set `TD_MODEL=nvidia/Nemotron-3.5-Super-VL` on the server (no code change for the model id).
3. Re-run: `npm test`; the junk-word and alias matrix (test, hello, asdf, cancer, 12345, XYZZY1 must be no-data; KRAS, HER2, PD-L1, p53, VEGF, PD1, HLA-DRB1, insulin, TREM2 must give dossiers); a handful of live runs for latency and verified share; the key scan.
4. Expected from the measurements above: dossiers about as grounded (96.6% of quotes verified in the 12-target run with thinking off), median about 27 s instead of 22 s, similar cost per dossier; on PubMedQA the 3.5 model scored 70% against 78% for Nemotron 3 Super at default reasoning.
5. The saved example dossiers were written by Nemotron 3 Super and would need the matching disclosure, or a re-save with the new model.
