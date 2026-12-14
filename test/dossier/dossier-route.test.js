// The /dossier route (C2) against a fake session: the first-frame rule, the event order, the error contract, the page closing (AR-001),
// the hard stop (AR-002), later frames (AR-003), and the key never appearing anywhere. The network and the configuration are fakes.
import test from 'node:test';
import assert from 'node:assert/strict';
import { dossierRoute, runSession } from '../../src/backend/dossier-route.js';
import { BASE_URL, FAKE_KEY, assertNoSecret, fakeContext, fakeSession, installFetch, pipelineNetwork, uniprotEntry } from '../helpers/fetch.js';

const run = (body) => ({ kind: 'text', text: JSON.stringify({ type: 'run', ...body }) });
const WRITER = (body) => JSON.stringify({ sections: [{ title: 'Summary', claims: [{ text: 'It is a tyrosine kinase.', source: body.messages.at(-1).content.match(/\[(S\d+)\] UniProt/)[1], quote: 'Protein tyrosine kinase involved in growth signalling.' }] }] });
const GOOD = { uniprot: uniprotEntry('ERBB2', ['HER2'], 'Receptor tyrosine-protein kinase erbB-2'), writer: WRITER };

// Starts the route on a fake session and waits until the backend has closed it.
async function viaRoute(frames, { network = GOOD, context = fakeContext() } = {}) {
  const net = pipelineNetwork(network);
  const fetchStub = installFetch(net.handler);
  const fake = fakeSession();
  try {
    const handler = dossierRoute.open({}, fake.session, context);
    const returned = frames.map((frame) => handler.onMessage(frame));
    const immediate = fake.sent.length;
    for (let i = 0; i < 400 && !fake.state.closed; i += 1) await new Promise((r) => setTimeout(r, 10));
    return { ...fake, returned, immediate, net, calls: fetchStub.calls };
  } finally { fetchStub.restore(); }
}

test('a run: events in the contract order, then close 1000; onMessage returns at once; the key goes to the model only', async () => {
  const r = await viaRoute([run({ target: 'HER2', disease: 'breast cancer' })]);
  assert.deepEqual(r.returned, [undefined], 'onMessage does not block the inbound frame chain');
  assert.equal(r.immediate, 0, 'nothing had been sent when onMessage returned');
  const types = r.events().map((e) => e.type);
  assert.equal(types[0], 'start');
  assert.deepEqual(types.filter((t) => t !== 'step'), ['start', 'status', 'sources', 'dossier', 'metrics', 'done']);
  assert.ok(types.indexOf('sources') < types.indexOf('dossier') && types.indexOf('dossier') < types.indexOf('metrics'));
  const start = r.events()[0];
  assert.equal(start.model, 'nvidia/nemotron-3-super-120b-a12b');
  assert.deepEqual(start.input, { target: 'HER2', disease: 'breast cancer' });
  assert.match(start.runId, /^[0-9a-f]{8}$/);
  assert.match(r.events().find((e) => e.type === 'status').message, /^Nemotron is writing the dossier from \d+ sources, then each quote is checked against its source…$/, 'the default model keeps the text as shipped');
  assert.equal(r.events().at(-3).type, 'dossier');
  assert.equal(r.events().find((e) => e.type === 'metrics').metrics.verified, 1);
  assert.deepEqual(r.state.closed, { code: 1000, reason: 'done' });
  assert.deepEqual([...r.net.seen.authorization], [`Bearer ${FAKE_KEY}`], 'the key is used for the model calls');
  assert.ok(r.calls.some((c) => !c.url.startsWith(BASE_URL)), 'the public databases were called, and without the key');
  assertNoSecret(assert, r.sent, FAKE_KEY);
  assertNoSecret(assert, r.calls.filter((c) => !c.url.startsWith(BASE_URL)).map((c) => ({ url: c.url, headers: c.init.headers })), FAKE_KEY);
});

test('CR-001: another configured model is named in the run status, and the start event carries its id', async () => {
  const model = 'meta-llama/Llama-3.3-70B-Instruct';
  const r = await viaRoute([run({ target: 'HER2', disease: 'breast cancer' })], { context: fakeContext({ values: { model } }) });
  assert.equal(r.events()[0].model, model);
  const message = r.events().find((e) => e.type === 'status').message;
  assert.match(message, /^Llama-3\.3-70B-Instruct is writing the dossier from \d+ sources/);
  assert.equal(message.includes('Nemotron'), false);
});

test('no key saved: one KEY_NOT_SET error, then close; no model or database call is made', async () => {
  const r = await viaRoute([run({ target: 'KRAS' })], { context: fakeContext({ secrets: {} }) });
  assert.deepEqual(r.events(), [{ type: 'error', code: 'KEY_NOT_SET', message: "Enter your Nebius Token Factory API key in Proofline's settings (the setup page) to run a dossier." }]);
  assert.equal(r.state.closed.code, 1000);
  assert.equal(r.calls.length, 0);
});

test('a vault that cannot be read: KEY_UNAVAILABLE', async () => {
  const r = await viaRoute([run({ target: 'KRAS' })], { context: fakeContext({ vaultDown: true }) });
  assert.deepEqual(r.events(), [{ type: 'error', code: 'KEY_UNAVAILABLE', message: 'Proofline cannot read your key right now. Try again, or enter it again in the settings.' }]);
});

