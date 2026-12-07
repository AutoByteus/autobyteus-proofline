// A stand-in for the AutoByteus host, to see which clicks in an app's BUILT page reach the host. The built ui/ folder is served under a
// node-like page path with a `sandbox` CSP header inside an iframe; the host page answers the SDK's ready event with the bootstrap and
// records every open-link envelope. A driver script added to index.html performs the clicks. Not the real host: no box, no browser.
// Run: node fake-host.mjs <helperRepo> <uiDir> <steps.json>
import { createServer } from 'node:http';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { extname, join, resolve } from 'node:path';
const [repo, uiArg, stepsFile] = process.argv.slice(2);
const ui = resolve(uiArg);
const { launchBrowser } = await import(join(repo, 'test/helpers/browser.js'));
const steps = JSON.parse(readFileSync(stepsFile, 'utf8'));
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml' };
const PAGE = '/application-pages/app-1/token-1/';
const DRIVER = `<script>addEventListener('message', async (e) => { const m = e.data; if (!m || !m.probe) return;
  const wait = async (sel) => { for (let i = 0; i < 100; i += 1) { const el = document.querySelector(sel); if (el) return el; await new Promise((r) => setTimeout(r, 100)); } return null; };
  const el = await wait(m.selector); let info = { found: !!el };
  if (el && m.probe === 'click') { info.href = el.getAttribute('href'); el.click(); }
  if (el && m.probe === 'middle') { info.href = el.getAttribute('href'); el.dispatchEvent(new MouseEvent('auxclick', { button: 1, bubbles: true, cancelable: true, composed: true })); }
  if (m.probe === 'add') { const a = Object.assign(document.createElement('a'), { id: m.id, href: m.href, target: '_blank', textContent: 'probe' }); document.body.append(a); info = { found: true }; }
  await new Promise((r) => setTimeout(r, 150)); parent.postMessage({ probeDone: m.n, info: { ...info, origin: self.origin, stillHere: location.pathname } }, '*'); });</script>`;
const HOST = (origin) => `<!doctype html><meta charset="utf-8"><body><script>
  window.got = []; window.done = {};
  const hints = new URLSearchParams({ autobyteusContractVersion: '4', autobyteusApplicationId: 'app-1', autobyteusIframeLaunchId: 'launch-1', autobyteusHostOrigin: '${origin}' });
  const frame = Object.assign(document.createElement('iframe'), { src: '${PAGE}index.html?' + hints, id: 'app', style: 'width:1200px;height:800px' });
  frame.setAttribute('sandbox', 'allow-scripts allow-forms allow-modals');
  addEventListener('message', (e) => {
    if (e.source !== frame.contentWindow) return;
    if (e.data && e.data.probeDone !== undefined) { window.done[e.data.probeDone] = e.data.info; return; }
    window.got.push({ origin: e.origin, data: e.data });
    if (e.data && e.data.eventName === 'autobyteus.application.ui.ready') frame.contentWindow.postMessage({ channel: 'autobyteus.application.host', contractVersion: '4', eventName: 'autobyteus.application.host.bootstrap', payload: {
      host: { origin: '${origin}' }, application: { applicationId: 'app-1', localApplicationId: 'probe', packageId: 'probe-package', name: 'Probe' }, iframeLaunchId: 'launch-1', requestContext: { applicationId: 'app-1' },
      transport: { backendBaseUrl: '${origin}/backend', backendNotificationsUrl: null, backendWebSocketBaseUrl: '${origin.replace('http', 'ws')}/backend-ws', agentCommunicationWebSocketBaseUrl: null } } }, '*');
  });
  document.body.append(frame);
</script>`;
const server = createServer((req, res) => {
  const path = new URL(req.url, 'http://x').pathname;
  const cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' };
  if (req.method === 'OPTIONS') { res.writeHead(204, cors).end(); return; }
  if (path === '/host.html') { res.writeHead(200, { 'content-type': 'text/html' }).end(HOST(`http://127.0.0.1:${server.address().port}`)); return; }
  const file = path.startsWith(PAGE) ? join(ui, path.slice(PAGE.length) || 'index.html') : null;
  if (!file || !file.startsWith(ui) || !existsSync(file) || !statSync(file).isFile()) { res.writeHead(404, cors).end(); return; }
  let body = readFileSync(file);
  if (file === join(ui, 'index.html')) body = body.toString().replace('<head>', `<head>${DRIVER}`);
  res.writeHead(200, { 'content-type': TYPES[extname(file)] ?? 'application/octet-stream', 'content-security-policy': 'sandbox allow-scripts allow-forms allow-modals', ...cors }).end(body);
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const b = await launchBrowser();
try {
  await b.navigate(`http://127.0.0.1:${server.address().port}/host.html`);
  const ready = await b.waitFor("window.got.some((m) => m.data && m.data.eventName === 'autobyteus.application.ui.ready')");
  console.log('ready event received:', ready);
  await new Promise((r) => setTimeout(r, 1500));
  let n = 0;
  for (const step of steps) {
    n += 1;
    const before = await b.evalJs('window.got.length');
    await b.evalJs(`document.getElementById('app').contentWindow.postMessage(${JSON.stringify({ n, probe: step.do, selector: step.selector ?? 'body', id: step.id, href: step.href })}, '*')`);
    const ok = await b.waitFor(`window.done[${n}] !== undefined`, 15000);
    await new Promise((r) => setTimeout(r, 200));
    const info = ok ? await b.evalJs(`window.done[${n}]`) : null;
    const sent = await b.evalJs(`window.got.slice(${before}).map((m) => ({ from: m.origin, event: m.data.eventName, payload: m.data.payload }))`);
    console.log(`${n}. ${step.do} ${step.what}:`, JSON.stringify({ info, toHost: sent }));
  }
  console.log('browser console problems:', JSON.stringify(b.logs.map((l) => l.slice(0, 200))));
} finally { await b.close(); server.close(); }
