#!/usr/bin/env node
// autobyteus-59 API/E2E: Proofline 0.2.1 on a REAL AutoByteus node (the beta.10 desktop app). Ticket-owned automation, not product code.
// Cases API-06 (the autobyteus-50 journey, rerun: its checks keep their old numbers with the prefix R-) and API-07 (the checks of this ticket, N-01..).
// Copied from tickets/done/autobyteus-application/probes/api-node-probe.mjs; only what the 0.2.1 package changes differs: the package name, the check prefixes, and the N- blocks.
//
// The node's real renderer, real embedded node and REAL application worker are used. The only substitute is the model service: the worker's requests to the Token Factory origin are
// redirected by a `--import` preload (NODE_OPTIONS set through the node's own server settings) to a loopback stand-in, and the key typed on the setup page is the fake `test-key-not-real`.
// UniProt, Open Targets, PubMed, ClinicalTrials.gov and PMC are real. The real clipboard is read from the display (`xclip -selection clipboard -o`), outside the page.
//
// Run as an unprivileged UID inside an owned virtual display (a root container), through /root/.autobyteus-e2e/a50/session.sh:
//   node api-59-node-probe.mjs --app=<unpacked app executable> --data-root=<owned dir> --output-dir=<owned dir> --package=<proofline-0.2.1.tar.gz>
//        --stand-in=<token-factory-stand-in.mjs> --preload=<redirect-preload.mjs> [--worktree=<workspace with scripts/isolated-app>]
// The instance is started and stopped only through the canonical launcher. The owner credential is learned from the Authorization header the shell attaches to its own requests;
// it is used for direct node calls and never written anywhere.
import fs from 'node:fs/promises';
import fsSync from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { createRequire } from 'node:module';
import { spawn, spawnSync } from 'node:child_process';

const arg = (name, fallback) => process.argv.find((item) => item.startsWith(`--${name}=`))?.slice(name.length + 3) ?? fallback;
const worktree = path.resolve(arg('worktree', '/home/autobyteus/workspace/autobyteus-workspace'));
const app = arg('app');
const dataRoot = path.resolve(arg('data-root', '/tmp/a59-own/data'));
const outputDir = path.resolve(arg('output-dir', '/tmp/a59-own/out/run'));
const packageFile = path.resolve(arg('package', '/tmp/a59-own/in/proofline-0.2.1.tar.gz'));
const standInScript = path.resolve(arg('stand-in', '/tmp/a59-own/in/token-factory-stand-in.mjs'));
const preload = path.resolve(arg('preload', '/tmp/a59-own/in/redirect-preload.mjs'));
const attachFile = arg('attach');
const { chromium } = createRequire(path.join(worktree, 'autobyteus-web/package.json'))('playwright-core');

const FAKE_KEY = 'test-key-not-real';
const DEFAULT_MODEL = 'nvidia/nemotron-3-super-120b-a12b';
const OTHER_MODEL = 'stand-in/other-model';
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const waitFor = async (description, fn, timeoutMs = 60000, everyMs = 200) => {
  const deadline = Date.now() + timeoutMs;
  let lastError;
  while (Date.now() < deadline) {
    try { const value = await fn(); if (value) return value; } catch (error) { lastError = error; }
    await sleep(everyMs);
  }
  throw new Error(`Timed out waiting for ${description}${lastError ? `: ${String(lastError.message).slice(0, 160)}` : ''}`);
};
const launcher = (args) => new Promise((resolve, reject) => {
  const child = spawn(process.execPath, [path.join(worktree, 'autobyteus-web/scripts/isolated-app/cli.mjs'), ...args], { cwd: worktree, env: process.env, stdio: ['ignore', 'pipe', 'pipe'] });
  let out = ''; let err = '';
  child.stdout.on('data', (chunk) => { out += chunk; });
  child.stderr.on('data', (chunk) => { err += chunk; });
  child.on('close', (code) => { try { resolve({ code, json: JSON.parse(out), stderr: err }); } catch { reject(new Error(`launcher ${args.join(' ')} exited ${code}: ${out} ${err}`)); } });
});

const evidence = { startedAt: new Date().toISOString(), result: 'Fail', platform: `${process.platform}-${process.arch}`, node: process.version, uid: process.getuid?.(), checks: {}, observations: {}, softFailures: [], error: null };
const check = (id, condition, detail) => {
  evidence.checks[id] = { result: condition ? 'Pass' : 'Fail', detail };
  console.log(`${condition ? 'PASS' : 'FAIL'} ${id}: ${detail}`);
  if (!condition) evidence.softFailures.push(`${id}: ${detail}`);
};
const observe = (id, value) => { evidence.observations[id] = value; console.log(`OBS  ${id}: ${JSON.stringify(value).slice(0, 300)}`); };
const assert = (condition, message) => { if (!condition) throw new Error(message); };
const test = (id) => `[data-testid="${id}"]`;

let instance; let browser; let page; let backend; let credential = null; let standIn = null; let standInPort = Number(arg('stand-in-port', '0'));
const recordsFile = path.join(outputDir, 'stand-in-records.jsonl');
const keyHits = []; // where the fake key was seen in the renderer's traffic: route names only
const traffic = { requests: 0, frameRequests: 0, wsFrames: 0 };

const scrub = (value) => {
  let text = typeof value === 'string' ? value : JSON.stringify(value, null, 2);
  if (credential) text = text.split(credential).join('Bearer own_…').split(credential.replace('Bearer ', '')).join('own_…');
  return text.replace(/own_[A-Za-z0-9_-]{20,}/g, 'own_…');
};
const gql = (query, variables) => page.evaluate(async ({ backend: url, query: q, variables: v }) => {
  const response = await fetch(`${url}/graphql`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ query: q, variables: v }) });
  return await response.json();
}, { backend, query, variables });
const applications = async () => (await gql('{ listApplications { id localApplicationId name packageId } }')).data?.listApplications ?? [];
const shot = async (name) => page.screenshot({ path: path.join(outputDir, `${name.startsWith('N-') ? 'API-07' : 'API-06'}-${name}.png`) }).catch(() => undefined);
const hostText = async (selector) => (await page.locator(selector).first().innerText()).replace(/\s+/g, ' ').trim();

// ---- autobyteus-59 helpers
const NODE_NOTE = "Links can't open from inside AutoByteus: use Copy link and paste it into your browser.";
const KEY_MSG = (action) => `Enter your Nebius Token Factory API key in Proofline's settings (the setup page) to ${action}.`;
const HERO_NOTICE = 'A research aid, not medical advice. Public data only, so never enter patient data. AI can be wrong: check the quotes.';
const RESULT_NOTICE = 'A research aid, not medical advice. Public data only; never enter patient data. AI can be wrong: check the quotes and open the sources.';
const xclipSet = (text) => spawnSync('xclip', ['-selection', 'clipboard', '-i'], { input: text, timeout: 5000, stdio: ['pipe', 'ignore', 'ignore'] });
const xclipGet = () => { const r = spawnSync('xclip', ['-selection', 'clipboard', '-o'], { encoding: 'utf8', timeout: 5000 }); return r.status === 0 ? r.stdout : `<xclip exit ${r.status}: ${String(r.stderr).trim().slice(0, 80)}>`; };
// a real click on a Copy link button, then the system clipboard read from the display (a marker is put there first, so a stale value cannot pass)
const copyReal = async (button) => {
  xclipSet('proofline-probe-marker');
  const marker = xclipGet();
  await button.scrollIntoViewIfNeeded();
  await button.click();
  const label = await waitFor('the button to change its label', async () => { const t = await button.textContent(); return t !== 'Copy link' ? t : null; }, 8000, 50).catch(() => 'the label did not change');
  await sleep(200);
  return { marker, label, clipboard: xclipGet() };
};
// what the page shows of its sources, read in the frame
const sourceView = (f) => f.evaluate(() => {
  const style = (e) => { const c = getComputedStyle(e); return { cursor: c.cursor, decoration: c.textDecorationLine, color: c.color }; };
  return {
    selfOrigin: self.origin, locationOrigin: location.origin, bodyColor: getComputedStyle(document.body).color,
    anchorsWithTarget: document.querySelectorAll('#view-app a[target]').length,
    claimTitles: [...document.querySelectorAll('#sections .src .src-title')].map((e) => ({ tag: e.tagName, text: e.textContent, style: style(e), arrow: getComputedStyle(e.parentElement, '::after').content })),
    claimUrls: [...document.querySelectorAll('#sections .src-row .src-url code')].map((e) => e.textContent),
    listTitles: [...document.querySelectorAll('#source-list li .src-title')].map((e) => e.textContent),
    listLinks: document.querySelectorAll('#source-list li a').length,
    listUrls: [...document.querySelectorAll('#source-list li .src-url code')].map((e) => e.textContent),
    buttons: [...new Set([...document.querySelectorAll('#view-app .copy')].map((b) => b.textContent))],
    notes: [...document.querySelectorAll('.node-note')].map((n) => ({ hidden: n.hidden, display: getComputedStyle(n).display, text: n.textContent.trim(), height: Math.round(n.getBoundingClientRect().height) })),
    notices: [document.querySelector('.notice')?.textContent.trim() ?? null, document.querySelector('.r-notice')?.textContent.trim() ?? null],
  };
});
const setupNoteShown = (f) => f.evaluate(() => !document.getElementById('setup-note').hidden);
const popups = { count: 0 };
const frameDocs = []; // the headers of the application page's document, as the node serves it

