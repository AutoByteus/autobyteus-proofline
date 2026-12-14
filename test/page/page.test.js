// The page, rendered: the real page modules in a headless browser with a scripted application client. Needs a Chromium or Chrome on the
// machine (CHROME_BIN, or chromium / google-chrome on the PATH) and esbuild (installed with the devkit); otherwise it skips and says why.
// The page is served twice: as a standalone page (its own origin), and the way a node serves it, with the CSP `sandbox` header that gives it
// an opaque origin and no popups.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { cpSync, existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { extname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { findBrowser, launchBrowser } from '../helpers/browser.js';

const root = fileURLToPath(new URL('../../', import.meta.url));
let esbuild = null;
try { esbuild = await import('esbuild'); } catch { /* skipped below */ }
const skip = !findBrowser() ? 'no Chromium or Chrome found (set CHROME_BIN)' : !esbuild ? 'esbuild is not installed (npm ci --include=dev)' : false;

const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml' };
const NODE_CSP = 'sandbox allow-scripts allow-forms allow-modals'; // the header the node sends with the page (the application page's isolation)
async function serveHarness({ isolated = false } = {}) {
  const dir = mkdtempSync(join(tmpdir(), 'proofline-page-'));
  cpSync(join(root, 'src/frontend'), dir, { recursive: true });
  await esbuild.build({ entryPoints: [join(root, 'test/page/harness-entry.js')], bundle: true, format: 'esm', outfile: join(dir, 'app.js'), logLevel: 'error' });
  const server = createServer((req, res) => {
    const path = new URL(req.url, 'http://x').pathname;
    const file = join(dir, path === '/' ? 'index.html' : path);
    if (!file.startsWith(dir) || !existsSync(file)) { res.writeHead(404).end(); return; }
    // an opaque origin fetches its own files across origins: the node allows it, so this server does too
    const headers = isolated ? { 'content-security-policy': NODE_CSP, 'access-control-allow-origin': '*' } : {};
    res.writeHead(200, { 'content-type': TYPES[extname(file)] ?? 'text/plain', ...headers }).end(readFileSync(file));
  });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  return { url: `http://127.0.0.1:${server.address().port}/`, close: () => { server.close(); rmSync(dir, { recursive: true, force: true }); } };
}

