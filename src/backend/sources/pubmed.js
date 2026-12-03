// PubMed via NCBI E-utilities, through the shared NCBI queue (ncbi.js).
import { clip } from './http.js';
import { ncbiRequest } from './ncbi.js';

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
  const search = await ncbiRequest('esearch.fcgi', { db: 'pubmed', retmode: 'json', retmax: String(retmax), sort: recent ? 'pub_date' : 'relevance', term: String(query).slice(0, 300) }, { signal });
  const ids = search.esearchresult?.idlist ?? [];
  if (!ids.length) return [];
  const xml = await ncbiRequest('efetch.fcgi', { db: 'pubmed', retmode: 'xml', id: ids.join(',') }, { signal, as: 'text' });
  return parseArticles(xml).map((a) => ({ url: `https://pubmed.ncbi.nlm.nih.gov/${a.pmid}/`, title: `PubMed ${a.pmid} (${a.year}, ${a.journal}): ${a.title}`, text: clip(`${a.title}. ${a.abstract}`) }));
}
