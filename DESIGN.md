# Proofline — Design

## Architecture
- Node ≥ 22, no npm dependencies (`fetch`, `node:http`). `src/handlers.js` is the single request owner, served by `server.js`. The public URL is a Cloudflare quick tunnel to that one process (no serverless adapter); per-IP limits read `CF-Connecting-IP`.
- `src/nebius.js` is the only Token Factory caller; `src/sources/*` each own one public database API; `src/agent.js` owns the tool loop and synthesis.
- Page is static vanilla JS receiving NDJSON progress events.
- `server.js` treats the request line as untrusted: an unparseable URL or percent escape ends in a 400, handler errors end in a 500, and process-level guards only log the error name and message. One request must never stop the process that serves every visitor.
- Run bounds: at most 8 tool calls, planning stops starting rounds at 45 s, hard stop at 110 s, 4,000 output tokens per planner call and 8,000 per writer call. There is no hard per-run token cap; spend is bounded by the per-visitor, daily and concurrent-run caps in `src/limits.js` (defaults 3 per hour, 40 per day, 4 at a time; env `TD_RATE_PER_IP_HOUR`, `TD_GLOBAL_PER_DAY`, `TD_MAX_CONCURRENT`). The limits are in memory and reset on restart.

## Full-text reading (REQ-12, flag `TD_FULLTEXT`)
- `src/fulltext/index.js` is the one owner: it tries the providers in order for the PubMed ids of a dossier (cited papers first), only passes a later provider the ids the earlier ones did not resolve, caps the papers at 6, caches by paper id, embeds the passages (`Qwen/Qwen3-Embedding-8B` on Token Factory) and picks the passages nearest a question; they enter the answer step as extra citable sources (F1…) verified against the passage text like every other source. A provider is a small module in `src/fulltext/providers/` exporting `{ name, find(pmids, signal) -> [{ pmid, id, url, fetchXml(signal) }] }`: today NCBI PMC (elink + efetch, one queue at 3 requests per second) and Europe PMC as the fallback. The licence, title and passages are read from the paper's own JATS XML (`jats.js`), so they come back with the fetch, not from `find`. Later providers (a publisher text-mining API with the customer's key, a customer's private library) are one more file in that list and need no change to the chat, `ask.js` or the page. Unpaywall is deliberately not used: it needs a personal email in every request.

## Conventions
- Secrets only from env / `.env` (gitignored); never logged, streamed or committed.
- Every claim shown carries a source URL and a quote verified against fetched text, or is marked unverified.
- Grounding: evidence counts only when the UniProt or Open Targets record that was retrieved is known by the visitor's target (symbol, synonym or protein name, compared ignoring case, dashes and punctuation; `src/verify.js targetIsGrounded`). Otherwise the run ends in "No data found". PubMed returns abstracts for any word and both gene databases return their closest hit, so neither counts without the name match.
- A source outage must not read as an unknown target; the run completes with the sources that answered. (Known gap: when UniProt and Open Targets are both unreachable the no-data text still blames the spelling; see `tickets/done/target-dossier/follow-ups.md`, FU-001.)
- The quote length of 5–40 words is a writer-prompt instruction, not enforced; verification applies to every quote whatever its length.
- Reasoning models: set `max_tokens` ≥ 3000; reasoning tokens are billed as output.
- Files < 300 lines, one concern each. New code only, dated commits.

## Design Cases
None yet.