test('the rendered page', { skip, timeout: 120_000 }, async (t) => {
  const site = await serveHarness();
  t.after(() => site.close()); // registered before the launch: a browser that does not start must not leave the server listening
  const node = await serveHarness({ isolated: true });
  t.after(() => node.close());
  const browser = await launchBrowser();
  t.after(() => browser.close());
  const open = async (scenario, from = site) => {
    await browser.navigate(`${from.url}?s=${scenario}`);
    assert.ok(await browser.waitFor("!!document.getElementById('form')"), 'the page mounted its markup');
  };
  const submit = () => browser.evalJs("document.getElementById('target').value = 'KRAS'; document.getElementById('disease').value = 'pancreatic cancer'; document.getElementById('form').requestSubmit()");
  const live = async (scenario, from = site) => {
    await open(scenario, from);
    await submit();
  };
  const idle = "document.getElementById('go').textContent === 'Build dossier' && !document.getElementById('go').disabled";

  await t.test('a live run: progress, steps, the dossier with its verification, each claim with the link to its source, the metrics', async () => {
    await live('ok');
    assert.ok(await browser.waitFor(`${idle} && document.querySelectorAll('#sections .claim').length > 0 && document.getElementById('progress').hidden`));
    const view = await browser.evalJs(`({ score: document.getElementById('r-score').textContent, claims: document.querySelectorAll('#sections .claim').length, unverified: document.querySelectorAll('#sections .claim.unverified').length, steps: document.querySelectorAll('#steps li').length, failedSteps: document.querySelectorAll('#steps .ico.fail').length, sources: document.querySelectorAll('#source-list li').length, claimLinks: document.querySelectorAll('#sections .src a[target=_blank]').length, metrics: document.getElementById('metrics').textContent, errorHidden: document.getElementById('error').hidden, toc: !document.getElementById('toc').hidden, askBar: !document.getElementById('ask-bar').hidden, title: document.getElementById('r-title').textContent, setup: document.getElementById('setup-note').hidden })`);
    assert.equal(view.score, '! 2 of 4 claims verified');
    assert.deepEqual([view.claims, view.unverified, view.steps, view.failedSteps, view.sources], [4, 2, 2, 1, 2]);
    assert.equal(view.claimLinks, 4);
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
    const chat = await browser.evalJs("({ meta: document.querySelector('.ask-meta').textContent, papers: document.querySelectorAll('#ft-list li').length, ftLinks: document.querySelectorAll('#ft-list li a[target=_blank]').length, body: JSON.parse(window.__calls.find((c) => c[1] === 'ask')[2]) })");
    assert.match(chat.meta, /^1 of 1 claims verified/);
    assert.deepEqual([chat.papers, chat.ftLinks], [1, 1]);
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

  // ---- source links: the same on a page with its own origin and on the page as a node serves it ----
  const URLS = { claim: 'https://www.uniprot.org/uniprotkb/P01116/entry', list: ['https://www.uniprot.org/uniprotkb/P01116/entry', 'https://pubmed.ncbi.nlm.nih.gov/12345/'], paper: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC1/', results: 'https://github.com/ryan-zheng-teki/proofline/tree/main/eval/results' };
  // `__clicks` is what a listener on `window`, as the Application SDK has one inside a node, sees of each click on a link: a link the page
  // leaves alone (not `handled`) is one AutoByteus opens; a link the page handles itself it never gets. The listener then stops the browser
  // from following the link, so the test touches no network. Opening a window and leaving the address are watched too.
  const watch = () => browser.evalJs("window.__opened = []; window.open = (...args) => { window.__opened.push(args); return null; }; window.__start = location.href; window.__clicks = []; window.addEventListener('click', (ev) => { const a = ev.target.closest('a'); if (!a) return; window.__clicks.push({ href: a.getAttribute('href'), handled: ev.defaultPrevented }); ev.preventDefault(); }); true");
  const links = (selector) => browser.evalJs(`[...document.querySelectorAll(${JSON.stringify(selector)})].map((a) => ({ href: a.getAttribute('href'), text: a.textContent, target: a.getAttribute('target'), rel: a.getAttribute('rel') }))`);
  const out = (href, text) => ({ href, text, target: '_blank', rel: 'noopener noreferrer' }); // a link that leaves the page
  const answerOnce = async () => {
    await browser.evalJs("document.getElementById('ask-open').click()");
    assert.ok(await browser.waitFor("document.getElementById('ft-status').textContent.startsWith('Read ')"));
    await browser.evalJs("document.querySelector('.chat-chip').click()");
    assert.ok(await browser.waitFor("document.querySelector('#ask-out .answer-card') !== null"));
  };
  const askMore = (question) => browser.evalJs(`document.getElementById('ask-q').value = ${JSON.stringify(question)}; document.getElementById('ask-form').requestSubmit()`);
  // a citation number is an in-page jump to its claim card, in a node and standalone alike; two answers never share an id
  const followCitations = async () => {
    const cite = await browser.evalJs("(() => { const a = document.querySelector('#ask-out a.cite'); return { href: a.getAttribute('href'), target: a.target, text: a.textContent, label: a.getAttribute('aria-label') }; })()");
    assert.deepEqual(cite, { href: '#ask-claim-1-1', target: '', text: '1', label: 'Source 1: UniProt P01116 (GTPase KRas): function' });
    await browser.evalJs("document.querySelector('#ask-out a.cite').click()");
    assert.ok(await browser.waitFor("(() => { const card = document.getElementById('ask-claim-1-1'); const r = card.getBoundingClientRect(); const box = document.getElementById('ask-out').getBoundingClientRect(); return document.activeElement === card && r.top >= box.top - 1 && r.bottom <= box.bottom + 1; })()"), 'the claim card is on show and has the focus');
    await askMore('Which trials are recruiting?');
    assert.ok(await browser.waitFor("document.querySelectorAll('#ask-out .answer-card').length === 2 && !document.getElementById('ask-q').disabled"));
    const ids = await browser.evalJs("({ cards: [...document.querySelectorAll('#ask-out .claim')].map((c) => c.id), hrefs: [...document.querySelectorAll('#ask-out a.cite')].map((a) => a.getAttribute('href')) })");
    assert.deepEqual(ids, { cards: ['ask-claim-1-1', 'ask-claim-2-1'], hrefs: ['#ask-claim-1-1', '#ask-claim-2-1'] });
    // a citation scrolls its claim card into view and focuses it: the first answer is pushed far above the second, so each click has to move the thread
    const shown = (id) => `(() => { const c = document.getElementById('${id}'); const r = c.getBoundingClientRect(); const b = document.getElementById('ask-out').getBoundingClientRect(); return document.activeElement === c && r.top >= Math.max(b.top, 0) - 1 && r.bottom <= Math.min(b.bottom, innerHeight) + 1; })()`;
    await browser.evalJs("document.querySelector('#ask-out .turn').style.marginBottom = '1600px'");
    await browser.evalJs("document.querySelectorAll('#ask-out a.cite')[1].click()");
    assert.ok(await browser.waitFor(shown('ask-claim-2-1')), 'a citation in the second answer leads to the second answer\'s claim, on screen');
    await browser.evalJs("document.querySelectorAll('#ask-out a.cite')[0].click()");
    assert.ok(await browser.waitFor(shown('ask-claim-1-1')), 'a citation in the first answer scrolls back up to its claim');
    // an answer of two claims: citation 2 leads to claim 2 (with one claim per answer a wrong index cannot show)
    await browser.evalJs('window.__claims = 2');
    await askMore('Which drugs are in trials?');
    assert.ok(await browser.waitFor("document.querySelectorAll('#ask-out .answer-card').length === 3 && !document.getElementById('ask-q').disabled"));
    assert.deepEqual(await browser.evalJs("[...document.querySelectorAll('#ask-out .answer-card')[2].querySelectorAll('a.cite')].map((a) => [a.textContent, a.getAttribute('href')])"), [['1', '#ask-claim-3-1'], ['2', '#ask-claim-3-2']]);
    await browser.evalJs("document.querySelectorAll('#ask-out .answer-card')[2].querySelectorAll('a.cite')[1].click()");
    assert.ok(await browser.waitFor(shown('ask-claim-3-2')), 'citation 2 of an answer leads to its second claim');
    assert.equal(await browser.evalJs("document.getElementById('ask-claim-3-2').querySelector('.cite-n').textContent"), '2', 'the card it leads to is numbered 2');
    const left = await browser.evalJs("({ opened: window.__opened.length, moved: location.href !== window.__start })");
    assert.deepEqual(left, { opened: 0, moved: false }, 'a citation opens nothing and leaves nothing');
  };

  const sourcesAreLinks = async (from, origin) => {
    await live('ok', from);
    assert.ok(await browser.waitFor(`${idle} && document.querySelectorAll('#sections .claim').length > 0 && document.getElementById('progress').hidden`));
    assert.equal(await browser.evalJs('self.origin'), origin(from));
    assert.ok(await browser.waitFor("document.querySelectorAll('#examples .chip').length === 4"), 'its own files load');
    await watch();
    assert.deepEqual(await links('#sections .src a'), Array(4).fill(out(URLS.claim, 'Function')), 'each claim: its source title is the link');
    assert.equal(await browser.evalJs("document.querySelector('#sections .src a').title"), 'UniProt P01116 (GTPase KRas): function', 'the full title is the tooltip');
    assert.deepEqual(await links('#source-list li a'), [out(URLS.list[0], 'UniProt P01116 (GTPase KRas): function'), out(URLS.list[1], 'PubMed 12345 (2024, J): KRAS paper')], 'the sources list');
    await answerOnce();
    assert.deepEqual(await links('#ft-list li a'), [out(URLS.paper, 'PMC1 · Sotorasib in KRAS cancer')], 'the full-text papers');
    assert.deepEqual(await browser.evalJs("[...document.querySelectorAll('#source-list li a, #ft-list li a')].map((a) => a.getAttribute('title'))"), [null, null, null], 'a link given no tooltip has none (not the word "undefined")');
    assert.deepEqual(await links('#ask-out .claim .src a'), [out(URLS.claim, 'Function')], 'a claim of an answer');
    // the link style, with the mark that says it leaves the page
    assert.deepEqual(await browser.evalJs("({ claim: getComputedStyle(document.querySelector('#sections .src'), '::after').content, list: getComputedStyle(document.querySelector('#source-list li a'), '::after').content, underline: getComputedStyle(document.querySelector('#sections .src a')).textDecorationLine })"), { claim: '"↗"', list: '" ↗"', underline: 'underline' });
    // nothing in the page takes a click on a source away from AutoByteus
    await browser.evalJs("document.getElementById('sources').open = true; document.getElementById('ft-papers').open = true; for (const s of ['#sections .src a', '#source-list li a', '#ft-list li a', '#ask-out .claim .src a']) document.querySelector(s).click()");
    assert.deepEqual(await browser.evalJs('window.__clicks'), [URLS.claim, URLS.list[0], URLS.paper, URLS.claim].map((href) => ({ href, handled: false })));
    await browser.evalJs('window.__clicks = []');
    await followCitations();
    const cited = await browser.evalJs('window.__clicks');
    assert.ok(cited.length >= 4 && cited.every((c) => c.href.startsWith('#ask-claim-') && c.handled), `the page handles every citation click itself: ${JSON.stringify(cited)}`);
    await browser.viewport(390, 844, true);
    await new Promise((r) => setTimeout(r, 300));
    assert.equal(await browser.evalJs('document.documentElement.scrollWidth <= innerWidth'), true, 'no horizontal overflow at 390 × 844');
    await browser.viewport(1280, 900);
    // the evaluation view's footer link
    await browser.evalJs("document.getElementById('ask-close').click(); document.getElementById('nav-view').click()");
    assert.ok(await browser.waitFor("!document.getElementById('view-eval').hidden && document.querySelectorAll('.take').length === 3"));
    assert.deepEqual(await links('.e-foot.proof a'), [out(URLS.results, 'github.com/ryan-zheng-teki/proofline/tree/main/eval/results')]);
    await browser.evalJs("window.__clicks = []; document.querySelector('.e-foot.proof a').click()");
    assert.deepEqual(await browser.evalJs('window.__clicks'), [{ href: URLS.results, handled: false }]);
    // no copy button, no URL shown as text, no notice about links
    assert.deepEqual(await browser.evalJs("({ copy: document.querySelectorAll('.copy').length, urlText: document.querySelectorAll('#view-app code').length, shownUrls: document.getElementById('app-root').textContent.includes('https://'), notice: document.getElementById('app-root').textContent.includes(\"Links can't open\") })"), { copy: 0, urlText: 0, shownUrls: false, notice: false });
    assert.deepEqual(await browser.evalJs('window.__opened'), [], 'the page opens no window');
  };

  await t.test('a page with its own origin: every source title and the evaluation footer link is a link that opens a new tab; no URL text, no Copy link, no notice', async () => {
    await sourcesAreLinks(site, (from) => new URL(from.url).origin);
  });

  await t.test('inside a node (an opaque origin, no popups): the same links, which the page leaves for AutoByteus to open; a citation leads to its claim and is the page\'s own', async () => {
    await sourcesAreLinks(node, () => 'null');
  });

  await t.test('a key refusal names the refused action and brings the setup note up to date: a run, full text, a question; any other failure keeps its own text', async () => {
    const KEY = (action) => `Enter your Nebius Token Factory API key in Proofline's settings (the setup page) to ${action}.`;
    const note = "document.getElementById('setup-note').hidden";
    const statusReads = () => browser.evalJs("window.__calls.filter((c) => c[0] === 'query' && c[1] === 'status').length");
    const text = (id) => browser.evalJs(`document.getElementById('${id}').textContent`);
    const refuse = (keyState, refusals) => browser.evalJs(`window.__keyState = '${keyState}'; window.__refuse = ${JSON.stringify(refusals)}; true`);
    await open('ok');
    assert.ok(await browser.waitFor(`window.__calls.some((c) => c[0] === 'query' && c[1] === 'status') && ${note}`), 'with a key saved, the page boots without the note');

    // a run: the key was removed while the page was open
    await refuse('NOT_SET', { run: 'KEY_NOT_SET' });
    await submit();
    assert.ok(await browser.waitFor(`${idle} && !document.getElementById('error').hidden`));
    assert.equal(await text('error'), KEY('run a dossier'));
    assert.ok(await browser.waitFor(`!${note}`), 'the refusal brought the setup note up');
    // the key is set again, but the vault could not be read this time: the status is read again and the note goes
    await refuse('SET', { run: 'KEY_UNAVAILABLE' });
    await submit();
    assert.ok(await browser.waitFor(`${idle} && document.getElementById('error').textContent.startsWith('Proofline cannot read your key right now.')`));
    assert.ok(await browser.waitFor(note), 'the status is SET again: the note is hidden');

    // full text and a question, with the key gone: each says what it was needed for
    await refuse('NOT_SET', { readFullText: 'KEY_NOT_SET', ask: 'KEY_NOT_SET' });
    await submit();
    assert.ok(await browser.waitFor(`${idle} && !document.getElementById('ask-bar').hidden`));
    assert.ok(await browser.waitFor("document.getElementById('ft-status').textContent.startsWith('Enter your')"));
    assert.equal(await text('ft-status'), KEY('read full papers'), 'full text shows the refusal, not its fixed text');
    assert.ok(await browser.waitFor(`!${note}`), 'the full-text refusal brought the setup note up');
    await browser.evalJs("document.getElementById('ask-open').click()");
    await browser.evalJs("document.querySelector('.chat-chip').click()");
    assert.ok(await browser.waitFor("document.querySelector('#ask-out .chat-note') !== null"));
    assert.equal(await browser.evalJs("document.querySelector('#ask-out .chat-note').textContent.replace(/^!/, '')"), KEY('ask a question'));
    assert.equal(await browser.evalJs(note), false, 'the note is still up');
    // the key is set again: the next refusal reads the status and the note goes
    await refuse('SET', { ask: 'KEY_UNAVAILABLE' });
    await browser.evalJs("document.getElementById('ask-q').value = 'Which trials are recruiting?'; document.getElementById('ask-form').requestSubmit()");
    assert.ok(await browser.waitFor("document.querySelectorAll('#ask-out .chat-note').length === 2"));
    assert.ok(await browser.waitFor(note), 'the status is SET: the note is hidden');

    // another failure of full text keeps its fixed text and does not read the status again
    await refuse('SET', { readFullText: 'MODEL_ERROR' });
    const reads = await statusReads();
    await submit();
    assert.ok(await browser.waitFor(`${idle} && document.getElementById('ft-status').textContent.startsWith('Full text could not be read')`));
    assert.equal(await text('ft-status'), 'Full text could not be read right now; answers use the abstracts and records.');
    await new Promise((r) => setTimeout(r, 300));
    assert.equal(await statusReads(), reads, 'a failure that is not about the key leaves the setup note alone');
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
