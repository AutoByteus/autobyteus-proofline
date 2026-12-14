import test from 'node:test';
import assert from 'node:assert/strict';
import { validateInput } from '../../src/backend/input.js';

test('REQ-1: target must be letters, digits or dashes up to 40 characters', () => {
  assert.equal(validateInput({ target: 'KRAS', disease: 'pancreatic cancer' }).input.target, 'KRAS');
  assert.equal(validateInput({ target: ' HLA-DRB1 ' }).input.target, 'HLA-DRB1');
  for (const bad of ['', '   ', 'KRAS; DROP', 'a'.repeat(41), '<script>', 'two words', undefined]) {
    assert.ok(validateInput({ target: bad }).error, `rejects ${JSON.stringify(bad)}`);
  }
  assert.ok(validateInput({ target: 'KRAS', disease: 'x'.repeat(61) }).error);
  assert.ok(validateInput({ target: 'KRAS', disease: '<img src=x>' }).error);
});
