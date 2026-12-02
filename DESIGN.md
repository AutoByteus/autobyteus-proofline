# Proofline — Design

## Architecture
- Node ≥ 22, no npm dependencies (`fetch`, `node:http`). `src/handlers.js` is the single request owner, served by `server.js`. The public URL is a Cloudflare quick tunnel to that one process (no serverless adapter); per-IP limits read `CF-Connecting-IP`.
- `src/nebius.js` is the only Token Factory caller; `src/sources/*` each own one public database API; `src/agent.js` owns the tool loop and synthesis.
- Page is static vanilla JS receiving NDJSON progress events.

## Conventions
- Secrets only from env / `.env` (gitignored); never logged, streamed or committed.
- Every claim shown carries a source URL and a quote verified against fetched text, or is marked unverified.
- Reasoning models: set `max_tokens` ≥ 3000; reasoning tokens are billed as output.
- Files < 300 lines, one concern each. New code only, dated commits.

## Design Cases
None yet.
