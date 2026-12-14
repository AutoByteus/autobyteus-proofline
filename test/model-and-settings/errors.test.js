// The one mapping from thrown errors to the codes and messages of the route and the commands.
import test from 'node:test';
import assert from 'node:assert/strict';
import { ASK_TIMEOUT_MESSAGE, ProoflineError, toProoflineError } from '../../src/backend/errors.js';

test('a ProoflineError keeps its code and its message; a code has a default message', () => {
  assert.deepEqual(toProoflineError(new ProoflineError('MODEL_ERROR', 'Model service returned HTTP 500.')), { code: 'MODEL_ERROR', message: 'Model service returned HTTP 500.' });
  assert.equal(new ProoflineError('KEY_NOT_SET').message, "Enter your Nebius Token Factory API key in Proofline's settings (the setup page) to run a dossier.");
  assert.equal(new ProoflineError('MODEL_UNREACHABLE').message, 'The model service could not be reached.');
  assert.equal(new ProoflineError('SOURCES_UNREACHABLE').message, 'UniProt and Open Targets could not be reached. Please try again in a minute.');
});

test('a missing key says what it is needed for: one message per action, one code; the key being unavailable is one message for all', () => {
  const MESSAGE = (action) => `Enter your Nebius Token Factory API key in Proofline's settings (the setup page) to ${action}.`;
  const missing = () => new ProoflineError('KEY_NOT_SET');
  assert.deepEqual(toProoflineError(missing(), { action: 'run' }), { code: 'KEY_NOT_SET', message: MESSAGE('run a dossier') });
  assert.deepEqual(toProoflineError(missing(), { action: 'ask' }), { code: 'KEY_NOT_SET', message: MESSAGE('ask a question') });
  assert.deepEqual(toProoflineError(missing(), { action: 'readFullText' }), { code: 'KEY_NOT_SET', message: MESSAGE('read full papers') });
  assert.equal(toProoflineError(missing()).message, MESSAGE('run a dossier'), 'without an action the message is the default one');
  const unavailable = new ProoflineError('KEY_UNAVAILABLE');
  const same = toProoflineError(unavailable);
  assert.equal(same.message, "Proofline cannot read your key right now. Try again, or enter it again in the settings.");
  for (const action of ['run', 'ask', 'readFullText']) assert.deepEqual(toProoflineError(unavailable, { action }), same);
  assert.equal(toProoflineError(new ProoflineError('MODEL_ERROR', 'Model service returned HTTP 500.'), { action: 'ask' }).message, 'Model service returned HTTP 500.', 'only the missing key is action-specific');
});

test('any other error is FAILED with at most 200 characters of its message', () => {
  assert.deepEqual(toProoflineError(new Error('boom')), { code: 'FAILED', message: 'boom' });
  assert.equal(toProoflineError(new Error('x'.repeat(500))).message.length, 200);
  assert.equal(toProoflineError(undefined).code, 'FAILED');
});

test('TIMEOUT comes only from a deadline signal that has fired, with the caller\'s message', () => {
  const fired = AbortSignal.abort();
  const quiet = new AbortController().signal;
  assert.deepEqual(toProoflineError(new Error('aborted'), { deadline: fired }), { code: 'TIMEOUT', message: 'The run took too long and was stopped. Please try again.' });
  assert.deepEqual(toProoflineError(new Error('aborted'), { deadline: fired, timeoutMessage: ASK_TIMEOUT_MESSAGE }), { code: 'TIMEOUT', message: 'The question took too long. Please try again.' });
  assert.equal(toProoflineError(new DOMException('x', 'AbortError'), { deadline: quiet }).code, 'FAILED', 'an abort without a fired deadline is not a timeout');
});

test('when the page is gone there is nobody to tell: null, even with a fired deadline', () => {
  assert.equal(toProoflineError(new Error('x'), { pageClosed: true }), null);
  assert.equal(toProoflineError(new Error('x'), { pageClosed: true, deadline: AbortSignal.abort() }), null);
});
