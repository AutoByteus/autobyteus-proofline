// The page, rendered: the real page modules in a headless browser with a scripted application client. Needs a Chromium or Chrome on the
// machine (CHROME_BIN, or chromium / google-chrome on the PATH) and esbuild (installed with the devkit); otherwise it skips and says why.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { cpSync, existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { extname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { findBrowser, launchBrowser } from './helpers/browser.js';

const root = fileURLToPath(new URL('../', import.meta.url));
let esbuild = null;
try { esbuild = await import('esbuild'); } catch { /* skipped below */ }
const skip = !findBrowser() ? 'no Chromium or Chrome found (set CHROME_BIN)' : !esbuild ? 'esbuild is not installed (npm ci --include=dev)' : false;

const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml' };
async function serveHarness() {
  const dir = mkdtempSync(join(tmpdir(), 'proofline-page-'));
  cpSync(join(root, 'src/frontend'), dir, { recursive: true });
  await esbuild.build({ entryPoints: [join(root, 'test/page/harness-entry.js')], bundle: true, format: 'esm', outfile: join(dir, 'app.js'), logLevel: 'error' });
  const server = createServer((req, res) => {
    const path = new URL(req.url, 'http://x').pathname;
    const file = join(dir, path === '/' ? 'index.html' : path);
    if (!file.startsWith(dir) || !existsSync(file)) { res.writeHead(404).end(); return; }
    res.writeHead(200, { 'content-type': TYPES[extname(file)] ?? 'text/plain' }).end(readFileSync(file));
  });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  return { url: `http://127.0.0.1:${server.address().port}/`, close: () => { server.close(); rmSync(dir, { recursive: true, force: true }); } };
}

