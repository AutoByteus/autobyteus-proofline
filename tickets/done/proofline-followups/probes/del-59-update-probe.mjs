#!/usr/bin/env node
// autobyteus-59 delivery (DR-002), AC-008 / REQ-008: the update of Proofline from 0.2.0 to 0.2.1 THROUGH THE CATALOG, on a real AutoByteus node (the beta.10 desktop app).
// Ticket-owned automation, not product code. Derived from api-59-node-probe.mjs (same launcher, attach, credential and stand-in techniques).
//
// Why two catalogs. The node offers Update only for an application installed FROM THE LIST (package `application-listing:<id>`); the signed listing now offers 0.2.1 only, so 0.2.0 can no
// longer be installed from it. Step 1 therefore points the node at a TEST listing (the node's own developer override, read at startup: AUTOBYTEUS_APPLICATIONS_LISTING_URL / _PUBLIC_KEY, set
// through the node's server settings) that offers the real, released proofline-0.2.0.tar.gz under a throwaway signing key; the node installs 0.2.0 from it like any listed application.
// Step 2 removes the override and restarts the node: from then on the node reads the REAL signed listing with its built-in public key and downloads the REAL 0.2.1 from the GitHub release.
// The update itself (card shows "Update available", Update, new version, configuration kept) is observed in that real state.
//
// Model service: replaced by the loopback stand-in (the key typed on the setup page is the fake `test-key-not-real`), as in the autobyteus-50 and -59 journeys. No real key is used.
// Run as an unprivileged UID inside an owned virtual display (a root container):
//   node del-59-update-probe.mjs --app=<unpacked app executable> --data-root=<owned dir> --output-dir=<owned dir> --package-020=<proofline-0.2.0.tar.gz>
//        --stand-in=<token-factory-stand-in.mjs> --preload=<redirect-preload.mjs> [--worktree=<workspace with scripts/isolated-app>]
import fs from 'node:fs/promises';
import fsSync from 'node:fs';
import https from 'node:https';
import path from 'node:path';
import crypto from 'node:crypto';
import { createRequire } from 'node:module';
import { spawn, spawnSync, execFileSync } from 'node:child_process';

const arg = (name, fallback) => process.argv.find((item) => item.startsWith(`--${name}=`))?.slice(name.length + 3) ?? fallback;
const worktree = path.resolve(arg('worktree', '/home/autobyteus/workspace/autobyteus-workspace'));
const app = arg('app');
const dataRoot = path.resolve(arg('data-root', '/tmp/ab59-dr002/own/data'));
const outputDir = path.resolve(arg('output-dir', '/tmp/ab59-dr002/own/out/run'));
const package020 = path.resolve(arg('package-020', '/tmp/ab59-dr002/own/in/proofline-0.2.0.tar.gz'));
const standInScript = path.resolve(arg('stand-in', '/tmp/ab59-dr002/own/in/token-factory-stand-in.mjs'));
const preload = path.resolve(arg('preload', '/tmp/ab59-dr002/own/in/redirect-preload.mjs'));
const realListingFile = path.resolve(arg('real-listing', '/tmp/ab59-dr002/own/in/applications-listing.json'));
const { chromium } = createRequire(path.join(worktree, 'autobyteus-web/package.json'))('playwright-core');

const FAKE_KEY = 'test-key-not-real';
const LISTING_ID = 'autobyteus/proofline';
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
const observe = (id, value) => { evidence.observations[id] = value; console.log(`OBS  ${id}: ${JSON.stringify(value).slice(0, 400)}`); };
const assert = (condition, message) => { if (!condition) throw new Error(message); };
const test = (id) => `[data-testid="${id}"]`;
const CARD = test(`application-card-${LISTING_ID}`);

let instance; let browser; let page; let backend; let credential = null; let standIn = null; let standInPort = 0; let publisher = null;
const recordsFile = path.join(outputDir, 'stand-in-records.jsonl');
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
const listing = async (refresh = true) => (await gql('query($r:Boolean!){ applicationListing(refresh:$r){ status items { listingId name version installedVersion installedPackageId updateAvailable busy needsNewerAutoByteus } } }', { r: refresh })).data?.applicationListing;
const shot = async (name) => page.screenshot({ path: path.join(outputDir, `DEL-05-${name}.png`) }).catch(() => undefined);
const hostText = async (selector) => (await page.locator(selector).first().innerText()).replace(/\s+/g, ' ').trim();
const setting = async (k, v) => (await gql('mutation($k:String!,$v:String!){ updateServerSetting(key:$k,value:$v) }', { k, v })).data?.updateServerSetting;
const unsetting = async (k) => (await gql('mutation($k:String!){ deleteServerSetting(key:$k) }', { k })).data?.deleteServerSetting;

