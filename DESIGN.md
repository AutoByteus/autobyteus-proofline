# Proofline — Design

Proofline is an AutoByteus application with a standalone mode: one backend (the platform's worker) and one page (the platform's iframe, or the standalone host). The research pipeline lives in the backend; the page only shows what it sends.

## Architecture

- **Composition, one file:** `src/backend/index.js` calls `defineApplication` with the `status` query, the `ask` and `readFullText` commands, and the `/dossier` WebSocket route. It holds no logic.
- **One owner per concern:**
  - `dossier-route.js` the session of a run (first frame, run signal, hard stop, the event and error contract);
  - `event-sender.js` the never-throwing, ordered channel a run writes to;
  - `commands.js` the commands and the query;
  - `settings.js` the only reader of `context.configuration` (model and keys, secrets resolved at the moment of use);
  - `errors.js` the one mapping from errors to codes and messages;
  - `src/shared/model-name.js` the default model id and how a text names the model (pure; bundled into both the backend and the page);
  - `model-client.js` the only Token Factory caller, made per request from `{apiKey, baseUrl, model}`;
  - `agent.js` the pipeline: planner tool loop, deterministic fallback, writer, quote verification; `tools.js`, `verify.js`, `ask.js`, `input.js`, `cost.js`, `sources/*`, `fulltext/*` its parts.
- **Dependencies point one way:** domain modules (`agent`, `ask`, `tools`, `verify`, `sources/*`, `fulltext/*`) import no SDK and no configuration; they get a `client` and plain parameters, and may import the pure `src/shared/model-name.js`. Only `index.js`, `settings.js`, `dossier-route.js` and `commands.js` touch `context`.
- **Page:** `src/frontend/index.html` holds the markup in a `<template>`; `src/frontend/app.js` starts the SDK and hands `applicationClient` to `src/page/main.js`. The page reads its own files by relative URL and its backend only through that client. The devkit bundles it.
- **Dependencies:** `@autobyteus/application-backend-sdk` and `@autobyteus/application-frontend-sdk` at runtime, the devkit for building. Nothing else; the evaluation harness has its own `eval/package.json`.

## The route and the commands (the contract)

- `/dossier` takes one text frame `{"type":"run","target":…,"disease":…}`; later frames are ignored. It answers one JSON event per frame in the order `start`, `step`*, `status`, `sources`, `dossier`, `metrics`, `done`, then closes with 1000; or `error {code, message}` and closes. A page that closes aborts the run and gets no error event. Codes: `INVALID_INPUT`, `KEY_NOT_SET`, `KEY_UNAVAILABLE`, `MODEL_UNREACHABLE`, `MODEL_ERROR`, `SOURCES_UNREACHABLE`, `TIMEOUT`, `FAILED`.
- `TIMEOUT` comes from a named deadline signal that fired, and from nothing else: the run's hard stop (`HARD_STOP_MS`, 110 s, owned by the route) or the question's own deadline (`ASK_DEADLINE_MS`, 75 s). Commands get no abort signal from the platform, so `ask` makes its own.
- Commands return `{ok: true, …}` or `{ok: false, code, message}`; they never throw.
- `src/backend/errors.js` is the one owner of every message. `KEY_NOT_SET` names the refused action ("…to run a dossier", "…to ask a question", "…to read full papers"): the route and the commands pass `action` (`run`, `ask`, `readFullText`) to `toProoflineError`, and the code is the same for all three. The page shows `message` for each, and after a refusal about the key (`KEY_NOT_SET`, `KEY_UNAVAILABLE`) reads `status` again (`src/page/setup-status.js`), so the setup note follows a key that was set or removed while the page was open.
- `ask`'s `paperIds` are references into the backend's full-text cache, not content. An id the cache no longer holds is skipped and reported as `fullText.found < fullText.requested`; the page then says so and reads the papers again.

## State that outlives a run (worker-lived, module level)

None holds a key or a user's data. All are lost when the worker restarts, and each has a visible consequence.

