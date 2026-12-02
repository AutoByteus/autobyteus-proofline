// Temporary probe: which raw request lines kill the server? Starts a fresh own instance per request. No model calls, no key printed.
import { spawn } from 'node:child_process';
import net from 'node:net';
const cases = [
  ['GET /% HTTP/1.1', 'malformed percent escape'],
  ['GET /%E0%A4%A HTTP/1.1', 'truncated UTF-8 escape'],
  ['GET /eval%zz HTTP/1.1', 'bad escape after a real page'],
  ['GET /examples/%ff.json HTTP/1.1', 'invalid utf-8 byte escape'],
  ['GET http://[ HTTP/1.1', 'unparseable absolute URL'],
  ['GET /api/run%zz HTTP/1.1', 'bad escape on api path'],
  ['GET /..%2f..%2f.env HTTP/1.1', 'encoded traversal'],
  ['GET /a%00b HTTP/1.1', 'encoded NUL'],
  ['GET // HTTP/1.1', 'double slash'],
  ['GET /eval HTTP/1.1', 'control: normal page'],
];
let port = 8800;
for (const [line, label] of cases) {
  const p = port++;
  const child = spawn('node', ['server.js'], { cwd: '/home/autobyteus/workspace/accel-ai-innovate-berlin-hackathon/biomed-agent', env: { ...process.env, PORT: String(p), TD_ENV_FILE: '/nonexistent' }, stdio: ['ignore', 'ignore', 'pipe'] });
  let err = '';
  child.stderr.on('data', (d) => { err += d; });
  await new Promise((r) => setTimeout(r, 700));
  const reply = await new Promise((resolve) => {
    const s = net.connect(p, '127.0.0.1', () => s.write(`${line}\r\nHost: x\r\nConnection: close\r\n\r\n`));
    let buf = '';
    s.on('data', (d) => { buf += d; });
    s.on('close', () => resolve(buf.split('\r\n')[0] || '(no response; connection dropped)'));
    s.on('error', () => resolve('(connection error)'));
    setTimeout(() => { s.destroy(); }, 2000);
  });
  await new Promise((r) => setTimeout(r, 300));
  const dead = child.exitCode !== null;
  console.log(`${dead ? 'CRASH' : 'ok   '} | ${label.padEnd(32)} | ${line.padEnd(34)} | reply: ${reply}${dead ? ` | exit ${child.exitCode} ${err.split('\n').find((l) => /Error/.test(l)) ?? ''}` : ''}`);
  child.kill();
}