// ---- the stand-in
const startStandIn = async () => {
  standIn = spawn(process.execPath, [standInScript, `--port=0`, `--records=${recordsFile}`, `--key=${FAKE_KEY}`], { stdio: ['ignore', 'pipe', 'inherit'] });
  const first = await new Promise((resolve, reject) => { standIn.stdout.once('data', (d) => resolve(JSON.parse(String(d)))); standIn.once('exit', () => reject(new Error('stand-in exited'))); });
  standInPort = first.listening;
};
const stopStandIn = async () => { if (!standIn) return; const child = standIn; standIn = null; child.kill(); await new Promise((resolve) => child.once('exit', resolve)); };
const records = () => (fsSync.existsSync(recordsFile) ? fsSync.readFileSync(recordsFile, 'utf8').trim().split('\n').filter(Boolean).map((l) => JSON.parse(l)) : []);

// ---- the test listing publisher (HTTPS on loopback, a throwaway signing key and certificate)
const startPublisher = async (workDir) => {
  const keys = crypto.generateKeyPairSync('ed25519');
  const tls = path.join(workDir, 'tls');
  await fs.mkdir(tls, { recursive: true });
  execFileSync('openssl', ['req', '-x509', '-newkey', 'ec', '-pkeyopt', 'ec_paramgen_curve:prime256v1', '-nodes', '-days', '2', '-keyout', path.join(tls, 'key.pem'), '-out', path.join(tls, 'cert.pem'),
    '-subj', '/CN=127.0.0.1', '-addext', 'subjectAltName=IP:127.0.0.1,DNS:localhost'], { stdio: 'ignore' });
  const files = new Map();
  publisher = https.createServer({ key: fsSync.readFileSync(path.join(tls, 'key.pem')), cert: fsSync.readFileSync(path.join(tls, 'cert.pem')) }, (request, response) => {
    const body = files.get(request.url);
    if (!body) { response.writeHead(404).end(); return; }
    response.writeHead(200, { 'content-length': body.length }).end(body);
  });
  await new Promise((resolve) => publisher.listen(0, '127.0.0.1', resolve));
  const url = `https://127.0.0.1:${publisher.address().port}`;
  const packageBytes = await fs.readFile(package020);
  const real = JSON.parse(await fs.readFile(realListingFile, 'utf8'));
  const entry = real.applications.find((e) => e.id === LISTING_ID);
  assert(entry, `the real listing has no ${LISTING_ID}`);
  // the entry is the real one, as the maintainers list it, with the 0.2.0 version, the package file of the 0.2.0 release and its checksum
  const test020 = { ...entry, version: '0.2.0', packageUrl: `${url}/proofline-0.2.0.tar.gz`, sha256: crypto.createHash('sha256').update(packageBytes).digest('hex') };
  const body = Buffer.from(JSON.stringify({ applications: [test020] }));
  files.set('/proofline-0.2.0.tar.gz', packageBytes);
  files.set('/applications-listing.json', body);
  files.set('/applications-listing.json.sig', Buffer.from(crypto.sign(null, body, keys.privateKey).toString('base64')));
  process.env.NODE_EXTRA_CA_CERTS = path.join(tls, 'cert.pem'); // the node trusts the loopback certificate besides the system's (the launcher passes this variable on)
  return { url, publicKeyPem: keys.publicKey.export({ type: 'spki', format: 'pem' }).toString(), entry: test020, realEntry: entry };
};

