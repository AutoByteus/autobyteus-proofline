// A minimal headless-Chromium driver over the DevTools protocol, with no npm dependency. It starts its own browser (a private profile in
// a temp folder) and stops only that browser. `findBrowser()` is null when there is none: the tests that need one then say why they skip.
//
// Every path that starts a browser also ends it:
//  - a launch that fails (the browser exits, or does not answer on its DevTools port in time) kills the browser's whole process group, removes
//    the profile and throws an Error that says what happened: the browser, each attempt's reason, its exit status and the last of its stderr;
//  - a launch gets one retry, and a time limit longer than a slow runner needs (45 s a start: DEL-13 saw a real start take more than 30 s); a retry that
//    recovers says why the first start failed (one stderr line, and `retriedAfter` on the returned object); every wait after it is bounded too;
//  - the browser starts without D-Bus (DBUS_SESSION_BUS_ADDRESS=disabled:), which a headless run does not use and a slow runner waits on;
//  - a launch that is never closed cannot outlive its test process (an exit hook kills the browser and removes the profile);
//  - `close()` returns a promise that ends when the browser is gone.
import { spawn, spawnSync } from 'node:child_process';
import { createServer } from 'node:net';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

export function findBrowser() {
  const candidates = [process.env.CHROME_BIN, 'chromium', 'chromium-browser', 'google-chrome', 'google-chrome-stable'].filter(Boolean);
  for (const name of candidates) {
    const found = spawnSync('which', [name], { encoding: 'utf8' });
    if (found.status === 0) return found.stdout.trim();
  }
  return null;
}

const freePort = () => new Promise((resolve) => { const s = createServer(); s.listen(0, '127.0.0.1', () => { const { port } = s.address(); s.close(() => resolve(port)); }); });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
// the promise's value, or `fallback` after `ms`; the timer does not outlive the race
const within = (promise, ms, fallback) => { let timer; return Promise.race([promise, new Promise((r) => { timer = setTimeout(() => r(fallback), ms); })]).finally(() => clearTimeout(timer)); };

// every browser this process started and has not yet seen gone; the exit hook kills what is left, so a missed close() leaves nothing behind
const running = new Set();
process.on('exit', () => { for (const b of running) { killGroup(b, 'SIGKILL'); rmSync(b.profile, { recursive: true, force: true }); } });

function killGroup(b, signal) {
  try { process.kill(-b.chrome.pid, signal); } catch { try { b.chrome.kill(signal); } catch { /* already gone */ } }
}

// ends the browser and every process it started (renderer, GPU, crash handler): SIGTERM, then SIGKILL, and waits until the main process is gone
async function stopBrowser(b) {
  if (!b.exited) {
    killGroup(b, 'SIGTERM');
    if (!(await within(b.gone, 3000, false))) { killGroup(b, 'SIGKILL'); await within(b.gone, 3000, false); }
  }
  killGroup(b, 'SIGKILL'); // whatever the main process left behind
  running.delete(b);
  rmSync(b.profile, { recursive: true, force: true });
}

function startBrowser(browser, port) {
  const profile = mkdtempSync(join(tmpdir(), 'proofline-browser-'));
  const args = ['--headless=new', '--no-sandbox', '--disable-gpu', `--remote-debugging-port=${port}`, `--user-data-dir=${profile}`, 'about:blank'];
  const chrome = spawn(browser, args, { stdio: ['ignore', 'ignore', 'pipe'], detached: true, env: { ...process.env, DBUS_SESSION_BUS_ADDRESS: 'disabled:' } });
  const b = { chrome, profile, port, stderr: '', exited: null };
  b.gone = new Promise((resolve) => { chrome.once('exit', (code, signal) => { b.exited = signal ? `was ended by ${signal}` : `exited with status ${code}`; resolve(true); }); });
  chrome.once('error', (e) => { b.exited = `could not be started (${e.message})`; });
  chrome.stderr.setEncoding('utf8');
  chrome.stderr.on('data', (d) => { b.stderr += d; if (b.stderr.length > 4000) b.stderr = `${b.stderr.slice(0, 2000)}\n…\n${b.stderr.slice(-2000)}`; }); // the first lines and the last ones are kept
  running.add(b);
  return b;
}

// the browser's stderr in one line: its first lines (the cause comes first) and its last (what it was doing when it stopped)
const tail = (text) => { const t = text.trim().split('\n').join(' | '); return t.length <= 900 ? t : `${t.slice(0, 450)} … ${t.slice(-450)}`; };
const explain = (b, why) => `${why}; ${b.exited ? `the browser ${b.exited}` : 'the browser was still running'}; its stderr: ${tail(b.stderr) || '(nothing)'}`;

