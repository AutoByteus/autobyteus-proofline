// HTTP surface of server.js, through a real server process. No spend, no external network:
// the model endpoint points at a closed local port, so a "valid" run fails fast with an error event.
// Covers: malformed request URLs must not kill the process (AC-1/REQ-10 availability), only public/ is served,
// bad methods and bodies get 4xx, and invalid input reserves no run slot (AC-1: no model call, REQ-7).
import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import net from 'node:net';
import { spawn } from 'node:child_process';
import { createServer } from 'node:net';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
let child;
let port;
let stderr = '';

const freePort = () => new Promise((resolve) => { const s = createServer(); s.listen(0, '127.0.0.1', () => { const { port: p } = s.address(); s.close(() => resolve(p)); }); });

async function waitReady() {
  for (let i = 0; i < 50; i += 1) {
    try { if ((await fetch(`http://127.0.0.1:${port}/api/health`)).ok) return; } catch { /* not yet */ }
    await new Promise((r) => setTimeout(r, 100));
  }
  throw new Error(`server did not start: ${stderr.slice(0, 300)}`);
}

before(async () => {
  port = await freePort();
  child = spawn(process.execPath, ['server.js'], {
    cwd: ROOT,
    env: { ...process.env, PORT: String(port), TD_ENV_FILE: '/nonexistent', NEBIUS_API_KEY: 'dummy-key-for-tests', NEBIUS_BASE_URL: 'http://127.0.0.1:1', TD_RATE_PER_IP_HOUR: '1', TD_GLOBAL_PER_DAY: '50' },
    stdio: ['ignore', 'ignore', 'pipe'],
  });
  child.stderr.on('data', (d) => { stderr += d; });
  await waitReady();
});

after(() => child?.kill());

// Send a raw request line so the client library cannot normalize the URL for us.
function raw(requestLine) {
  return new Promise((resolve) => {
    const socket = net.connect(port, '127.0.0.1', () => socket.write(`${requestLine}\r\nHost: localhost\r\nConnection: close\r\n\r\n`));
    let buf = '';
    socket.on('data', (d) => { buf += d; });
    socket.on('close', () => resolve(buf.split('\r\n')[0] || '(connection dropped)'));
    socket.on('error', () => resolve('(connection error)'));
    setTimeout(() => socket.destroy(), 3000);
  });
}

const status = (line) => Number(line.split(' ')[1]);
const alive = async () => (await fetch(`http://127.0.0.1:${port}/api/health`)).status === 200;

test('malformed request URLs get a 4xx answer and the server keeps running', async () => {
  for (const line of ['GET /% HTTP/1.1', 'GET /%E0%A4%A HTTP/1.1', 'GET /eval%zz HTTP/1.1', 'GET /examples/%ff.json HTTP/1.1', 'GET /api/run%zz HTTP/1.1', 'GET // HTTP/1.1', 'GET http://[ HTTP/1.1']) {
    const reply = await raw(line);
    const code = status(reply);
    assert.ok(code >= 400 && code < 500, `${line} -> ${reply}`);
    assert.equal(await alive(), true, `server must survive ${line}`);
  }
  assert.equal(child.exitCode, null, `server process exited: ${stderr.slice(0, 200)}`);
});

test('only public/ is served: source, env, run records and traversal answer 404', async () => {
  for (const path of ['/.env', '/server.js', '/src/config.js', '/package.json', '/runs/x.json', '/tickets/target-dossier/requirements-doc.md', '/..%2f..%2fserver.js', '/%2e%2e/server.js', '/a%00b']) {
    const reply = await raw(`GET ${path} HTTP/1.1`);
    assert.equal(status(reply), 404, `${path} -> ${reply}`);
  }
  for (const path of ['/', '/eval', '/examples/index.json', '/eval-results.json', '/api/health']) {
    assert.equal(status(await raw(`GET ${path} HTTP/1.1`)), 200, path);
  }
});

test('/api/run: wrong method, non-JSON, oversized and invalid bodies are refused with 4xx and reserve no slot', async () => {
  const url = `http://127.0.0.1:${port}/api/run`;
  assert.equal((await fetch(url)).status, 405);
  assert.equal((await fetch(url, { method: 'PUT', body: '{}' })).status, 405);
  const post = (body, headers = { 'Content-Type': 'application/json' }) => fetch(url, { method: 'POST', headers, body });
  assert.equal((await post('not json')).status, 400);
  assert.equal((await post('{"target":"' + 'A'.repeat(5000) + '"}')).status, 400);
  for (const body of ['{}', '{"target":""}', '{"target":"   "}', '{"target":"KRAS; DROP TABLE"}', '{"target":"<script>"}', `{"target":"${'A'.repeat(41)}"}`, '{"target":"KRAS","disease":"<img src=x>"}', `{"target":"KRAS","disease":"${'x'.repeat(61)}"}`, 'null', '[]']) {
    const res = await post(body);
    assert.equal(res.status, 400, body.slice(0, 60));
    assert.ok((await res.json()).error, 'readable error message');
  }
  // The per-IP limit is 1 per hour in this server: invalid requests above must not have used it.
  const first = await post('{"target":"KRAS"}');
  assert.equal(first.status, 200);
  const events = (await first.text()).trim().split('\n').map((l) => JSON.parse(l));
  assert.equal(events[0].type, 'start');
  assert.equal(events.at(-1).type, 'error', 'the unreachable model ends the run with a readable error event');
  assert.doesNotMatch(JSON.stringify(events), /dummy-key-for-tests/, 'key value never appears in the stream');
  const second = await post('{"target":"KRAS"}');
  assert.equal(second.status, 429);
  assert.match((await second.json()).error, /limit/i);
  assert.equal(await alive(), true);
});
