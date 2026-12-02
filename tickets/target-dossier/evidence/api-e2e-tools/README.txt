Temporary API/E2E tools used for ticket target-dossier (not product code, not part of `npm test`):
 run-client.mjs       POST /api/run, records every NDJSON line with arrival time, independently re-verifies each quote (own normalization), compares the stream with runs/<id>.json
 cdp.mjs              minimal Chrome DevTools Protocol driver (fresh Chromium profile per session)
 browser-journeys.mjs landing / examples / deep link / eval page at 1280x720, 1920x1080, 390x844 (+ optional live run)
 ui-error-states.mjs  invalid input, no-data view and limit message in the page
 fault.mjs            --import preload that makes chosen hosts fail (503 / network error / hang) for outage tests
 iplog.mjs            --import preload that logs cf-connecting-ip and socket address of /api/run requests
 crash-probe: see ../API-03-crash-probe.mjs
Usage examples are in the headers of the evidence logs.
