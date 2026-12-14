// AR-001: the run's one event channel never throws or rejects, keeps the order, and drops events after the first failed send.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createEventSender } from '../../src/backend/event-sender.js';

test('events go out in order as JSON text, and flush waits for them', async () => {
  const sent = [];
  const events = createEventSender({ send: async (text) => { await new Promise((r) => setTimeout(r, sent.length ? 1 : 10)); sent.push(text); } });
  events.emit({ type: 'a' }); events.emit({ type: 'b' }); events.emit({ type: 'c' });
  await events.flush();
  assert.deepEqual(sent.map((t) => JSON.parse(t).type), ['a', 'b', 'c']);
  assert.equal(events.closed, false);
});

test('a failed send closes the channel: later events are dropped, nothing throws, nothing rejects', async () => {
  const rejections = [];
  const onRejection = (reason) => rejections.push(reason);
  process.on('unhandledRejection', onRejection);
  try {
    const sent = [];
    let calls = 0;
    const events = createEventSender({ send: async (text) => { calls += 1; if (calls === 2) throw new Error('socket closed'); sent.push(text); } });
    events.emit({ type: 'a' }); events.emit({ type: 'b' }); events.emit({ type: 'c' });
    assert.doesNotThrow(() => events.emit({ type: 'd' }));
    await events.flush();
    await new Promise((r) => setTimeout(r, 20));
    assert.deepEqual(sent.map((t) => JSON.parse(t).type), ['a']);
    assert.equal(calls, 2, 'no send is attempted after the first failure');
    assert.equal(events.closed, true);
    events.emit({ type: 'e' });
    assert.equal(await events.flush(), undefined);
    assert.deepEqual(rejections, []);
  } finally { process.off('unhandledRejection', onRejection); }
});

test('a send that throws at once (not a promise) and an event that cannot be serialized are both contained', async () => {
  const events = createEventSender({ send: () => { throw new Error('sync failure'); } });
  events.emit({ type: 'a' });
  await events.flush();
  assert.equal(events.closed, true);
  const circular = {}; circular.self = circular;
  const other = createEventSender({ send: async () => {} });
  assert.doesNotThrow(() => other.emit(circular));
  await other.flush();
  assert.equal(other.closed, false, 'an unserializable event is skipped, the channel stays open');
});
