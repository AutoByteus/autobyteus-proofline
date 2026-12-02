// UniProtKB (reviewed, human): protein function and disease annotations.
import { clip, getJson } from './http.js';
import { compactAll } from './match.js';

const FIELDS = 'accession,gene_names,protein_name,cc_function,cc_disease';

async function search(query, signal) {
  const q = encodeURIComponent(`${query} AND organism_id:9606 AND reviewed:true`);
  const data = await getJson(`https://rest.uniprot.org/uniprotkb/search?query=${q}&size=1&fields=${FIELDS}`, { signal });
  return data.results?.[0] ?? null;
}

// Every name the entry is known by: gene names and synonyms, ORF names, and the protein's own names.
function namesOf(entry) {
  const gene = (entry.genes ?? []).flatMap((g) => [g.geneName?.value, ...(g.synonyms ?? []).map((x) => x.value), ...(g.orfNames ?? []).map((x) => x.value), ...(g.olnNames ?? []).map((x) => x.value)]);
  const d = entry.proteinDescription ?? {};
  const protein = [d.recommendedName, ...(d.alternativeNames ?? [])].flatMap((n) => [n?.fullName?.value, ...(n?.shortNames ?? []).map((x) => x.value)]);
  return [...gene, ...protein];
}

export async function uniprotLookup({ gene }, signal) {
  const symbol = String(gene).replace(/[^A-Za-z0-9-]/g, '');
  const entry = (await search(`gene_exact:${symbol}`, signal)) ?? (await search(symbol, signal));
  if (!entry) return [];
  const acc = entry.primaryAccession;
  const aliases = compactAll(namesOf(entry));
  const name = entry.proteinDescription?.recommendedName?.fullName?.value ?? entry.proteinDescription?.submissionNames?.[0]?.fullName?.value ?? '';
  const url = `https://www.uniprot.org/uniprotkb/${acc}/entry`;
  const items = [];
  const fn = entry.comments?.filter((c) => c.commentType === 'FUNCTION').flatMap((c) => c.texts ?? []).map((t) => t.value).join(' ');
  if (fn) items.push({ url, title: `UniProt ${acc} (${name}): function`, text: clip(fn), aliases });
  const diseases = (entry.comments ?? [])
    .filter((c) => c.commentType === 'DISEASE')
    .map((c) => (c.disease ? `${c.disease.diseaseId}: ${c.disease.description ?? ''}` : (c.note?.texts ?? []).map((t) => t.value).join(' ')))
    .filter(Boolean);
  if (diseases.length) items.push({ url, title: `UniProt ${acc} (${name}): disease annotations`, text: clip(diseases.join(' | ')), aliases });
  return items;
}
