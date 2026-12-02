# Investigation Notes — target-dossier (Accel AI Innovate Berlin, 2026-12-02)

Authorities read: solution-designer SKILL.md, requirements-engineering.md, architecture-design.md, design-principles.md (Task Size And Architectural Risk section only — time-boxed sprint, recorded honestly). Task `accel-ai-innovate-berlin-hackathon-2` read 11:26 CET (direction rewritten ~11:30 by Ryan: biomedical evidence agent).

Workspace: `/home/autobyteus/workspace/accel-ai-innovate-berlin-hackathon/biomed-agent` (new git repo, branch `main`, created 2026-12-02 11:28 CET; no base — greenfield, new code only). Finalization: same repo, pushed to a public GitHub repo only if Ryan agrees (Q3).

## Feasibility evidence (all 2026-12-02, 11:2x CET, from this host)

| ID | Probe | Result |
| --- | --- | --- |
| EV-1 | `curl` UniProt REST `rest.uniprot.org/uniprotkb/search?query=gene_exact:EGFR+AND+organism_id:9606+AND+reviewed:true` | 200 in 0.67 s; P00533, function text, no key |
| EV-2 | NCBI E-utilities `esearch.fcgi?db=pubmed&term=EGFR+osimertinib+resistance` | 200 in 0.56 s; 2,153 hits, PMIDs; `efetch` gives abstracts; no key (limit 3 req/s without key) |
| EV-3 | ClinicalTrials.gov v2 `api/v2/studies?query.term=EGFR+lung` | 200 in 0.75 s; NCT ids, titles, status, phase; no key |
| EV-4 | Open Targets GraphQL `api.platform.opentargets.org/api/v4/graphql` search KRAS | 200 in 0.46 s; no key |
| EV-5 | Token Factory `/v1/models?verbose=true` (probe `probes/model-probe.mjs`) | ids + prices: `nvidia/nemotron-3-super-120b-a12b` $0.30/$0.90, `nvidia/Nemotron-3-Ultra-550b-a55b` $1/$3, `nvidia/NVIDIA-Nemotron-3-Nano-30B-A3B` $0.06/$0.24, `moonshotai/Kimi-K3.1-Pro` $2/$10, `deepseek-ai/DeepSeek-V4.1-Flash-1017` $0.30/$1.20, `openai/gpt-oss-120b` $0.15/$0.60, `Qwen/Qwen3.8-27B` $0.45/$3 (per 1M in/out) |
| EV-6 | Grounded answer with verbatim quotes, `nemotron-3-super-120b-a12b`, default settings | 200, 3.9 s, 191 in / 1,004 out tokens of which 798 reasoning; valid JSON; quotes verbatim. Cost ≈ $0.0010 |
| EV-7 | Same, `Nemotron-3-Ultra-550b-a55b` | 200, 1.9 s, 838 out (631 reasoning); valid JSON, verbatim quotes. ≈ $0.0027 |
| EV-8 | OpenAI-style `tools` call, `nemotron-3-super-120b-a12b` (`probes/tool-probe.mjs`) | 200, 0.7 s; returned `tool_calls` `search_pubmed({"query":"EGFR lung cancer therapy"})` — tool calling works |
| EV-9 | PubMedQA expert-labeled set via HF datasets-server `qiaojin/PubMedQA`, config `pqa_labeled` | 200; rows have question, context abstracts, `final_decision` (yes/no/maybe) labeled by experts — a public gold set; no key |
| EV-10 | Vercel Functions limits (vercel.com/docs/functions/limitations, updated 2026-08-24) | Fluid compute Node: Hobby 300 s default and max; Pro 800 s; streamed responses allowed (duration includes streaming). A 30–90 s agent run fits. |
| EV-11 | Host tooling | Node 22.23.5, npm 10.9.9, `gh` logged in as ryan-zheng-teki; no `vercel`, no `cloudflared` installed; npm registry and GitHub releases reachable |

