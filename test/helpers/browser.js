// A minimal headless-Chromium driver over the DevTools protocol, with no npm dependency. It starts its own browser (a private profile in
// a temp folder) and stops only that process. `findBrowser()` is null when there is none: the tests that need one then say why they skip.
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

export async function launchBrowser({ width = 1280, height = 900, mobile = false } = {}) {
  const port = await freePort();
  const profile = mkdtempSync(join(tmpdir(), 'proofline-browser-'));
  const chrome = spawn(findBrowser(), ['--headless=new', '--no-sandbox', '--disable-gpu', `--remote-debugging-port=${port}`, `--user-data-dir=${profile}`, 'about:blank'], { stdio: 'ignore' });
  let targets;
  for (let i = 0; i < 60 && !targets; i += 1) { try { targets = await (await fetch(`http://127.0.0.1:${port}/json`)).json(); } catch { await new Promise((r) => setTimeout(r, 250)); } }
  const ws = new WebSocket(targets.find((t) => t.type === 'page').webSocketDebuggerUrl);
  let id = 0;
  const pending = new Map();
  const logs = [];
  ws.onmessage = (m) => {
    const d = JSON.parse(m.data);
    if (d.id && pending.has(d.id)) { pending.get(d.id)(d); pending.delete(d.id); }
    else if (d.method === 'Runtime.exceptionThrown') logs.push(`exception: ${d.params.exceptionDetails.exception?.description ?? d.params.exceptionDetails.text}`);
    else if (d.method === 'Runtime.consoleAPICalled' && ['error', 'warning'].includes(d.params.type)) logs.push(`${d.params.type}: ${d.params.args.map((a) => a.value ?? a.description).join(' ')}`);
  };
  await new Promise((r) => { ws.onopen = r; });
  const call = (method, params = {}) => new Promise((resolve) => { const i = ++id; pending.set(i, (d) => resolve(d.result ?? d.error)); ws.send(JSON.stringify({ id: i, method, params })); });
  await call('Page.enable');
  await call('Runtime.enable');
  const viewport = (w, h, m = false) => call('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: m });
  await viewport(width, height, mobile);
  const evalJs = async (expression) => {
    const r = await call('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
    if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? 'evaluate failed');
    return r.result?.value;
  };
  const waitFor = async (expression, ms = 15000) => {
    const t0 = Date.now();
    while (Date.now() - t0 < ms) { try { if (await evalJs(expression)) return true; } catch { /* the page is not ready yet */ } await new Promise((r) => setTimeout(r, 100)); }
    return false;
  };
  return {
    logs, viewport, evalJs, waitFor,
    navigate: (url) => call('Page.navigate', { url }),
    screenshot: async (file) => writeFileSync(file, Buffer.from((await call('Page.captureScreenshot', { format: 'png' })).data, 'base64')),
    close() { try { ws.close(); } catch { /* closed */ } chrome.kill(); setTimeout(() => rmSync(profile, { recursive: true, force: true }), 500).unref(); },
  };
}