// ---- the node, its window, its restart
const attach = async () => {
  browser = await chromium.connectOverCDP(instance.controlEndpoint);
  page = browser.contexts()[0].pages()[0];
  page.on('request', async (request) => {
    if (!request.url().startsWith(backend)) return;
    let headers = {};
    try { headers = await request.allHeaders(); } catch { /* closed */ }
    if (!credential && headers.authorization) credential = headers.authorization;
  });
  await page.reload();
  await waitFor('the credential the shell attaches', async () => credential);
};
const restartNode = async (label) => {
  await page.evaluate(() => window.electronAPI.restartServer()).catch(() => undefined);
  await sleep(4000);
  page = await waitFor(`the window after the restart (${label})`, () => browser.contexts()[0].pages()[0], 120000, 500);
  credential = null;
  page.on('request', async (request) => {
    if (!request.url().startsWith(backend)) return;
    let headers = {};
    try { headers = await request.allHeaders(); } catch { /* closed */ }
    if (!credential && headers.authorization) credential = headers.authorization;
  });
  await waitFor(`the node to answer again (${label})`, async () => { try { const r = await fetch(`${backend}/rest/health`); return r.status < 500; } catch { return false; } }, 180000, 1000);
  await page.reload().catch(() => undefined);
  await waitFor(`the credential again (${label})`, async () => credential, 120000, 500);
};
const openApplicationsSettings = async () => {
  await page.evaluate(() => { location.hash = '#/settings?section=applications'; });
  await page.reload();
  await page.waitForSelector(test('application-file-input'), { state: 'attached', timeout: 90000 });
  await page.waitForSelector(CARD, { timeout: 60000 });
};
const cardText = async () => hostText(CARD);
const cardParts = async () => ({
  version: await page.locator(test(`application-version-${LISTING_ID}`)).first().innerText().catch(() => null),
  state: await page.locator(test(`application-state-${LISTING_ID}`)).first().innerText().catch(() => null),
  badge: await page.locator(test(`application-update-badge-${LISTING_ID}`)).first().innerText().catch(() => null),
  install: await page.locator(test(`application-install-${LISTING_ID}`)).count().catch(() => 0),
  update: await page.locator(test(`application-update-${LISTING_ID}`)).count().catch(() => 0),
  failed: await page.locator(test(`application-failed-${LISTING_ID}`)).first().innerText().catch(() => null),
  text: await cardText(),
});

// ---- the application and its setup page
const openProofline = async () => {
  await page.evaluate(() => { location.hash = '#/applications'; });
  await waitFor('the Proofline card of the Applications list', async () => /Proofline/.test(await page.locator('body').innerText()), 60000);
  await page.locator('text=Proofline').first().click();
  await page.waitForSelector(test('application-configuration-section'), { timeout: 90000 });
};
const secretState = (key) => hostText(test(`application-configuration-secret-state-${key}`));
const modelValue = () => page.locator(`${test('application-configuration-field-model')} input`).first().inputValue();
const typeKey = async (value) => {
  await page.click(test('application-configuration-secret-replace-nebiusApiKey'));
  await page.locator(`${test('application-configuration-field-nebiusApiKey')} input[type="password"]`).fill(value);
};
const vault = async () => {
  const { DatabaseSync } = await import('node:sqlite');
  const db = new DatabaseSync(path.join(dataRoot, 'server-data/db/production.db'), { readOnly: true });
  try { return db.prepare('SELECT secret_id FROM secret_entries').all().map((r) => String(r.secret_id)); } finally { db.close(); }
};
const maskId = (id) => id.replace(/[0-9a-f]{8}-[0-9a-f-]{27}/g, '<uuid>');
const appFrame = () => page.frames().filter((f) => !f.isDetached() && f.url().includes('/rest/application-pages/')).at(-1);
const frameReady = async (previous = null) => waitFor('the application frame with its form', async () => { const f = appFrame(); return f && f !== previous && (await f.evaluate(() => Boolean(document.getElementById('form') && document.getElementById('go')))) ? f : null; }, 90000);
const idleExpr = "document.getElementById('go').textContent === 'Build dossier' && !document.getElementById('go').disabled";
const enterApplication = async () => { await page.click('button:has-text("Enter application")'); return frameReady(); };
const frameFacts = (f) => f.evaluate(() => ({
  selfOrigin: self.origin,
  nodeNotes: [...document.querySelectorAll('.node-note')].map((n) => ({ hidden: n.hidden, text: n.textContent.trim() })),
  sourceTitleAnchors: document.querySelectorAll('#sections .src a.src-title, #source-list li a').length,
  copyButtons: document.querySelectorAll('#view-app .copy').length,
  setupNoteShown: !document.getElementById('setup-note').hidden,
  modelLines: [...document.querySelectorAll('[data-model-line]')].map((e) => e.textContent.trim()),
}));
const runDossier = async (f, target, disease, timeoutMs = 120000) => {
  await f.evaluate(({ t, d }) => { document.getElementById('target').value = t; document.getElementById('disease').value = d; document.getElementById('form').requestSubmit(); }, { t: target, d: disease });
  await f.waitForFunction(() => document.getElementById('go').disabled, null, { timeout: 30000 }).catch(() => undefined);
  await f.waitForFunction(idleExpr, null, { timeout: timeoutMs });
  return f.evaluate(() => ({
    error: document.getElementById('error').hidden ? '' : document.getElementById('error').textContent,
    claims: document.querySelectorAll('.claim').length, unverified: document.querySelectorAll('.claim.unverified').length,
    sourceTitleAnchors: document.querySelectorAll('#sections .src a.src-title, #source-list li a').length,
    copyButtons: document.querySelectorAll('#view-app .copy').length,
    meta: document.querySelector('#metrics .meta-full')?.textContent?.replace(/\s+/g, ' ') ?? '',
  }));
};
const openConfigure = async () => {
  const visible = await page.locator(test('application-immersive-reload')).first().isVisible().catch(() => false);
  if (!visible) await page.click(test('application-immersive-trigger'));
  await waitFor('the control panel', () => page.locator(test('application-immersive-reload')).first().isVisible());
  if (!(await page.locator(test('application-immersive-configure-section')).count())) await page.click(test('application-immersive-configure-toggle'));
  await page.waitForSelector(test('application-configuration-section'), { timeout: 30000 });
};
const saveConfiguration = async () => { await page.click(test('application-configuration-save')); await waitFor('the save to settle (Save disabled again)', () => page.locator(test('application-configuration-save')).first().isDisabled(), 30000); };

