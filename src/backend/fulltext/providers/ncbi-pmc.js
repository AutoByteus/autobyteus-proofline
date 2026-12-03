// Provider 1: NCBI PubMed Central open-access full text (elink pubmed -> pmc, then efetch db=pmc), through the shared NCBI queue.
// The key (optional) only makes the queue faster. The PubMed -> PMC link of a PMID does not change within a worker's life, so it is
// remembered: asking again for the same papers costs no elink call (FU-012). Bounded: the least recently used PMIDs go first (AR-007).
import { ncbiRequest } from '../../sources/ncbi.js';
import { createLru } from '../../lru.js';

export const MAX_CACHED_LINKS = 3000;
const links = createLru(MAX_CACHED_LINKS); // pmid -> 'PMC123' or null (no open-access copy); worker-lived, no key, no user data
export const clearNcbiLinks = () => links.clear();
export const ncbiLinkCount = () => links.size;

// -> [{ pmid, id }] for the PMIDs that have an open-access PMC copy. The answer is built from what was just read and what the cache held,
// not read back from the cache afterwards, so a request larger than the cache bound still gets a complete answer.
async function linkFor(pmids, { signal, ncbiKey }) {
  const linked = new Map();
  const unknown = [];
  for (const pmid of pmids) {
    if (links.has(pmid)) linked.set(pmid, links.get(pmid)); else unknown.push(pmid);
  }
  if (unknown.length) {
    const data = await ncbiRequest('elink.fcgi', [['dbfrom', 'pubmed'], ['db', 'pmc'], ['linkname', 'pubmed_pmc'], ['retmode', 'json'], ...unknown.map((p) => ['id', p])], { signal, ncbiKey });
    const found = new Map();
    for (const set of data.linksets ?? []) {
      const pmid = set.ids?.[0];
      const pmc = set.linksetdbs?.[0]?.links?.[0];
      if (pmid && pmc) found.set(String(pmid), `PMC${pmc}`);
    }
    for (const pmid of unknown) {
      const id = found.get(pmid) ?? null;
      links.set(pmid, id);
      linked.set(pmid, id);
    }
  }
  return pmids.flatMap((pmid) => (linked.get(pmid) ? [{ pmid, id: linked.get(pmid) }] : []));
}

export const ncbiPmc = ({ ncbiKey = null } = {}) => ({
  name: 'NCBI PMC',
  async find(pmids, signal) {
    if (!pmids.length) return [];
    return (await linkFor(pmids.map(String), { signal, ncbiKey })).map(({ pmid, id }) => ({
      pmid, id, url: `https://pmc.ncbi.nlm.nih.gov/articles/${id}/`,
      fetchXml: (sig) => ncbiRequest('efetch.fcgi', { db: 'pmc', id, retmode: 'xml' }, { signal: sig, ncbiKey, as: 'text' }),
    }));
  },
});
