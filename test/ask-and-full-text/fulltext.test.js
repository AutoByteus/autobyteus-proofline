// REQ-12 full-text reading: JATS parsing, passages, nearest-passage selection, the provider order / cap / cache, and verification of
// quotes against the passage text. No network and no key.
import test from 'node:test';
import assert from 'node:assert/strict';

import { parseJats, splitPassages } from '../../src/backend/fulltext/jats.js';
import { topK, cosine } from '../../src/backend/fulltext/embed.js';
import * as ft from '../../src/backend/fulltext/index.js';
import { runAsk, validateAsk } from '../../src/backend/ask.js';
import { createModelClient } from '../../src/backend/model-client.js';
import { BASE_URL, FAKE_KEY } from '../helpers/fetch.js';

const client = createModelClient({ apiKey: FAKE_KEY, baseUrl: BASE_URL, model: 'nvidia/nemotron-3-super-120b-a12b' });

const SENT = 'Patients received sotorasib at 960 mg once daily and were followed for a median of 16.8 months. ';
const XML = (extra = '') => `<article><front><article-meta><title-group><article-title>Sotorasib in <italic>KRAS</italic> pancreatic cancer</article-title></title-group>
<permissions><license license-type="open-access" xlink:href="https://creativecommons.org/licenses/by/4.0/"><license-p>Open access under CC BY.</license-p></license></permissions></article-meta></front>
<body><sec><title>METHODS</title><sec><title>Patients</title><p>${SENT.repeat(5)}</p></sec></sec>
<sec><title>RESULTS</title><p>The median progression-free survival was 4.0 months &amp; the response rate 21%.</p><fig><caption><title>Figure 1</title><p>Kaplan-Meier curve.</p></caption></fig>
<p>${SENT.repeat(6)}</p>${extra}</sec></body><back><ref-list><title>References</title><ref><p>Reference text must not become a passage.</p></ref></ref-list></back></article>`;

test('passages are cut at sentence ends, about 800 characters, and tiny fragments are dropped', () => {
  const parts = splitPassages(SENT.repeat(30));
  assert.ok(parts.length >= 3);
  for (const p of parts.slice(0, -1)) { assert.ok(p.length >= 400 && p.length <= 1010, `length ${p.length}`); assert.match(p, /\.$/, 'ends at a sentence end'); }
  assert.deepEqual(splitPassages('too short'), []);
});

test('JATS: title, licence, sections as passage labels; figures and references are not read', () => {
  const r = parseJats(XML());
  assert.equal(r.title, 'Sotorasib in KRAS pancreatic cancer');
  assert.equal(r.licence, 'CC BY 4.0');
  assert.ok(r.passages.length >= 2);
  assert.deepEqual([...new Set(r.passages.map((p) => p.section))], ['Patients', 'RESULTS']);
  const all = r.passages.map((p) => p.text).join(' ');
  assert.match(all, /median progression-free survival was 4\.0 months & the response rate 21%/);
  assert.doesNotMatch(all, /Kaplan-Meier|Reference text/);
  assert.equal(parseJats('<article><body><sec><title>X</title><p>' + SENT.repeat(2) + '</p></sec></body><license><license-p>This file is available for text mining.</license-p></license></article>').licence, 'This file is available for text mining.');
  const refStyle = '<article><body><sec><title>X</title><p>' + SENT.repeat(2) + '</p></sec></body><permissions><license><ali:license_ref>https://creativecommons.org/licenses/by-nc-nd/4.0/</ali:license_ref><license-p>This open access article is licensed under CC BY-NC-ND.</license-p></license></permissions></article>';
  assert.equal(parseJats(refStyle).licence, 'CC BY-NC-ND 4.0', 'a licence link in an <ali:license_ref> element is read too');
  assert.equal(parseJats('<article><abstract><p>only an abstract</p></abstract></article>').passages.length, 0);
});

test('topK returns the nearest items first', () => {
  const items = [{ id: 'a', vector: [1, 0] }, { id: 'b', vector: [0.9, 0.1] }, { id: 'c', vector: [0, 1] }];
  assert.deepEqual(topK([1, 0], items, 2).map((x) => x.item.id), ['a', 'b']);
  assert.ok(Math.abs(cosine([1, 2], [2, 4]) - 1) < 1e-9);
});

