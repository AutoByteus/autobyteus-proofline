// How the running model is named (CR-001): the status texts of the backend and the page's own lines say the same, and the page's idea of
// the default model is the manifest's and the backend's. The page cannot import the backend, so the two small copies are kept equal here.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DEFAULT_MODEL as BACKEND_DEFAULT, modelName as backendName } from '../src/backend/settings.js';
import { DEFAULT_MODEL as PAGE_DEFAULT, modelName as pageName } from '../src/page/model-name.js';

const manifest = JSON.parse(readFileSync(new URL('../application.json', import.meta.url), 'utf8'));

test('the default model is the same in the manifest, the backend and the page, and keeps the name the page shipped with', () => {
  assert.equal(PAGE_DEFAULT, BACKEND_DEFAULT);
  assert.equal(manifest.configurationFields.find((f) => f.key === 'model').default, BACKEND_DEFAULT);
  assert.equal(backendName(BACKEND_DEFAULT), 'Nemotron');
  assert.equal(pageName(PAGE_DEFAULT), 'Nemotron');
});

test('another model is named by its id without the vendor prefix; the page and the backend agree on every shape', () => {
  const cases = [['meta-llama/Llama-3.3-70B-Instruct', 'Llama-3.3-70B-Instruct'], ['Qwen/Qwen3-235B-A22B-Instruct-2507', 'Qwen3-235B-A22B-Instruct-2507'], ['plain-model', 'plain-model'], ['vendor/model/', 'model'], ['/', '/']];
  for (const [id, name] of cases) {
    assert.equal(backendName(id), name, id);
    assert.equal(pageName(id), name, id);
  }
});
