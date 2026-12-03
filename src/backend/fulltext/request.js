// The body of the readFullText command (C4): the dossier's sources (and which of them its claims cite) -> the PubMed ids worth reading, best first.
import { MAX_PAPERS } from './index.js';

const MAX_SOURCES = 40;
const PUBMED_URL = /^https:\/\/pubmed\.ncbi\.nlm\.nih\.gov\/(\d{1,9})\/?$/;

export function parseFullTextRequest(body) {
  const sources = body?.sources;
  if (!Array.isArray(sources) || !sources.length || sources.length > MAX_SOURCES || sources.some((s) => typeof s?.url !== 'string' || s.url.length > 400)) {
    return { error: `Send the dossier sources (at most ${MAX_SOURCES}, each with its URL).` };
  }
  const cited = new Set(Array.isArray(body.cited) ? body.cited.filter((c) => typeof c === 'string') : []);
  const ordered = [...sources.filter((s) => cited.has(s.id)), ...sources.filter((s) => !cited.has(s.id))];
  const pmids = [...new Set(ordered.map((s) => s.url.match(PUBMED_URL)?.[1]).filter(Boolean))].slice(0, MAX_PAPERS * 3);
  return { pmids };
}