// ---- the stand-in
const startStandIn = async () => {
  standIn = spawn(process.execPath, [standInScript, `--port=${standInPort}`, `--records=${recordsFile}`, `--key=${FAKE_KEY}`], { stdio: ['ignore', 'pipe', 'inherit'] });
  const first = await new Promise((resolve, reject) => { standIn.stdout.once('data', (d) => resolve(JSON.parse(String(d)))); standIn.once('exit', () => reject(new Error('stand-in exited'))); });
  standInPort = first.listening;
};
const stopStandIn = async () => { if (!standIn) return; const child = standIn; standIn = null; child.kill(); await new Promise((resolve) => child.once('exit', resolve)); };
const control = (body) => fetch(`http://127.0.0.1:${standInPort}/__control`, { method: 'POST', body: JSON.stringify(body) }).then((r) => r.json());
const records = () => (fsSync.existsSync(recordsFile) ? fsSync.readFileSync(recordsFile, 'utf8').trim().split('\n').filter(Boolean).map((l) => JSON.parse(l)) : []);
const countKind = (kind, from = 0) => records().slice(from).filter((r) => r.kind === kind && !r.injected).length;

// ---- the application frame (attached before it exists: a sandboxed frame created before the attach is not in page.frames())
const appFrame = () => page.frames().filter((f) => !f.isDetached() && f.url().includes('/rest/application-pages/')).at(-1);
const frameReady = async (previous = null) => waitFor('the application frame with its form', async () => { const f = appFrame(); return f && f !== previous && (await f.evaluate(() => Boolean(document.getElementById('form') && document.getElementById('go')))) ? f : null; }, 90000);
const idleExpr = "document.getElementById('go').textContent === 'Build dossier' && !document.getElementById('go').disabled";
const fill = (f, target, disease = '') => f.evaluate(({ t, d }) => { document.getElementById('target').value = t; document.getElementById('disease').value = d; document.getElementById('form').requestSubmit(); }, { t: target, d: disease });
const readResult = (f) => f.evaluate(() => ({
  error: document.getElementById('error').hidden ? '' : document.getElementById('error').textContent,
  score: document.getElementById('r-score').textContent,
  claims: document.querySelectorAll('.claim').length, unverified: document.querySelectorAll('.claim.unverified').length,
  sections: [...document.querySelectorAll('#sections section.sec h3')].map((h) => h.firstChild?.textContent?.trim() ?? ''),
  noData: document.querySelector('#sections .nodata') ? document.querySelector('#sections .nodata').textContent : '',
  meta: document.querySelector('#metrics .meta-full')?.textContent?.replace(/\s+/g, ' ') ?? '',
  steps: [...document.querySelectorAll('#steps li .s-name')].map((e) => e.textContent.trim()),
  setupNote: !document.getElementById('setup-note').hidden,
  modelLines: [...document.querySelectorAll('[data-model-line]')].map((e) => e.textContent.trim()),
  notes: [...document.querySelectorAll('#steps li.note')].map((e) => e.textContent.trim()),
}));
const runDossier = async (f, target, disease, timeoutMs = 120000) => {
  await fill(f, target, disease);
  await f.waitForFunction(() => document.getElementById('go').disabled, null, { timeout: 30000 }).catch(() => undefined);
  await f.waitForFunction(idleExpr, null, { timeout: timeoutMs });
  return readResult(f);
};
const openPanel = async () => { if (!(await page.locator(test('application-immersive-reload')).first().isVisible().catch(() => false))) await page.click(test('application-immersive-trigger')); await waitFor('the control panel', () => page.locator(test('application-immersive-reload')).first().isVisible()); };
const reloadFrame = async () => { const before = appFrame(); await openPanel(); await page.click(test('application-immersive-reload')); return frameReady(before); };
const openConfigure = async () => { await openPanel(); if (!(await page.locator(test('application-immersive-configure-section')).count())) await page.click(test('application-immersive-configure-toggle')); await page.waitForSelector(test('application-configuration-section'), { timeout: 30000 }); };
const saveConfiguration = async () => { await page.click(test('application-configuration-save')); await waitFor('the save to settle (Save disabled again)', () => page.locator(test('application-configuration-save')).first().isDisabled(), 30000); };
const secretState = (key) => hostText(test(`application-configuration-secret-state-${key}`));
const setModelField = async (value) => { const input = page.locator(`${test('application-configuration-field-model')} input`).first(); await input.fill(value); };
const typeKey = async (value) => {
  await page.click(test('application-configuration-secret-replace-nebiusApiKey'));
  await page.locator(`${test('application-configuration-field-nebiusApiKey')} input[type="password"]`).fill(value);
};
const vault = async () => {
  const { DatabaseSync } = await import('node:sqlite');
  const db = new DatabaseSync(path.join(dataRoot, 'server-data/db/production.db'), { readOnly: true });
  try { const ids = db.prepare('SELECT secret_id FROM secret_entries').all().map((r) => String(r.secret_id).replace(/[0-9a-f]{8}-[0-9a-f-]{27}/g, '<uuid>')); return { count: ids.length, ids }; } finally { db.close(); }
};
// A test seam on the scratch node's own data root: the one vault entry's authentication tag is changed so that it cannot be decrypted, and restored afterwards (the value is never read).
const tamperVault = async (mode, saved) => {
  const { DatabaseSync } = await import('node:sqlite');
  const db = new DatabaseSync(path.join(dataRoot, 'server-data/db/production.db'));
  try {
    db.exec('PRAGMA busy_timeout=8000');
    if (mode === 'restore') { for (const entry of saved) db.prepare('UPDATE secret_entries SET authentication_tag = ? WHERE secret_id = ?').run(entry.tag, entry.id); return saved; }
    const rows = db.prepare('SELECT secret_id, authentication_tag FROM secret_entries').all();
    const kept = rows.map((r) => ({ id: r.secret_id, tag: r.authentication_tag }));
    for (const r of rows) {
      const bad = typeof r.authentication_tag === 'string' ? `${r.authentication_tag[0] === 'A' ? 'B' : 'A'}${r.authentication_tag.slice(1)}` : Uint8Array.from(r.authentication_tag, (b, i) => (i === 0 ? b ^ 0xff : b));
      db.prepare('UPDATE secret_entries SET authentication_tag = ? WHERE secret_id = ?').run(bad, r.secret_id);
    }
    return kept;
  } finally { db.close(); }
};
const workerLogDir = () => { const root = path.join(dataRoot, 'server-data/applications'); const dir = fsSync.readdirSync(root).find((n) => n.startsWith('bundle-app__')); return dir ? path.join(root, dir, 'logs') : null; };
const readWorkerLog = (name) => { const dir = workerLogDir(); try { return fsSync.readFileSync(path.join(dir, name), 'utf8'); } catch { return ''; } };

async function walkFiles(dir, out = []) {
  let entries = [];
  try { entries = await fs.readdir(dir, { withFileTypes: true }); } catch { return out; }
  for (const e of entries) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) await walkFiles(p, out); else if (e.isFile()) out.push(p);
  }
  return out;
}
const filesContaining = async (roots, needle, maxBytes = 200 * 1024 * 1024) => {
  const hits = []; let scanned = 0; const buf = Buffer.from(needle);
  for (const root of roots) for (const file of await walkFiles(root)) {
    try { const st = await fs.stat(file); if (st.size > maxBytes) continue; scanned += 1; if ((await fs.readFile(file)).includes(buf)) hits.push(file); } catch { /* unreadable: skipped */ }
  }
  return { hits, scanned };
};

