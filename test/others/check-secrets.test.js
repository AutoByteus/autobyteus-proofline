// The key scan CI runs: it flags the shape of a real key, names the file but never prints the value, and passes a clean tree.
import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdtempSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const SCRIPT = new URL('../../scripts/check-secrets.mjs', import.meta.url).pathname;
const scan = (cwd) => spawnSync(process.execPath, [SCRIPT, '--tree'], { cwd, encoding: 'utf8' });

function repoWith(files) {
  const dir = mkdtempSync(join(tmpdir(), 'proofline-scan-'));
  execFileSync('git', ['init', '-q'], { cwd: dir });
  for (const [name, text] of Object.entries(files)) writeFileSync(join(dir, name), text);
  return dir;
}

test('a clean tree passes, and an obvious fake key is not mistaken for a real one', () => {
  const dir = repoWith({ 'README.md': 'Set NEBIUS_API_KEY in the settings.\nNEBIUS_API_KEY=\n', 'fixture.js': "export const FAKE_KEY = 'test-key-not-real';\n" });
  try {
    const r = scan(dir);
    assert.equal(r.status, 0);
    assert.match(r.stdout, /no secret values found/);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('the shape of a real key fails the scan; the output names the file and never contains the value', () => {
  const value = `v1.${'A1b2C3d4'.repeat(8)}`;
  const dir = repoWith({ 'notes.txt': `token: ${value}\n`, 'ok.txt': 'nothing here\n' });
  try {
    const r = scan(dir);
    assert.equal(r.status, 1);
    assert.match(r.stdout, /LEAK in: notes\.txt/);
    assert.equal((r.stdout + r.stderr).includes(value), false);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('an env-file line with a long value fails too; without --tree or --keys the script says how to use it', () => {
  const dir = repoWith({ '.env.copy': `NEBIUS_API_KEY=${'x9'.repeat(16)}\n` });
  try {
    assert.equal(scan(dir).status, 1);
    const none = spawnSync(process.execPath, [SCRIPT], { cwd: dir, encoding: 'utf8' });
    assert.equal(none.status, 2);
    assert.match(none.stderr, /Usage/);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});
