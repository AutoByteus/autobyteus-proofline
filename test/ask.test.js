// REQ-11 "Ask about this dossier": validation, the grounded/notFound/verified paths with a stubbed model, and the HTTP behaviour
// with the flag off and on. No network, no key, no model spend.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';

process.env.NEBIUS_API_KEY = 'unit-test-not-a-real-key';
const { validateAsk, runAsk, ASK_LIMITS } = await import('../src/ask.js');
const { handleAsk, handleHealth } = await import('../src/handlers.js');
const { config } = await import('../src/config.js');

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
    if (u.includes('/models')) return json({ data: [{ id: config.model, pricing: { prompt: 0.0000003, completion: 0.0000009 } }] });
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
    const r = await runAsk(validateAsk(BODY()).input);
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
      const r = await runAsk(validateAsk(BODY({ question: 'What is the price of sotorasib in Germany?' })).input);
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
    const r = await runAsk(validateAsk(BODY({ question: 'and which of those are in pancreatic cancer trials?', history })).input);
    assert.match(seen.lastPrompt, /CONVERSATION SO FAR/);
    assert.match(seen.lastPrompt, /Which KRAS inhibitors are approved\?/);
    assert.deepEqual(r.claims.map((c) => c.verified), [true, false], 'a quote copied from an earlier answer is not evidence');
  } finally { restore(); }
});

// ---- HTTP behaviour -------------------------------------------------------------------------------------------------------------
async function withServer(fn) {
  const server = createServer((req, res) => (req.url === '/api/health' ? handleHealth(req, res) : handleAsk(req, res)));
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const base = `http://127.0.0.1:${server.address().port}`;
  const post = (body, ip) => fetch(`${base}/api/ask`, { method: 'POST', headers: { 'content-type': 'application/json', 'cf-connecting-ip': ip }, body: typeof body === 'string' ? body : JSON.stringify(body) });
  try { await fn({ base, post }); } finally { server.close(); }
}

test('flag off: /api/ask answers 404 and /api/health reports ask:false', async () => {
  const before = config.askEnabled; config.askEnabled = false;
  try {
    await withServer(async ({ base, post }) => {
      assert.equal((await post(BODY(), '10.1.0.1')).status, 404);
      assert.equal((await (await fetch(`${base}/api/health`)).json()).ask, false);
    });
  } finally { config.askEnabled = before; }
});

test('flag on: invalid input is a 400 with no model call; a valid question is answered; the per-network limit answers 429', async () => {
  const before = { on: config.askEnabled, rate: config.askRatePerIpHour }; config.askEnabled = true; config.askRatePerIpHour = 2;
  const { seen, restore } = stubModel(JSON.stringify({ answer: 'Sotorasib is approved.', claims: [{ text: 'Sotorasib is approved.', source: 'S2', quote: 'SOTORASIB (max clinical stage APPROVAL' }] }));
  try {
    await withServer(async ({ base, post }) => {
      assert.equal((await (await fetch(`${base}/api/health`)).json()).ask, true);
      for (const bad of [BODY({ question: 'hi' }), BODY({ sources: [] }), BODY({ history: new Array(5).fill({ question: 'q', answer: 'a' }) }), 'not json', BODY({ target: '<x>' })]) {
        assert.equal((await post(bad, '10.1.0.2')).status, 400);
      }
      assert.equal(seen.modelCalls, 0, 'no model call for invalid input');
      const big = await post({ ...BODY(), padding: 'x'.repeat(ASK_LIMITS.bodyMaxBytes + 10) }, '10.1.0.2');
      assert.equal(big.status, 400, 'body over the cap');
      const first = await post(BODY(), '10.1.0.3');
      assert.equal(first.status, 200);
      const data = await first.json();
      assert.equal(data.claims.length, 1);
      assert.equal(data.claims[0].verified, true);
      assert.equal((await post(BODY(), '10.1.0.3')).status, 200);
      assert.equal((await post(BODY(), '10.1.0.3')).status, 429, 'third question from one network in the hour');
      assert.equal((await post(BODY(), '10.1.0.4')).status, 200, 'another network is not affected');
    });
  } finally { restore(); config.askEnabled = before.on; config.askRatePerIpHour = before.rate; }
});