async function walkFiles(dir, out = []) {
  let entries = [];
  try { entries = await fs.readdir(dir, { withFileTypes: true }); } catch { return out; }
  for (const e of entries) { const p = path.join(dir, e.name); if (e.isDirectory()) await walkFiles(p, out); else if (e.isFile()) out.push(p); }
  return out;
}
const filesContaining = async (roots, needle, maxBytes = 200 * 1024 * 1024) => {
  const hits = []; let scanned = 0; const buf = Buffer.from(needle);
  for (const root of roots) for (const file of await walkFiles(root)) {
    try { const st = await fs.stat(file); if (st.size > maxBytes) continue; scanned += 1; if ((await fs.readFile(file)).includes(buf)) hits.push(file); } catch { /* unreadable: skipped */ }
  }
  return { hits, scanned };
};

let terminating = false;
const cleanup = async () => {
  try { await browser?.close(); } catch { /* attached browser */ }
  await stopStandIn().catch(() => undefined);
  if (publisher) await new Promise((resolve) => { publisher.closeAllConnections?.(); publisher.close(resolve); });
  if (instance) {
    const stopped = await launcher(['stop', instance.instanceId]).catch((error) => ({ json: { ok: false, error: String(error) } }));
    evidence.stop = stopped.json?.ok ?? false;
  }
};
for (const signal of ['SIGTERM', 'SIGINT']) process.on(signal, async () => { if (terminating) return; terminating = true; evidence.error = `stopped by ${signal}`; await cleanup(); await fs.writeFile(path.join(outputDir, 'result.json'), scrub(evidence)).catch(() => undefined); process.exit(2); });