Observations:
- Nemotron Super/Ultra reason by default; reasoning tokens are billed as output (EV-6/7). Fine at these prices; keep `max_tokens` generous (≥3000) or answers can be cut off (Lead Radar measured empty answers with too small budgets on 2026-11-20).
- No biology-specific model on Token Factory (Task facts); general reasoning models + public databases as tools is the shape.

## AutoByteus application vs standalone (Ryan's question)
Evidence: the stage computer needs a public URL with no install (Task, dashboard hand-in). A standalone Node app meets this either on Vercel (EV-10) or from this host. Framework state (autobyteus-45/46 in progress, exposed Studio not an option) is the manager's verified fact in the Task; not re-investigated here. No evidence that the framework path is faster. Recommendation: standalone web app built by the agent team; "package as an AutoByteus application" is a roadmap line.

## Hosting options
- H1 Vercel (Ryan's account): stable URL, survives this host; needs Ryan to log in and to put a Nebius key into Vercel env (recommend a NEW dedicated key he can revoke after the event). Rate limiting in serverless is per instance (in-memory) — acceptable with a hard per-run token cap + a global daily run cap.
- H2 This host + Cloudflare quick tunnel (`cloudflared`, no account): keys stay here; URL is random and lives only while this host and the process run; egress via proxy not yet tested.
Code is designed to run both ways (one request handler, `server.js` locally, `api/` adapter for Vercel).

## Evaluation approach
- E1 (gold labels, quality): PubMedQA-L (1,000 expert-labeled questions, each with its abstract). Stratified sample of 100. Each model gets question + abstract, answers yes/no/maybe + verbatim supporting quote. Metrics: accuracy vs expert label, quote-verified rate, $ per 1,000 answers (live prices), median/p90 latency. Contestants: Nemotron Super (product model), Nemotron Ultra, one other open model, and a closed frontier baseline (needs Ryan, Q1). Limitation: public benchmark may be in training data of all models alike.
- E2 (product): ~10 real target dossiers: % claims whose quote is verified against fetched source text, tool calls, cost and latency per dossier. Same gathered evidence also sent to the closed baseline if time allows.

## Open questions (Needs user)
Q1 closed baseline credit/key; Q2 hosting (H1 vs H2); Q3 public GitHub repo for the proof link and dated commits.

## Supplement inventory
- `probes/model-probe.mjs`, `probes/tool-probe.mjs` — feasibility probes, disposable, read key from the Lead Radar `.env` path given as an argument, never print it.

## Update 11:37–11:50 CET
- EV-12 Cloudflare quick tunnel (`tools/cloudflared` 2026.11.2, arm64) from this host: registered at fra06 (QUIC), served HTTP 200 via `*.trycloudflare.com` to a probe server; probe stopped and removed 11:50.
- EV-13 Claude baseline key (Ryan, file `/home/autobyteus/workspace/accel-ai-innovate-berlin-hackathon/.env.baseline`, raw key, chmod 600): `GET /v1/models` 200 (claude-opus-5-5 listed); one `claude-opus-5-5` message 200 `end_turn`, 18 in / 4 out tokens. Baseline model: claude-opus-5-5 ($4/$20 per 1M).
- AutoByteus SDK check (Ryan's question): `docs/custom-application-development.md` (autobyteus-workspace fb5ee68322) documents a standalone host; `npm view @autobyteus/application-devkit` / `-backend-sdk` fail (not published) at 11:34; "Standalone hosts have no setup page yet: ... every secret `Not set`".
- SEC-1 (reported by implementation engineer 11:50 CET): at ~11:47 a `sed` meant to mask values printed the bare Claude key into the implementation engineer's session transcript (no file, log or commit). Action: told Ryan at once; recommended deleting the `accel-eval` key right after the event, or rotating now if he prefers (baseline rerun ~3 min). Nebius key never shown.
