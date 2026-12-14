// C1 and C5: reading the configuration, resolving secrets at use, mapping configuration errors to KEY_NOT_SET / KEY_UNAVAILABLE.
import test from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_MODEL } from '../../src/shared/model-name.js';
import { readSettings } from '../../src/backend/settings.js';
import { statusQuery } from '../../src/backend/commands.js';
import { FAKE_KEY, FAKE_NCBI_KEY, assertNoSecret, fakeContext } from '../helpers/fetch.js';

test('a saved key: state SET, the key resolves to its value, the model default applies', async () => {
  const s = await readSettings(fakeContext({ values: { model: null }, secrets: { nebiusApiKey: FAKE_KEY } }));
  assert.equal(s.keyState, 'SET');
  assert.equal(s.model, DEFAULT_MODEL);
  assert.equal(s.ncbiKeySet, false);
  assert.equal(await s.resolveKey(), FAKE_KEY);
  assert.equal(await s.resolveNcbiKey(), null, 'the optional NCBI key gives null when it is not set');
});

test('a chosen model and an NCBI key are read', async () => {
  const s = await readSettings(fakeContext({ values: { model: 'vendor/other-model' }, secrets: { nebiusApiKey: FAKE_KEY, ncbiApiKey: FAKE_NCBI_KEY } }));
  assert.equal(s.model, 'vendor/other-model');
  assert.equal(s.ncbiKeySet, true);
  assert.equal(await s.resolveNcbiKey(), FAKE_NCBI_KEY);
});

test('no key: resolveKey throws KEY_NOT_SET; a vault that cannot be read: KEY_UNAVAILABLE; an unreadable configuration: KEY_UNAVAILABLE', async () => {
  const none = await readSettings(fakeContext({ secrets: {} }));
  assert.equal(none.keyState, 'NOT_SET');
  await assert.rejects(none.resolveKey(), (err) => err.code === 'KEY_NOT_SET');
  const down = await readSettings(fakeContext({ vaultDown: true }));
  assert.equal(down.keyState, 'UNAVAILABLE');
  await assert.rejects(down.resolveKey(), (err) => err.code === 'KEY_UNAVAILABLE');
  assert.equal(await down.resolveNcbiKey(), null, 'an optional key that cannot be read does not stop full-text reading');
  await assert.rejects(readSettings(fakeContext({ readFails: true })), (err) => err.code === 'KEY_UNAVAILABLE');
});

test('C5 status: model, key state and whether an NCBI key is set; never a key value', async () => {
  const status = await statusQuery({}, fakeContext({ secrets: { nebiusApiKey: FAKE_KEY, ncbiApiKey: FAKE_NCBI_KEY } }));
  assert.deepEqual(status, { model: DEFAULT_MODEL, keyState: 'SET', ncbiKeySet: true });
  assertNoSecret(assert, status, FAKE_KEY, FAKE_NCBI_KEY);
  assert.deepEqual(await statusQuery({}, fakeContext({ readFails: true })), { model: DEFAULT_MODEL, keyState: 'UNAVAILABLE', ncbiKeySet: false });
});