// the browser's DevTools websocket for its page, or an Error saying why not within `ms`
async function connect(b, ms) {
  const deadline = Date.now() + ms;
  let page;
  while (!page) {
    if (b.exited) throw new Error(explain(b, `the browser stopped before it answered on DevTools port ${b.port}`));
    if (Date.now() > deadline) throw new Error(explain(b, `no DevTools answer on port ${b.port} in ${Math.round(ms / 1000)} s`));
    try { page = (await (await fetch(`http://127.0.0.1:${b.port}/json`, { signal: AbortSignal.timeout(1000) })).json()).find((t) => t.type === 'page'); } catch { /* not listening yet */ }
    if (!page) await sleep(250);
  }
  const ws = new WebSocket(page.webSocketDebuggerUrl);
  try {
    await new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error(explain(b, `the DevTools websocket on port ${b.port} did not open in time`))), Math.max(1000, deadline - Date.now()));
      ws.onopen = () => { clearTimeout(timer); resolve(); };
      ws.onerror = () => { clearTimeout(timer); reject(new Error(explain(b, `the DevTools websocket on port ${b.port} failed to open`))); };
    });
  } catch (e) { try { ws.close(); } catch { /* closed */ } throw e; }
  return ws;
}

export async function launchBrowser({ width = 1280, height = 900, mobile = false, browser = findBrowser(), startTimeoutMs = 45000, attempts = 2, answerTimeoutMs = 30000 } = {}) {
  if (!browser) throw new Error('no Chromium or Chrome found (set CHROME_BIN)');
  const reasons = [];
  let b; let ws; let started = 0;
  for (let attempt = 1; attempt <= attempts && !ws; attempt += 1) {
    b = startBrowser(browser, await freePort());
    try { ws = await connect(b, startTimeoutMs); started = attempt; } catch (e) { reasons.push(`attempt ${attempt} of ${attempts}: ${e.message}`); await stopBrowser(b); }
  }
  if (!ws) throw new Error(`Chromium did not start (${browser}):\n  ${reasons.join('\n  ')}`);
  // a retry that recovers must not hide why the first start failed: one line in the run's output (node --test shows it as a `# ` line), and the reasons on the returned object
  if (reasons.length) process.stderr.write(`browser helper: started on attempt ${started} of ${attempts} after: ${reasons.join(' / ')}\n`);

  let id = 0;
  const pending = new Map();
  const logs = [];
  ws.onmessage = (m) => {
    const d = JSON.parse(m.data);
    if (d.id && pending.has(d.id)) { pending.get(d.id)(d); pending.delete(d.id); }
    else if (d.method === 'Runtime.exceptionThrown') logs.push(`exception: ${d.params.exceptionDetails.exception?.description ?? d.params.exceptionDetails.text}`);
    else if (d.method === 'Runtime.consoleAPICalled' && ['error', 'warning'].includes(d.params.type)) logs.push(`${d.params.type}: ${d.params.args.map((a) => a.value ?? a.description).join(' ')}`);
  };
  ws.onclose = () => { for (const answer of pending.values()) answer({ error: { message: 'the browser closed the DevTools connection' } }); pending.clear(); };
  // a call the browser never answers ends with an error result instead of waiting forever
  const call = (method, params = {}, ms = 60000) => new Promise((resolve) => {
    const i = ++id;
    const timer = setTimeout(() => { pending.delete(i); resolve({ message: `no answer to ${method} in ${Math.round(ms / 1000)} s` }); }, ms);
    pending.set(i, (d) => { clearTimeout(timer); resolve(d.result ?? d.error); });
    try { ws.send(JSON.stringify({ id: i, method, params })); } catch (e) { clearTimeout(timer); pending.delete(i); resolve({ message: e.message }); }
  });
  const close = async () => { try { ws.close(); } catch { /* closed */ } await stopBrowser(b); };
  for (const [method, params] of [['Page.enable', {}], ['Runtime.enable', {}], ['Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile }]]) {
    const r = await call(method, params, answerTimeoutMs);
    if (r?.message) { const why = explain(b, `${method} failed: ${r.message}`); await close(); throw new Error(`Chromium did not start (${browser}): ${why}`); }
  }
  const viewport = (w, h, m = false) => call('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: m });
  const evalJs = async (expression) => {
    const r = await call('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
    if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? 'evaluate failed');
    return r.result?.value;
  };
  const waitFor = async (expression, ms = 15000) => {
    const t0 = Date.now();
    while (Date.now() - t0 < ms) { try { if (await evalJs(expression)) return true; } catch { /* the page is not ready yet */ } await sleep(100); }
    return false;
  };
  return {
    logs, viewport, evalJs, waitFor, close, pid: b.chrome.pid, port: b.port, retriedAfter: reasons,
    navigate: (url) => call('Page.navigate', { url }),
    screenshot: async (file) => {
      const r = await call('Page.captureScreenshot', { format: 'png' });
      if (!r.data) throw new Error(`no screenshot: ${r.message ?? 'the browser returned none'}`);
      writeFileSync(file, Buffer.from(r.data, 'base64'));
    },
  };
}
