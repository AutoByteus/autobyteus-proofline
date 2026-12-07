// Screenshots of the changed page, served as a standalone page and with the node's CSP sandbox header (scripted client, test harness entry).
// Run: node shots.mjs <repo> <outdir>
import { createServer } from 'node:http';
import { cpSync, existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { extname, join } from 'node:path';
const [root, out] = process.argv.slice(2);
const { launchBrowser } = await import(join(root, 'test/helpers/browser.js'));
const esbuild = await import(join(root, 'node_modules/esbuild/lib/main.js'));
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml' };
async function serve(isolated) {
  const dir = mkdtempSync(join(tmpdir(), 'pshot-'));
  cpSync(join(root, 'src/frontend'), dir, { recursive: true });
  await esbuild.build({ entryPoints: [join(root, 'test/page/harness-entry.js')], bundle: true, format: 'esm', outfile: join(dir, 'app.js'), logLevel: 'error' });
  const server = createServer((req, res) => {
    const p = new URL(req.url, 'http://x').pathname; const f = join(dir, p === '/' ? 'index.html' : p);
    if (!f.startsWith(dir) || !existsSync(f)) { res.writeHead(404).end(); return; }
    res.writeHead(200, { 'content-type': TYPES[extname(f)] ?? 'text/plain', ...(isolated ? { 'content-security-policy': 'sandbox allow-scripts allow-forms allow-modals', 'access-control-allow-origin': '*' } : {}) }).end(readFileSync(f));
  });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  return { url: `http://127.0.0.1:${server.address().port}/`, close: () => { server.close(); rmSync(dir, { recursive: true, force: true }); } };
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const b = await launchBrowser();
const sites = { standalone: await serve(false), node: await serve(true) };
const idle = "document.getElementById('go').textContent === 'Build dossier' && !document.getElementById('go').disabled";
const report = {};
const state = () => b.evalJs(`(() => { const d = (s) => { const e = document.querySelector(s); if (!e) return null; const cs = getComputedStyle(e); return { color: cs.color, underline: cs.textDecorationLine, after: getComputedStyle(e, '::after').content }; };
  return { origin: self.origin === 'null' ? 'null' : 'own', overflowX: document.documentElement.scrollWidth > innerWidth, claimLink: d('#sections .src a'), claimMark: getComputedStyle(document.querySelector('#sections .src') ?? document.body, '::after').content,
    listLink: d('#source-list li a'), paperLink: d('#ft-list li a'), answerLink: d('#ask-out .claim .src a'), tooltips: [...document.querySelectorAll('#source-list a, #ft-list a')].map((a) => a.getAttribute('title')),
    leftovers: document.querySelectorAll('.copy, .src-url, .src-title, .node-note, [data-copy], .src-row').length, urlTextShown: document.getElementById('app-root').innerText.includes('https://') }; })()`);
try {
  for (const [name, site] of Object.entries(sites)) {
    for (const [label, w, h, mobile] of [['desktop', 1280, 900, false], ['mobile', 390, 844, true]]) {
      await b.viewport(w, h, mobile);
      await b.navigate(`${site.url}?s=ok`);
      await b.waitFor("!!document.getElementById('form')");
      await sleep(400);
      await b.screenshot(`${out}/${name}-${label}-1-hero.png`);
      await b.evalJs("document.getElementById('target').value = 'KRAS'; document.getElementById('disease').value = 'pancreatic cancer'; document.getElementById('form').requestSubmit()");
      await b.waitFor(`${idle} && document.querySelectorAll('#sections .claim').length > 0 && document.getElementById('progress').hidden`);
      await b.evalJs("document.getElementById('sources').open = true; document.querySelector('#sections .claim').scrollIntoView({block:'start'}); window.scrollBy(0, -80)");
      await sleep(400);
      await b.screenshot(`${out}/${name}-${label}-2-claims.png`);
      await b.evalJs("window.scrollTo(0, document.documentElement.scrollHeight)");
      await sleep(300);
      await b.screenshot(`${out}/${name}-${label}-3-sources.png`);
      await b.evalJs("document.getElementById('ask-open').click()");
      await b.waitFor("document.getElementById('ft-status').textContent.startsWith('Read ')");
      await b.evalJs("document.querySelector('.chat-chip').click()");
      await b.waitFor("document.querySelector('#ask-out .answer-card') !== null");
      await b.evalJs("document.getElementById('ft-papers').open = true");
      await sleep(500);
      await b.screenshot(`${out}/${name}-${label}-4-chat-papers.png`);
      report[`${name}-${label}`] = await state();
      await b.evalJs("document.getElementById('ask-close').click(); document.getElementById('nav-view').click()");
      await b.waitFor("!document.getElementById('view-eval').hidden && document.querySelectorAll('.take').length === 3");
      await b.evalJs("document.querySelector('.e-foot.proof').scrollIntoView({block:'center'})");
      await sleep(300);
      await b.screenshot(`${out}/${name}-${label}-5-eval-footer.png`);
      report[`${name}-${label}`].evalOverflowX = await b.evalJs('document.documentElement.scrollWidth > innerWidth');
    }
  }
} finally { await b.close(); for (const s of Object.values(sites)) s.close(); }
console.log(JSON.stringify(report));
console.log('browser console problems:', JSON.stringify(b.logs));
