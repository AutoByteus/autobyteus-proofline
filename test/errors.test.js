// The one mapping from thrown errors to the codes and messages of the route and the commands.
import test from 'node:test';
import assert from 'node:assert/strict';
import { ASK_TIMEOUT_MESSAGE, ProoflineError, toProoflineError } from '../src/backend/errors.js';

test('a ProoflineError keeps its code and its message; a code has a default message', () => {
  assert.deepEqual(toProoflineError(new ProoflineError('MODEL_ERROR', 'Model service returned HTTP 500.')), { code: 'MODEL_ERROR', message: 'Model service returned HTTP 500.' });
  assert.equal(new ProoflineError('KEY_NOT_SET').message, "Enter your Nebius Token Factory API key in Proofline's settings (the setup page) to run a dossier.");
  assert.equal(new ProoflineError('MODEL_UNREACHABLE').message, 'The model service could not be reached.');
  assert.equal(new ProoflineError('SOURCES_UNREACHABLE').message, 'UniProt and Open Targets could not be reached. Please try again in a minute.');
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