test('the rendered page', { skip, timeout: 120_000 }, async (t) => {
  const site = await serveHarness();
  t.after(() => site.close()); // registered before the launch: a browser that does not start must not leave the server listening
  const browser = await launchBrowser();
  t.after(() => browser.close());
  const open = async (scenario) => {
    await browser.navigate(`${site.url}?s=${scenario}`);
    assert.ok(await browser.waitFor("!!document.getElementById('form')"), 'the page mounted its markup');
  };
  const live = async (scenario) => {
    await open(scenario);
    await browser.evalJs("document.getElementById('target').value = 'KRAS'; document.getElementById('disease').value = 'pancreatic cancer'; document.getElementById('form').requestSubmit()");
  };
  const idle = "document.getElementById('go').textContent === 'Build dossier' && !document.getElementById('go').disabled";

  await t.test('a live run: progress, steps, the dossier with its verification, sources as text with a copy button, the metrics', async () => {
    await live('ok');
    assert.ok(await browser.waitFor(`${idle} && document.querySelectorAll('#sections .claim').length > 0 && document.getElementById('progress').hidden`));
    const view = await browser.evalJs(`({ score: document.getElementById('r-score').textContent, claims: document.querySelectorAll('#sections .claim').length, unverified: document.querySelectorAll('#sections .claim.unverified').length, steps: document.querySelectorAll('#steps li').length, failedSteps: document.querySelectorAll('#steps .ico.fail').length, sources: document.querySelectorAll('#source-list li').length, claimUrls: document.querySelectorAll('#sections .src-url code').length, copy: document.querySelectorAll('#sections .copy').length, metrics: document.getElementById('metrics').textContent, errorHidden: document.getElementById('error').hidden, toc: !document.getElementById('toc').hidden, askBar: !document.getElementById('ask-bar').hidden, title: document.getElementById('r-title').textContent, setup: document.getElementById('setup-note').hidden })`);
    assert.equal(view.score, '! 2 of 4 claims verified');
    assert.deepEqual([view.claims, view.unverified, view.steps, view.failedSteps, view.sources], [4, 2, 2, 1, 2]);
    assert.equal(view.claimUrls, 4);
    assert.equal(view.copy, 4);
    assert.match(view.metrics, /nemotron-3-super-120b-a12b.*21\.0 s.*\$0\.0081.*2 tool calls.*2 sources/);
    assert.deepEqual([view.errorHidden, view.toc, view.askBar, view.title, view.setup], [true, true, true, 'KRAS · pancreatic cancer', true]);
    const sent = await browser.evalJs("window.__calls.find((c) => c[0] === 'ws.send')");
    assert.deepEqual(sent, ['ws.send', '/dossier', JSON.stringify({ type: 'run', target: 'KRAS', disease: 'pancreatic cancer' })], 'one run frame on /dossier');
  });

  await t.test('the chat: full text read first ("Read N of M papers"), the answer with its verification, the call with paper ids', async () => {
    await live('ok');
    assert.ok(await browser.waitFor(`${idle} && !document.getElementById('ask-bar').hidden`));
    await browser.evalJs("document.getElementById('ask-open').click()");
    assert.ok(await browser.waitFor("document.getElementById('ft-status').textContent.startsWith('Read ')"));
    assert.equal(await browser.evalJs("document.getElementById('ft-status').textContent"), 'Read 1 of 3 full papers (30 passages) · licence shown per paper');
    await browser.evalJs("document.querySelector('.chat-chip').click()");
    assert.ok(await browser.waitFor("document.querySelector('#ask-out .answer-card') !== null"));
    const chat = await browser.evalJs("({ meta: document.querySelector('.ask-meta').textContent, papers: document.querySelectorAll('#ft-list li').length, ftUrl: document.querySelectorAll('#ft-list .src-url').length, body: JSON.parse(window.__calls.find((c) => c[1] === 'ask')[2]) })");
    assert.match(chat.meta, /^1 of 1 claims verified/);
    assert.deepEqual([chat.papers, chat.ftUrl], [1, 1]);
    assert.deepEqual(chat.body.paperIds, ['PMC1']);
    assert.equal(chat.body.question, 'What are the main risks?');
    assert.equal('fulltext' in chat.body, false, 'the old field name is gone');
  });

  await t.test('a lost full-text cache: the answer says it came from abstracts, and the papers are read again', async () => {
    await live('evicted');
    assert.ok(await browser.waitFor(`${idle} && !document.getElementById('ask-bar').hidden`));
    await browser.evalJs("document.getElementById('ask-open').click()");
    assert.ok(await browser.waitFor("document.getElementById('ft-status').textContent.startsWith('Read ')"));
    await browser.evalJs("document.querySelector('.chat-chip').click()");
    assert.ok(await browser.waitFor("[...document.querySelectorAll('#ask-out .ask-meta')].some((m) => m.textContent === 'Answered from abstracts; full text is being reloaded.')"));
    assert.ok(await browser.waitFor("window.__calls.filter((c) => c[1] === 'readFullText').length === 2"), 'readFullText was called again');
  });

  await t.test('a question that hits its deadline shows the backend\'s message in the chat', async () => {
    await live('asktimeout');
    assert.ok(await browser.waitFor(`${idle} && !document.getElementById('ask-bar').hidden`));
    await browser.evalJs("document.getElementById('ask-open').click()");
    await browser.evalJs("document.querySelector('.chat-chip').click()");
    assert.ok(await browser.waitFor("document.querySelector('#ask-out .chat-note') !== null"));
    assert.match(await browser.evalJs("document.querySelector('#ask-out .chat-note').textContent"), /The question took too long\. Please try again\./);
  });

  await t.test('error events and a dropped connection: the message is shown, nothing half-built stays, the button comes back', async () => {
    for (const [scenario, message] of [['key', /Enter your Nebius Token Factory API key in Proofline's settings/], ['timeout', /The run took too long and was stopped/], ['drop', /The connection was interrupted\. Please try again\./]]) {
      await live(scenario);
      assert.ok(await browser.waitFor(`${idle} && !document.getElementById('error').hidden`), scenario);
      assert.match(await browser.evalJs("document.getElementById('error').textContent"), message, scenario);
      assert.equal(await browser.evalJs("document.getElementById('result').hidden"), true, scenario);
    }
  });

  await t.test('no key saved: the setup hint shows (status query), the saved examples and the evaluation view work without a backend', async () => {
    await open('key');
    assert.ok(await browser.waitFor("!document.getElementById('setup-note').hidden"));
    assert.ok(await browser.waitFor("document.querySelectorAll('#examples .chip').length === 4"));
    await browser.evalJs("document.querySelector('#examples .chip').click()");
    assert.ok(await browser.waitFor("document.querySelectorAll('#sections .claim').length > 0"));
    assert.match(await browser.evalJs("document.getElementById('r-score').textContent"), /claims verified$/);
    await browser.evalJs("document.getElementById('nav-view').click()");
    assert.ok(await browser.waitFor("document.querySelectorAll('#table tbody tr').length > 0 && document.querySelectorAll('.take').length === 3"));
    const evalView = await browser.evalJs("({ appHidden: document.getElementById('view-app').hidden, dossierRows: document.querySelectorAll('#dossier-table tbody tr').length, writerRows: document.querySelectorAll('#writers-table tbody tr').length, nav: document.getElementById('nav-view').textContent, foot: document.getElementById('foot-eval').textContent.includes('A research aid, not medical advice.') })");
    assert.deepEqual(evalView, { appHidden: true, dossierRows: 12, writerRows: 3, nav: '← Back to the app', foot: true });
    await browser.evalJs("document.getElementById('nav-view').click()");
    assert.equal(await browser.evalJs("document.getElementById('view-app').hidden"), false);
  });

  await t.test('CR-001: the default model keeps the shipped wording; another configured model is named in the trust strip, the footer and the run\'s first line', async () => {
    const lines = "[...document.querySelectorAll('[data-model-line]')].map((l) => l.textContent)";
    await open('ok');
    assert.ok(await browser.waitFor("window.__calls.some((c) => c[0] === 'query' && c[1] === 'status')"));
    await new Promise((r) => setTimeout(r, 200)); // the status answer has been applied
    assert.deepEqual(await browser.evalJs(lines), ['NVIDIA Nemotron on Nebius Token Factory', 'Nemotron 3 Super on Nebius Token Factory'], 'default model: the markup as shipped');

    await live('othermodel');
    assert.ok(await browser.waitFor("document.getElementById('progress-now').textContent.endsWith('is planning the research…')"));
    assert.equal(await browser.evalJs("document.getElementById('progress-now').textContent"), 'Llama-3.3-70B-Instruct is planning the research…');
    assert.deepEqual(await browser.evalJs(lines), ['Llama-3.3-70B-Instruct on Nebius Token Factory', 'Llama-3.3-70B-Instruct on Nebius Token Factory']);
    assert.equal(await browser.evalJs("document.getElementById('view-app').textContent.includes('Nemotron') || document.getElementById('foot-app').textContent.includes('Nemotron')"), false, 'the app view and its footer name only the configured model (the evaluation view describes its benchmark and is left as it is)');
  });

  await t.test('FU-004: at 390 × 844 the notice shows together with the form, without scrolling', async () => {
    await open('ok');
    await browser.viewport(390, 844, true);
    await new Promise((r) => setTimeout(r, 300));
    const box = await browser.evalJs("(() => { const n = document.querySelector('.notice').getBoundingClientRect(); const f = document.getElementById('form').getBoundingClientRect(); return { noticeTop: n.top, noticeBottom: n.bottom, formBottom: f.bottom, height: innerHeight, text: document.querySelector('.notice').textContent }; })()");
    assert.ok(box.noticeBottom <= box.height, `the notice ends at ${box.noticeBottom}, inside the ${box.height} px screen`);
    assert.ok(box.noticeTop >= box.formBottom - 1, 'the notice is below the form');
    assert.equal(box.text, 'A research aid, not medical advice. Public data only, so never enter patient data. AI can be wrong: check the quotes.');
    await browser.viewport(1280, 900);
  });

  assert.deepEqual(browser.logs, [], 'no script error or console warning in any scenario');
});
