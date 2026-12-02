// Open Targets Platform GraphQL: disease associations and drug / clinical candidates for a target.
import { clip, getJson } from './http.js';
import { compactAll } from './match.js';

const URL_GQL = 'https://api.platform.opentargets.org/api/v4/graphql';
const gql = (query, signal) => getJson(URL_GQL, { signal, init: { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ query }) } }).then((d) => {
  if (d.errors) throw new Error('Open Targets query failed');
  return d.data;
});
const lit = (s) => JSON.stringify(String(s));
const pct = (x) => (x * 100).toFixed(0);

export async function opentargetsTarget({ symbol, disease }, signal) {
  const search = await gql(`{ search(queryString:${lit(symbol)}, entityNames:["target"], page:{index:0,size:5}){ hits{ id name object { ... on Target { approvedSymbol approvedName symbolSynonyms { label } nameSynonyms { label } } } } } }`, signal);
  const hits = search.search.hits;
  const hit = hits.find((h) => h.name.toUpperCase() === String(symbol).toUpperCase()) ?? hits[0];
  if (!hit) return [];
  let diseaseHit = null;
  if (disease) {
    const d = await gql(`{ search(queryString:${lit(disease)}, entityNames:["disease"], page:{index:0,size:1}){ hits{ id name } } }`, signal);
    diseaseHit = d.search.hits[0] ?? null;
  }
  const filter = diseaseHit ? `Bs:[${lit(diseaseHit.id)}]` : 'page:{index:0,size:8}';
  const data = await gql(`{ target(ensemblId:${lit(hit.id)}){ approvedSymbol approvedName
    associatedDiseases(${filter}){ count rows{ score disease{ name } datatypeScores{ id score } } }
    drugAndClinicalCandidates{ count rows{ maxClinicalStage drug{ name } diseases{ disease{ name } } } } } }`, signal);
  const t = data.target;
  const url = `https://platform.opentargets.org/target/${hit.id}`;
  const o = hit.object ?? {};
  const aliases = compactAll([o.approvedSymbol, o.approvedName, t.approvedSymbol, t.approvedName, ...(o.symbolSynonyms ?? []).map((x) => x.label), ...(o.nameSynonyms ?? []).map((x) => x.label)]);
  const items = [];
  const assoc = t.associatedDiseases.rows.map((r) => `${r.disease.name} (overall association score ${r.score.toFixed(2)}; ${r.datatypeScores.filter((d) => d.score > 0.1).map((d) => `${d.id} ${d.score.toFixed(2)}`).join(', ')})`);
  items.push({ url, title: `Open Targets ${t.approvedSymbol} (${t.approvedName}): disease associations${diseaseHit ? ` for ${diseaseHit.name}` : ''}`, text: clip(assoc.length ? `Open Targets associations for ${t.approvedSymbol}: ${assoc.join('; ')}.` : `Open Targets lists no association between ${t.approvedSymbol} and ${diseaseHit?.name ?? 'any disease'}.`), aliases });
  const drugs = t.drugAndClinicalCandidates?.rows ?? [];
  if (drugs.length) {
    const lines = drugs.map((r) => `${r.drug.name} (max clinical stage ${r.maxClinicalStage}; indications: ${[...new Set(r.diseases.map((d) => d.disease?.name).filter(Boolean))].slice(0, 4).join(', ')})`);
    items.push({ url, title: `Open Targets ${t.approvedSymbol}: drugs and clinical candidates`, text: clip(`Drugs and clinical candidates for ${t.approvedSymbol}: ${lines.join('; ')}.`), aliases });
  }
  return items;
}
