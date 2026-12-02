# Design Spec — target-dossier

Status: Architecture Design Complete (2026-12-02 11:30 CET). Basis: [requirements-doc.md](requirements-doc.md) (Approved), [investigation-notes.md](investigation-notes.md).
Authorities read: architecture-design.md, design-principles.md (Task Size And Architectural Risk); project `DESIGN.md`: none existed — created at repo root with this ticket.
Workspace: `/home/autobyteus/workspace/accel-ai-innovate-berlin-hackathon/biomed-agent`, branch `main`, greenfield.

## Shape
Node ≥ 22, **zero npm dependencies** (global `fetch`, `node:http`), vanilla JS page, NDJSON streaming. Same request handler serves local (`server.js`) and Vercel (`api/*.js` adapters + `vercel.json`, `maxDuration: 120`). New code written today; Lead Radar ideas (thinking control table, quote check, NDJSON) may be re-implemented, not copied wholesale.

## Spine (UC-1)
`POST /api/run {target, disease}` → `limits.check(ip)` → `agent.run()` emits events → stream to page:
1. `agent.js`: Nemotron Super with OpenAI `tools` (`uniprot_lookup`, `opentargets_target`, `pubmed_search` (returns abstracts), `trials_search`). Loop: model → tool_calls → execute in parallel → append tool results (each source item gets id `S1..Sn`, url, text) → repeat; stop at no tool calls, 8 calls, or 60 s. **Fallback (robustness):** if the model makes no/invalid tool calls in round 1, run a deterministic gather (all four tools with the target/disease) so a run never ends empty.
2. Synthesis call (same model): sources (truncated per source) → JSON dossier `{summary, sections:[{title, claims:[{text, source, quote}]}]}` using the six REQ-3 sections; JSON retry once.
3. `verify.js`: normalized substring check of each quote against its source text → `verified` flag; counts.
4. `cost.js`: live prices from `/v1/models?verbose=true` (cached) × usage summed over all calls.
Events: `step` (tool, args, count), `sources`, `dossier`, `metrics`, `done` | `error`. Each run saved to `runs/` locally (not on Vercel).

## Files (each one concern, < 300 lines)
```
server.js                 local HTTP: static public/, routes → src/handlers.js
api/run.js, api/eval.js   Vercel adapters → src/handlers.js
src/handlers.js           run (NDJSON stream), examples, eval results; input validation (REQ-1)
src/config.js             env: NEBIUS_API_KEY, BASELINE keys, caps; never logs values
src/nebius.js             only Token Factory caller: chat (+tools), JSON retry, thinking control per family, prices
src/sources/{uniprot,pubmed,trials,opentargets}.js   one public API each; return [{id,url,title,text}]
src/tools.js              tool schemas + dispatch to sources
src/agent.js              loop + fallback + synthesis
src/verify.js             quote verification
src/limits.js             per-IP hourly + global daily caps (in-memory; per instance on Vercel), per-run token cap
public/index.html, app.js, style.css    form, notice (REQ-8), progress, dossier, metrics, examples, link to eval
public/eval.html          renders public/eval/results.json
public/examples/*.json    ≥3 saved real runs (REQ-6)
eval/pubmedqa.js          fetch PubMedQA-L sample via HF datasets-server (cache to eval/data/), run models, write eval/results/*.json + .md, copy latest to public/eval/results.json
eval/baseline.js          closed-model client (Anthropic Messages API) used only by the eval, key from file given by env BASELINE_ENV_FILE
```

## Eval design (REQ-9)
Prompt identical for all models: question + abstract contexts → `{"answer":"yes|no|maybe","quote":"verbatim"}`. 100 items, stratified by label (fixed seed), concurrency 5, temperature 0, max_tokens 3000. Models: `nvidia/nemotron-3-super-120b-a12b`, `nvidia/Nemotron-3-Ultra-550b-a55b`, `deepseek-ai/DeepSeek-V4.1-Flash-1017` (or `openai/gpt-oss-120b`), `moonshotai/Kimi-K3.1-Pro` (premium open), closed baseline if a key is supplied (Q1; model id chosen at run time from Anthropic docs, disclosed). Closed prices from the provider's published price page, recorded in the results. Estimated spend: < $2 open, < $1 closed.

## Decisions / risks
- Secrets: keys server-side only; `.env` gitignored; key-leak grep before every push (AC-6).
- Rate limiting is in-memory → per Vercel instance; acceptable for a demo given per-run cap (~$0.01–0.03/run) and global cap; documented limitation.
- Nemotron thinking: leave reasoning on (quality) with max_tokens ≥ 3000; if latency > 90 s, switch synthesis to lower effort.
- NCBI without key: ≤ 3 req/s — serialize PubMed calls.
- No persistence, no migration. No existing system touched.

## Change Scope
Creates the whole `biomed-agent/` repo. Leaves alone: Lead Radar repo, AutoByteus, autobyteus-36/45/46. Follow-ups: none yet.

## Classification
`task_size: Medium` — one new small app, ~15 files, one owner. `architectural_risk: Low` — greenfield and isolated: no existing contract, persistence or ownership boundary changes; the public deployment and key handling follow the proven Lead Radar pattern and are covered by AC-6/AC-9 checks. Escalation trigger: if hosting needs keys in a third-party service beyond Ryan's own Vercel project, or a login/persistence is added, re-classify High. Route: direct implementation (time-boxed sprint, Task asks for light review).

## Timeline (CET)
11:35 implementation starts · 12:30 live run works locally + eval script running · 13:00 deploy · 13:30 feature-complete · 13:30–14:00 API/E2E incl. incognito/other network · 14:15 evidence + drafts · 15:00 cutoff.
