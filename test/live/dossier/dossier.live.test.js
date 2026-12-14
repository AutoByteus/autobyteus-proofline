// Live check against a real, configured Proofline: it opens the application's page in a headless browser and drives it like a person.
// Gated: PROOFLINE_LIVE=1 and PROOFLINE_LIVE_URL (the page of a running standalone instance, or of an installed application, whose
// configuration already holds the key; D-08). This test never reads, holds or prints a key: the key is in the application's vault.
// It costs about two dossiers and one chat answer of model spend. Run it with `npm run test:live`.
import test from 'node:test';
import assert from 'node:assert/strict';
import { findBrowser, launchBrowser } from '../../helpers/browser.js';

const url = process.env.PROOFLINE_LIVE_URL;
const skip = process.env.PROOFLINE_LIVE !== '1' ? 'set PROOFLINE_LIVE=1 to run the live checks'
  : !url ? 'set PROOFLINE_LIVE_URL to the page of a configured Proofline (its configuration must already hold the key)'
    : !findBrowser() ? 'no Chromium or Chrome found (set CHROME_BIN)' : false;

const idle = "document.getElementById('go').textContent === 'Build dossier' && !document.getElementById('go').disabled";

test('live Proofline, through its page', { skip, timeout: 600_000 }, async (t) => {
  const browser = await launchBrowser();
  t.after(() => browser.close());
  const run = async (target, disease = '') => {
    await browser.navigate(url);
    assert.ok(await browser.waitFor("!!document.getElementById('form')", 60_000), 'the page started');
    await browser.evalJs(`document.getElementById('target').value = ${JSON.stringify(target)}; document.getElementById('disease').value = ${JSON.stringify(disease)}; document.getElementById('form').requestSubmit()`);
    assert.ok(await browser.waitFor(idle, 180_000), `the run for ${target} finished`);
    return browser.evalJs(`({ error: document.getElementById('error').hidden ? '' : document.getElementById('error').textContent, score: document.getElementById('r-score').textContent, claims: document.querySelectorAll('#sections .claim').length, verified: document.querySelectorAll('#sections .claim:not(.unverified)').length, sources: document.querySelectorAll('#source-list li').length, noData: !!document.querySelector('#sections .nodata') })`);
  };

  await t.test('KRAS in pancreatic cancer: a dossier with at least one verified quote, and a chat answer', async () => {
    const r = await run('KRAS', 'pancreatic cancer');
    assert.equal(r.error, '', 'no error shown');
    assert.ok(r.claims > 0 && r.verified >= 1 && r.sources > 0, JSON.stringify(r));
    await browser.evalJs("document.getElementById('ask-open').click()");
    await browser.evalJs("document.querySelector('.chat-chip').click()");
    assert.ok(await browser.waitFor("document.querySelector('#ask-out .answer-card, #ask-out .chat-note') !== null", 120_000), 'the chat answered');
    const answer = await browser.evalJs("({ card: !!document.querySelector('#ask-out .answer-card'), note: document.querySelector('#ask-out .chat-note')?.textContent ?? '' })");
    assert.ok(answer.card || /Not in the retrieved sources/.test(answer.note), `chat: ${answer.note}`);
  });

  await t.test('an alias (HER2) still finds its gene', async () => {
    const r = await run('HER2');
    assert.equal(r.error, '');
    assert.equal(r.noData, false);
    assert.ok(r.claims > 0);
  });

  await t.test('a junk word ends in "No data found", not in a dossier', async () => {
    const r = await run('cancer');
    assert.equal(r.error, '');
    assert.equal(r.noData, true);
  });
});
