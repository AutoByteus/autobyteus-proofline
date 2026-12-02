# Requirements — target-dossier ("Target Dossier": a biomedical evidence agent)

Status: **Approved** (Solution Designer within Ryan's direction, 2026-12-02 11:30 CET; Ryan informed in the step-1 report). Requested by: `/project_task_manager` (run `project_task_manager_5def73d0ea524e15bf96b1b228286a1b`), Task `accel-ai-innovate-berlin-hackathon-2`, Project `project_34099ed1-99cd-42ca-8f1a-75a136105971`. Direction owner: Ryan (user).
Authorities read: solution-designer SKILL.md, requirements-engineering.md. Evidence: [investigation-notes.md](investigation-notes.md).

## Problem and outcome
Biotech analysts, BD teams and VC associates spend hours assembling a first-look brief on a drug target (what the protein does, disease links, who is drugging it, which trials run, what recent papers say) from several public databases, and every claim must be traceable. Outcome: type a target (gene/protein) and optionally a disease; in about a minute get a dossier in which every claim carries a source link and a verbatim quote the product has checked against the fetched source text. Powered by NVIDIA Nemotron on Nebius Token Factory, which plans the research (tool calls) and writes the dossier. Today is greenfield: no current behavior exists (new code only, written 2026-12-02).

## Supported scenarios
- SC-1 (Normal): analyst enters `KRAS` + `pancreatic cancer` → sees live progress of agent steps (which tool, which query) → dossier sections with claims, each with ✓ verified / ⚠ unverified quote and source link → cost, tokens, latency shown.
- SC-2 (Normal, demo safety): visitor opens the link, picks one of 3 example dossiers saved from real runs → it renders instantly without spending credits.
- SC-3 (Edge, supported by spend constraint): the live-run budget is exhausted or the visitor exceeded the rate limit → clear message, example dossiers still available.
- SC-4 (Edge): an unknown target or a failing source → the dossier states what was not found; the run still completes with available sources, or ends with a readable error.
- SC-5 (Operational): the team runs the evaluation script → results table + JSON written, used as the proof link.

## Scope guardrail
In scope: UC-1 live dossier run (SC-1, SC-4); UC-2 saved example dossiers (SC-2); UC-3 spend/abuse limits (SC-3); UC-4 evaluation harness + public results page (SC-5); UC-5 public hosting.
Out of scope / non-goals: accounts/login; patient data of any kind (no input of personal/clinical records); medical advice or diagnosis; fine-tuning (only provided models allowed); paid databases; PDF export; chat follow-up (stretch only, D-6); editing the old Lead Radar repo or AutoByteus.

## Requirements
- REQ-1 Input: target symbol/name (required, ≤ 40 chars, letters/digits/-) and optional disease (≤ 60 chars). Reject other input with a readable message.
- REQ-2 Agent: a Nemotron model on Token Factory (primary `nvidia/nemotron-3-super-120b-a12b`) plans and calls tools over public sources: UniProt (function, disease), PubMed (search + abstracts), ClinicalTrials.gov (trials, phase, status), Open Targets (disease associations, known drugs). At least 3 distinct sources used per run when they return data. Bounded per run (restated SR-004, DEC-1): ≤ 8 tool calls; time (planning stops starting rounds at 45 s, target ≤ 90 s, hard stop 110 s); output tokens per call (planner 4,000, writer 8,000); spend bounded by REQ-7 caps. No single hard per-run token cap.
- REQ-3 Dossier: sections Summary, Biology & function, Disease evidence, Therapeutic landscape (drugs/trials), Recent literature, Risks/open questions. Each claim: text, source id, source URL, verbatim quote (5–40 words).
- REQ-4 Verification: every quote is checked against the fetched source text (normalized whitespace/case/punctuation); shown ✓ verified or ⚠ unverified; dossier header shows "N of M claims verified". A claim without a source is not shown as fact.
- REQ-5 Transparency: live progress of each agent step (tool, query, result count); per-run model, tokens, cost (live prices), latency; links to every source.
- REQ-6 Examples: ≥ 3 saved example dossiers from real runs, viewable without a model call.
- REQ-7 Spend limits: per-IP rate limit (default 3 live runs/hour), global cap (default 40 live runs/day), 4 concurrent runs, the per-run bounds of REQ-2; keys only server-side; never logged or sent to the browser.
- REQ-8 Responsible-use notice on the page: research tool, not medical advice; public data only; do not enter patient data; AI output can be wrong — check the quotes.
- REQ-9 Evaluation: script runs PubMedQA-L sample (default 100, stratified) through configured models (open Nemotron + others; closed baseline when a key is supplied) with identical prompts; writes JSON + Markdown table: accuracy vs expert label, quote-verified rate, $/1,000 answers, median & p90 latency, failures. A public page `/eval` renders the latest results.
- REQ-10 Hosting: public HTTPS URL usable from an unrelated browser with no install and no login; stays up until Ryan says done.

## Acceptance criteria
- AC-1 (REQ-1) invalid/empty target → readable error, no model call.
- AC-2 (REQ-2,3,5; SC-1) live run on KRAS + pancreatic cancer and on 2 other targets completes in ≤ 90 s with all six sections, ≥ 3 sources used, step progress visible.
- AC-3 (REQ-4) every claim shows verified/unverified; ≥ 80 % of claims verified on the 3 runs of AC-2; header count matches.
- AC-4 (REQ-5) cost, tokens, latency and model shown; matches the server's run record.
- AC-5 (REQ-6) 3 example dossiers render with no network call to Token Factory.
- AC-6 (REQ-7) 4th live run from one IP in an hour → limit message; key values absent from page source, responses, logs, repo (grep check).
- AC-7 (REQ-8) notice visible above the fold on the page.
- AC-8 (REQ-9) eval run produces table + JSON for ≥ 3 open models (+ closed baseline if key given); `/eval` shows it publicly.
- AC-9 (REQ-10) the public URL works in an incognito window and from a different network (e.g. phone on mobile data), 1280×720 and 1920×1080.
- AC-10 (SC-4) unknown target (e.g. `XYZZY1`) → run ends with "no data found" statement or readable error, no crash.

## Decisions
- D-1 (SD) Customer: biotech BD / VC analysts doing first-look target diligence. Reason: clear pain, judges (Accel) understand the buyer, public data exists.
- D-2 (SD) Primary model Nemotron Super 120B: cheapest strong reasoning model with working tool calls (EV-5/6/8); Nemotron central for the bounty. Ultra as comparison.
- D-3 (SD) Gold labels from PubMedQA-L (expert labels, public) instead of hand-labeling: credible and no labeling time. Ryan may spot-check; not needed.
- D-4 (Ryan, via manager ~11:28) Standalone web app, not an AutoByteus application.
- D-5 (Ryan, 2026-12-02 ~11:45 CET, conversation: "we don't go on Vercel ... use Cloudflare, it's the easiest"): host on this machine (`node server.js`) behind a Cloudflare quick tunnel; no Vercel. Keys stay on this host. Client IP for limits from the `CF-Connecting-IP` header.
- D-6 (SD) Cut: no login, no chat follow-up, no PDF; stretch only after AC-1..10.
- Q1 **Decided by Ryan (2026-12-02 ~11:40 CET, conversation: "Yes you can use my claude token for the comparisons")**: closed baseline — use the Claude API credit (recommended; Ryan creates an API key and saves it to a file on this host that we read, never print). Fallback without it: Kimi-K3.1-Pro as premium baseline (weaker claim).
- Q2 resolved by D-5 (Cloudflare tunnel).
- Q3 **Needs user**: public GitHub repo `ryan-zheng-teki/target-dossier` for proof link + dated commits (recommended).

- DEC-1 (SD, 12:18 CET): REQ-2/REQ-7 restated: no hard per-run token cap. Measured: max 31,959 tokens (~$0.012) over 12 runs; theoretical worst case ~$0.05/run × 40/day ≈ $2/day, which meets the Task's "per-run budget or rate limit" constraint. A hard cap (~10 lines) was declined during the freeze to avoid risk.
- DEC-2 (SD, 12:34 CET): junk words (test, hello, asdf, cancer, 12345) produced confident dossiers (API/E2E API-07s/07r). Option (b) chosen, time-boxed to 13:10: database evidence counts only on a gene-symbol/name/synonym match; otherwise no-data. Fallback if not clean: revert to 411a0e8 behaviour and document "enter a gene symbol" as a limitation.
- DEC-3 (SD, 12:53 CET, recorded 13:02): the public demo host runs with TD_RATE_PER_IP_HOUR=10 and TD_GLOBAL_PER_DAY=60 instead of the defaults 3/40, because venue visitors share one IP and judges could otherwise exhaust the stage's live runs. Same mechanism, proven by API/E2E at the defaults (API-16); spend still bounded (about $0.05 worst case × 60 ≈ $3/day; typical $0.01/run). Submission drafts state 10/60.
- DEC-4 (SD, 13:16 CET; Ryan delegated: "use whatever is available, no need to ask"): (1) the product stays on `nvidia/nemotron-3-super-120b-a12b` (a provided Token Factory catalog model); no organizer question. (2) Public limits raised to 30 per network per hour and 150 per day for the venue NAT (worst case ≈ $7.50/day, typical $0.01/run); node-only restart by PID, URL unchanged. (3) An eval-only product-level comparison with Claude Opus 5.5 as the writer on the same saved sources, time-boxed to 13:50. (4) The price and first-user wording goes into the drafts as [hypothesis] for Ryan's review.
- REQ-11 / DEC-5 (Ryan's request via manager 13:50, approved within direction by SD at 13:52 CET): "Ask about this dossier": a follow-up question answered ONLY from the sources already retrieved in that run (no new database calls), by Nemotron 3 Super at low reasoning; every claim carries a verbatim quote verified against its source (unverified shown with "!", never hidden; unknown source ids dropped); "not in the retrieved sources" when absent; question limits 20/network/hour and 300/day; behind flag TD_ASK (off by default; page unchanged when off). AC-11: with the flag on, (1) a question answerable from the KRAS example's sources returns verified claims; (2) an unanswerable question returns not-found; (3) invalid input returns 400 with no model call; (4) with the flag off, /api/ask returns 404 and the page is unchanged. Time-box: if not clean by 14:25 CET it stays off.
- REQ-11 amended (13:53 CET, Ryan via manager 13:58: "a bot ... they can ask questions, and continue to ask questions"): multi-turn chat. Each question carries the last 4 Q&A pairs (clipped ~600 chars per turn) plus the retrieved sources; claims are verified against source texts only; max 10 questions per dossier per page view; all other REQ-11 rules unchanged. Fallback: the single-question version if multi-turn is not clean by 14:18, otherwise off. AC-11(5): a follow-up question that depends on the previous answer resolves and stays grounded.
- DEC-6 (SD, 14:02 CET host clock; Ryan 14:0x: chat placement and full-text reading): (a) chat placement overlay-only (fixed right-margin panel ≥ 1560 px, drawer 1100–1559 px, bottom sheet < 1100 px, suggested-question chips); the landing page and dossier layout unchanged (deck and video in flight); deadline 14:22, else keep the bottom-of-page chat. (b) REQ-12 full-text reading of open-access PMC papers (≤ 6 per dossier, passages ~800 chars, Token Factory Qwen3-Embedding-8B top-8 retrieval into the chat, licence shown per paper, same quote verification), flag TD_FULLTEXT off by default; enabled only after SD tests through the public URL and a re-check of dossier/chat/eval/limits, never after 15:30. Freeze 14:30 for everything else. The form text describes only what is live at 14:30.
- DEC-7 (Ryan, 15:31–15:32 CET, conversation: "remove immmediately, this makes demo break" / "no worries, no one will use it. remove the limit immediatley"): after Ryan hit "Question limit reached (20 per hour per visitor)" (venue and test agents share one IP), all per-network and daily limits for live runs and chat were removed on the demo host (100000/hour, 1000000/day; concurrency 20). Environment values only, node-only restarts, URL unchanged. Supersedes REQ-7/DEC-3/DEC-4 limit values for the event; spend risk accepted by Ryan. The submitted form's field (5) still names the earlier 30/150 run limits.
