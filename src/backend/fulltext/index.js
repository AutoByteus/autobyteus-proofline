// The one owner of full-text reading: tries the providers in order, caps the papers per dossier, caches by paper id, embeds the passages and
// picks the passages closest to a question. A provider is { name, find(pmids, signal) -> [{ pmid, id, url, fetchXml(signal) }] }; the licence,
// title and passages are read from the paper's own XML (parseJats). Providers for a customer's keys or private library drop in here.
import { ncbiPmc } from './providers/ncbi-pmc.js';
import { europePmc } from './providers/europepmc.js';
import { parseJats } from './jats.js';
import { topK } from './embed.js';
import { createLru } from '../lru.js';

export const MAX_PAPERS = 6;
export const TOP_PASSAGES = 8;
const MAX_CACHED_PAPERS = 120;
const cache = createLru(MAX_CACHED_PAPERS); // paper id -> { paper, passages: [{ section, text, vector }] }; worker-lived: C4 fills it, C3 reads it

const publicPaper = (c) => ({ id: c.paper.id, pmid: c.paper.pmid, url: c.paper.url, title: c.paper.title, licence: c.paper.licence, provider: c.paper.provider, passages: c.passages.length });

// pmids: PubMed ids in priority order. client embeds the passages; ncbiKey (optional) speeds up the NCBI queue.
// Returns { papers, passages, tokens, partial, read, of, ms }: `of` open-access papers were found (at most MAX_PAPERS) and `read` of them were
// read; partial results are fine when time runs out.
export async function readFullText(pmids, { client, ncbiKey = null, signal, budgetMs = 20_000, providerList = [ncbiPmc({ ncbiKey }), europePmc] } = {}) {
  const started = Date.now();
  const deadline = AbortSignal.timeout(budgetMs);
  const sig = signal ? AbortSignal.any([signal, deadline]) : deadline;
  const out = []; let tokens = 0; let partial = false; let found = 0;
  try {
    const candidates = [];
    for (const provider of providerList) {
      const open = pmids.filter((p) => !candidates.some((c) => c.pmid === p));
      if (!open.length || candidates.length >= MAX_PAPERS) break;
      try { for (const c of await provider.find(open, sig)) if (candidates.length < MAX_PAPERS) candidates.push({ ...c, provider: provider.name }); } catch { partial = true; }
    }
    candidates.sort((a, b) => pmids.indexOf(a.pmid) - pmids.indexOf(b.pmid));
    found = candidates.length;
    // The NCBI calls queue up behind each other anyway; parsing and embedding of one paper run while the next one is being fetched.
    const results = await Promise.all(candidates.map(async (c) => {
      const known = cache.get(c.id);
      if (known) return known;
      try {
        const parsed = parseJats(await c.fetchXml(sig));
        if (!parsed.passages.length) return null; // abstract only, or the publisher does not allow full text
        const { vectors, tokens: t } = await client.embed(parsed.passages.map((p) => `${p.section}: ${p.text}`), sig);
        tokens += t;
        const entry = { paper: { id: c.id, pmid: c.pmid, url: c.url, title: parsed.title, licence: parsed.licence, provider: c.provider }, passages: parsed.passages.map((p, i) => ({ ...p, vector: vectors[i] })) };
        cache.set(c.id, entry);
        return entry;
      } catch { partial = true; return null; }
    }));
    out.push(...results.filter(Boolean));
  } catch { partial = true; }
  if (deadline.aborted) partial = true;
  return { papers: out.map(publicPaper), passages: out.reduce((t, e) => t + e.passages.length, 0), tokens, partial, read: out.length, of: found, ms: Date.now() - started };
}

// The passages of the given cached papers that are closest to the question, as sources the answer step can cite and verify (ids F1, F2, ...).
// `found` counts the requested papers that are still in the cache (an evicted paper, or a restarted worker, is simply not found).
export async function passageSources(question, paperIds, { client, signal, k = TOP_PASSAGES } = {}) {
  const entries = paperIds.map((id) => cache.get(id)).filter(Boolean);
  if (!entries.length) return { sources: [], tokens: 0, found: 0 };
  const { vectors, tokens } = await client.embed([question], signal);
  const items = entries.flatMap((e) => e.passages.map((p) => ({ ...p, paper: e.paper })));
  const best = topK(vectors[0], items, k).map((x) => x.item);
  return { sources: best.map((p, i) => ({ id: `F${i + 1}`, url: p.paper.url, title: `${p.paper.id} · ${p.section}`, text: p.text })), tokens, found: entries.length };
}

export const clearFullTextCache = () => cache.clear();
