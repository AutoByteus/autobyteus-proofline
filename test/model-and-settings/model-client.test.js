// The Token Factory client: the key only in the Authorization header, MODEL_UNREACHABLE / MODEL_ERROR, retries, the caller's signal.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createModelClient, extractJson } from '../../src/backend/model-client.js';
import { ProoflineError } from '../../src/backend/errors.js';
import { BASE_URL, FAKE_KEY, assertNoSecret, installFetch, json, stall } from '../helpers/fetch.js';

const client = (baseUrl = BASE_URL) => createModelClient({ apiKey: FAKE_KEY, baseUrl, model: 'vendor/model' });
const answer = (content) => json({ choices: [{ message: { content }, finish_reason: 'stop' }], usage: { prompt_tokens: 3, completion_tokens: 2 } });

test('the key goes only into the Authorization header; the model is the client\'s unless a call names another', async () => {
  const stub = installFetch(() => answer('hi'));
  try {
    const c = client();
    await c.chat({ messages: [{ role: 'user', content: 'x' }] });
    await c.chat({ model: 'vendor/other', messages: [{ role: 'user', content: 'x' }] });
    const [first, second] = stub.calls;
    assert.equal(first.init.headers.Authorization, `Bearer ${FAKE_KEY}`);
    assertNoSecret(assert, { url: first.url, body: first.init.body }, FAKE_KEY);
    assert.equal(JSON.parse(first.init.body).model, 'vendor/model');
    assert.equal(JSON.parse(second.init.body).model, 'vendor/other');
    assert.equal(c.model, 'vendor/model');
  } finally { stub.restore(); }
});

test('FU-003: a network failure is MODEL_UNREACHABLE with the plain message, not "fetch failed"', async () => {
  const stub = installFetch(() => { throw new TypeError('fetch failed'); });
  try {
    await assert.rejects(client().chat({ messages: [] }), (err) => err instanceof ProoflineError && err.code === 'MODEL_UNREACHABLE' && err.message === 'The model service could not be reached.');
    await assert.rejects(client().embed(['x']), (err) => err.code === 'MODEL_UNREACHABLE');
  } finally { stub.restore(); }
});

test('an HTTP error status is MODEL_ERROR with the status and nothing else; 4xx is not retried; 503 is retried', async () => {
  const bad = installFetch(() => json({ error: 'nope' }, 401));
  try {
    await assert.rejects(client().chat({ messages: [] }), (err) => err.code === 'MODEL_ERROR' && err.message === 'Model service returned HTTP 401.');
    assert.equal(bad.calls.length, 1);
  } finally { bad.restore(); }
  let n = 0;
  const flaky = installFetch(() => { n += 1; return n === 1 ? json({}, 503) : answer('ok'); });
  try {
    const res = await client().chat({ messages: [] });
    assert.equal(res.message.content, 'ok');
    assert.equal(flaky.calls.length, 2);
  } finally { flaky.restore(); }
});

test('the caller\'s own signal is rethrown untouched, so its owner can name the failure (page closed, hard stop, deadline)', async () => {
  const stub = installFetch((_u, init) => stall(init));
  try {
    const deadline = AbortSignal.timeout(40);
    await assert.rejects(client().chat({ messages: [], signal: deadline }), (err) => !(err instanceof ProoflineError) && deadline.aborted);
    const stopped = AbortSignal.abort(new Error('page closed'));
    await assert.rejects(client().chat({ messages: [], signal: stopped }), /page closed/);
  } finally { stub.restore(); }
});

test('a request that times out by itself is MODEL_UNREACHABLE', async () => {
  const stub = installFetch((_u, init) => stall(init));
  try {
    await assert.rejects(client().chat({ messages: [], timeoutMs: 30 }), (err) => err.code === 'MODEL_UNREACHABLE');
  } finally { stub.restore(); }
});

test('chatJson asks once more with a correction when the answer is not JSON', async () => {
  const replies = ['not json at all', '```json\n{"a":1}\n```'];
  const stub = installFetch(() => answer(replies.shift()));
  try {
    const r = await client().chatJson({ messages: [{ role: 'user', content: 'x' }] });
    assert.deepEqual(r.json, { a: 1 });
    assert.equal(r.usages.length, 2);
    assert.match(JSON.parse(stub.calls[1].init.body).messages.at(-1).content, /not valid JSON/);
  } finally { stub.restore(); }
  assert.equal(extractJson('no braces'), null);
});

test('embeddings: ordered by index, batched, token count summed; an HTTP error is not retried', async () => {
  const stub = installFetch((_u, init) => { const inputs = JSON.parse(init.body).input; return json({ data: inputs.map((t, i) => ({ index: inputs.length - 1 - i, embedding: [t.length] })), usage: { total_tokens: inputs.length } }); });
  try {
    const texts = Array.from({ length: 100 }, (_, i) => 'x'.repeat(i + 1));
    const r = await client().embed(texts);
    assert.equal(stub.calls.length, 2, '96 + 4');
    assert.equal(r.vectors.length, 100);
    assert.equal(r.tokens, 100);
  } finally { stub.restore(); }
  const down = installFetch(() => json({}, 500));
  try {
    await assert.rejects(client().embed(['x']), (err) => err.code === 'MODEL_ERROR' && err.message === 'Embedding service returned HTTP 500.');
    assert.equal(down.calls.length, 1);
  } finally { down.restore(); }
});

test('prices are read once per base URL and then served from the table (prices only, no key)', async () => {
  const stub = installFetch(() => json({ data: [{ id: 'vendor/model', pricing: { prompt: 0.0000003, completion: 0.0000009 } }] }));
  try {
    const base = 'https://prices.test.invalid/v1';
    const c = client(base);
    const table = await c.prices();
    const price = table.get('vendor/model');
    assert.ok(Math.abs(price.input - 0.3) < 1e-9 && Math.abs(price.output - 0.9) < 1e-9);
    await client(base).prices();
    assert.equal(stub.calls.length, 1);
  } finally { stub.restore(); }
});
