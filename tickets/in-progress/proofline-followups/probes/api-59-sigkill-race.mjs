// API-02 (autobyteus-59, API/E2E): what is still in the process group when the helper returns from a failed launch whose browser ignores SIGTERM?
// A stand-in browser as in test/browser-helper.test.js ('stubborn'): traps TERM and loops on `sleep 1`. After `launchBrowser` rejects, the group is read from /proc at once and again every 5 ms
// until it is empty: which members were there, in which state, and how long until they were gone. Run it pinned to two CPUs with busy loops (api-59-flake-under-load.sh's setup).
//   usage: node api-59-sigkill-race.mjs <tree with test/helpers/browser.js> <n>
import { mkdtempSync, writeFileSync, chmodSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
const [tree, n] = [process.argv[2], Number(process.argv[3] ?? 20)];
const { launchBrowser } = await import(`${tree}/test/helpers/browser.js`);
const dir = mkdtempSync(join(tmpdir(), 'a59-sk-'));
const file = join(dir, 'browser.sh');
writeFileSync(file, `#!/bin/sh\necho $$ >> "${dir}/pids"\ntrap '' TERM\necho "stand-in browser: ignores SIGTERM" >&2\nwhile :; do sleep 1; done\n`);
chmodSync(file, 0o755);
const members = (pgid) => {
  const out = [];
  for (const name of readdirSync('/proc').filter((x) => /^\d+$/.test(x))) {
    try {
      const m = /^(\d+) \((.*)\) (\S) \d+ (\d+)/.exec(readFileSync(`/proc/${name}/stat`, 'utf8'));
      if (m && Number(m[4]) === pgid && m[3] !== 'Z') out.push(`${m[2]}[${m[3]}]`);
    } catch { /* gone */ }
  }
  return out;
};
let racy = 0; const waits = [];
for (let i = 0; i < n; i += 1) {
  rmSync(join(dir, 'pids'), { force: true });
  await launchBrowser({ browser: file, startTimeoutMs: 500, attempts: 1 }).catch(() => {});
  const pgid = Number(readFileSync(join(dir, 'pids'), 'utf8').trim().split('\n').at(-1));
  const first = members(pgid);
  if (first.length) {
    racy += 1;
    const t0 = Date.now();
    while (members(pgid).length) await new Promise((r) => setTimeout(r, 5));
    waits.push(Date.now() - t0);
    if (racy <= 3) console.log(`  start ${i + 1}: members right after the helper returned: ${first.join(', ')}; gone after ${Date.now() - t0} ms`);
  }
}
console.log(`RESULT ${racy} of ${n} returns left a live member in the group (not a zombie); time until it was gone: ${waits.length ? `${Math.min(...waits)}..${Math.max(...waits)} ms` : 'n/a'}`);
rmSync(dir, { recursive: true, force: true });
