import test from 'node:test';
import assert from 'node:assert/strict';
import { validateInput } from '../src/handlers.js';
import { checkAndReserve, clientIp } from '../src/limits.js';

test('REQ-1: target must be letters, digits or dashes up to 40 characters', () => {
  assert.equal(validateInput({ target: 'KRAS', disease: 'pancreatic cancer' }).input.target, 'KRAS');
  assert.equal(validateInput({ target: ' HLA-DRB1 ' }).input.target, 'HLA-DRB1');
  for (const bad of ['', '   ', 'KRAS; DROP', 'a'.repeat(41), '<script>', 'two words', undefined]) {
    assert.ok(validateInput({ target: bad }).error, `rejects ${JSON.stringify(bad)}`);
  }
  assert.ok(validateInput({ target: 'KRAS', disease: 'x'.repeat(61) }).error);
  assert.ok(validateInput({ target: 'KRAS', disease: '<img src=x>' }).error);
});

test('REQ-7: the 4th live run from one IP within the hour is refused; another IP is not', () => {
  const now = 1_000_000;
  const first = ['10.0.0.1', '10.0.0.1', '10.0.0.1'].map(() => checkAndReserve('10.0.0.1', now));
  assert.ok(first.every((r) => r.ok));
  first.forEach((r) => r.release());
  const fourth = checkAndReserve('10.0.0.1', now + 60_000);
  assert.equal(fourth.ok, false);
  assert.match(fourth.message, /limit/i);
  const other = checkAndReserve('10.0.0.2', now + 60_000);
  assert.equal(other.ok, true);
  other.release();
  const later = checkAndReserve('10.0.0.1', now + 3_700_000);
  assert.equal(later.ok, true);
  later.release();
});

test('client IP comes from CF-Connecting-IP, else the socket address', () => {
  assert.equal(clientIp({ headers: { 'cf-connecting-ip': '203.0.113.9' }, socket: { remoteAddress: '127.0.0.1' } }), '203.0.113.9');
  assert.equal(clientIp({ headers: {}, socket: { remoteAddress: '127.0.0.1' } }), '127.0.0.1');
});