try {
  assert(app || attachFile, '--app=<unpacked app executable> is required unless --attach is given');
  await fs.mkdir(outputDir, { recursive: true });
  await fs.rm(recordsFile, { force: true });
  await startStandIn();
  observe('stand-in', { port: standInPort });

  if (attachFile) instance = JSON.parse(await fs.readFile(attachFile, 'utf8')).result;
  else {
    const started = await launcher(['start', '--app', app, '--data-root', dataRoot]);
    assert(started.json.ok, `launcher start: ${JSON.stringify(started.json)}`);
    instance = started.json.result;
  }
  backend = instance.backendUrl;
  browser = await chromium.connectOverCDP(instance.controlEndpoint);
  page = browser.contexts()[0].pages()[0];

  // what the renderer sends: booleans and route names only
  page.on('request', async (request) => {
    const url = request.url();
    if (url.startsWith(backend)) {
      traffic.requests += 1;
      if (url.includes('/rest/application-pages/')) traffic.frameRequests += 1;
      let headers = {};
      try { headers = await request.allHeaders(); } catch { /* closed */ }
      if (!credential && headers.authorization) credential = headers.authorization;
      const body = request.postData() ?? '';
      if (url.includes(FAKE_KEY) || body.includes(FAKE_KEY) || Object.entries(headers).some(([k, v]) => k !== 'authorization' && String(v).includes(FAKE_KEY))) {
        keyHits.push({ route: new URL(url).pathname.replace(/[A-Za-z0-9_-]{20,}/g, '…'), method: request.method(), operation: (/"operationName":"(\w+)"/.exec(body) ?? /mutation\s+(\w+)|query\s+(\w+)/.exec(body) ?? [])[1] ?? null, inBody: body.includes(FAKE_KEY), inUrl: url.includes(FAKE_KEY) });
      }
    }
  });
  page.on('websocket', (ws) => {
    ws.on('framesent', (f) => { traffic.wsFrames += 1; if (String(f.payload).includes(FAKE_KEY)) keyHits.push({ route: `websocket ${ws.url().replace(/[A-Za-z0-9_-]{20,}/g, '…')}`, method: 'frame sent', operation: null }); });
    ws.on('framereceived', (f) => { traffic.wsFrames += 1; if (String(f.payload).includes(FAKE_KEY)) keyHits.push({ route: `websocket ${ws.url().replace(/[A-Za-z0-9_-]{20,}/g, '…')}`, method: 'frame received', operation: null }); });
  });
  await page.reload();
  await waitFor('the credential the shell attaches', async () => credential);
  page.on('response', (response) => { if (response.url().includes('/rest/application-pages/') && response.request().resourceType() === 'document') frameDocs.push({ status: response.status(), csp: response.headers()['content-security-policy'] ?? null }); });
  browser.contexts()[0].on('page', () => { popups.count += 1; });
  observe('shell', await page.evaluate(() => ({ hasElectronApi: typeof window.electronAPI === 'object', origin: location.origin })));

  // the node's own settings: Applications on; the model service redirect reaches the worker through NODE_OPTIONS (the node's server settings)
  const setting = async (k, v) => (await gql('mutation($k:String!,$v:String!){ updateServerSetting(key:$k,value:$v) }', { k, v })).data?.updateServerSetting;
  assert(await setting('ENABLE_APPLICATIONS', 'true'), 'enable Applications');
  assert(await setting('NODE_OPTIONS', `--import=${preload.startsWith('/') ? `file://${preload}` : preload}`), 'set NODE_OPTIONS (server setting)');
  assert(await setting('PROOFLINE_STAND_IN_URL', `http://127.0.0.1:${standInPort}/v1`), 'set PROOFLINE_STAND_IN_URL (server setting)');
  assert((await applications()).length === 0, 'a clean node: no application installed');

  // ============================================================================================ API-05 install from the package file
  await page.evaluate(() => { location.hash = '#/settings?section=applications'; });
  await page.reload();
  await page.waitForSelector(test('application-file-input'), { state: 'attached', timeout: 90000 });
  const sidecar = (await fs.readFile(`${packageFile}.sha256`, 'utf8')).trim().split(/\s+/)[0];
  const actual = crypto.createHash('sha256').update(await fs.readFile(packageFile)).digest('hex');
  check('R-05a', sidecar === actual, `the file handed to the node has the SHA-256 its release asset lists (${actual.slice(0, 16)}…)`);
  await page.setInputFiles(test('application-file-input'), packageFile);
  await page.waitForSelector(test('application-file-warning'), { timeout: 30000 });
  const warning = await hostText(test('application-file-warning'));
  check('R-05b', /AutoByteus has not checked this application/.test(warning) && /proofline-0\.2\.1\.tar\.gz/.test(warning) && (await applications()).length === 0, `the warning names the file and nothing is installed before the owner agrees: ${JSON.stringify(warning.slice(0, 140))}`);
  await shot('R-05-file-warning');
  await page.click(test('application-file-install'));
  await page.waitForSelector(test('application-row-file'), { timeout: 120000 });
  const row = await hostText(test('application-row-file'));
  const installed = (await applications()).filter((a) => a.localApplicationId === 'proofline');
  check('R-05c', installed.length === 1 && installed[0].name === 'Proofline' && installed[0].packageId === 'application-file:proofline' && /proofline-0\.2\.1\.tar\.gz/.test(row), `Install puts Proofline in Applications (packageId ${installed[0]?.packageId}); the row names the file: ${JSON.stringify(row)}`);
  await shot('R-05-file-installed');
  await page.evaluate(() => { location.hash = '#/applications'; });
  await waitFor('the Proofline card', async () => /Proofline/.test(await page.locator('body').innerText()) && /Drug-target diligence in a minute/.test(await page.locator('body').innerText()), 30000);
  await shot('R-05-applications-list');
  check('R-05d', true, 'the Applications list shows the Proofline card with its description (screenshot API-05-applications-list.png)');

  // ============================================================================================ API-06 the setup page, the vault, a restart
  await page.locator('text=Proofline').first().click();
  await page.waitForSelector(test('application-configuration-section'), { timeout: 60000 });
  const section = await hostText(test('application-configuration-section'));
  const defaultModel = await page.locator(`${test('application-configuration-field-model')} input`).first().inputValue();
  check('R-06a', /Nebius Token Factory API key/.test(section) && /Required/.test(section) && /\bModel\b/.test(section) && /NCBI API key \(optional\)/.test(section) && defaultModel === DEFAULT_MODEL
    && /Not set/.test(await secretState('nebiusApiKey')) && /Not set/.test(await secretState('ncbiApiKey')),
    `the setup page shows the three fields: the key (required, not set), the model (default ${defaultModel}), the NCBI key (optional, not set)`);
  const gate = await hostText(test('application-pre-entry-gate'));
  const enterDisabled = await page.locator('button:has-text("Enter application")').first().isDisabled();
  check('R-06b', enterDisabled && /Nebius Token Factory API key is not set\./.test(gate), `before the key is set the host refuses to open the application and names the key: ${JSON.stringify(gate)}`);
  await shot('R-06-setup-before-key');
  await typeKey(FAKE_KEY);
  await shot('R-06-setup-key-typed');
  await page.click(test('application-configuration-save'));
  await waitFor('the key shows as set', async () => /^Set$/.test(await secretState('nebiusApiKey')), 30000);
  const hostHtml = await page.locator('body').innerHTML();
  check('R-06c', !hostHtml.includes(FAKE_KEY) && /^Set$/.test(await secretState('nebiusApiKey')) && !(await page.locator(`${test('application-configuration-field-nebiusApiKey')} input[type="password"]`).count()),
    'after Save the setup page shows the key only as "Set" (no input, the value is not in the page)');
  await shot('R-06-setup-key-saved');
  const enterEnabled = await waitFor('Enter application enabled', async () => !(await page.locator('button:has-text("Enter application")').first().isDisabled()), 30000);
  check('R-06d', Boolean(enterEnabled), 'with the key saved, the host lets the owner enter the application');
  // what the vault holds: names and counts only (the database is read, never written); the value is stored encrypted (nonce, ciphertext, tag)
  const vaultAfterSave = await vault().catch((error) => ({ count: -1, ids: [`not inspected: ${String(error.message).slice(0, 100)}`] }));
  check('R-06c2', vaultAfterSave.count === 1, `the vault (secret_entries of the node's database) holds ${vaultAfterSave.count} entry after the key was saved: ${JSON.stringify(vaultAfterSave.ids)}`);

  // ============================================================================================ API-07 the page inside the node's frame
  await page.click('button:has-text("Enter application")');
  let frame = await frameReady();
  const iframeAttrs = await page.evaluate(() => { const f = document.querySelector('iframe'); return { sandbox: f?.getAttribute('sandbox') ?? null, src: (f?.getAttribute('src') ?? '').replace(/[A-Za-z0-9_-]{20,}/g, '…') }; });
  const isolation = await frame.evaluate(() => {
    const attempt = (fn) => { try { fn(); return 'accessible'; } catch (e) { return e.name; } };
    let popup = 'not tried'; try { popup = window.open('https://example.invalid/', '_blank') === null ? 'blocked (null)' : 'opened'; } catch (e) { popup = e.name; }
    return {
      windowOrigin: window.origin, locationOrigin: location.origin, localStorage: attempt(() => localStorage.length), sessionStorage: attempt(() => sessionStorage.length), cookie: attempt(() => document.cookie),
      topLocation: attempt(() => window.top.location.href), popup, pageWorks: Boolean(document.getElementById('form')),
    };
  });
  observe('R-07-isolation', { iframeAttrs, isolation });
  check('R-07a', iframeAttrs.sandbox === 'allow-scripts allow-forms allow-modals' && !/allow-same-origin|allow-popups/.test(iframeAttrs.sandbox), `the host frame is sandboxed: sandbox="${iframeAttrs.sandbox}" (no same-origin, no popups)`);
  check('R-07b', isolation.windowOrigin === 'null' && isolation.localStorage !== 'accessible' && isolation.sessionStorage !== 'accessible' && isolation.cookie !== 'accessible' && isolation.topLocation !== 'accessible' && /blocked|Error/.test(isolation.popup) && isolation.pageWorks,
    `inside the frame the security origin is opaque (window.origin is "${isolation.windowOrigin}"; location.origin only echoes the URL), storage/cookie/top access are refused (${isolation.localStorage}, ${isolation.sessionStorage}, ${isolation.cookie}, ${isolation.topLocation}), window.open is ${isolation.popup}, and the page still works`);
  await shot('R-07-page-in-frame');
  // ============================================================================================ API-07 (autobyteus-59) N-01..N-03: the sandbox as built by the host, the page's view of it, the notice on the first screen
  const first = await sourceView(frame);
  const frameInfo = await frame.evaluate(() => ({ clipboardApi: typeof navigator.clipboard, clipboardPolicy: document.featurePolicy?.allowsFeature?.('clipboard-write') ?? 'unknown', metaCsp: document.querySelectorAll('meta[http-equiv]').length, hasOpener: window.opener !== null }));
  observe('N-01-frame-info', { iframeAttrs, frameDocs, frameInfo });
  check('N-01', first.selfOrigin === 'null' && first.locationOrigin !== 'null', `in the node's real frame self.origin is ${JSON.stringify(first.selfOrigin)} (the page's one test for "links cannot open here") while location.origin only echoes the URL (${first.locationOrigin.replace(/[A-Za-z0-9_-]{20,}/g, '…')})`);
  check('N-02', iframeAttrs.sandbox === 'allow-scripts allow-forms allow-modals' && frameInfo.metaCsp === 0 && frameDocs.length >= 1 && frameDocs.every((d) => d.status === 200 && (d.csp === null || /sandbox/.test(d.csp))), `AC-003: the frame's sandbox attribute is still "${iframeAttrs.sandbox}" (no popups, no same-origin); the page's document answers with CSP ${JSON.stringify(frameDocs.map((d) => d.csp))}; the package adds no CSP meta tag (${frameInfo.metaCsp})`);
  check('N-03', first.notes.length === 2 && !first.notes[0].hidden && first.notes[0].height > 0 && first.notes[0].text === NODE_NOTE && first.notices[0] === HERO_NOTICE, `the node notice is shown on the first screen under the hero notice, with the exact sentence: ${JSON.stringify(first.notes[0])}; the hero notice is unchanged: ${JSON.stringify(first.notices[0]?.slice(0, 60))}…`);
  await shot('N-03-hero-notice');
  const modelCallsBefore = records().filter((r) => r.kind !== 'models').length;
  await frame.getByText('KRAS · pancreatic cancer').first().click();
  await waitFor('the saved example shows', async () => (await frame.evaluate(() => document.querySelectorAll('.claim').length)) > 0, 30000);
  const example = await readResult(frame);
  check('R-07c', example.claims > 0 && example.sections.length >= 6 && records().filter((r) => r.kind !== 'models').length === modelCallsBefore, `a saved example opens with ${example.claims} claims in ${example.sections.length} sections and makes no model call`);
  await shot('R-07-example');
  // ---- API-07 (autobyteus-59) N-04..N-07: the sources of the opened example, in the real frame
  await frame.evaluate(() => { document.getElementById('sources').open = true; });
  const view = await sourceView(frame);
  const bodyOk = view.claimTitles.every((t) => t.tag === 'SPAN' && t.style.cursor !== 'pointer' && t.style.decoration === 'none' && t.arrow === 'none' && t.text.length > 0);
  observe('N-04-colours', { body: view.bodyColor, titles: [...new Set(view.claimTitles.map((t) => t.style.color))] });
  check('N-04', view.anchorsWithTarget === 0 && view.claimTitles.length === example.claims && bodyOk && view.claimUrls.length === example.claims && view.claimUrls.every((u) => /^https:\/\//.test(u))
    && view.listTitles.length > 0 && view.listTitles.length === view.listUrls.length && view.listLinks === 0 && view.buttons.length === 1 && view.buttons[0] === 'Copy link',
    `inside the node no source is a link: ${view.claimTitles.length} claim titles and ${view.listTitles.length} entries of the sources list are plain text (no pointer, no underline, no arrow), each with its URL as text; 0 a[target] in the page; every Copy link button reads ${JSON.stringify(view.buttons)}`);
  const contextPages = () => browser.contexts()[0].pages().length;
  const hrefBefore = await frame.evaluate(() => location.href); const pagesBefore = contextPages(); const popupsBefore = popups.count;
  const titles = frame.locator('#view-app .src-title'); const nTitles = await titles.count(); let clickErrors = 0;
  for (let i = 0; i < nTitles; i += 1) await titles.nth(i).click({ timeout: 5000 }).catch(() => { clickErrors += 1; });
  await sleep(600);
  check('N-05', nTitles === view.claimTitles.length + view.listTitles.length && clickErrors === 0 && popups.count === popupsBefore && contextPages() === pagesBefore && (await frame.evaluate(() => location.href)) === hrefBefore && appFrame()?.url() === frame.url(),
    `${nTitles} real clicks on source titles (claims and the list): no popup or window opened (${popups.count - popupsBefore}), no navigation (the frame's address is unchanged), ${clickErrors} click errors`);
  const claimCopy = frame.locator('#sections .src-row .copy').first();
  const claimUrl = await frame.locator('#sections .src-row code').first().textContent();
  const c1 = await copyReal(claimCopy);
  await sleep(2600);
  const labelBack = await claimCopy.textContent();
  const listCopy = frame.locator('#source-list .copy').nth(1);
  const listUrl = await frame.locator('#source-list .src-url code').nth(1).textContent();
  const c2 = await copyReal(listCopy);
  observe('N-06-clipboard', { claim: { label: c1.label, equal: c1.clipboard === claimUrl, marker: c1.marker }, list: { label: c2.label, equal: c2.clipboard === listUrl }, labelBack });
  check('N-06', c1.marker === 'proofline-probe-marker' && c1.label === 'Copied' && c1.clipboard === claimUrl && /^https:\/\//.test(claimUrl) && c2.label === 'Copied' && c2.clipboard === listUrl && labelBack === 'Copy link',
    `AC-001: a real click on Copy link puts the source URL on the system clipboard (read from the display): claim ${JSON.stringify(c1.clipboard.slice(0, 70))} = its URL ${c1.clipboard === claimUrl}, list entry ${c2.clipboard === listUrl}; the button says "${c1.label}" and returns to "${labelBack}"`);
  await frame.locator('#sources').scrollIntoViewIfNeeded().catch(() => undefined);
  const results = await sourceView(frame);
  await frame.evaluate(() => document.querySelector('.r-notice')?.scrollIntoView({ block: 'center' }));
  check('N-07', results.notes.length === 2 && !results.notes[1].hidden && results.notes[1].height > 0 && results.notes[1].text === NODE_NOTE && results.notices[1] === RESULT_NOTICE, `the node notice is shown under the results notice, exact sentence ${JSON.stringify(results.notes[1]?.text.slice(0, 40))}…; the results notice is unchanged: ${JSON.stringify(results.notices[1]?.slice(0, 50))}…`);
  await shot('N-07-sources-and-notice');
  await frame.locator('#nav-view').click();
  await waitFor('the evaluation view', async () => /← Back to the app/.test(await frame.locator('#nav-view').innerText()), 15000);
  // the evaluation view fetches its three data files when it is first opened: wait for the text the click brings
  const evalText = await waitFor('the evaluation text', async () => { const t = (await frame.locator('body').innerText()).replace(/\s+/g, ' '); return t.length > 1500 ? t : false; }, 30000).catch(async () => (await frame.locator('body').innerText()).replace(/\s+/g, ' '));
  check('R-07d', /Measured|baseline|accuracy|PubMedQA/i.test(evalText) && evalText.length > 1500, `the evaluation view opens in the frame (${evalText.length} characters of text)`);
  await shot('R-07-evaluation');
  await frame.locator('#nav-view').click();
  await waitFor('the home view', async () => /How we measure/.test(await frame.locator('#nav-view').innerText()), 15000);

  // ============================================================================================ API-08 a dossier through the node's real worker
  frame = await reloadFrame();
  const before08 = records().length;
  await control({ hold: 'writer' });
  await fill(frame, 'KRAS', 'pancreatic cancer');
  await waitFor('the writer request to arrive and be held', () => records().slice(before08).some((r) => r.kind === 'writer' && r.held), 120000, 100);
  const running = await readResult(frame);
  const goDisabled = await frame.evaluate(() => document.getElementById('go').disabled);
  await shot('R-08-running');
  check('R-08a', goDisabled && running.steps.length >= 4, `while the run is in progress the page shows ${running.steps.length} research steps (${running.steps.join(', ')}) and the button is disabled`);
  await control({ release: true });
  await frame.waitForFunction(idleExpr, null, { timeout: 120000 });
  const done = await readResult(frame);
  const writer = records().slice(before08).find((r) => r.kind === 'writer' && r.status === 200);
  const verifiedCount = done.claims - done.unverified;
  await shot('R-08-dossier');
  check('R-08b', done.error === '' && done.sections.length === 6 && done.claims === writer?.counts?.claims && done.unverified === writer?.counts?.invented && verifiedCount >= 1 && /verified/.test(done.score),
    `six sections, ${done.claims} claims of which ${verifiedCount} verified against real source text and ${done.unverified} flagged (the stand-in wrote one invented quote): ${JSON.stringify(done.score)}`);
  check('R-08c', /\$\d/.test(done.meta) && /sources/.test(done.meta) && (done.meta.match(/(\d+) sources/)?.[1] ?? '') === String(writer?.counts?.sources), `the metrics line shows time, cost and sources (sources = what the writer received: ${writer?.counts?.sources}): ${JSON.stringify(done.meta)}`);
  const planner = records().slice(before08).filter((r) => r.kind === 'planner');
  check('R-08d', planner.length >= 2 && planner[0].toolCalls.length === 4 && records().slice(before08).every((r) => r.kind === 'models' || r.model === DEFAULT_MODEL), 'the default model id is the one sent on every model request');
  const workerOut = readWorkerLog('worker.stdout.log') + readWorkerLog('worker.stderr.log');
  observe('R-08-worker-log', { stderrLines: readWorkerLog('worker.stderr.log').trim().split('\n').length, preloadMarker: /autobyteus-50 stand-in preload/.test(workerOut) });

  // no data for an unknown word, and the writer is not called
  const before08e = records().length;
  const nodata = await runDossier(frame, 'XYZZY1', 'cancer therapy');
  check('R-08e', /No data found/.test(nodata.noData) && countKind('writer', before08e) === 0, `an unknown word ends in "No data found" and the writer is not called: ${JSON.stringify(nodata.noData.slice(0, 90))}`);
  await shot('R-08-no-data');
  // a model-service error is a clear error, not a hang; the next run works
  await control({ fail: { status: 500, times: 3, kind: 'planner' } });
  const failed = await runDossier(frame, 'KRAS', 'pancreatic cancer');
  check('R-08f', /Model service returned HTTP 500/.test(failed.error) && failed.claims === 0, `a model-service HTTP 500 (after the client's retries) ends in a clear error: ${JSON.stringify(failed.error)}`);
  await shot('R-08-model-error');
  await control({ reset: true });
  const recovered = await runDossier(frame, 'KRAS', 'pancreatic cancer');
  check('R-08g', recovered.error === '' && recovered.claims > 0, `the next run works after the error (${recovered.claims} claims)`);
  // the model service is gone: the clear unreachable message
  await stopStandIn();
  const unreachable = await runDossier(frame, 'KRAS', 'pancreatic cancer');
  check('R-08h', /The model service could not be reached\./.test(unreachable.error), `with the model service stopped: ${JSON.stringify(unreachable.error)}`);
  await shot('R-08-model-unreachable');
  await startStandIn();
  // the page is closed mid-run (the frame is reloaded while the writer call is held); the next run works
  await control({ hold: 'writer' });
  const before08i = records().length;
  await fill(frame, 'KRAS', 'pancreatic cancer');
  await waitFor('the writer call to be held', () => records().slice(before08i).some((r) => r.kind === 'writer' && r.held), 120000, 100);
  const staleFrame = frame;
  frame = await reloadFrame();
  await control({ reset: true });
  await sleep(1500);
  const afterClose = await runDossier(frame, 'KRAS', 'pancreatic cancer');
  const stderrAfter = readWorkerLog('worker.stderr.log');
  check('R-08i', afterClose.error === '' && afterClose.claims > 0 && staleFrame !== frame && !/Unhandled|TypeError|UnhandledPromiseRejection|uncaught/i.test(stderrAfter), `closing the page during a run leaves the worker healthy: the next run gives ${afterClose.claims} claims and the worker's stderr shows no unhandled error`);

  // ============================================================================================ API-09 full text and a question
  frame = await reloadFrame();
  const before09 = records().length;
  await runDossier(frame, 'KRAS', 'pancreatic cancer');
  await frame.evaluate(() => document.getElementById('ask-open').click());
  await waitFor('the chat panel', () => frame.evaluate(() => !document.getElementById('ask').hidden), 15000);
  await waitFor('the full-text status to settle', () => frame.evaluate(() => { const t = document.getElementById('ft-status').textContent; return t && !/^Reading/.test(t); }), 90000, 500);
  const ft = await frame.evaluate(() => ({ status: document.getElementById('ft-status').textContent, papers: [...document.querySelectorAll('#ft-list li')].map((li) => li.textContent.replace(/\s+/g, ' ').slice(0, 160)) }));
  // The page reads the full text as soon as a dossier is shown, and the worker keeps each paper's embedded passages (an LRU): the first dossier of this journey (API-08) made the stand-in's embedding requests, and this later read reuses them. So the passages shown are tied to the embedding requests of the whole journey, not only to this window.
  const embeds = records().filter((r) => r.kind === 'embeddings' && r.inputs > 1);
  const embedsInWindow = records().slice(before09).filter((r) => r.kind === 'embeddings' && r.inputs > 1).length;
  const embeddedInputs = embeds.reduce((sum, r) => sum + (r.inputs ?? 0), 0);
  const passagesRead = Number(/\((\d+) passages\)/.exec(ft.status)?.[1] ?? 0);
  await shot('R-09-full-text');
  check('R-09a', /Read \d+/.test(ft.status) && ft.papers.length >= 1 && passagesRead > 0 && embeddedInputs >= passagesRead && ft.papers.every((p) => /Licence/i.test(p)), `full text of open-access papers (real PMC) was read and embedded by the stand-in: ${JSON.stringify(ft.status)}; ${ft.papers.length} papers listed with their licences; over the journey the stand-in received ${embeds.length} passage-embedding requests holding ${embeddedInputs} inputs for the ${passagesRead} passages shown (${embedsInWindow} of them in this dossier's own window: the worker reuses the papers it already embedded)`);
  await frame.fill('#ask-q', 'What does KRAS do in signal transduction?');
  await frame.evaluate(() => document.getElementById('ask-form').requestSubmit());
  await waitFor('the answer', () => frame.evaluate(() => document.querySelector('#ask-out .answer-card, #ask-out .chat-note') !== null), 60000);
  const answer = await frame.evaluate(() => ({ card: !!document.querySelector('#ask-out .answer-card'), text: document.querySelector('#ask-out .answer-card')?.textContent?.replace(/\s+/g, ' ').slice(0, 300) ?? '', verified: document.querySelectorAll('#ask-out .answer-card .mark').length, unverified: document.querySelectorAll('#ask-out .claim.unverified, #ask-out .answer-card .unverified').length, fine: document.getElementById('ask-fine').textContent }));
  const answerRec = records().slice(before09).find((r) => r.kind === 'answer' && r.status === 200);
  await shot('R-09-answer');
  check('R-09b', answer.card && answer.verified >= 1 && answer.unverified === 0 && (answerRec?.counts?.fullTextPassages ?? 0) >= 1, `the answer carries a checked quote (${answer.verified} claim mark, ${answer.unverified} unverified) and the writer was given ${answerRec?.counts?.fullTextPassages} full-text passages besides the abstracts: ${JSON.stringify(answer.text)}`);
  await frame.fill('#ask-q', 'UNANSWERABLE: what is the capital of France?');
  await frame.evaluate(() => document.getElementById('ask-form').requestSubmit());
  await waitFor('the not-found note', () => frame.evaluate(() => /Not in the retrieved sources/.test(document.getElementById('ask-out').textContent)), 60000);
  await shot('R-09-not-found');
  check('R-09c', true, 'a question the sources cannot answer shows "Not in the retrieved sources" (the stand-in says notFound; the page, the command and the node carry it)');
  // ---- API-07 (autobyteus-59) N-08..N-10: citations, full-text papers, a second answer
  const hash0 = await frame.evaluate(() => location.hash); const href0 = await frame.evaluate(() => location.href); const popups0 = popups.count;
  const cite = frame.locator('#ask-out a.cite').first();
  const citeInfo = await cite.evaluate((a) => ({ href: a.getAttribute('href'), target: a.target, label: a.getAttribute('aria-label') }));
  await cite.click();
  const landed = await waitFor('the claim card to take the focus', () => frame.evaluate(() => { const c = document.activeElement; if (!c || !c.id?.startsWith('ask-claim-')) return null; const r = c.getBoundingClientRect(); const b = document.getElementById('ask-out').getBoundingClientRect(); return { id: c.id, inView: r.top >= b.top - 1 && r.bottom <= b.bottom + 1 && r.top >= 0 && r.bottom <= innerHeight, tag: c.tagName }; }), 8000, 100).catch(() => null);
  const cardInfo = landed ? await frame.evaluate((id) => { const c = document.getElementById(id); return { titles: c.querySelectorAll('.src-title').length, anchors: c.querySelectorAll('a').length, url: c.querySelector('.src-row code')?.textContent ?? null, button: c.querySelector('.copy')?.textContent ?? null }; }, landed.id) : null;
  const cardCopy = landed ? await copyReal(frame.locator(`#${landed.id} .copy`)) : null;
  await shot('N-08-citation-card');
  check('N-08', citeInfo.href === '#ask-claim-1-1' && citeInfo.target === '' && landed?.id === 'ask-claim-1-1' && landed.inView && cardInfo.titles === 1 && cardInfo.anchors === 0 && cardInfo.button === 'Copy link' && cardCopy.clipboard === cardInfo.url && (await frame.evaluate(() => location.hash)) === hash0 && (await frame.evaluate(() => location.href)) === href0 && popups.count === popups0,
    `a real click on citation ${JSON.stringify(citeInfo.label?.slice(0, 40))} moves to its claim card (${landed?.id}, focused, on screen: ${landed?.inView}); the card holds a plain title, the URL ${JSON.stringify(cardInfo?.url?.slice(0, 50))} and Copy link, and the copy reached the clipboard (${cardCopy?.clipboard === cardInfo?.url}); the address, hash and windows are unchanged`);
  await frame.locator('#ft-papers summary').click(); // the list of papers is a closed <details>: a person opens it first
  const papers = await frame.evaluate(() => [...document.querySelectorAll('#ft-list li')].map((li) => ({ titles: li.querySelectorAll('.src-title').length, anchors: li.querySelectorAll('a').length, url: li.querySelector('code')?.textContent ?? null, button: li.querySelector('.copy')?.textContent ?? null })));
  const paperCopy = papers.length ? await copyReal(frame.locator('#ft-list li .copy').first()) : null;
  check('N-09', papers.length >= 1 && papers.every((p) => p.titles === 1 && p.anchors === 0 && /^https:\/\//.test(p.url ?? '') && p.button === 'Copy link') && paperCopy.label === 'Copied' && paperCopy.clipboard === papers[0].url,
    `${papers.length} full-text papers: each a plain title with its URL text and Copy link (no link), and the first one's copy reached the clipboard: ${JSON.stringify(paperCopy?.clipboard?.slice(0, 60))}`);
  await frame.fill('#ask-q', 'What does KRAS do in signal transduction? (second)');
  await frame.evaluate(() => document.getElementById('ask-form').requestSubmit());
  await waitFor('the second answer card', () => frame.evaluate(() => document.querySelectorAll('#ask-out .answer-card').length >= 2 && !document.getElementById('ask-q').disabled), 60000, 250);
  const ids = await frame.evaluate(() => ({ cards: [...document.querySelectorAll('#ask-out .claim')].map((c) => c.id), hrefs: [...document.querySelectorAll('#ask-out a.cite')].map((a) => a.getAttribute('href')) }));
  await frame.locator('#ask-out .answer-card').nth(1).locator('a.cite').first().click();
  const second = await waitFor('the second answer\'s claim to take the focus', () => frame.evaluate(() => document.activeElement?.id?.startsWith('ask-claim-2-') ? document.activeElement.id : null), 8000, 100).catch(() => null);
  const firstCardBefore = await frame.evaluate(() => { const c = document.getElementById('ask-claim-1-1'); const r = c.getBoundingClientRect(); const b = document.getElementById('ask-out').getBoundingClientRect(); return { aboveThePanel: r.bottom < b.top, belowThePanel: r.top > b.bottom, scrollTop: Math.round(document.getElementById('ask-out').scrollTop) }; });
  await frame.locator('#ask-out .answer-card').nth(0).locator('a.cite').first().click();
  const scrolledBack = await waitFor('the first answer\'s claim to take the focus again', () => frame.evaluate(() => { const c = document.activeElement; if (c?.id !== 'ask-claim-1-1') return null; const r = c.getBoundingClientRect(); const b = document.getElementById('ask-out').getBoundingClientRect(); return r.top >= Math.max(b.top, 0) - 1 && r.bottom <= Math.min(b.bottom, innerHeight) + 1; }), 8000, 100).catch(() => null);
  observe('N-10-first-card-before-the-click', firstCardBefore);
  check('N-10', scrolledBack === true && new Set(ids.cards).size === ids.cards.length && ids.cards.some((i) => i.startsWith('ask-claim-1-')) && ids.cards.some((i) => i.startsWith('ask-claim-2-')) && ids.hrefs.every((h) => ids.cards.includes(h.slice(1))) && second === 'ask-claim-2-1',
    `two answers in one thread keep their own claim cards (${ids.cards.join(', ')}); a citation of the second answer leads to ${second}, and one of the first answer (its card was ${firstCardBefore.aboveThePanel ? 'above the panel' : firstCardBefore.belowThePanel ? 'below the panel' : 'already inside the panel'}) brings its card into the panel (${scrolledBack})`);

  // ============================================================================================ API-10 a model other than the default
  await openConfigure();
  await setModelField(OTHER_MODEL);
  await shot('R-10-configure-model');
  await saveConfiguration();
  frame = await reloadFrame();
  const t10 = Date.now(); // the model line is written when the page's status command returns, after the form is ready: wait for the state the new setting changes
  await waitFor('the model line to name the new model', async () => (await readResult(frame)).modelLines.some((l) => /other-model/.test(l)), 20000, 250).catch(() => undefined);
  const statusDelay = Date.now() - t10;
  const home10 = await readResult(frame);
  observe('R-10-status-delay-ms', { afterFrameReady: statusDelay });
  check('R-10a', home10.modelLines.length >= 2 && home10.modelLines.every((l) => /other-model/.test(l) && !/Nemotron/.test(l)), `after the owner sets ${OTHER_MODEL}, the page names that model where the hackathon page named Nemotron: ${JSON.stringify(home10.modelLines)}`);
  await shot('R-10-home-other-model');
  const before10 = records().length;
  const other = await runDossier(frame, 'KRAS', 'pancreatic cancer');
  const sent = records().slice(before10).filter((r) => r.kind !== 'models' && r.kind !== 'embeddings').map((r) => r.model);
  check('R-10b', other.error === '' && other.claims > 0 && sent.length >= 3 && sent.every((m) => m === OTHER_MODEL) && other.notes.concat(other.steps).concat([other.meta]).some((t) => /other-model/.test(t)) && !other.notes.some((t) => /Nemotron/.test(t)),
    `the model sent on every request is ${OTHER_MODEL} (${sent.length} requests) and the run's text names it: notes ${JSON.stringify(other.notes)}, metrics ${JSON.stringify(other.meta)}`);
  await shot('R-10-run-other-model');
  await openConfigure();
  await setModelField(DEFAULT_MODEL);
  await saveConfiguration();
  frame = await reloadFrame();
  await sleep(Math.max(2500, 4 * statusDelay)); // the shipped wording is the page's own markup, so there is no change to wait for: give the status command several times the delay it took above
  const back = await readResult(frame);
  check('R-10c', back.modelLines.length >= 2 && back.modelLines.every((l) => /Nemotron/.test(l)), `with the default model set again the shipped Nemotron wording returns: ${JSON.stringify(back.modelLines)}`);

  // ============================================================================================ API-06 (continued) the key removed while the page is open
  await openConfigure();
  await page.click(test('application-configuration-secret-remove-nebiusApiKey'));
  await saveConfiguration();
  const removedState = await waitFor('the panel to show the key as not set', async () => { const t = await secretState('nebiusApiKey'); return /not set/i.test(t) ? t : false; }, 20000).catch(async () => secretState('nebiusApiKey'));
  const issue = await hostText(test('application-configuration-issue-nebiusApiKey')).catch(() => '');
  const vaultAfterRemove = await vault().catch((error) => ({ count: -1, ids: [String(error.message).slice(0, 100)] }));
  observe('R-06e-state', { stateText: removedState, issue, reloadEnabled: await page.locator(test('application-immersive-reload')).first().isEnabled() });
  check('R-06e', vaultAfterRemove.count === 0 && /not set/i.test(`${removedState} ${issue}`), `Remove on the setup panel removes the vault entry (${vaultAfterSave.count} -> ${vaultAfterRemove.count}) and the panel says: state ${JSON.stringify(removedState)}, ${JSON.stringify(issue)}`);
  await shot('R-06-key-removed');
  // the host disables Reload while the required key is missing, so the page that is open stays open: it is the one a person would be using
  const setupBefore06 = await setupNoteShown(frame);
  const before06 = records().length;
  const refused = await runDossier(frame, 'KRAS', 'pancreatic cancer');
  await sleep(2000); // the status is read again after the refusal, in the background
  const noteAfter = await frame.evaluate(() => ({ setupNote: !document.getElementById('setup-note').hidden }));
  await shot('R-06-run-refused-no-key');
  check('N-11', setupBefore06 === false && noteAfter.setupNote === true && refused.error === KEY_MSG('run a dossier'), `AC-004, AC-005: with the key removed while the page is open, a run is refused with ${JSON.stringify(refused.error)} and the setup note, hidden until then (${setupBefore06 ? 'shown' : 'hidden'}), is shown right after the refusal (${noteAfter.setupNote})`);
  check('R-06f', /Nebius Token Factory API key in Proofline's settings \(the setup page\)/.test(refused.error) && refused.claims === 0 && records().slice(before06).length === 0,
    `with the key removed a run is refused with the message naming the setup page, no model request is made, the page does not hang: ${JSON.stringify(refused.error)} (setup note shown after the refusal: ${noteAfter.setupNote})`);
  const ex2 = await (async () => { await frame.getByText('KRAS · pancreatic cancer').first().click(); await waitFor('the example', async () => (await frame.evaluate(() => document.querySelectorAll('.claim').length)) > 0, 30000); return readResult(frame); })();
  check('R-07e', ex2.claims > 0, `without a key the saved examples still work (${ex2.claims} claims)`);
  await shot('R-07-example-no-key');
  // ---- API-07 (autobyteus-59) N-12: with no key, a saved example: reading its full text and asking a question each name their action
  await frame.evaluate(() => document.getElementById('ask-open').click());
  await waitFor('the chat panel', () => frame.evaluate(() => !document.getElementById('ask').hidden), 15000);
  await frame.evaluate(() => document.querySelector('.chat-chip').click());
  const ftMsg = await waitFor('the full-text refusal', () => frame.evaluate(() => { const t = document.getElementById('ft-status').textContent; return /^Enter your/.test(t) ? t : null; }), 30000, 250).catch(() => null);
  const askMsg = await waitFor('the question refusal', () => frame.evaluate(() => document.querySelector('#ask-out .chat-note')?.textContent ?? null), 30000, 250).catch(() => null);
  const noteAfterAsk = await setupNoteShown(frame);
  await shot('N-12-refusals-no-key');
  await frame.locator('#ask-close').click();
  await waitFor('the chat to close', () => frame.evaluate(() => document.getElementById('ask-backdrop').hidden), 8000, 100);
  check('N-12', ftMsg === KEY_MSG('read full papers') && askMsg?.replace(/^!/, '') === KEY_MSG('ask a question') && noteAfterAsk === true, `AC-004: reading full text with no key says ${JSON.stringify(ftMsg?.slice(-30))} and the question says ${JSON.stringify(askMsg?.slice(-30))} (each names its action, the code and the settings page are as before); the setup note is up (${noteAfterAsk})`);
  await frame.locator('#nav-view').click();
  await waitFor('the evaluation view without a key', async () => /← Back to the app/.test(await frame.locator('#nav-view').innerText()), 15000);
  const evalNoKey = await waitFor('the evaluation text', async () => { const t = (await frame.locator('body').innerText()).replace(/\s+/g, ' '); return t.length > 1500 ? t : false; }, 30000).catch(async () => (await frame.locator('body').innerText()).replace(/\s+/g, ' '));
  await shot('R-07-evaluation-no-key');
  check('R-07f', evalNoKey.length > 1500 && /Measured|baseline|accuracy|PubMedQA/i.test(evalNoKey), `without a key the evaluation view still works (${evalNoKey.length} characters of text)`);
  await openConfigure();
  await typeKey(FAKE_KEY);
  await saveConfiguration();
  const reSet = await waitFor('the key shows as set again', async () => /^Set$/.test(await secretState('nebiusApiKey')), 30000).catch(() => false);
  check('R-06g', reSet && (await vault()).count === 1, 'the key is entered again (the fake value): the panel shows Set and the vault holds one entry');
  // ---- API-07 (autobyteus-59) N-13..N-15: the key is set again while the page is open
  await frame.locator('#nav-view').click();
  await waitFor('the home view', async () => /How we measure/.test(await frame.locator('#nav-view').innerText()), 15000);
  const noteStillShown13 = await setupNoteShown(frame);
  observe('N-13-note-after-key-set-again', { shownBeforeAnyRefusal: noteStillShown13, note: 'the page reads the status at load and after a key refusal only, so an open page keeps the note until one of them' });
  frame = await reloadFrame(); // the status is read again when the page loads
  await sleep(2000);
  const noteAfterReload13 = await setupNoteShown(frame);
  check('N-13', noteAfterReload13 === false, `AC-005 (second half): with the key set again and the page loaded again (the status read at load) the setup note is ${noteAfterReload13 ? 'still shown' : 'hidden'}; before the reload, with the page left open and no refusal, it was ${noteStillShown13 ? 'still shown' : 'hidden'}`);
  await shot('N-13-note-hidden-after-reload');
  const recordsBefore14 = records().length;
  const sealed = await tamperVault('corrupt');
  let unreadable; let noteWhileUnreadable;
  try {
    unreadable = await runDossier(frame, 'KRAS', 'pancreatic cancer');
    await sleep(2000); // the status is read again after the refusal, in the background
    noteWhileUnreadable = await setupNoteShown(frame);
    await shot('N-14-key-unreadable');
  } finally { await tamperVault('restore', sealed); }
  observe('N-14-key-unreadable', { entries: sealed.length, error: unreadable?.error ?? null, noteShownBefore: noteAfterReload13, noteShownAfter: noteWhileUnreadable });
  check('N-14', sealed.length === 1 && /^Proofline cannot read your key right now\./.test(unreadable?.error ?? '') && records().length === recordsBefore14 && noteAfterReload13 === false && noteWhileUnreadable === true, `AC-004 (KEY_UNAVAILABLE): with the vault entry unreadable (the scratch node's own vault, restored right after) a run is refused with ${JSON.stringify(unreadable?.error)} and reaches no model service; the setup note was ${noteAfterReload13 ? 'shown' : 'hidden'} before and is ${noteWhileUnreadable ? 'shown' : 'hidden'} after it`);
  // After the vault entry is restored in the database: what the running node does next. The node's own vault marks itself CORRUPT when it meets an entry it cannot decrypt
  // (secret-management-service.js resolveForUse -> markCorrupt) and keeps that state until the node starts again; this was seen in the first run of this probe (autobyteus-59, run 3).
  // So the contract checked here is the one Proofline owns: every run is refused with the same clear message, reaches no model service, and the page stays usable; the recovery is the restart (R-06h, R-06i, N-16).
  const refusalsAfterRestore = [];
  for (let attempt = 1; attempt <= 3; attempt += 1) {
    const recordsAtStart = records().length;
    const again = await runDossier(frame, 'KRAS', 'pancreatic cancer');
    refusalsAfterRestore.push({ attempt, error: again.error, reachedModelService: records().length > recordsAtStart, at: new Date().toISOString() });
    await sleep(4000);
  }
  observe('N-15-runs-after-the-entry-is-restored', refusalsAfterRestore);
  check('N-15', refusalsAfterRestore.every((a) => /^Proofline cannot read your key right now\./.test(a.error) && !a.reachedModelService), `the node's vault keeps refusing until the node starts again (3 runs, the entry restored in the database): each is refused with the same message and none reaches the model service`);
  await shot('N-15-still-refused-until-restart');

  // ============================================================================================ API-06 (continued) a node restart keeps the configuration
  const pidsBefore = [...readWorkerLog('worker.stderr.log').matchAll(/preload\] pid (\d+)/g)].map((m) => m[1]);
  await page.evaluate(() => window.electronAPI.restartServer()).catch(() => undefined);
  await sleep(4000);
  page = await waitFor('the window after the restart', () => browser.contexts()[0].pages()[0], 120000, 500);
  credential = null;
  await waitFor('the node to answer again', async () => { try { const r = await fetch(`${backend}/rest/health`); return r.status < 500; } catch { return false; } }, 180000, 1000);
  await page.reload().catch(() => undefined);
  await waitFor('the credential again', async () => credential, 120000, 500).catch(() => undefined);
  await waitFor('Applications after the restart', async () => (await applications()).some((a) => a.localApplicationId === 'proofline'), 180000, 1000);
  await page.evaluate(() => { location.hash = '#/applications'; });
  await page.locator('text=Proofline').first().click();
  await page.waitForSelector(test('application-configuration-section'), { timeout: 90000 });
  check('R-06h', /^Set$/.test(await secretState('nebiusApiKey')), 'after a node restart the application is still installed and the key still shows as set');
  await shot('R-06-after-restart');
  await page.click('button:has-text("Enter application")');
  frame = await frameReady();
  await sleep(2000);
  const noteAfterRestart = await setupNoteShown(frame);
  const afterRestart = await runDossier(frame, 'KRAS', 'pancreatic cancer');
  const pidsAfter = [...readWorkerLog('worker.stderr.log').matchAll(/preload\] pid (\d+)/g)].map((m) => m[1]);
  check('R-06i', afterRestart.error === '' && afterRestart.claims > 0 && new Set(pidsAfter).size > new Set(pidsBefore).size, `the first run after the restart works on a new worker (worker pids before ${[...new Set(pidsBefore)].join(',')}, after ${[...new Set(pidsAfter)].join(',')}): ${afterRestart.claims} claims`);
  await shot('R-06-run-after-restart');
  check('N-16', noteAfterRestart === false && afterRestart.error === '', `after the node starts again the key reads again: the setup note is ${noteAfterRestart ? 'shown' : 'hidden'} at load and the first run works (${afterRestart.claims} claims)`);

  // ============================================================================================ API-11 where the fake key is, and is not
  const all = records();
  const modelRequests = all.filter((r) => ['models', 'planner', 'writer', 'answer', 'embeddings'].includes(r.kind));
  check('R-11a', modelRequests.length > 20 && modelRequests.every((r) => r.authorizationIsExpectedKey), `the stand-in received ${modelRequests.length} requests and the Authorization header carried exactly the fake key on every one`);
  check('R-11b', all.every((r) => !r.keyInBody && !r.keyInUrl && r.keyInOtherHeaderNames.length === 0), 'the key was in no request body, no URL and no other header of any request that reached the stand-in');
  const kinds = [...new Set(keyHits.map((h) => `${h.method} ${h.route}${h.operation ? ` (${h.operation})` : ''}`))];
  observe('R-11-renderer-key-hits', { requestsSeen: traffic.requests, frameRequests: traffic.frameRequests, wsFrames: traffic.wsFrames, hits: kinds });
  check('R-11c', keyHits.length >= 1 && keyHits.length <= 3 && keyHits.every((h) => h.method === 'PUT' && h.inBody && /^\/rest\/applications\/[^/]+\/configuration$/.test(h.route)), `in everything the renderer sent to the node (${traffic.requests} requests, ${traffic.wsFrames} WebSocket frames) the fake key is only in the owner's own configuration saves, PUT /rest/applications/<id>/configuration (${keyHits.length} request(s): the first entry and the re-entry): ${JSON.stringify(kinds)}`);
  const logRoots = [path.join(dataRoot, 'server-data/logs'), path.join(dataRoot, 'logs'), path.join(dataRoot, 'server-data/applications')];
  const wl = await filesContaining(logRoots.filter((r) => fsSync.existsSync(r)), FAKE_KEY);
  const launcherLogs = await filesContaining([path.dirname(instance.logPath)], FAKE_KEY);
  observe('R-11-logs', { scannedFiles: wl.scanned + launcherLogs.scanned, filesWithKey: [...wl.hits, ...launcherLogs.hits].map((p) => p.replace(dataRoot, '<data-root>')) });
  check('R-11d', wl.hits.length === 0 && launcherLogs.hits.length === 0, `the fake key is in none of the ${wl.scanned + launcherLogs.scanned} files of the node's logs, the application's worker logs and the launcher's log`);
  const pkgBytes = await fs.readFile(packageFile);
  check('R-11e', !pkgBytes.includes(Buffer.from(FAKE_KEY)), 'the fake key is not in the package file (as a compressed archive; the unpacked package is searched by the key scan of API-03)');
  const whole = await filesContaining([dataRoot], FAKE_KEY);
  observe('R-11-data-root', { scannedFiles: whole.scanned, filesHoldingTheKeyBytes: whole.hits.map((p) => p.replace(dataRoot, '<data-root>')) });
  check('R-11f', whole.hits.length === 0 || whole.hits.every((p) => /\.db$|\.db-wal$|secret|vault/i.test(p)), `the fake key's bytes appear in ${whole.hits.length} of ${whole.scanned} files under the data root: ${JSON.stringify(whole.hits.map((p) => p.replace(dataRoot, '<data-root>')))} (the vault's own store is the only place allowed)`);
  const envFile = await fs.readFile(path.join(dataRoot, 'server-data/.env'), 'utf8').catch(() => '');
  observe('R-11-env-keys', envFile.split('\n').map((l) => l.split('=')[0]).filter(Boolean));
  evidence.result = evidence.softFailures.length === 0 ? 'Pass' : 'Fail';
} catch (error) {
  evidence.error = scrub(error?.stack || String(error));
  console.log(`ERROR ${evidence.error.split('\n')[0]}`);
  await shot('R-node-error');
} finally {
  try { await browser?.close(); } catch { /* attached browser */ }
  await stopStandIn().catch(() => undefined);
  if (instance && !attachFile) {
    const stopped = await launcher(['stop', instance.instanceId]).catch((error) => ({ json: { ok: false, error: String(error) } }));
    evidence.stop = stopped.json?.ok ?? false;
  }
  evidence.finishedAt = new Date().toISOString();
  await fs.writeFile(path.join(outputDir, 'result.json'), scrub(evidence));
  console.log(`${evidence.result}: ${path.join(outputDir, 'result.json')}`);
  process.exit(evidence.result === 'Pass' ? 0 : 1);
}
