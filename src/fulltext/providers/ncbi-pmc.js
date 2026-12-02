// Provider 1: NCBI PubMed Central open-access full text (elink pubmed -> pmc, then efetch db=pmc). NCBI allows 3 requests per second
// without a key, so every NCBI call goes through one queue with a gap.
import { getJson } from '../../sources/http.js';

const EUTILS = 'https://eutils.ncbi.nlm.nih.gov/entrez/eutils';
let queue = Promise.resolve();
const gap = () => new Promise((r) => setTimeout(r, 380));
const serialized = (fn) => { const run = queue.then(fn); queue = run.then(gap, gap); return run; };

export const ncbiPmc = {
  name: 'NCBI PMC',
  async find(pmids, signal) {
    if (!pmids.length) return [];
    const ids = pmids.map((p) => `id=${encodeURIComponent(p)}`).join('&');
    const data = await serialized(() => getJson(`${EUTILS}/elink.fcgi?dbfrom=pubmed&db=pmc&linkname=pubmed_pmc&retmode=json&${ids}`, { signal }));
    return (data.linksets ?? []).flatMap((ls) => {
      const pmid = ls.ids?.[0];
      const pmc = ls.linksetdbs?.[0]?.links?.[0];
      if (!pmid || !pmc) return [];
      const id = `PMC${pmc}`;
      return [{ pmid: String(pmid), id, url: `https://pmc.ncbi.nlm.nih.gov/articles/${id}/`, fetchXml: (sig) => serialized(async () => {
        const res = await fetch(`${EUTILS}/efetch.fcgi?db=pmc&id=${id}&retmode=xml`, { signal: sig ? AbortSignal.any([sig, AbortSignal.timeout(15_000)]) : AbortSignal.timeout(15_000) });
        if (!res.ok) throw new Error(`HTTP ${res.status} from eutils.ncbi.nlm.nih.gov`);
        return res.text();
      }) }];
    });
  },
};