// a deterministic embedding: one dimension per keyword
const KEYWORDS = ['sotorasib', 'progression', 'adverse', 'diarrhea', 'dose'];
const vec = (t) => KEYWORDS.map((k) => (String(t).toLowerCase().split(k).length - 1));
function stubEmbeddings(model) {
  const realFetch = globalThis.fetch;
  const seen = { embedCalls: 0, chatPrompt: '' };
  globalThis.fetch = async (url, init = {}) => {
    const u = String(url);
    const json = (b) => new Response(JSON.stringify(b), { status: 200, headers: { 'content-type': 'application/json' } });
    if (u.includes('/embeddings')) { seen.embedCalls += 1; const inputs = JSON.parse(init.body).input; return json({ data: inputs.map((t, i) => ({ index: i, embedding: vec(t) })), usage: { total_tokens: inputs.length * 10 } }); }
    if (u.includes('/chat/completions')) { seen.chatPrompt = JSON.parse(init.body).messages.at(-1).content; return json({ choices: [{ message: { content: model(seen.chatPrompt) }, finish_reason: 'stop' }], usage: { prompt_tokens: 500, completion_tokens: 50 } }); }
    if (u.includes('/models')) return json({ data: [] });
    return realFetch(url, init);
  };
  return { seen, restore: () => { globalThis.fetch = realFetch; } };
}

const PAPER_XML = (token) => XML(`<sec><title>SAFETY</title><p>The most common adverse event was diarrhea, in 2 patients. ${token} ${'Adverse events led to dose reduction in 5 patients. '.repeat(10)}</p></sec>`);
const provider = (name, table, calls = []) => ({ name, async find(pmids) { calls.push([name, [...pmids]]); return pmids.filter((p) => table[p]).map((p) => ({ pmid: p, id: table[p].id, url: `https://pmc.ncbi.nlm.nih.gov/articles/${table[p].id}/`, fetchXml: async () => { if (table[p].fail) throw new Error('boom'); table[p].fetches = (table[p].fetches ?? 0) + 1; return table[p].xml; } })); } });

test('providers are tried in order and the second only gets the PMIDs the first did not resolve; failures and abstract-only papers are skipped; results are cached', async () => {
  ft.clearFullTextCache();
  const { restore } = stubEmbeddings(() => '{}');
  try {
    const calls = [];
    const first = { 1: { id: 'PMC1', xml: PAPER_XML('p1') }, 2: { id: 'PMC2', xml: PAPER_XML('p2') }, 3: { id: 'PMC3', fail: true, xml: '' }, 4: { id: 'PMC4', xml: '<article><abstract><p>abstract only</p></abstract></article>' } };
    const second = { 9: { id: 'PMC9', xml: PAPER_XML('europe9') }, 10: { id: 'PMC10', xml: PAPER_XML('europe10') } };
    const pmids = ['1', '2', '3', '4', '9', '10'];
    const r = await ft.readFullText(pmids, { client, providerList: [provider('first', first, calls), provider('second', second, calls)] });
    assert.deepEqual(calls.map(([n, p]) => `${n}:${p.join(',')}`), ['first:1,2,3,4,9,10', 'second:9,10'], 'the second provider only gets what the first did not resolve');
    assert.deepEqual(r.papers.map((p) => p.id), ['PMC1', 'PMC2', 'PMC9', 'PMC10'], 'in priority order; the failing and the abstract-only paper are skipped');
    assert.equal(r.partial, true, 'a failing paper makes the result partial');
    assert.deepEqual([r.read, r.of], [4, 6], 'FU-012: 4 of the 6 open-access papers found were read');
    assert.deepEqual(r.papers.map((p) => p.provider), ['first', 'first', 'second', 'second']);
    assert.equal(r.passages, r.papers.reduce((t, p) => t + p.passages, 0), 'the passage total is the sum over the papers returned, from the same list');
    assert.ok(r.papers.every((p) => p.licence === 'CC BY 4.0' && p.passages > 0));
    await ft.readFullText(pmids, { client, providerList: [provider('first', first), provider('second', second)] });
    assert.equal(first[1].fetches, 1, 'a paper is fetched once, then served from the cache');
    assert.equal(second[9].fetches, 1);
  } finally { restore(); }
});

