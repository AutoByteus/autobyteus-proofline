// How the running model is named (CR-001, CR-002): one pure module that the backend and the page both bundle. The manifest's default
// equals its DEFAULT_MODEL in test/package/manifest.test.js.
import test from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_MODEL, modelName } from '../../src/shared/model-name.js';

test('the default model keeps the name the page shipped with', () => {
  assert.equal(DEFAULT_MODEL, 'nvidia/nemotron-3-super-120b-a12b');
  assert.equal(modelName(DEFAULT_MODEL), 'Nemotron');
});

test('another model is named by its id without the vendor prefix', () => {
  const cases = [['meta-llama/Llama-3.3-70B-Instruct', 'Llama-3.3-70B-Instruct'], ['Qwen/Qwen3-235B-A22B-Instruct-2507', 'Qwen3-235B-A22B-Instruct-2507'], ['plain-model', 'plain-model'], ['vendor/model/', 'model'], ['/', '/']];
  for (const [id, name] of cases) assert.equal(modelName(id), name, id);
});
