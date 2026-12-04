// API-08 (autobyteus-59, API/E2E): the devkit's standalone host (real bundle of the page, real backend, NO key), driven by a real Chromium with real clicks.
// The page has its own origin here, so a source title is a link: a real click must open the source in a new tab (noopener); the node notice is hidden; Copy link
// puts the URL on the clipboard; with no key a run, a full-text read and a question each name their action and the setup note is up. The source sites are answered by a
// route stand-in so that nothing leaves this machine.
//   usage: node api-59-standalone.mjs <page url> <output dir>
import { createRequire } from 'node:module';
import { join } from 'node:path';
const { chromium } = createRequire('/home/autobyteus/workspace/autobyteus-workspace/autobyteus-web/package.json')('playwright-core');
const [url, outDir] = process.argv.slice(2);
const KEY = (action) => `Enter your Nebius Token Factory API key in Proofline's settings (the setup page) to ${action}.`;
const HERO = 'A research aid, not medical advice. Public data only, so never enter patient data. AI can be wrong: check the quotes.';
const RESULT = 'A research aid, not medical advice. Public data only; never enter patient data. AI can be wrong: check the quotes and open the sources.';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const results = [];
const check = (id, ok, detail) => { results.push({ id, ok }); console.log(`${ok ? 'PASS' : 'FAIL'} ${id}: ${detail}`); };
const browser = await chromium.launch({ executablePath: '/usr/bin/chromium', headless: true, args: ['--no-sandbox', '--disable-gpu'], env: { ...process.env, DBUS_SESSION_BUS_ADDRESS: 'disabled:' }, timeout: 60000 });
const context = await browser.newContext({ viewport: { width: 1280, height: 900 }, permissions: ['clipboard-read', 'clipboard-write'] });
const problems = [];
try {
  await context.route(/^https:\/\/(www\.uniprot\.org|pubmed\.ncbi\.nlm\.nih\.gov|platform\.opentargets\.org|clinicaltrials\.gov|pmc\.ncbi\.nlm\.nih\.gov)\//, (route) => route.fulfill({ status: 200, contentType: 'text/html', body: '<title>stand-in source page</title><p>stand-in</p>' }));
  const page = await context.newPage();
  page.on('console', (m) => { if (['error', 'warning'].includes(m.type())) problems.push(`${m.type()}: ${m.text()}`); });
  page.on('pageerror', (e) => problems.push(`exception: ${e.message}`));
  await page.goto(url);
  await page.waitForSelector('#form');
  await page.waitForFunction(() => document.querySelectorAll('#examples .chip').length > 0);
  await sleep(800); // the status answer has been applied
  const boot = await page.evaluate(() => ({ own: self.origin === location.origin, notes: [...document.querySelectorAll('.node-note')].map((n) => getComputedStyle(n).display), setupNote: !document.getElementById('setup-note').hidden, notices: [document.querySelector('.notice').textContent.trim(), document.querySelector('.r-notice').textContent.trim()] }));
  check('S-01', boot.own && boot.notes.length === 2 && boot.notes.every((d) => d === 'none') && boot.setupNote && boot.notices[0] === HERO && boot.notices[1] === RESULT, `AC-002: the page has its own origin, the node notice is hidden (${boot.notes.join(', ')}), the two existing notices are unchanged, the setup note is shown (no key): ${JSON.stringify({ own: boot.own, setupNote: boot.setupNote })}`);
  await page.click('#examples .chip');
  await page.waitForFunction(() => document.querySelectorAll('#sections .claim').length > 0);
  const view = await page.evaluate(() => ({
    claims: document.querySelectorAll('#sections .claim').length, links: [...document.querySelectorAll('#sections .src a')].map((a) => ({ href: a.getAttribute('href'), target: a.target, rel: a.rel })),
    plain: document.querySelectorAll('#view-app .src-title').length, urls: [...document.querySelectorAll('#sections .src-row code')].map((c) => c.textContent), buttons: [...new Set([...document.querySelectorAll('#view-app .copy')].map((b) => b.textContent))],
  }));
  check('S-02', view.claims > 0 && view.links.length === view.claims && view.plain === 0 && view.links.every((l, i) => l.target === '_blank' && l.rel === 'noopener noreferrer' && l.href === view.urls[i]) && view.buttons.length === 1 && view.buttons[0] === 'Copy link',
    `AC-001 (standalone): ${view.claims} claims, each title a link (target _blank, rel noopener noreferrer) to the URL shown beside it, no plain title, Copy link on every source`);
  await page.screenshot({ path: join(outDir, 'API-08-standalone-1-example.png') });
  const link = page.locator('#sections .src a').first(); const href = await link.getAttribute('href'); const pageUrl = page.url();
  const [popup] = await Promise.all([context.waitForEvent('page', { timeout: 10000 }), link.click()]);
  await popup.waitForLoadState('commit').catch(() => undefined);
  await sleep(500);
  const opener = await popup.evaluate(() => window.opener === null).catch(() => 'unreadable');
  check('S-03', popup.url() === href && opener === true && page.url() === pageUrl, `AC-001 (standalone): a real click on a source title opens ${JSON.stringify(popup.url())} in a new tab (the link's href), the new tab has no opener (${opener}) and the page stays where it was`);
  await popup.close();
  const copy = page.locator('#sections .src-row .copy').first(); const firstUrl = view.urls[0];
  await copy.click();
  await page.waitForFunction(() => document.querySelector('#sections .src-row .copy').textContent !== 'Copy link', null, { timeout: 8000 }).catch(() => undefined);
  const label = await copy.textContent(); const clip = await page.evaluate(() => navigator.clipboard.readText()).catch((e) => `<${e.name}>`);
  await sleep(2600); const back = await copy.textContent();
  check('S-04', label === 'Copied' && clip === firstUrl && back === 'Copy link', `Copy link: label "${label}", clipboard ${JSON.stringify(clip.slice(0, 60))} = the URL shown (${clip === firstUrl}), label back to "${back}"`);
  // no key: the real backend refuses each action by name
  await page.evaluate(() => { document.getElementById('target').value = 'KRAS'; document.getElementById('form').requestSubmit(); });
  await page.waitForFunction(() => !document.getElementById('error').hidden);
  const run = await page.evaluate(() => ({ error: document.getElementById('error').textContent, note: !document.getElementById('setup-note').hidden }));
  check('S-05', run.error === KEY('run a dossier') && run.note, `AC-004: a run with no key says ${JSON.stringify(run.error.slice(-28))} (the real backend) and the setup note is up (${run.note})`);
  await page.click('#examples .chip');
  await page.waitForFunction(() => document.querySelectorAll('#sections .claim').length > 0);
  await page.evaluate(() => document.getElementById('ask-open').click());
  await page.evaluate(() => document.querySelector('.chat-chip').click());
  await page.waitForFunction(() => /^Enter your/.test(document.getElementById('ft-status').textContent), null, { timeout: 30000 });
  await page.waitForFunction(() => document.querySelector('#ask-out .chat-note') !== null, null, { timeout: 30000 });
  const refused = await page.evaluate(() => ({ ft: document.getElementById('ft-status').textContent, ask: document.querySelector('#ask-out .chat-note').textContent.replace(/^!/, ''), note: !document.getElementById('setup-note').hidden }));
  check('S-06', refused.ft === KEY('read full papers') && refused.ask === KEY('ask a question') && refused.note, `AC-004: full text says ${JSON.stringify(refused.ft.slice(-26))}, a question says ${JSON.stringify(refused.ask.slice(-26))} (the real backend, no key); the setup note is up (${refused.note})`);
  await page.screenshot({ path: join(outDir, 'API-08-standalone-2-refusals.png') });
  check('S-07', problems.length === 0, `no console error or warning and no script exception: ${JSON.stringify(problems)}`);
} finally { await browser.close(); }
console.log(`RESULT ${results.every((r) => r.ok) ? 'Pass' : 'Fail'}: ${results.filter((r) => r.ok).length} of ${results.length} checks`);
process.exit(results.every((r) => r.ok) ? 0 : 1);
