// Regression for AC-10 (API/E2E finding #2): an unknown symbol must end in "no data", even when PubMed returns unrelated
// abstracts for "<symbol> cancer therapy". The network is stubbed: no key, no model spend.
import test from 'node:test';
import assert from 'node:assert/strict';

process.env.NEBIUS_API_KEY = 'unit-test-not-a-real-key';
const { runAgent } = await import('../src/agent.js');

const NOISE_XML = '<PubmedArticleSet><PubmedArticle><MedlineCitation><PMID>1</PMID><Article><Journal><JournalIssue><PubDate><Year>2024</Year></PubDate></JournalIssue><Title>Oncology</Title></Journal><ArticleTitle>Bacteria-based cancer therapy</ArticleTitle><Abstract><AbstractText>Engineered bacteria colonise tumours and deliver therapy.</AbstractText></Abstract></Article></MedlineCitation></PubmedArticle></PubmedArticleSet>';
const json = (body) => new Response(JSON.stringify(body), { status: 200, headers: { 'content-type': 'application/json' } });

function stubNetwork({ uniprot = { results: [] }, openTargets = { hits: [], target: null }, writer = '{"sections":[]}' } = {}) {
  const seen = { writerCalls: 0, plannerCalls: 0 };
  const realFetch = globalThis.fetch;
  globalThis.fetch = async (url, init = {}) => {
    const u = String(url);
    if (u.includes('/chat/completions')) {
      const body = JSON.parse(init.body);
      if (!body.tools) { seen.writerCalls += 1; return json({ choices: [{ message: { content: typeof writer === 'function' ? writer(body) : writer }, finish_reason: 'stop' }], usage: {} }); }
      seen.plannerCalls += 1;
      const message = seen.plannerCalls === 1
        ? { content: '', tool_calls: [{ id: 'c1', type: 'function', function: { name: 'pubmed_search', arguments: JSON.stringify({ query: 'XYZZY1 cancer therapy' }) } }] }
        : { content: 'DONE' };
      return json({ choices: [{ message, finish_reason: 'stop' }], usage: { prompt_tokens: 10, completion_tokens: 5 } });
    }
    if (u.includes('/models')) return json({ data: [] });
    if (u.includes('esearch.fcgi')) return json({ esearchresult: { idlist: ['1'] } });
    if (u.includes('efetch.fcgi')) return new Response(NOISE_XML, { status: 200 });
    if (u.includes('rest.uniprot.org')) return json(uniprot);
    if (u.includes('opentargets')) return json({ data: JSON.parse(init.body).query.includes('search(') ? { search: { hits: openTargets.hits } } : { target: openTargets.target } });
    if (u.includes('clinicaltrials.gov')) return json({ studies: [] });
    throw new Error(`unexpected request in test: ${new URL(u).host}`);
  };
  return { seen, restore: () => { globalThis.fetch = realFetch; } };
}

test('unknown symbol plus unrelated PubMed hits ends in "no data" and never calls the writer', async () => {
  const { seen, restore } = stubNetwork();
  const events = [];
  try {
    const record = await runAgent({ target: 'XYZZY1' }, (e) => events.push(e));
    assert.match(record.dossier.noData, /No data found for "XYZZY1"/);
    assert.equal(record.metrics.claims, 0);
    assert.deepEqual(events.find((e) => e.type === 'sources').sources, [], 'unrelated sources are not shown');
    assert.equal(seen.writerCalls, 0, 'no dossier is written from unrelated papers');
    assert.ok(events.some((e) => e.type === 'step' && e.fallback), 'the deterministic database lookup ran before giving up');
  } finally { restore(); }
});

const ENTRY = (symbol, synonyms, protein) => ({ results: [{ primaryAccession: 'P99999', genes: [{ geneName: { value: symbol }, synonyms: synonyms.map((value) => ({ value })) }], proteinDescription: { recommendedName: { fullName: { value: protein } } }, comments: [{ commentType: 'FUNCTION', texts: [{ value: 'Protein tyrosine kinase involved in growth signalling.' }] }] }] });
const OT_BRCA2 = { hits: [{ id: 'ENSG00000139618', name: 'BRCA2', object: { approvedSymbol: 'BRCA2', approvedName: 'BRCA2 DNA repair associated', symbolSynonyms: [{ label: 'FANCD1' }], nameSynonyms: [] } }], target: { approvedSymbol: 'BRCA2', approvedName: 'BRCA2 DNA repair associated', associatedDiseases: { rows: [] }, drugAndClinicalCandidates: { rows: [] } } };

test('a junk word that both databases still answer with a closest hit ("cancer") ends in "no data"', async () => {
  const { seen, restore } = stubNetwork({ uniprot: ENTRY('ABC1', ['XYZ'], 'Some unrelated protein'), openTargets: OT_BRCA2 });
  const events = [];
  try {
    const record = await runAgent({ target: 'cancer' }, (e) => events.push(e));
    assert.match(record.dossier.noData, /No data found for "cancer"/);
    assert.equal(seen.writerCalls, 0, 'nothing is written from a gene the user did not ask for');
    assert.deepEqual(events.find((e) => e.type === 'sources').sources, []);
  } finally { restore(); }
});

test('an alias still works: HER2 resolves through the UniProt entry for ERBB2 and a dossier is written', async () => {
  // the stubbed planner's PubMed call is S1, so the writer looks up the id the UniProt source was given
  const writer = (body) => JSON.stringify({ sections: [{ title: 'Summary', claims: [{ text: 'It is a tyrosine kinase.', source: body.messages.at(-1).content.match(/\[(S\d+)\] UniProt/)[1], quote: 'Protein tyrosine kinase involved in growth signalling.' }] }] });
  const { seen, restore } = stubNetwork({ uniprot: ENTRY('ERBB2', ['HER2', 'NEU'], 'Receptor tyrosine-protein kinase erbB-2'), writer });
  try {
    const record = await runAgent({ target: 'her-2' }, () => {});
    assert.equal(record.dossier.noData, undefined);
    assert.equal(seen.writerCalls, 1);
    assert.equal(record.metrics.verified, 1);
  } finally { restore(); }
});