test('at most 6 papers per dossier, and no second provider once the cap is reached', async () => {
  ft.clearFullTextCache();
  const { restore } = stubEmbeddings(() => '{}');
  try {
    const calls = [];
    const many = {}; for (let i = 1; i <= 9; i += 1) many[i] = { id: `PMC${100 + i}`, xml: PAPER_XML(`m${i}`) };
    const r = await ft.readFullText(Object.keys(many), { client, providerList: [provider('first', many, calls), provider('second', {}, calls)] });
    assert.equal(r.papers.length, ft.MAX_PAPERS);
    assert.deepEqual(calls.map(([n]) => n), ['first']);
    assert.equal(r.partial, false);
    assert.equal(r.of, ft.MAX_PAPERS);
    assert.equal(r.read, ft.MAX_PAPERS);
  } finally { restore(); }
});

test('the question picks the closest passages; they become citable sources F1.. and quotes verify against the PASSAGE text only', async () => {
  ft.clearFullTextCache();
  const paper = { '10': { id: 'PMC10', xml: PAPER_XML('MARKER-SAFETY') } };
  const model = (prompt) => {
    const id = prompt.match(/\[(F\d)\] PMC10 · SAFETY/)?.[1];
    return JSON.stringify({ answer: 'Diarrhea was the most common adverse event; 5 patients needed a dose reduction.', claims: [
      { text: 'Diarrhea was the most common adverse event.', source: id, quote: 'The most common adverse event was diarrhea, in 2 patients.' },
      { text: 'Invented number.', source: id, quote: 'Dose reduction occurred in 50 patients and nobody died' },
    ] });
  };
  const { seen, restore } = stubEmbeddings(model);
  try {
    await ft.readFullText(['10'], { client, providerList: [provider('first', paper)] });
    const picked = await ft.passageSources('What adverse events such as diarrhea occurred?', ['PMC10'], { client, k: 3 });
    assert.equal(picked.sources.length, 3);
    assert.deepEqual(picked.sources.map((s) => s.id), ['F1', 'F2', 'F3']);
    assert.match(picked.sources[0].text, /diarrhea/, 'the best passage is the safety one');
    assert.equal(picked.sources[0].title, 'PMC10 · SAFETY');
    assert.equal(picked.sources[0].url, 'https://pmc.ncbi.nlm.nih.gov/articles/PMC10/');

    const body = { question: 'What adverse events such as diarrhea occurred?', target: 'KRAS', disease: 'pancreatic cancer', paperIds: ['PMC10'], sources: [{ id: 'S1', url: 'https://www.uniprot.org/uniprotkb/P01116/entry', title: 'UniProt P01116', text: 'Signal transducer in the Ras-MAPK signaling pathway.' }] };
    const checked = validateAsk(body);
    assert.equal(checked.error, undefined);
    const r = await runAsk(checked.input, { client });
    assert.equal(r.metrics.fulltextPassages, 3, 'the paper has 3 passages; all of them are offered, best first');
    assert.match(seen.chatPrompt, /\[F1\] PMC10 · SAFETY/);
    assert.deepEqual(r.claims.map((c) => c.verified), [true, false], 'the passage quote verifies, the invented one does not');
    assert.equal(r.claims[0].url, 'https://pmc.ncbi.nlm.nih.gov/articles/PMC10/');
    assert.ok(validateAsk({ ...body, paperIds: ['nonsense'] }).error);
    assert.ok(validateAsk({ ...body, paperIds: Array.from({ length: 7 }, (_, i) => `PMC${i}`) }).error);
    assert.deepEqual(r.fullText, { requested: 1, found: 1 });
    const none = await runAsk(validateAsk({ ...body, paperIds: [] }).input, { client });
    assert.equal(none.metrics.fulltextPassages, 0, 'no paper ids: no passages are added');
    assert.deepEqual(none.fullText, { requested: 0, found: 0 });
  } finally { restore(); }
});
