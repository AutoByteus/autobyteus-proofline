// The commands (C3 `ask`, C4 `readFullText`) against a fake context and a fake network: results, the codes of the failures, the paper-id
// references into the full-text cache (AR-005), the question's own deadline (AR-006), and the key never appearing in a result.
import test from 'node:test';
import assert from 'node:assert/strict';
import { askCommand, createAskCommand, readFullTextCommand } from '../../src/backend/commands.js';
import * as ft from '../../src/backend/fulltext/index.js';
import { clearNcbiLinks } from '../../src/backend/fulltext/providers/ncbi-pmc.js';
import { BASE_URL, FAKE_KEY, FAKE_NCBI_KEY, assertNoSecret, fakeContext, installFetch, json, stall } from '../helpers/fetch.js';

const SRC = [
  { id: 'S1', url: 'https://www.uniprot.org/uniprotkb/P01116/entry', title: 'UniProt P01116 (GTPase KRas): function', text: 'Signal transducer in the Ras-MAPK signaling pathway that regulates cell proliferation and survival.' },
  { id: 'S2', url: 'https://platform.opentargets.org/target/ENSG00000133703', title: 'Open Targets KRAS: drugs', text: 'Drugs and clinical candidates for KRAS: SOTORASIB (max clinical stage APPROVAL; indications: non-small cell lung carcinoma).' },
];
const ASK = (extra = {}) => ({ question: 'Which KRAS inhibitors are approved?', target: 'KRAS', disease: 'pancreatic cancer', sources: SRC, ...extra });
const ANSWER = JSON.stringify({ answer: 'Sotorasib is approved.', claims: [{ text: 'Sotorasib is approved.', source: 'S2', quote: 'SOTORASIB (max clinical stage APPROVAL; indications: non-small cell lung carcinoma)' }] });
const modelAnswers = (content = ANSWER) => (url) => {
  if (url.includes('/chat/completions')) return json({ choices: [{ message: { content }, finish_reason: 'stop' }], usage: { prompt_tokens: 100, completion_tokens: 10 } });
  if (url.includes('/models')) return json({ data: [] });
  return undefined;
};

test('ask: a valid question is answered with its claims verified, and the result says how much full text it had', async () => {
  const stub = installFetch(modelAnswers());
  try {
    const r = await askCommand(ASK(), fakeContext());
    assert.equal(r.ok, true);
    assert.deepEqual(r.claims.map((c) => c.verified), [true]);
    assert.deepEqual(r.fullText, { requested: 0, found: 0 });
    assert.equal(stub.calls[0].init.headers.Authorization, `Bearer ${FAKE_KEY}`);
    assertNoSecret(assert, r, FAKE_KEY);
  } finally { stub.restore(); }
});

test('AR-005: paper ids that are not in the backend cache are skipped, and the result says so (found < requested) while the answer comes from the abstracts', async () => {
  ft.clearFullTextCache();
  const stub = installFetch(modelAnswers());
  try {
    const r = await askCommand(ASK({ paperIds: ['PMC111', 'PMC222'] }), fakeContext());
    assert.equal(r.ok, true);
    assert.deepEqual(r.fullText, { requested: 2, found: 0 });
    assert.equal(r.answer, 'Sotorasib is approved.');
    assert.equal(r.metrics.fulltextPassages, 0);
    assert.equal(stub.calls.some((c) => c.url.includes('/embeddings')), false, 'nothing to embed when no paper is cached');
  } finally { stub.restore(); }
});

test('ask: invalid input, no key, an unreachable model and a model error are results with a code, never an exception', async () => {
  const stub = installFetch(modelAnswers());
  try {
    for (const bad of [ASK({ question: 'hi' }), ASK({ sources: [] }), ASK({ paperIds: ['x'] }), null, 'text', {}]) {
      const r = await askCommand(bad, fakeContext());
      assert.equal(r.ok, false);
      assert.equal(r.code, 'INVALID_INPUT');
      assert.ok(r.message);
    }
    assert.equal(stub.calls.length, 0, 'no model call for invalid input');
    assert.deepEqual(await askCommand(ASK(), fakeContext({ secrets: {} })), { ok: false, code: 'KEY_NOT_SET', message: "Enter your Nebius Token Factory API key in Proofline's settings (the setup page) to ask a question." });
    assert.equal((await askCommand(ASK(), fakeContext({ vaultDown: true }))).code, 'KEY_UNAVAILABLE');
  } finally { stub.restore(); }
  const down = installFetch(() => { throw new TypeError('fetch failed'); });
  try {
    assert.deepEqual(await askCommand(ASK(), fakeContext()), { ok: false, code: 'MODEL_UNREACHABLE', message: 'The model service could not be reached.' });
  } finally { down.restore(); }
  const refused = installFetch((url) => (url.includes('/chat/completions') ? json({}, 403) : json({ data: [] })));
  try {
    assert.deepEqual(await askCommand(ASK(), fakeContext()), { ok: false, code: 'MODEL_ERROR', message: 'Model service returned HTTP 403.' });
  } finally { refused.restore(); }
  const garbage = installFetch(modelAnswers('not json'));
  try {
    const r = await askCommand(ASK(), fakeContext());
    assert.equal(r.ok, false);
    assert.equal(r.code, 'FAILED');
  } finally { garbage.restore(); }
});

