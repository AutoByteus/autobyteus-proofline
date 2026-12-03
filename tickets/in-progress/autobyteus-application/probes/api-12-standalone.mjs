#!/usr/bin/env node
// API-12 and API-16 (the gated suite, which needs a running instance) (autobyteus-50, API/E2E): the README's standalone steps run literally in a FRESH clone, then the page is
// driven in headless Chromium, then the gated live suite is run with its gate on against this instance. Ticket-owned automation, not product code.
//   usage: node api-12-standalone.mjs <commit> <scratch-root> <engine squashfs-root> <out-dir>
// README ("Run it standalone"): npm ci --include=dev; npm run build; AUTOBYTEUS_INSTALLATION=<path> npm start (prints the page's URL).
// The standalone host has no configuration command in devkit 0.1.1 (RSK-001), so no key can be set: this proves the refusal, the examples and the gate.
import { spawn, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const [commit, root, engine, outDir] = process.argv.slice(2);
const REPO = '/home/autobyteus/workspace/autobyteus-proofline';
fs.rmSync(root, { recursive: true, force: true });
fs.mkdirSync(root, { recursive: true });
fs.mkdirSync(outDir, { recursive: true });
const clone = path.join(root, 'work');
const home = path.join(root, 'home');
fs.mkdirSync(home);
const cleanEnv = { PATH: '/usr/local/bin:/usr/bin:/bin', HOME: home, NPM_CONFIG_UPDATE_NOTIFIER: 'false', NPM_CONFIG_FUND: 'false', NPM_CONFIG_CACHE: path.join(root, 'npm-cache') };
const out = [];
const say = (line) => { out.push(line); console.log(line); };
const results = {};
const check = (id, ok, detail) => { results[id] = ok; say(`${ok ? 'PASS' : 'FAIL'} ${id}: ${detail}`); };

say(`# command: node api-12-standalone.mjs ${commit} ${root} <engine> <out-dir>   (README "Run it standalone", literally, in a fresh clone; then the page; then the gated suite)`);
say(`# commit: ${commit}   host: ${process.platform}-${process.arch}, Node ${process.version}   engine: AutoByteus v1.5.15-beta.8 linux-arm64 (extracted AppImage)`);
say(`# date: ${new Date().toISOString()}   case: API-12, API-16`);
let r = spawnSync('git', ['clone', '--quiet', '--no-local', REPO, clone], { encoding: 'utf8' });
r = spawnSync('git', ['-C', clone, 'checkout', '--quiet', commit], { encoding: 'utf8' });
say(`clone head: ${spawnSync('git', ['-C', clone, 'log', '--oneline', '-1'], { encoding: 'utf8' }).stdout.trim()}`);
for (const [label, args] of [['npm ci --include=dev', ['ci', '--include=dev']], ['npm run build', ['run', 'build']]]) {
  r = spawnSync('npm', args, { cwd: clone, env: cleanEnv, encoding: 'utf8' });
  say(`== ${label}: exit ${r.status}; ${(r.stdout + r.stderr).trim().split('\n').filter((l) => /added|Generated|error/i.test(l)).join(' | ').slice(0, 220)}`);
  if (r.status !== 0) { check('README-steps', false, `${label} failed`); process.exit(1); }
}

// AUTOBYTEUS_INSTALLATION=<path> npm start
const host = spawn('npm', ['start'], { cwd: clone, env: { ...cleanEnv, AUTOBYTEUS_INSTALLATION: engine }, detached: true, stdio: ['ignore', 'pipe', 'pipe'] });
let hostOut = '';
host.stdout.on('data', (d) => { hostOut += d; });
host.stderr.on('data', (d) => { hostOut += d; });
const stopHost = () => { try { process.kill(-host.pid, 'SIGTERM'); } catch { /* gone */ } };
process.on('exit', stopHost);
let url = null;
for (let i = 0; i < 240 && !url; i += 1) { url = /(https?:\/\/(?:127\.0\.0\.1|localhost)[^\s"']*)/.exec(hostOut)?.[1] ?? null; if (!url) await new Promise((res) => setTimeout(res, 250)); }
say(`== npm start: ${url ? `prints the page's URL: ${url.replace(/[A-Za-z0-9_-]{24,}/g, '…')}` : `no URL printed: ${hostOut.slice(0, 300)}`}`);
check('API-12a', Boolean(url), 'AUTOBYTEUS_INSTALLATION=<engine> npm start prints the page URL');
if (!url) { stopHost(); process.exit(1); }

const { findBrowser, launchBrowser } = await import(path.join(clone, 'test/helpers/browser.js'));
const browser = await launchBrowser({ width: 1280, height: 900 });
try {
  await browser.navigate(url);
  const up = await browser.waitFor("!!document.getElementById('form')", 60000);
  check('API-12b', up, 'the page loads and its form starts (standalone: not isolated, no key can be configured)');
  await browser.waitFor("document.querySelectorAll('.chip').length >= 4 && !document.getElementById('setup-note').hidden", 30000); // the page lists the examples and shows the note once its index and its status command have returned
  const home = await browser.evalJs("({ setupNote: !document.getElementById('setup-note').hidden, noteText: document.getElementById('setup-note').textContent, chips: document.querySelectorAll('.chip').length })");
  check('API-12c', home.setupNote && home.chips >= 4 && /Nebius Token Factory API key/.test(home.noteText), `the status query reports no key: the setup note is shown ("${home.noteText.slice(0, 80)}…") and the ${home.chips} saved examples are listed`);
  await browser.screenshot(path.join(outDir, 'API-12-standalone-home.png'));
  await browser.evalJs("document.getElementById('target').value = 'KRAS'; document.getElementById('disease').value = 'pancreatic cancer'; document.getElementById('form').requestSubmit()");
  const refused = await browser.waitFor("!document.getElementById('error').hidden", 30000);
  const err = await browser.evalJs("document.getElementById('error').textContent");
  const idle = await browser.waitFor("document.getElementById('go').textContent === 'Build dossier' && !document.getElementById('go').disabled", 15000);
  check('API-12d', refused && /Nebius Token Factory API key in Proofline's settings \(the setup page\)/.test(err) && idle, `a run without a key is refused with the message naming the setup page, and the button is usable again: "${err}"`);
  await browser.screenshot(path.join(outDir, 'API-12-standalone-run-refused.png'));
  await browser.evalJs("document.querySelector('.chip').click()");
  const example = await browser.waitFor("document.querySelectorAll('.claim').length > 0", 30000);
  await browser.evalJs("document.getElementById('ask-open').click()");
  await browser.evalJs("document.getElementById('ask-q').value = 'What does this target do?'; document.getElementById('ask-form').requestSubmit()");
  // the question is echoed at once, and "Reading full papers…" shows while the page's full-text read is refused: wait for the refusal, the state the question changes
  const refusedAsk = await browser.waitFor("/Nebius Token Factory API key in Proofline's settings/.test(document.getElementById('ask-out').textContent)", 60000);
  await new Promise((res) => setTimeout(res, 800)); // the chat panel slides in: let it settle before the screenshot
  const askOut = await browser.evalJs("document.getElementById('ask-out').textContent.replace(/\\s+/g, ' ')");
  const noAnswer = await browser.evalJs("document.querySelectorAll('#ask-out .answer-card').length === 0");
  check('API-12e', example && refusedAsk && noAnswer, `a saved example opens without a key, and a question is refused with the setup message and no answer: "${askOut.slice(0, 200)}"`);
  await browser.screenshot(path.join(outDir, 'API-12-standalone-ask-refused.png'));
  check('API-12f', browser.logs.filter((l) => !/Failed to load resource/.test(l)).length === 0, `no console error or exception in the page (${browser.logs.length} log entries)`);
} finally { await browser.close(); } // returns when the browser and its processes are gone (round 3: close() is a promise)

// the gated live suite, gate on, against this unconfigured instance: it must FAIL on the refusal, never pass vacuously
r = spawnSync('npm', ['run', 'test:live'], { cwd: clone, env: { ...cleanEnv, PROOFLINE_LIVE: '1', PROOFLINE_LIVE_URL: url }, encoding: 'utf8', timeout: 240000 });
const live = r.stdout + r.stderr;
const tail = live.split('\n').filter((l) => /^# (tests|pass|fail|skipped)|not ok|no error shown|AssertionError|expected/i.test(l)).slice(0, 14);
say(`== npm run test:live with PROOFLINE_LIVE=1 PROOFLINE_LIVE_URL=<this instance>: exit ${r.status}`);
tail.forEach((l) => say(`   ${l.slice(0, 200)}`));
check('API-16a', r.status !== 0 && /# fail [1-9]/.test(live) && /# pass 0/.test(live), 'with the gate on against an instance that holds no key the live suite FAILS (it does not pass vacuously and does not skip)');
const off = spawnSync('npm', ['run', 'test:live'], { cwd: clone, env: cleanEnv, encoding: 'utf8' });
const skipLine = (off.stdout + off.stderr).split('\n').find((l) => /# SKIP/.test(l));
say(`== npm run test:live with the gate off: exit ${off.status}; ${skipLine?.trim()}`);
check('API-16b', off.status === 0 && /set PROOFLINE_LIVE=1/.test(skipLine ?? ''), `off by default: the suite is skipped with its reason (${skipLine?.trim()})`);
stopHost();
say(`RESULT ${Object.values(results).every(Boolean) ? 'Pass' : 'Fail'}: ${JSON.stringify(results)}`);
fs.writeFileSync(path.join(outDir, 'API-12-standalone.log'), `${out.join('\n')}\n`);
process.exit(Object.values(results).every(Boolean) ? 0 : 1);
