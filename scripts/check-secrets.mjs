// Key-leak check: fails if any secret value from the given key files appears in the repository files
// (tracked or not ignored) or in any extra file/URL passed with --also. Prints file names only, never values.
// Usage: node scripts/check-secrets.mjs --keys <file>[,<file>...] [--also <file-or-url>[,...]]
import { execFileSync } from 'node:child_process';
import { readFileSync, existsSync } from 'node:fs';

const arg = (name) => { const i = process.argv.indexOf(`--${name}`); return i > 0 ? process.argv[i + 1].split(',') : []; };

function secretsFrom(file) {
  const text = readFileSync(file, 'utf8');
  const values = new Set();
  for (const line of text.split('\n')) {
    const m = line.match(/^\s*[A-Z0-9_]*(?:KEY|TOKEN|SECRET)[A-Z0-9_]*\s*=\s*(.+?)\s*$/);
    if (m) values.add(m[1].replace(/^(['"])(.*)\1$/, '$2'));
    else if (/^\S{20,}$/.test(line.trim())) values.add(line.trim());
  }
  return [...values].filter((v) => v.length >= 12);
}

const secrets = arg('keys').filter(existsSync).flatMap(secretsFrom);
if (!secrets.length) { console.error('No secret values found in the key files; nothing to check.'); process.exit(2); }

const repoFiles = execFileSync('git', ['ls-files', '--cached', '--others', '--exclude-standard'], { encoding: 'utf8' }).split('\n').filter(Boolean);
const history = execFileSync('git', ['log', '-p', '--all', '--no-color'], { encoding: 'utf8', maxBuffer: 256 * 1024 * 1024 });
const hits = [];
for (const f of repoFiles) {
  if (!existsSync(f)) continue;
  const text = readFileSync(f, 'utf8');
  if (secrets.some((s) => text.includes(s))) hits.push(f);
}
if (secrets.some((s) => history.includes(s))) hits.push('(git history)');
for (const target of arg('also')) {
  const text = /^https?:/.test(target) ? await (await fetch(target)).text() : readFileSync(target, 'utf8');
  if (secrets.some((s) => text.includes(s))) hits.push(target);
}
console.log(`checked ${secrets.length} secret value(s) against ${repoFiles.length} repo files, git history and ${arg('also').length} extra target(s)`);
if (hits.length) { console.log(`LEAK in: ${hits.join(', ')}`); process.exit(1); }
console.log('no secret values found');
