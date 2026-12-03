// Key-leak check. Prints file names only, never values.
//   node scripts/check-secrets.mjs --tree
//       Scans the repository files (tracked, or not ignored) for the shape of a real key: what CI runs, with no key at hand.
//   node scripts/check-secrets.mjs --keys <file>[,<file>...] [--also <file-or-url>[,...]]
//       Fails if any secret value from the given key files appears in the repository files, in the git history, or in an extra file or URL.
//       For a machine that holds keys; --tree can be added to the same call.
import { execFileSync } from 'node:child_process';
import { readFileSync, existsSync } from 'node:fs';

const arg = (name) => { const i = process.argv.indexOf(`--${name}`); return i > 0 ? process.argv[i + 1].split(',') : []; };
const wantTree = process.argv.includes('--tree');
const keyFiles = arg('keys');
if (!wantTree && !keyFiles.length) { console.error('Usage: node scripts/check-secrets.mjs --tree | --keys <file>[,<file>...] [--also <file-or-url>[,...]]'); process.exit(2); }

const repoFiles = execFileSync('git', ['ls-files', '--cached', '--others', '--exclude-standard'], { encoding: 'utf8' }).split('\n').filter(Boolean).filter(existsSync);
const hits = [];

// The shape of a real key. Test fixtures use obvious fakes ("test-key-not-real"), which match none of these.
const SHAPES = [
  /\bv1\.[A-Za-z0-9_-]{50,}/, // Nebius Token Factory
  /\bsk-ant-[A-Za-z0-9_-]{20,}/, // Anthropic
  /\bsk-[A-Za-z0-9]{32,}/,
  /\bgh[pousr]_[A-Za-z0-9]{36,}/, /\bgithub_pat_[A-Za-z0-9_]{50,}/,
  /\bnpm_[A-Za-z0-9]{36}\b/,
  /\bAIza[0-9A-Za-z_-]{35}\b/, /\bAKIA[0-9A-Z]{16}\b/,
  /-----BEGIN [A-Z ]*PRIVATE KEY-----/,
  /^\s*[A-Z0-9_]*(?:KEY|TOKEN|SECRET)[A-Z0-9_]*\s*=\s*[A-Za-z0-9_\-./+=]{20,}\s*$/m, // an env-file line with a value
];
if (wantTree) {
  const flagged = repoFiles.filter((f) => { const text = readFileSync(f, 'utf8'); return SHAPES.some((re) => re.test(text)); });
  hits.push(...flagged);
  console.log(`checked ${repoFiles.length} repo files for key-shaped values`);
}

function secretsFrom(file) {
  const values = new Set();
  for (const line of readFileSync(file, 'utf8').split('\n')) {
    const m = line.match(/^\s*[A-Z0-9_]*(?:KEY|TOKEN|SECRET)[A-Z0-9_]*\s*=\s*(.+?)\s*$/);
    if (m) values.add(m[1].replace(/^(['"])(.*)\1$/, '$2'));
    else if (/^\S{20,}$/.test(line.trim())) values.add(line.trim());
  }
  return [...values].filter((v) => v.length >= 12);
}

if (keyFiles.length) {
  const secrets = keyFiles.filter(existsSync).flatMap(secretsFrom);
  if (!secrets.length) { console.error('No secret values found in the key files; nothing to check.'); process.exit(2); }
  const history = execFileSync('git', ['log', '-p', '--all', '--no-color'], { encoding: 'utf8', maxBuffer: 256 * 1024 * 1024 });
  for (const f of repoFiles) if (secrets.some((s) => readFileSync(f, 'utf8').includes(s))) hits.push(f);
  if (secrets.some((s) => history.includes(s))) hits.push('(git history)');
  for (const target of arg('also')) {
    const text = /^https?:/.test(target) ? await (await fetch(target)).text() : readFileSync(target, 'utf8');
    if (secrets.some((s) => text.includes(s))) hits.push(target);
  }
  console.log(`checked ${secrets.length} secret value(s) against ${repoFiles.length} repo files, git history and ${arg('also').length} extra target(s)`);
}

if (hits.length) { console.log(`LEAK in: ${[...new Set(hits)].join(', ')}`); process.exit(1); }
console.log('no secret values found');
