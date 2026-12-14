// REQ-11 "Ask about this dossier": validation, and the grounded/notFound/verified paths with a stubbed model.
// No network, a fake key, no model spend.
import test from 'node:test';
import assert from 'node:assert/strict';
import { validateAsk, runAsk, ASK_LIMITS } from '../../src/backend/ask.js';
import { createModelClient } from '../../src/backend/model-client.js';
import { BASE_URL, FAKE_KEY } from '../helpers/fetch.js';

const MODEL = 'nvidia/nemotron-3-super-120b-a12b';
const client = () => createModelClient({ apiKey: FAKE_KEY, baseUrl: BASE_URL, model: MODEL });

const SRC = [
  { id: 'S1', url: 'https://www.uniprot.org/uniprotkb/P01116/entry', title: 'UniProt P01116 (GTPase KRas): function', text: 'Signal transducer in the Ras-MAPK signaling pathway that regulates cell proliferation and survival.' },
  { id: 'S2', url: 'https://platform.opentargets.org/target/ENSG00000133703', title: 'Open Targets KRAS: drugs', text: 'Drugs and clinical candidates for KRAS: SOTORASIB (max clinical stage APPROVAL; indications: non-small cell lung carcinoma); ADAGRASIB (max clinical stage APPROVAL).' },
];
const BODY = (extra = {}) => ({ question: 'Which KRAS inhibitors are approved?', target: 'KRAS', disease: 'pancreatic cancer', sources: SRC, ...extra });

test('validation: a good body passes; question length, sources and target are enforced', () => {
  const ok = validateAsk(BODY());
  assert.equal(ok.error, undefined);
  assert.deepEqual(ok.input.history, []);
  assert.ok(validateAsk(BODY({ question: 'ab' })).error);
  assert.ok(validateAsk(BODY({ question: 'x'.repeat(ASK_LIMITS.questionMax + 1) })).error);
  assert.ok(validateAsk(BODY({ target: 'KRAS; DROP' })).error);
  assert.ok(validateAsk(BODY({ sources: [] })).error);
  assert.ok(validateAsk(BODY({ sources: undefined })).error);
  const many = Array.from({ length: ASK_LIMITS.maxSources + 1 }, (_, i) => ({ ...SRC[0], id: `S${i + 1}` }));
  assert.ok(validateAsk(BODY({ sources: many })).error);
  assert.ok(validateAsk(BODY({ sources: [{ ...SRC[0], url: 'http://insecure.example/x' }] })).error);
  assert.ok(validateAsk(BODY({ sources: [{ ...SRC[0], id: 'X1' }] })).error);
  assert.ok(validateAsk(BODY({ sources: [SRC[0], SRC[0]] })).error, 'duplicate ids');
  assert.equal(validateAsk(BODY({ sources: [{ ...SRC[0], text: 'a'.repeat(5000) }] })).input.sources[0].text.length, ASK_LIMITS.sourceTextMax);
});

test('validation of the conversation history: at most 4 pairs, each turn clipped to 600 characters', () => {
  const pair = (n) => ({ question: `question ${n}`, answer: `answer ${n}` });
  assert.equal(validateAsk(BODY({ history: [pair(1), pair(2), pair(3), pair(4)] })).input.history.length, 4);
  assert.ok(validateAsk(BODY({ history: [pair(1), pair(2), pair(3), pair(4), pair(5)] })).error, 'five pairs are rejected');
  assert.ok(validateAsk(BODY({ history: 'not a list' })).error);
  assert.ok(validateAsk(BODY({ history: [{ question: 1, answer: 'x' }] })).error);
  const clipped = validateAsk(BODY({ history: [{ question: 'q'.repeat(2000), answer: 'a'.repeat(2000) }] })).input.history[0];
  assert.equal(clipped.question.length, ASK_LIMITS.historyTurnMax);
  assert.equal(clipped.answer.length, ASK_LIMITS.historyTurnMax);
});

test('paperIds replace the old `fulltext` field; the whole body is bounded (150 KB)', () => {
  assert.deepEqual(validateAsk(BODY({ paperIds: ['PMC1', 'PMC2', 'PMC1'] })).input.paperIds, ['PMC1', 'PMC2']);
  assert.deepEqual(validateAsk(BODY()).input.paperIds, []);
  assert.ok(validateAsk(BODY({ paperIds: ['nonsense'] })).error);
  assert.ok(validateAsk(BODY({ paperIds: Array.from({ length: 7 }, (_, i) => `PMC${i}`) })).error);
  assert.equal(validateAsk(BODY({ fulltext: ['PMC1'] })).input.paperIds.length, 0, 'the old field name is not read');
  assert.ok(validateAsk({ ...BODY(), padding: 'x'.repeat(ASK_LIMITS.bodyMaxBytes + 10) }).error, 'body over the cap');
});