test('AR-006: a question that stalls ends at its own deadline with TIMEOUT and the question message; the default deadline is 75 s', async () => {
  const stub = installFetch((url, init) => (url.includes('/chat/completions') ? stall(init) : json({ data: [] })));
  try {
    const started = Date.now();
    const r = await createAskCommand(150)(ASK(), fakeContext());
    assert.deepEqual(r, { ok: false, code: 'TIMEOUT', message: 'The question took too long. Please try again.' });
    assert.ok(Date.now() - started < 3000, 'it did not wait for the model client\'s retries');
    assert.equal(stub.calls.filter((c) => c.url.includes('/chat/completions')).length, 1);
  } finally { stub.restore(); }
  const { ASK_DEADLINE_MS } = await import('../../src/backend/ask.js');
  assert.equal(ASK_DEADLINE_MS, 75_000);
});

const XML = '<article><front><article-meta><title-group><article-title>Sotorasib paper</article-title></title-group><permissions><license license-type="open-access" xlink:href="https://creativecommons.org/licenses/by/4.0/"><license-p>Open access.</license-p></license></permissions></article-meta></front><body><sec><title>RESULTS</title><p>'
  + 'The most common adverse event was diarrhea, in 2 patients. Adverse events led to dose reduction in 5 patients and sotorasib was continued. '.repeat(8) + '</p></sec></body></article>';

function paperNetwork({ elinkAfter } = {}) {
  let elinks = 0;
  const handler = (url, init) => {
    if (url.includes('/embeddings')) { const inputs = JSON.parse(init.body).input; return json({ data: inputs.map((t, i) => ({ index: i, embedding: [t.includes('diarrhea') ? 1 : 0, 1] })), usage: { total_tokens: inputs.length * 10 } }); }
    if (url.includes('elink.fcgi')) { elinks += 1; return json({ linksets: new URL(url).searchParams.getAll('id').map((id) => ({ ids: [Number(id)], linksetdbs: [{ links: [Number(id) + 1000] }] })) }); }
    if (url.includes('efetch.fcgi') && url.includes('db=pmc')) return new Response(XML, { status: 200 });
    if (url.includes('europepmc')) return json({ resultList: { result: [] } });
    return modelAnswers()(url, init);
  };
  return { handler, elinks: () => elinks };
}

test('readFullText: reads the dossier\'s PubMed papers into the cache (C4), then ask finds them by id; read and of are reported (FU-012)', async () => {
  ft.clearFullTextCache();
  clearNcbiLinks();
  const net = paperNetwork();
  const stub = installFetch(net.handler);
  try {
    const sources = [...SRC.map(({ id, url }) => ({ id, url })), { id: 'S3', url: 'https://pubmed.ncbi.nlm.nih.gov/11/' }, { id: 'S4', url: 'https://pubmed.ncbi.nlm.nih.gov/12/' }];
    const read = await readFullTextCommand({ sources, cited: ['S4'] }, fakeContext({ secrets: { nebiusApiKey: FAKE_KEY, ncbiApiKey: FAKE_NCBI_KEY } }));
    assert.equal(read.ok, true);
    assert.deepEqual(read.papers.map((p) => p.id), ['PMC1012', 'PMC1011'], 'the cited paper comes first');
    assert.deepEqual([read.read, read.of, read.partial], [2, 2, false]);
    assert.ok(read.passages > 0 && read.tokens > 0);
    assert.equal(new URL(stub.calls.find((c) => c.url.includes('elink.fcgi')).url).searchParams.get('api_key'), FAKE_NCBI_KEY, 'the NCBI key reaches NCBI');
    assertNoSecret(assert, read, FAKE_KEY, FAKE_NCBI_KEY);

    const asked = await askCommand(ASK({ question: 'What adverse events such as diarrhea occurred?', paperIds: read.papers.map((p) => p.id) }), fakeContext());
    assert.equal(asked.ok, true);
    assert.deepEqual(asked.fullText, { requested: 2, found: 2 });
    assert.ok(asked.metrics.fulltextPassages > 0);

    const again = await readFullTextCommand({ sources, cited: [] }, fakeContext());
    assert.equal(again.ok, true);
    assert.equal(net.elinks(), 1, 'FU-012: the second read of the same papers makes no elink call');
  } finally { stub.restore(); ft.clearFullTextCache(); clearNcbiLinks(); }
});

test('readFullText: a dossier without PubMed papers is answered at once; invalid bodies, no key and a lost model service are results with a code', async () => {
  const stub = installFetch(() => undefined);
  try {
    assert.deepEqual(await readFullTextCommand({ sources: [{ id: 'S1', url: SRC[0].url }] }, fakeContext()), { ok: true, papers: [], passages: 0, tokens: 0, partial: false, read: 0, of: 0, ms: 0 });
    for (const bad of [null, {}, { sources: 'x' }, { sources: [] }, { sources: [{ url: 7 }] }, { sources: Array.from({ length: 41 }, () => ({ url: 'https://x.example/' })) }]) {
      const r = await readFullTextCommand(bad, fakeContext());
      assert.equal(r.ok, false);
      assert.equal(r.code, 'INVALID_INPUT');
    }
    assert.equal(stub.calls.length, 0);
    const withPaper = { sources: [{ id: 'S1', url: 'https://pubmed.ncbi.nlm.nih.gov/11/' }] };
    assert.deepEqual(await readFullTextCommand(withPaper, fakeContext({ secrets: {} })), { ok: false, code: 'KEY_NOT_SET', message: "Enter your Nebius Token Factory API key in Proofline's settings (the setup page) to read full papers." });
    assert.equal((await readFullTextCommand(withPaper, fakeContext({ vaultDown: true }))).code, 'KEY_UNAVAILABLE');
  } finally { stub.restore(); }
});

test('the BASE_URL the commands call is the Token Factory API', async () => {
  const stub = installFetch(modelAnswers());
  try {
    await askCommand(ASK(), fakeContext());
    assert.ok(stub.calls.every((c) => c.url.startsWith(BASE_URL)));
  } finally { stub.restore(); }
});