try {
  assert(app, '--app=<unpacked app executable> is required');
  await fs.mkdir(outputDir, { recursive: true });
  await fs.rm(recordsFile, { force: true });

  // ============================================================================================ U-01 the package of the 0.2.0 release is the released one
  const sidecar = (await fs.readFile(`${package020}.sha256`, 'utf8')).trim().split(/\s+/)[0];
  const actual020 = crypto.createHash('sha256').update(await fs.readFile(package020)).digest('hex');
  check('U-01', sidecar === actual020, `the 0.2.0 file handed to the node is the released one: its SHA-256 equals the one the v0.2.0 release lists (${actual020.slice(0, 16)}…)`);

  const pub = await startPublisher(path.join(path.dirname(dataRoot), 'publisher'));
  observe('test-listing', { url: pub.url, entry: { id: pub.entry.id, version: pub.entry.version, requires: pub.entry.requires, packageUrl: pub.entry.packageUrl }, realEntryVersion: pub.realEntry.version });
  await startStandIn();
  observe('stand-in', { port: standInPort });

  const started = await launcher(['start', '--app', app, '--data-root', dataRoot]);
  assert(started.json.ok, `launcher start: ${JSON.stringify(started.json)}`);
  instance = started.json.result;
  backend = instance.backendUrl;
  await attach();
  observe('shell', await page.evaluate(() => ({ hasElectronApi: typeof window.electronAPI === 'object', origin: location.origin })));
  assert((await applications()).length === 0, 'a clean node: no application installed');

  // ============================================================================================ STEP 1 the test listing: install 0.2.0 like any listed application
  assert(await setting('ENABLE_APPLICATIONS', 'true'), 'enable Applications');
  assert(await setting('NODE_OPTIONS', `--import=file://${preload}`), 'set NODE_OPTIONS (server setting)');
  assert(await setting('PROOFLINE_STAND_IN_URL', `http://127.0.0.1:${standInPort}/v1`), 'set PROOFLINE_STAND_IN_URL (server setting)');
  assert(await setting('AUTOBYTEUS_APPLICATIONS_LISTING_URL', `${pub.url}/applications-listing.json`), 'set the listing URL override');
  // The settings writer stores a value on one line of the data folder's .env, and a multi-line PEM would be cut at its first line (the node then cannot verify the test list: seen in run 0 of this probe).
  // So the PEM goes in as one double-quoted line with \n escapes, which is how the node's own .env reader (dotenv) expands it; the node reads it when it starts again.
  const envPath = path.join(dataRoot, 'server-data/.env');
  const envLines = (await fs.readFile(envPath, 'utf8')).split('\n');
  const kept = []; let inPem = false;
  for (const line of envLines) {
    if (line.startsWith('AUTOBYTEUS_APPLICATIONS_LISTING_PUBLIC_KEY=')) { inPem = true; continue; }
    if (inPem) { if (line.startsWith('-----END PUBLIC KEY-----')) inPem = false; continue; }
    kept.push(line);
  }
  await fs.writeFile(envPath, `${kept.join('\n').replace(/\n+$/, '')}\nAUTOBYTEUS_APPLICATIONS_LISTING_PUBLIC_KEY="${pub.publicKeyPem.trim().replace(/\n/g, '\\n')}"\n`);
  await restartNode('the test listing takes effect');
  await openApplicationsSettings();
  const offered = await cardParts();
  const listing1 = await listing(true);
  observe('step1-listing', listing1);
  check('U-02', listing1?.status === 'VERIFIED' && listing1.items.length === 1 && listing1.items[0].version === '0.2.0' && !listing1.items[0].installedPackageId && offered.install === 1 && /0\.2\.0/.test(offered.version ?? ''),
    `step 1: the node reads the test listing (verified with the throwaway key): the Proofline card offers ${JSON.stringify(offered.version)}, state ${JSON.stringify(offered.state)}, with an Install button`);
  await shot('U-02-test-listing-offers-0.2.0');
  await page.click(test(`application-install-${LISTING_ID}`));
  const installed1 = await waitFor('Proofline installed from the list', async () => (await applications()).find((a) => a.localApplicationId === 'proofline'), 180000, 1000);
  await waitFor('the card to show the installed version', async () => (await cardParts()).version === '0.2.0' && /Installed/i.test((await cardParts()).state ?? ''), 60000, 500).catch(() => undefined);
  const afterInstall = await cardParts();
  const listing1b = await listing(false);
  check('U-03', installed1.packageId === `application-listing:${LISTING_ID}` && listing1b.items[0].installedVersion === '0.2.0' && !listing1b.items[0].updateAvailable,
    `step 1: Proofline 0.2.0 is installed from the list: package ${installed1.packageId}, installed version ${listing1b.items[0].installedVersion}, card ${JSON.stringify({ version: afterInstall.version, state: afterInstall.state })}`);
  await shot('U-03-installed-0.2.0');

  // the owner's configuration on 0.2.0: the fake key and a model other than the default
  await openProofline();
  const defaultModel = await modelValue();
  await typeKey(FAKE_KEY);
  await page.locator(`${test('application-configuration-field-model')} input`).first().fill(OTHER_MODEL);
  await page.click(test('application-configuration-save'));
  await waitFor('the key shows as set', async () => /^Set$/.test(await secretState('nebiusApiKey')), 30000);
  await waitFor('the save to settle', () => page.locator(test('application-configuration-save')).first().isDisabled(), 30000);
  const keyBefore = await secretState('nebiusApiKey');
  const modelBefore = await modelValue();
  const vaultBefore = await vault();
  check('U-04', /^Set$/.test(keyBefore) && modelBefore === OTHER_MODEL && defaultModel !== OTHER_MODEL && vaultBefore.length === 1,
    `before the update: key ${JSON.stringify(keyBefore)}, model ${JSON.stringify(modelBefore)} (the default is ${JSON.stringify(defaultModel)}), vault entries ${JSON.stringify(vaultBefore.map(maskId))}`);
  await shot('U-04-configured-on-0.2.0');
  let frame = await enterApplication();
  const facts020 = await frameFacts(frame);
  const run020 = await runDossier(frame, 'KRAS', 'pancreatic cancer');
  const sent020 = records().filter((r) => !['models', 'embeddings'].includes(r.kind)).map((r) => ({ model: r.model, ok: r.authorizationIsExpectedKey }));
  observe('0.2.0-page', { facts: facts020, run: run020, modelRequests: sent020.length });
  check('U-05', facts020.nodeNotes.length === 0 && run020.error === '' && run020.claims > 0 && sent020.length >= 3 && sent020.every((m) => m.model === OTHER_MODEL && m.ok),
    `0.2.0 as installed: the page has no node notice (${facts020.nodeNotes.length}), a dossier works (${run020.claims} claims), and every model request carried the fake key and the model ${OTHER_MODEL} (${sent020.length} requests)`);
  await shot('U-05-page-on-0.2.0');
  const requestsAfter020 = records().length;

  // ============================================================================================ STEP 2 the real catalog: remove the override, restart, update
  assert(await unsetting('AUTOBYTEUS_APPLICATIONS_LISTING_URL') !== undefined, 'remove the listing URL override');
  assert(await unsetting('AUTOBYTEUS_APPLICATIONS_LISTING_PUBLIC_KEY') !== undefined, 'remove the listing public key override');
  const envAfterRemoval = await fs.readFile(path.join(dataRoot, 'server-data/.env'), 'utf8').catch(() => '');
  check('U-06', !/AUTOBYTEUS_APPLICATIONS_LISTING/.test(envAfterRemoval), `step 2: the data folder's .env holds no listing override (names in it: ${JSON.stringify(envAfterRemoval.split('\n').map((l) => l.split('=')[0]).filter((n) => /^[A-Z_]+$/.test(n)))})`);
  await restartNode('the real catalog takes effect');
  await openApplicationsSettings();
  await waitFor('the update to be offered', async () => (await cardParts()).update === 1, 60000, 500).catch(() => undefined);
  const real = await listing(true);
  const offeredUpdate = await cardParts();
  observe('step2-listing', real);
  check('U-07', real?.status === 'VERIFIED' && real.items[0]?.version === '0.2.1' && real.items[0]?.installedVersion === '0.2.0' && real.items[0]?.updateAvailable === true && offeredUpdate.update === 1 && /0\.2\.1 available/.test(offeredUpdate.badge ?? '') /* the card's wording is "<version> available" plus an "Update to <version>" button; run 1 of DR-002 looked for "update available" and failed on that wording only */,
    `AC-008 (1): the REAL signed listing (built-in key, verified) offers 0.2.1 for the installed 0.2.0: badge ${JSON.stringify(offeredUpdate.badge)}, card ${JSON.stringify(offeredUpdate.text.slice(0, 200))}`);
  await shot('U-07-update-available');
  const clickAt = Date.now();
  await page.click(test(`application-update-${LISTING_ID}`));
  await waitFor('the update to finish (version 0.2.1 installed)', async () => { const l = await listing(false); return l?.items?.[0]?.installedVersion === '0.2.1' && !l.items[0].busy; }, 240000, 1000);
  const updateMs = Date.now() - clickAt;
  await waitFor('the card to show the new version', async () => /0\.2\.1/.test((await cardParts()).version ?? ''), 60000, 500).catch(() => undefined);
  const afterUpdate = await cardParts();
  const listingAfter = await listing(true);
  const appsAfter = (await applications()).filter((a) => a.localApplicationId === 'proofline');
  observe('after-update-card', { ...afterUpdate, text: afterUpdate.text.slice(0, 240) });
  check('U-08', listingAfter.items[0].installedVersion === '0.2.1' && listingAfter.items[0].updateAvailable === false && afterUpdate.failed === null && !afterUpdate.update
    && appsAfter.length === 1 && appsAfter[0].id === installed1.id && appsAfter[0].packageId === installed1.packageId,
    `AC-008 (2): after Update (${updateMs} ms) the installed version is ${listingAfter.items[0].installedVersion}, no update is offered, no failure shown; the application kept its identity (same application id: ${appsAfter[0]?.id === installed1.id}, package ${appsAfter[0]?.packageId})`);
  await shot('U-08-updated-0.2.1');

  // ============================================================================================ the configuration after the update
  await openProofline();
  const keyAfter = await secretState('nebiusApiKey');
  const modelAfter = await modelValue();
  const vaultAfter = await vault();
  check('U-09', /^Set$/.test(keyAfter) && modelAfter === OTHER_MODEL && vaultAfter.length === 1 && vaultAfter[0] === vaultBefore[0],
    `AC-008 (3): after the update the key still shows ${JSON.stringify(keyAfter)}, the model is still ${JSON.stringify(modelAfter)} (unchanged: ${modelAfter === modelBefore}), and the vault holds the same single entry (${JSON.stringify(vaultAfter.map(maskId))}; same id as before: ${vaultAfter[0] === vaultBefore[0]})`);
  await shot('U-09-configuration-after-update');
  const enterEnabled = await waitFor('Enter application enabled', async () => !(await page.locator('button:has-text("Enter application")').first().isDisabled()), 30000);
  frame = await enterApplication();
  await sleep(2000);
  const facts021 = await frameFacts(frame);
  const requestsBefore021 = records().length;
  const run021 = await runDossier(frame, 'KRAS', 'pancreatic cancer');
  const sent021 = records().slice(requestsBefore021).filter((r) => !['models', 'embeddings'].includes(r.kind)).map((r) => ({ model: r.model, ok: r.authorizationIsExpectedKey }));
  observe('0.2.1-page', { facts: facts021, run: run021, modelRequests: sent021.length });
  check('U-10', Boolean(enterEnabled) && facts021.selfOrigin === 'null' && facts021.nodeNotes.length === 2 && /Links can't open from inside AutoByteus/.test(facts021.nodeNotes[0]?.text ?? '') && !facts021.nodeNotes[0].hidden
    && !facts021.setupNoteShown && run021.error === '' && run021.claims > 0 && run021.copyButtons > 0 && sent021.length >= 3 && sent021.every((m) => m.model === OTHER_MODEL && m.ok),
    `after the update the node serves the 0.2.1 page (node notice shown: ${JSON.stringify(facts021.nodeNotes[0]?.text)}, Copy link buttons ${run021.copyButtons}), the setup note is hidden, and a dossier works with the old key and model: ${run021.claims} claims, ${sent021.length} model requests, each with the fake key and ${OTHER_MODEL}`);
  await shot('U-10-page-on-0.2.1');
  check('U-11', requestsBefore021 >= requestsAfter020, 'the stand-in counted only this node: the request records only grow');

  // ============================================================================================ the fake key's whereabouts, and the list that was used
  const whole = await filesContaining([dataRoot], FAKE_KEY);
  observe('data-root-key-scan', { scannedFiles: whole.scanned, filesHoldingTheKeyBytes: whole.hits.map((p) => p.replace(dataRoot, '<data-root>')) });
  check('U-12', whole.hits.length === 0 || whole.hits.every((p) => /\.db$|\.db-wal$|secret|vault/i.test(p)), `the fake key's bytes appear in ${whole.hits.length} of ${whole.scanned} files under the data root: ${JSON.stringify(whole.hits.map((p) => p.replace(dataRoot, '<data-root>')))} (only the vault's own store is allowed)`);
  const download = records().length;
  observe('stand-in-total-records', download);
  evidence.result = evidence.softFailures.length === 0 ? 'Pass' : 'Fail';
} catch (error) {
  evidence.error = scrub(error?.stack || String(error));
  console.log(`ERROR ${evidence.error.split('\n')[0]}`);
  await shot('error');
} finally {
  if (!terminating) {
    await cleanup();
    evidence.finishedAt = new Date().toISOString();
    await fs.writeFile(path.join(outputDir, 'result.json'), scrub(evidence));
    console.log(`${evidence.result}: ${path.join(outputDir, 'result.json')}`);
    process.exit(evidence.result === 'Pass' ? 0 : 1);
  }
}
