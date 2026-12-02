// PubMed via NCBI E-utilities (no key: at most 3 requests/s, so calls are serialized with a gap).
import { clip, getJson } from './http.js';

const EUTILS = 'https://eutils.ncbi.nlm.nih.gov/entrez/eutils';
let queue = Promise.resolve();
const gap = () => new Promise((r) => setTimeout(r, 380));
const serialized = (fn) => { const run = queue.then(fn); queue = run.then(gap, gap); return run; };

const ENTITIES = { '&amp;': '&', '&lt;': '<', '&gt;': '>', '&quot;': '"', '&apos;': "'" };
const decode = (s) => s.replace(/<[^>]+>/g, '').replace(/&(amp|lt|gt|quot|apos);/g, (m) => ENTITIES[m]).replace(/&#(x?)([0-9a-fA-F]+);/g, (_, hex, n) => String.fromCodePoint(Number.parseInt(n, hex ? 16 : 10)));

export function parseArticles(xml) {
  return [...xml.matchAll(/<PubmedArticle>([\s\S]*?)<\/PubmedArticle>/g)].map(([, a]) => {
    const pmid = a.match(/<PMID[^>]*>(\d+)<\/PMID>/)?.[1];
    const title = decode(a.match(/<ArticleTitle[^>]*>([\s\S]*?)<\/ArticleTitle>/)?.[1] ?? '');
    const year = a.match(/<PubDate>[\s\S]*?<Year>(\d{4})<\/Year>/)?.[1] ?? a.match(/<MedlineDate>(\d{4})/)?.[1] ?? '';
    const journal = decode(a.match(/<Journal>[\s\S]*?<Title>([\s\S]*?)<\/Title>/)?.[1] ?? '');
    const abstract = [...a.matchAll(/<AbstractText([^>]*)>([\s\S]*?)<\/AbstractText>/g)]
      .map(([, attrs, body]) => { const label = attrs.match(/Label="([^"]+)"/)?.[1]; return `${label ? `${label}: ` : ''}${decode(body)}`; })
      .join(' ');
    return { pmid, title, year, journal, abstract };
  }).filter((x) => x.pmid && x.abstract);
}

export async function pubmedSearch({ query, recent = false, max_results = 5 }, signal) {
  const retmax = Math.min(Math.max(Number(max_results) || 5, 1), 6);
  const term = encodeURIComponent(String(query).slice(0, 300));
  const search = await serialized(() => getJson(`${EUTILS}/esearch.fcgi?db=pubmed&retmode=json&retmax=${retmax}&sort=${recent ? 'pub_date' : 'relevance'}&term=${term}`, { signal }));
  const ids = search.esearchresult?.idlist ?? [];
  if (!ids.length) return [];
  const xml = await serialized(async () => {
    const res = await fetch(`${EUTILS}/efetch.fcgi?db=pubmed&retmode=xml&id=${ids.join(',')}`, { signal: signal ? AbortSignal.any([signal, AbortSignal.timeout(15_000)]) : AbortSignal.timeout(15_000) });
    if (!res.ok) throw new Error(`HTTP ${res.status} from eutils.ncbi.nlm.nih.gov`);
    return res.text();
  });
  return parseArticles(xml).map((a) => ({ url: `https://pubmed.ncbi.nlm.nih.gov/${a.pmid}/`, title: `PubMed ${a.pmid} (${a.year}, ${a.journal}): ${a.title}`, text: clip(`${a.title}. ${a.abstract}`) }));
}