| State | Owner | Bound | Why shared | After a restart |
| --- | --- | --- | --- | --- |
| Full-text paper cache | `fulltext/index.js` | LRU, 120 papers | `readFullText` fills it, `ask` reads it | `fullText.found` reports it; the page reads again |
| PubMed → PMC link cache | `fulltext/providers/ncbi-pmc.js` | LRU, 3,000 PMIDs (a miss is remembered too) | the link of a PMID does not change; asking again costs an NCBI call and risks HTTP 429 | empty |
| NCBI request queue | `sources/ncbi.js` | one queue, gap 380 ms (110 ms with a key) | NCBI limits per IP or key, so pacing must span all runs | empty |
| Price table | `model-client.js` | one `/models` call per base URL and hour | prices only | fetched again |

## Run bounds

At most 8 tool calls; no new planning round after 45 s; the writer's budget ends at 90 s and the hard stop at 110 s; 4,000 output tokens per planner call and 8,000 per writer call; 60,000 tokens per run as the planning cap. There are no per-visitor, daily or concurrency limits: the application runs on its owner's node, with the owner's key.

## Conventions

- **Secrets:** only through the application's configuration. A key is resolved per request, passed to the model client (and the NCBI key to the NCBI queue), and never logged, returned, emitted or put in an error. Errors carry an HTTP status, never a header or a URL with a key. The worker redacts exact secret values as a second line, not the first.
- Every claim shown carries a source URL and a quote verified against fetched text, or is marked unverified.
- **Grounding:** evidence counts only when the UniProt or Open Targets record that was retrieved is known by the target (symbol, synonym or protein name, compared ignoring case, dashes and punctuation; `verify.js targetIsGrounded`). Otherwise the run ends in "No data found". PubMed returns abstracts for any word and both gene databases return their closest hit, so neither counts without the name match.
- **Outages are not "no data":** when neither gene database answered, the run ends in `SOURCES_UNREACHABLE`; when the model service cannot be reached, in `MODEL_UNREACHABLE`. "No data found" is only for a name the databases do not know.
- **Page isolation:** inside a node the page runs in an iframe with an opaque origin: no browser storage, no popups, no URL into the node, only the SDK transport. Standalone pages are not isolated, so these are rules of construction and are checked in `test/page/isolation.test.js`. A link that leaves the page (a source's title, the evaluation footer) is an `<a target="_blank" rel="noopener noreferrer">`, built for sources by `sourceLink` in `src/page/links.js`. Inside a node, the Application SDK hands its click to AutoByteus, which asks before it opens the link in the browser (AutoByteus 1.5.15-beta.14 or later); the page does nothing of its own for it. An answer's citation number always leads to its claim card in the page, which holds the title, the quote and the link.
- The quote length of 5–40 words is a writer-prompt instruction, not enforced; verification applies to every quote whatever its length.
- **Naming the model:** the model is a setting, so the page and the status texts name the one that is set. `src/shared/model-name.js` is the one owner of the default model id and of the naming rule (pure, no imports; the backend and the page both bundle it). The default keeps the wording the page shipped with ("Nemotron"); another model is named by its id without the vendor prefix. The backend names it in the run status (`agent.js`); the page in its first progress line (`progress.js`) and, from the `status` query, in the trust strip and the footer (`main.js`). The evaluation view describes its benchmark and keeps its wording.
- Reasoning models: set `max_tokens` ≥ 3000; reasoning tokens are billed as output. The planner uses default reasoning, the writer and `ask` use low effort.
- The notices and the evaluation wording are kept as they were published ("A research aid, not medical advice…"; the evaluation numbers and sentences). A change to them is a decision, not a refactor.
- Files < 300 lines, one concern each.

## Full-text reading

`fulltext/index.js` is the one owner: it tries the providers in order for the PubMed ids of a dossier (cited papers first), passes a later provider only the ids the earlier ones did not resolve, caps the papers at 6, caches by paper id, embeds the passages (`Qwen/Qwen3-Embedding-8B` on Token Factory) and picks the passages nearest a question; they enter the answer step as extra citable sources (F1…), verified against the passage text like every other source. A provider is a small module in `fulltext/providers/` with `{ name, find(pmids, signal) -> [{ pmid, id, url, fetchXml(signal) }] }`: NCBI PubMed Central (elink + efetch, through the NCBI queue; the optional key makes the queue faster) and Europe PMC as the fallback. The licence, title and passages come from the paper's own JATS XML. The result says `read` of `of` open-access papers, so a partial read is visible. Unpaywall is deliberately not used: it needs a personal email in every request.

## Design Cases

None yet.
