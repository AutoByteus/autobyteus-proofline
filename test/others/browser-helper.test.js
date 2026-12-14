// The browser helper of the page tests (test/helpers/browser.js), against stand-in browsers that fail the ways a runner's browser can, and
// against the real browser. What it pins (autobyteus-50, delivery DR-002): a browser that does not start must fail the test with its reason,
// within a bound, and must leave no process, no profile and nothing that keeps the test process alive. A `ci` run once hung for 15 minutes
// because a browser that never opened its DevTools port was never killed.
// The tests that need a real browser skip only when there is none (CHROME_BIN, chromium or google-chrome on the PATH); on CI that is a failure.
import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { chmodSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { findBrowser, launchBrowser } from '../helpers/browser.js';

const HELPER = pathToFileURL(new URL('../helpers/browser.js', import.meta.url).pathname).href;
const real = findBrowser();
const skipReal = real ? false : 'no Chromium or Chrome found (set CHROME_BIN)';
// short names: Chromium puts its SingletonSocket in TMPDIR and aborts with "Socket path too long" when TMPDIR plus about 45 characters passes 108
const work = mkdtempSync(join(tmpdir(), 'pbh-'));
// a helper that regresses must fail the test, not leave its stand-in browsers running and hang the run: kill what the stand-ins recorded, then remove the folder
after(() => {
  for (const name of readdirSync(work)) {
    const file = join(work, name, 'pids');
    if (!existsSync(file)) continue;
    for (const pid of readFileSync(file, 'utf8').split('\n').filter(Boolean).map(Number)) for (const target of [-pid, pid]) { try { process.kill(target, 'SIGKILL'); } catch { /* gone */ } }
  }
  rmSync(work, { recursive: true, force: true });
});

// a process counts as alive unless it is gone or a zombie (an exited process its parent has not reaped is not running)
function alive(pid) {
  try { return !/^\d+ \(.*\) [ZX]/.test(readFileSync(`/proc/${pid}/stat`, 'utf8')); } catch {
    if (existsSync('/proc/self/stat')) return false;
    try { process.kill(pid, 0); return true; } catch { return false; }
  }
}
// the live members of a process group: the browser and every process it started (Linux; elsewhere none can be listed)
function groupMembers(pgid) {
  if (!existsSync('/proc/self/stat')) return [];
  const members = [];
  for (const name of readdirSync('/proc').filter((n) => /^\d+$/.test(n))) {
    try { const m = /^\d+ \(.*\) (\S) \d+ (\d+)/.exec(readFileSync(`/proc/${name}/stat`, 'utf8')); if (m && m[1] !== 'Z' && Number(m[2]) === pgid) members.push(Number(name)); } catch { /* gone */ }
  }
  return members;
}
// a stand-in browser: a shell script that records the pid of each start, then behaves as `body` says
function standIn(name, body) {
  const dir = join(work, name);
  mkdirSync(dir);
  const file = join(dir, 'browser.sh');
  writeFileSync(file, `#!/bin/sh\necho $$ >> "${dir}/pids"\n${body}\n`);
  chmodSync(file, 0o755);
  return { file, pids: () => (existsSync(join(dir, 'pids')) ? readFileSync(join(dir, 'pids'), 'utf8').split('\n').filter(Boolean).map(Number) : []), dir };
}
// the profiles the helper makes go to os.tmpdir(): point it at a private folder so a leftover can be seen
async function inPrivateTmp(fn) {
  const dir = mkdtempSync(join(work, 't-'));
  const before = process.env.TMPDIR;
  process.env.TMPDIR = dir;
  try { return await fn(dir); } finally { if (before === undefined) delete process.env.TMPDIR; else process.env.TMPDIR = before; }
}
const profiles = (dir) => readdirSync(dir).filter((n) => n.startsWith('proofline-browser-'));

test('on CI a browser is present, so the page tests and the tests below are not skipped', () => {
  if (process.env.CI) assert.ok(real, `the page tests would be skipped on CI: ${skipReal}`);
});

test('a browser that starts and never opens its DevTools port: the launch fails with the reason, within a bound, and leaves nothing behind', async () => {
  const hang = standIn('hang', 'echo "stand-in browser: started, will never open a DevTools port" >&2\nexec sleep 300');
  await inPrivateTmp(async (tmp) => {
    const t0 = Date.now();
    await assert.rejects(launchBrowser({ browser: hang.file, startTimeoutMs: 1000, attempts: 2 }), (e) => {
      assert.ok(e instanceof Error && !(e instanceof TypeError), `an Error that says what happened, not ${e.name}: ${e.message}`);
      assert.match(e.message, /^Chromium did not start/);
      assert.match(e.message, /attempt 1 of 2: no DevTools answer on port \d+ in 1 s/);
      assert.match(e.message, /attempt 2 of 2: no DevTools answer on port \d+ in 1 s/);
      assert.match(e.message, /the browser was still running/);
      assert.match(e.message, /its stderr: stand-in browser: started, will never open a DevTools port/);
      return true;
    });
    assert.ok(Date.now() - t0 < 15000, `the launch ended in ${Date.now() - t0} ms`);
    assert.equal(hang.pids().length, 2, 'one start and one retry');
    for (const pid of hang.pids()) assert.equal(alive(pid), false, `the stand-in browser ${pid} was killed`);
    assert.deepEqual(profiles(tmp), [], 'the profiles are removed');
  });
});

test('a browser that exits at once with a status and a message: both are in the Error, and the launch does not wait out its time limit', async () => {
  const crash = standIn('crash', 'echo "stand-in browser: cannot open display" >&2\nexit 3');
  await inPrivateTmp(async (tmp) => {
    const t0 = Date.now();
    await assert.rejects(launchBrowser({ browser: crash.file, startTimeoutMs: 20000, attempts: 2 }), (e) => {
      assert.match(e.message, /^Chromium did not start/);
      assert.match(e.message, /the browser stopped before it answered on DevTools port \d+; the browser exited with status 3; its stderr: stand-in browser: cannot open display/);
      return true;
    });
    assert.ok(Date.now() - t0 < 8000, `a browser that exited was reported after ${Date.now() - t0} ms, not after its 20 s limit`);
    assert.equal(crash.pids().length, 2, 'one start and one retry');
    assert.deepEqual(profiles(tmp), []);
  });
});

test('a browser that cannot be started at all is reported as that', async () => {
  await inPrivateTmp(async (tmp) => {
    await assert.rejects(launchBrowser({ browser: join(work, 'no-such-browser'), startTimeoutMs: 5000, attempts: 1 }), /could not be started \(spawn .*ENOENT\)/);
    assert.deepEqual(profiles(tmp), []);
  });
});

test('a browser that opens its DevTools connection and never answers: the launch fails with the reason, within a bound, and leaves nothing behind', async () => {
  const dir = join(work, 'wedged');
  mkdirSync(dir);
  writeFileSync(join(dir, 'devtools.mjs'), `import http from 'node:http';
import crypto from 'node:crypto';
const port = Number(process.argv.find((a) => a.startsWith('--remote-debugging-port=')).split('=')[1]);
const server = http.createServer((req, res) => {
  if (req.url === '/json') { res.setHeader('content-type', 'application/json'); res.end(JSON.stringify([{ type: 'page', webSocketDebuggerUrl: 'ws://127.0.0.1:' + port + '/devtools/page/1' }])); } else { res.statusCode = 404; res.end(); }
});
server.on('upgrade', (req, socket) => { // accepts the websocket and then never answers a call
  const accept = crypto.createHash('sha1').update(req.headers['sec-websocket-key'] + '258EAFA5-E914-47DA-95CA-C5AB0DC85B11').digest('base64');
  socket.write('HTTP/1.1 101 Switching Protocols\\r\\nUpgrade: websocket\\r\\nConnection: Upgrade\\r\\nSec-WebSocket-Accept: ' + accept + '\\r\\n\\r\\n');
});
server.listen(port, '127.0.0.1');
`);
  const wedged = standIn('wedged-browser', `echo "stand-in browser: listening, answers nothing" >&2\nexec "${process.execPath}" "${join(dir, 'devtools.mjs')}" "$@"`);
  await inPrivateTmp(async (tmp) => {
    const t0 = Date.now();
    await assert.rejects(launchBrowser({ browser: wedged.file, startTimeoutMs: 5000, attempts: 1, answerTimeoutMs: 1000 }), (e) => {
      assert.match(e.message, /^Chromium did not start .*: Page\.enable failed: no answer to Page\.enable in 1 s; the browser was still running; its stderr: stand-in browser: listening, answers nothing/);
      return true;
    });
    assert.ok(Date.now() - t0 < 10000, `the launch ended in ${Date.now() - t0} ms`);
    for (const pid of wedged.pids()) assert.equal(alive(pid), false, `the stand-in browser ${pid} was killed`);
    assert.deepEqual(profiles(tmp), []);
  });
});

test('a browser that ignores SIGTERM is ended with SIGKILL, and nothing of it is left', async () => {
  const stubborn = standIn('stubborn', `trap '' TERM\necho "stand-in browser: ignores SIGTERM" >&2\nwhile :; do sleep 1; done`);
  await inPrivateTmp(async (tmp) => {
    const t0 = Date.now();
    await assert.rejects(launchBrowser({ browser: stubborn.file, startTimeoutMs: 500, attempts: 1 }), /ignores SIGTERM/);
    assert.ok(Date.now() - t0 < 12000, `the launch ended in ${Date.now() - t0} ms`);
    for (const pid of stubborn.pids()) { assert.equal(alive(pid), false, `the stand-in browser ${pid} was killed`); assert.deepEqual(groupMembers(pid), []); }
    assert.deepEqual(profiles(tmp), []);
  });
});

test('the run does not hang: a failed launch lets its test process end by itself, and the stand-in browser is gone', () => {
  const hang = standIn('hang-run', 'echo "stand-in browser: started, will never open a DevTools port" >&2\nexec sleep 300');
  const script = join(work, 'failed-launch.mjs');
  writeFileSync(script, `import { launchBrowser } from ${JSON.stringify(HELPER)};
try { await launchBrowser({ browser: ${JSON.stringify(hang.file)}, startTimeoutMs: 1000, attempts: 1 }); console.log('LAUNCHED'); } catch (e) { console.log('FAILED: ' + e.message); }
`);
  // CHROME_BIN too: a helper that ignores the `browser` option still gets the stand-in, so the check also fails on it
  const r = spawnSync(process.execPath, [script], { encoding: 'utf8', timeout: 30000, env: { ...process.env, CHROME_BIN: hang.file } });
  assert.equal(r.error, undefined, `the test process ended by itself (it was still running after 30 s: ${r.error?.code}); it printed: ${r.stdout}`);
  assert.equal(r.status, 0);
  assert.match(r.stdout, /^FAILED: Chromium did not start .*no DevTools answer on port \d+ in 1 s.*stand-in browser: started/s);
  for (const pid of hang.pids()) assert.equal(alive(pid), false, `the stand-in browser ${pid} is gone`);
});

test('the browser starts without D-Bus and with the rest of the environment; the test process\'s own environment is not changed', async () => {
  const before = process.env.DBUS_SESSION_BUS_ADDRESS;
  process.env.PBH_SENTINEL = 'kept';
  const spy = standIn('env-spy', 'printenv DBUS_SESSION_BUS_ADDRESS > "$(dirname "$0")/dbus"\nprintenv PBH_SENTINEL > "$(dirname "$0")/sentinel"\nexit 9');
  try {
    await inPrivateTmp(async (tmp) => {
      await assert.rejects(launchBrowser({ browser: spy.file, startTimeoutMs: 1000, attempts: 1 }), /Chromium did not start/);
      assert.equal(readFileSync(join(spy.dir, 'dbus'), 'utf8'), 'disabled:\n', 'the browser is told there is no D-Bus session');
      assert.equal(readFileSync(join(spy.dir, 'sentinel'), 'utf8'), 'kept\n', 'the rest of the environment reaches it');
      assert.deepEqual(profiles(tmp), []);
    });
    assert.equal(process.env.DBUS_SESSION_BUS_ADDRESS, before, 'the test process keeps its own value');
  } finally { delete process.env.PBH_SENTINEL; }
});

test('a first start that fails is retried and the second start is used', { skip: skipReal }, async () => {
  const flaky = standIn('flaky', `if [ ! -e "$0.second" ]; then touch "$0.second"; echo "stand-in browser: the first start fails" >&2; exit 9; fi\nexec "${real}" "$@"`);
  await inPrivateTmp(async (tmp) => {
    // the first start is spent on purpose: the real browser keeps the start bound of a page test (the default), and a start to retry
    const browser = await launchBrowser({ browser: flaky.file, attempts: 3 });
    try {
      assert.equal(flaky.pids().length, 2, 'the first start failed and the second one started the browser');
      assert.equal(browser.retriedAfter.length, 1, 'the recovered retry is reported on the returned object');
      assert.match(browser.retriedAfter[0], /^attempt 1 of 3: the browser stopped before it answered on DevTools port \d+; the browser exited with status 9; its stderr: stand-in browser: the first start fails/);
      assert.equal(await browser.evalJs('1 + 1'), 2, 'the browser from the second start works');
    } finally { await browser.close(); }
    assert.deepEqual(groupMembers(browser.pid), [], 'nothing of the browser is left after close()');
    assert.deepEqual(profiles(tmp), []);
  });
});

test('a retry that recovers is reported in the run\'s output, with the reason the first start failed', { skip: skipReal }, async () => {
  const flaky = standIn('flaky-report', `if [ ! -e "$0.second" ]; then touch "$0.second"; echo "stand-in browser: the first start fails" >&2; exit 9; fi\nexec "${real}" "$@"`);
  await inPrivateTmp(async (tmp) => {
    const script = join(work, 'recovered-retry.mjs');
    writeFileSync(script, `import { launchBrowser } from ${JSON.stringify(HELPER)};
const b = await launchBrowser({ browser: ${JSON.stringify(flaky.file)}, attempts: 3 });
console.log('STARTED ' + (await b.evalJs('1 + 1')));
await b.close();
`);
    const r = spawnSync(process.execPath, [script], { encoding: 'utf8', timeout: 60000, env: { ...process.env, TMPDIR: tmp } });
    assert.equal(r.error, undefined, `the script ended by itself: ${r.error?.code}`);
    assert.equal(r.status, 0, r.stderr);
    assert.match(r.stdout, /^STARTED 2$/m);
    assert.match(r.stderr, /^browser helper: started on attempt 2 of 3 after: attempt 1 of 3: .*exited with status 9; its stderr: stand-in browser: the first start fails$/m);
    assert.deepEqual(profiles(tmp), []);
  });
});

test('close() ends the browser and everything it started, and removes its profile', { skip: skipReal }, async () => {
  await inPrivateTmp(async (tmp) => {
    const browser = await launchBrowser();
    assert.equal(alive(browser.pid), true);
    assert.equal(await browser.evalJs('document.readyState'), 'complete');
    if (existsSync('/proc/self/stat')) assert.ok(groupMembers(browser.pid).length >= 1, 'the browser runs in its own process group');
    await browser.close();
    assert.equal(alive(browser.pid), false);
    assert.deepEqual(groupMembers(browser.pid), [], 'no process of the browser is left');
    assert.deepEqual(profiles(tmp), []);
  });
});

test('a launch that is never closed cannot outlive its test process: the browser is killed and its profile removed when the process ends', { skip: skipReal }, async () => {
  await inPrivateTmp(async (tmp) => {
    const script = join(work, 'never-closed.mjs');
    writeFileSync(script, `import { launchBrowser } from ${JSON.stringify(HELPER)};
const b = await launchBrowser();
await b.evalJs('1 + 1');
console.log('PID ' + b.pid);
process.exit(0); // the test process ends with the browser still open
`);
    const r = spawnSync(process.execPath, [script], { encoding: 'utf8', timeout: 60000, env: { ...process.env, TMPDIR: tmp } });
    assert.equal(r.error, undefined, `the script ended by itself: ${r.error?.code}`);
    assert.equal(r.status, 0, r.stderr);
    const pid = Number(/PID (\d+)/.exec(r.stdout)?.[1]);
    assert.ok(pid > 0, `the script launched a browser: ${r.stdout}`);
    await new Promise((resolve) => setTimeout(resolve, 300));
    assert.equal(alive(pid), false, 'the browser was killed when its test process ended');
    assert.deepEqual(groupMembers(pid), [], 'no process of the browser is left');
    assert.deepEqual(profiles(tmp), [], 'its profile is removed');
  });
});
