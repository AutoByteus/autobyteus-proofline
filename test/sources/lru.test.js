import test from 'node:test';
import assert from 'node:assert/strict';
import { createLru } from '../../src/backend/lru.js';

test('the least recently used entry goes first; reading an entry keeps it', () => {
  const lru = createLru(3);
  ['a', 'b', 'c'].forEach((k) => lru.set(k, k.toUpperCase()));
  assert.equal(lru.get('a'), 'A'); // a is now the most recent
  lru.set('d', 'D'); // b is the oldest
  assert.deepEqual(['a', 'b', 'c', 'd'].map((k) => lru.has(k)), [true, false, true, true]);
  assert.equal(lru.size, 3);
  lru.set('c', 'C2');
  assert.equal(lru.size, 3);
  assert.equal(lru.get('c'), 'C2');
  assert.equal(lru.get('zzz'), undefined);
  lru.clear();
  assert.equal(lru.size, 0);
});

test('a stored null is a value (a PMID with no open-access copy), not a miss', () => {
  const lru = createLru(2);
  lru.set('x', null);
  assert.equal(lru.has('x'), true);
  assert.equal(lru.get('x'), null);
});