const json = (body) => new Response(JSON.stringify(body), { status: 200, headers: { 'content-type': 'application/json' } });
function stubModel(content) {
  const realFetch = globalThis.fetch;
  const seen = { modelCalls: 0, lastPrompt: '' };
  globalThis.fetch = async (url, init = {}) => {
    const u = String(url);
    if (u.includes('/chat/completions')) {
      seen.modelCalls += 1;
      const body = JSON.parse(init.body);
      seen.lastPrompt = body.messages.at(-1).content;
      seen.lastEffort = body.reasoning_effort;
      seen.lastMaxTokens = body.max_tokens;
      return json({ choices: [{ message: { content: typeof content === 'function' ? content(body) : content }, finish_reason: 'stop' }], usage: { prompt_tokens: 1000, completion_tokens: 100 } });
    }
    if (u.includes('/models')) return json({ data: [{ id: MODEL, pricing: { prompt: 0.0000003, completion: 0.0000009 } }] });
    return realFetch(url, init);
  };
  return { seen, restore: () => { globalThis.fetch = realFetch; } };
}

test('answer path: verified claims, an unverified claim is kept and flagged, an unknown source id is dropped', async () => {
  const model = JSON.stringify({ answer: 'Sotorasib and adagrasib are approved.', notFound: false, claims: [
    { text: 'Sotorasib is approved.', source: 'S2', quote: 'SOTORASIB (max clinical stage APPROVAL; indications: non-small cell lung carcinoma)' },
    { text: 'Adagrasib is approved for everything.', source: 'S2', quote: 'Adagrasib is approved for all solid tumours worldwide' },
    { text: 'Made-up source.', source: 'S9', quote: 'This quote is attached to a source that does not exist' },
  ] });
  const { seen, restore } = stubModel(model);
  try {
    const r = await runAsk(validateAsk(BODY()).input, { client: client() });
    assert.equal(r.notFound, false);
    assert.deepEqual(r.claims.map((c) => [c.source, c.verified]), [['S2', true], ['S2', false]]);
    assert.equal(r.claims[0].url, SRC[1].url);
    assert.equal(r.metrics.tokens, 1100);
    assert.ok(r.metrics.costUsd > 0);
    assert.equal(seen.modelCalls, 1);
    assert.equal(seen.lastEffort, 'low');
    assert.equal(seen.lastMaxTokens, 3000);
  } finally { restore(); }
});

test('notFound path: the model says so, or answers without any usable claim', async () => {
  for (const content of ['{"notFound": true}', '{"answer":"Probably yes.","notFound":false,"claims":[]}', '{"answer":"x","claims":[{"text":"t","source":"S7","quote":"unknown source id here for sure"}]}']) {
    const { restore } = stubModel(content);
    try {
      const r = await runAsk(validateAsk(BODY({ question: 'What is the price of sotorasib in Germany?' })).input, { client: client() });
      assert.equal(r.notFound, true, content);
      assert.deepEqual(r.claims, []);
    } finally { restore(); }
  }
});

test('follow-up: earlier turns go to the model as context, but quotes are verified against the SOURCES only', async () => {
  const history = [{ question: 'Which KRAS inhibitors are approved?', answer: 'Sotorasib and adagrasib. Zorgrasib was approved in 1999 in Mars.' }];
  const model = JSON.stringify({ answer: 'x', claims: [
    { text: 'From the source.', source: 'S2', quote: 'ADAGRASIB (max clinical stage APPROVAL)' },
    { text: 'From the earlier answer only.', source: 'S2', quote: 'Zorgrasib was approved in 1999 in Mars' },
  ] });
  const { seen, restore } = stubModel(model);
  try {
    const r = await runAsk(validateAsk(BODY({ question: 'and which of those are in pancreatic cancer trials?', history })).input, { client: client() });
    assert.match(seen.lastPrompt, /CONVERSATION SO FAR/);
    assert.match(seen.lastPrompt, /Which KRAS inhibitors are approved\?/);
    assert.deepEqual(r.claims.map((c) => c.verified), [true, false], 'a quote copied from an earlier answer is not evidence');
  } finally { restore(); }
});
