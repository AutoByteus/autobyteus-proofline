// Regression for AC-10 (API/E2E finding #2): an unknown symbol must end in "no data", even when PubMed returns unrelated
// abstracts for "<symbol> cancer therapy". The network is stubbed: no key, no model spend.
import test from 'node:test';
import assert from 'node:assert/strict';

process.env.NEBIUS_API_KEY = 'unit-test-not-a-real-key';
const { runAgent } = await import('../src/agent.js');

const NOISE_XML = '<PubmedArticleSet><PubmedArticle><MedlineCitation><PMID>1</PMID><Article><Journal><JournalIssue><PubDate><Year>2024</Year></PubDate></JournalIssue><Title>Oncology</Title></Journal><ArticleTitle>Bacteria-based cancer therapy</ArticleTitle><Abstract><AbstractText>Engineered bacteria colonise tumours and deliver therapy.</AbstractText></Abstract></Article></MedlineCitation></PubmedArticle></PubmedArticleSet>';
const json = (body) => new Response(JSON.stringify(body), { status: 200, headers: { 'content-type': 'application/json' } });

function stubNetwork() {
  const seen = { writerCalls: 0, plannerCalls: 0 };
  const realFetch = globalThis.fetch;
  globalThis.fetch = async (url, init = {}) => {
    const u = String(url);
    if (u.includes('/chat/completions')) {
      const body = JSON.parse(init.body);
      if (!body.tools) { seen.writerCalls += 1; return json({ choices: [{ message: { content: '{"sections":[]}' }, finish_reason: 'stop' }], usage: {} }); }
      seen.plannerCalls += 1;
      const message = seen.plannerCalls === 1
        ? { content: '', tool_calls: [{ id: 'c1', type: 'function', function: { name: 'pubmed_search', arguments: JSON.stringify({ query: 'XYZZY1 cancer therapy' }) } }] }
        : { content: 'DONE' };
      return json({ choices: [{ message, finish_reason: 'stop' }], usage: { prompt_tokens: 10, completion_tokens: 5 } });
    }
    if (u.includes('/models')) return json({ data: [] });
    if (u.includes('esearch.fcgi')) return json({ esearchresult: { idlist: ['1'] } });
    if (u.includes('efetch.fcgi')) return new Response(NOISE_XML, { status: 200 });
    if (u.includes('rest.uniprot.org')) return json({ results: [] });
    if (u.includes('opentargets')) return json({ data: { search: { hits: [] } } });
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
