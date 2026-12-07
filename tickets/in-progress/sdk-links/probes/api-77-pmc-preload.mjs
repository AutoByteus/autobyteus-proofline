// A `--import` preload for the application worker of the node under test (autobyteus-77 API/E2E; ticket-owned automation, not product code).
// It sends ONLY the full-text lookups to a loopback stand-in (A77_PMC_STAND_IN_URL): Europe PMC's REST service and NCBI's elink (so the first
// provider finds nothing and the Europe PMC provider answers). Every other request (UniProt, Open Targets, PubMed search, ClinicalTrials.gov) is untouched.
// Why: from this sandbox the public Europe PMC / NCBI services answered slowly or not at all (curl: "Terminated" after 20 s for 4 of 5 papers; elink: "address table is empty"),
// so "Read N full papers" would depend on the internet of the day, not on the page's link under test.
const EPMC = 'https://www.ebi.ac.uk/europepmc/webservices/rest';
const ELINK = 'https://eutils.ncbi.nlm.nih.gov/entrez/eutils/elink.fcgi';
const TO = process.env.A77_PMC_STAND_IN_URL;
if (TO) {
  const realFetch = globalThis.fetch;
  globalThis.fetch = (input, init) => {
    const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input?.url ?? String(input);
    if (url.startsWith(EPMC)) return realFetch(`${TO}/europepmc${url.slice(EPMC.length)}`, init);
    if (url.startsWith(ELINK)) return realFetch(`${TO}/eutils/elink.fcgi${url.slice(ELINK.length)}`, init);
    return realFetch(input, init);
  };
  process.stderr.write(`[autobyteus-77 pmc stand-in preload] pid ${process.pid}: Europe PMC and elink requests go to ${TO}\n`);
}