test('AR-003: a first frame that is binary, not JSON, not a run or not a valid target ends in INVALID_INPUT, with no model call', async () => {
  const bad = [
    { kind: 'binary', data: new Uint8Array([1, 2, 3]) },
    { kind: 'text', text: 'KRAS' },
    { kind: 'text', text: JSON.stringify({ target: 'KRAS' }) },
    { kind: 'text', text: JSON.stringify({ type: 'ping' }) },
    run({ target: 'KRAS; DROP' }),
    run({ target: 'KRAS', disease: '<img src=x>' }),
  ];
  for (const frame of bad) {
    const r = await viaRoute([frame]);
    assert.equal(r.events().length, 1);
    assert.equal(r.events()[0].type, 'error');
    assert.equal(r.events()[0].code, 'INVALID_INPUT');
    assert.equal(r.state.closed.code, 1000);
    assert.equal(r.calls.length, 0);
  }
  const r = await viaRoute([run({ target: 'a'.repeat(41) })]);
  assert.equal(r.events()[0].message, 'Enter a gene or protein name: up to 40 letters, digits or dashes (for example KRAS).', 'today\'s validation text');
});

test('AR-003: only the first frame counts; later text or binary frames are ignored and start nothing', async () => {
  const r = await viaRoute([run({ target: 'HER2' }), run({ target: 'BRAF' }), { kind: 'binary', data: new Uint8Array([9]) }, { kind: 'text', text: 'garbage' }]);
  assert.equal(r.events().filter((e) => e.type === 'start').length, 1);
  assert.equal(r.events()[0].input.target, 'HER2');
  assert.equal(r.events().at(-1).type, 'done');
  assert.equal(r.events().some((e) => e.type === 'error'), false);
  assert.equal(r.net.seen.writerCalls, 1);
});

test('FU-001: both gene databases down is the error SOURCES_UNREACHABLE; FU-003: an unreachable model; a model error with its status', async () => {
  const sources = await viaRoute([run({ target: 'KRAS' })], { network: { fail: ['uniprot', 'opentargets'] } });
  assert.deepEqual(sources.events().at(-1), { type: 'error', code: 'SOURCES_UNREACHABLE', message: 'UniProt and Open Targets could not be reached. Please try again in a minute.' });
  assert.equal(sources.events().some((e) => e.type === 'dossier'), false, 'no "no data" dossier');
  const unreachable = await viaRoute([run({ target: 'KRAS' })], { network: { model: 'unreachable' } });
  assert.deepEqual(unreachable.events().at(-1), { type: 'error', code: 'MODEL_UNREACHABLE', message: 'The model service could not be reached.' });
  const refused = await viaRoute([run({ target: 'KRAS' })], { network: { model: 'http401' } });
  assert.deepEqual(refused.events().at(-1), { type: 'error', code: 'MODEL_ERROR', message: 'Model service returned HTTP 401.' });
  for (const r of [sources, unreachable, refused]) { assert.equal(r.state.closed.code, 1000); assertNoSecret(assert, r.sent, FAKE_KEY); }
});

test('AR-001: the page closes while a tool call is in flight: no error event, no rejection escapes, the process stays up', async () => {
  const problems = [];
  const onProblem = (reason) => problems.push(reason);
  process.on('unhandledRejection', onProblem);
  process.on('uncaughtException', onProblem);
  const logged = [];
  const realLog = { log: console.log, error: console.error, warn: console.warn };
  for (const name of Object.keys(realLog)) console[name] = (...args) => logged.push(args.join(' '));
  const net = pipelineNetwork({ ...GOOD, stallSearch: true });
  const fetchStub = installFetch(net.handler);
  const fake = fakeSession();
  fake.session.close = async () => { throw new Error('already closed'); }; // closing a closed socket may throw: contained too
  try {
    const finished = runSession(run({ target: 'HER2' }), fake.session, fakeContext());
    for (let i = 0; i < 300 && !fake.events().some((e) => e.type === 'step' && e.status === 'start'); i += 1) await new Promise((r) => setTimeout(r, 10));
    assert.ok(fake.events().some((e) => e.type === 'step' && e.status === 'start'), 'the tool call was in flight');
    fake.pageCloses();
    await finished; // runSession never rejects
    await new Promise((r) => setTimeout(r, 50));
    assert.equal(fake.events().some((e) => e.type === 'error'), false, 'nobody is listening: no error event');
    assert.equal(fake.events().some((e) => e.type === 'done'), false);
    assert.deepEqual(problems, []);
    assertNoSecret(assert, logged, FAKE_KEY);
  } finally {
    Object.assign(console, realLog);
    fetchStub.restore();
    process.off('unhandledRejection', onProblem);
    process.off('uncaughtException', onProblem);
  }
});

test('AR-002: the hard stop ends a stalled run with TIMEOUT and closes; a page close ends the same stall with no event', async () => {
  const net = pipelineNetwork({ ...GOOD, model: 'stall' });
  const fetchStub = installFetch(net.handler);
  try {
    const stopped = fakeSession();
    await runSession(run({ target: 'HER2' }), stopped.session, fakeContext(), 120);
    assert.deepEqual(stopped.events().at(-1), { type: 'error', code: 'TIMEOUT', message: 'The run took too long and was stopped. Please try again.' });
    assert.deepEqual(stopped.state.closed, { code: 1000, reason: 'done' });

    const closed = fakeSession();
    const finished = runSession(run({ target: 'HER2' }), closed.session, fakeContext(), 60_000);
    await new Promise((r) => setTimeout(r, 60));
    closed.pageCloses();
    await finished;
    assert.equal(closed.events().some((e) => e.type === 'error'), false, 'a page close is not a timeout');
  } finally { fetchStub.restore(); }
});

test('a run needs no cleanup between sessions: two routes in a row do not share state', async () => {
  const a = await viaRoute([run({ target: 'HER2' })]);
  const b = await viaRoute([run({ target: 'HER2' })]);
  assert.equal(a.events().at(-1).type, 'done');
  assert.equal(b.events().at(-1).type, 'done');
  assert.notEqual(a.events()[0].runId, b.events()[0].runId);
});
