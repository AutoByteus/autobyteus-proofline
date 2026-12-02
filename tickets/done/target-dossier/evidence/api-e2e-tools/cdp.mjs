// Minimal Chrome DevTools Protocol driver (Node 22 WebSocket). Fresh profile per session = incognito-equivalent (no cache, cookies or storage).
import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

let portCounter = 9400 + Math.floor(Math.random() * 300);

export async function openBrowser({ width = 1280, height = 720, mobile = false } = {}) {
  const port = portCounter++;
  const profile = mkdtempSync(join(tmpdir(), 'api-e2e-profile-'));
  const proc = spawn('chromium', ['--headless=new', '--no-sandbox', '--disable-gpu', '--hide-scrollbars', `--remote-debugging-port=${port}`, `--user-data-dir=${profile}`, `--window-size=${width},${height}`, 'about:blank'], { stdio: 'ignore' });
  let targets;
  for (let i = 0; i < 60; i += 1) {
    try { targets = await (await fetch(`http://127.0.0.1:${port}/json`)).json(); if (targets.some((t) => t.type === 'page')) break; } catch { /* starting */ }
    await new Promise((r) => setTimeout(r, 250));
  }
  const page = targets.find((t) => t.type === 'page');
  const ws = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise((r, j) => { ws.onopen = r; ws.onerror = j; });
  let id = 0; const pending = new Map(); const requests = []; const consoleMsgs = []; const exceptions = [];
  ws.onmessage = (m) => {
    const d = JSON.parse(m.data);
    if (d.id && pending.has(d.id)) { const { res, rej } = pending.get(d.id); pending.delete(d.id); d.error ? rej(new Error(JSON.stringify(d.error))) : res(d.result); return; }
    if (d.method === 'Network.requestWillBeSent') requests.push({ url: d.params.request.url, method: d.params.request.method });
    if (d.method === 'Runtime.consoleAPICalled' && ['error', 'warning'].includes(d.params.type)) consoleMsgs.push(`${d.params.type}: ${d.params.args.map((a) => a.value ?? a.description).join(' ')}`.slice(0, 300));
    if (d.method === 'Log.entryAdded' && ['error', 'warning'].includes(d.params.entry.level)) consoleMsgs.push(`log ${d.params.entry.level}: ${d.params.entry.text} ${d.params.entry.url ?? ''}`.slice(0, 300));
    if (d.method === 'Runtime.exceptionThrown') exceptions.push(JSON.stringify(d.params.exceptionDetails.exception?.description ?? d.params.exceptionDetails.text).slice(0, 300));
  };
  const send = (method, params = {}) => new Promise((res, rej) => { const i = ++id; pending.set(i, { res, rej }); ws.send(JSON.stringify({ id: i, method, params })); });
  await send('Page.enable'); await send('Runtime.enable'); await send('Network.enable'); await send('Log.enable');
  await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile });
  const api = {
    requests, consoleMsgs, exceptions, send,
    async goto(url) { const loaded = new Promise((r) => { const h = (m) => { if (JSON.parse(m.data).method === 'Page.loadEventFired') { ws.removeEventListener('message', h); r(); } }; ws.addEventListener('message', h); setTimeout(r, 20000); }); await send('Page.navigate', { url }); await loaded; await new Promise((r) => setTimeout(r, 400)); },
    async eval(expr) { const r = await send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? 'eval failed'); return r.result.value; },
    async shot(file, fullPage = false) { const r = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: fullPage }); writeFileSync(file, Buffer.from(r.data, 'base64')); },
    async waitFor(expr, ms = 60000, step = 250) { const t = Date.now(); while (Date.now() - t < ms) { try { if (await api.eval(expr)) return true; } catch { /* retry */ } await new Promise((r) => setTimeout(r, step)); } return false; },
    async close() { try { ws.close(); } catch { /* */ } proc.kill(); await new Promise((r) => setTimeout(r, 300)); rmSync(profile, { recursive: true, force: true }); },
  };
  return api;
}
