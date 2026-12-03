// A `--import` preload for the application worker of the node under test (autobyteus-50 API/E2E; ticket-owned automation, not product code).
// It sends ONLY requests to the Token Factory origin to the loopback stand-in (PROOFLINE_STAND_IN_URL, e.g. http://127.0.0.1:41235/v1) and leaves every other
// request (UniProt, Open Targets, PubMed, ClinicalTrials.gov, PMC, Europe PMC) untouched. The line it writes names the process, so the worker's log shows that it loaded.
const FROM = 'https://api.tokenfactory.nebius.com/v1';
const TO = process.env.PROOFLINE_STAND_IN_URL;
if (TO) {
  const realFetch = globalThis.fetch;
  globalThis.fetch = (input, init) => {
    const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input?.url ?? String(input);
    return url.startsWith(FROM) ? realFetch(TO + url.slice(FROM.length), init) : realFetch(input, init);
  };
  process.stderr.write(`[autobyteus-50 stand-in preload] pid ${process.pid}: requests to ${FROM} go to ${TO}\n`);
}
