// Provider 2: Europe PMC open-access full text, used only for PMIDs that the first provider did not resolve.
import { getJson } from '../../sources/http.js';

const BASE = 'https://www.ebi.ac.uk/europepmc/webservices/rest';

export const europePmc = {
  name: 'Europe PMC',
  async find(pmids, signal) {
    const found = [];
    for (const pmid of pmids.slice(0, 6)) { // a fallback only: at most 6 lookups
      try {
        const data = await getJson(`${BASE}/search?query=${encodeURIComponent(`EXT_ID:${pmid} AND SRC:MED AND OPEN_ACCESS:y`)}&format=json&resultType=lite`, { signal });
        const id = data.resultList?.result?.[0]?.pmcid;
        if (id) found.push({ pmid: String(pmid), id, url: `https://pmc.ncbi.nlm.nih.gov/articles/${id}/`, fetchXml: async (sig) => {
          const res = await fetch(`${BASE}/${id}/fullTextXML`, { signal: sig ? AbortSignal.any([sig, AbortSignal.timeout(8_000)]) : AbortSignal.timeout(8_000) });
          if (!res.ok) throw new Error(`HTTP ${res.status} from www.ebi.ac.uk`);
          return res.text();
        } });
      } catch { /* a PMID that cannot be looked up is simply not available from this provider */ }
    }
    return found;
  },
};
