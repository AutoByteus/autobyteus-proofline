// D-04 / REQ-008: the page is built so that it behaves the same where a node isolates it (opaque origin, no storage, no popups, only the
// SDK transport and its own files). Standalone pages are not isolated, so this is checked in the source.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';

const root = new URL('../../', import.meta.url);
const pageFiles = [...readdirSync(new URL('src/page/', root)).map((f) => `src/page/${f}`), ...readdirSync(new URL('src/shared/', root)).map((f) => `src/shared/${f}`), 'src/frontend/app.js', 'src/frontend/index.html', 'src/frontend/style.css'];
const text = Object.fromEntries(pageFiles.map((f) => [f, readFileSync(new URL(f, root), 'utf8')]));
const scan = (pattern) => pageFiles.filter((f) => pattern.test(text[f]));

test('no browser storage, cookies or popups', () => {
  assert.deepEqual(scan(/\b(localStorage|sessionStorage|indexedDB|document\.cookie|window\.open|openDatabase)\b/), []);
});

test('no absolute URL into the node: the page reads only its own files by relative URL and the backend through the SDK client', () => {
  assert.deepEqual(scan(/\b(href|src|action)="\/(?!\/)/), [], 'markup with a root-relative URL');
  assert.deepEqual(scan(/fetch\(\s*['"`]\/(?!\/)/), [], 'fetch of a root-relative URL');
  assert.deepEqual(scan(/['"`]\/api\//), [], 'no /api route is called');
  assert.deepEqual(scan(/\b(XMLHttpRequest|EventSource|new WebSocket|navigator\.sendBeacon)\b/), [], 'no transport other than the SDK client');
  assert.ok(/fetch\(`\.\/examples\//.test(text['src/page/examples.js']) && /fetch\('\.\/eval-/.test(text['src/page/eval-view.js']), 'its own files are fetched relatively');
});

test('a link that leaves the page opens in a new context without access to it', () => {
  for (const f of pageFiles) {
    for (const m of text[f].matchAll(/target="_blank"[^>]*>/g)) assert.match(m[0], /rel="noopener noreferrer"/, `${f}: ${m[0]}`);
  }
  assert.match(text['src/page/links.js'], /target: '_blank', rel: 'noopener noreferrer'/);
});

test('every backend call goes through the application client the entry hands down; only app.js imports the SDK', () => {
  assert.deepEqual(pageFiles.filter((f) => /application-frontend-sdk/.test(text[f])), ['src/frontend/app.js']);
  assert.match(text['src/frontend/app.js'], /onBootstrapped: startPage/);
  for (const name of ['live-run.js', 'chat.js', 'fulltext.js', 'main.js']) assert.match(text[`src/page/${name}`], /state\.backend|applicationClient\.backend/);
});

test('the notices are kept word for word on the page', () => {
  const html = text['src/frontend/index.html'];
  assert.ok(html.includes('A research aid, not medical advice. Public data only, so never enter patient data. AI can be wrong: check the quotes.'));
  assert.ok(html.includes('A research aid, not medical advice. Public data only; never enter patient data. AI can be wrong: check the quotes and open the sources.'));
  assert.ok(html.includes('<span>A research aid, not medical advice.</span>'));
  assert.ok(html.includes("Public benchmarks may overlap with every model's training data alike."));
});
