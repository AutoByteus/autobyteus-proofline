// Local / self-hosted server: static files from public/ and the two API routes.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
import { handleAsk, handleFullText, handleHealth, handleRun } from './src/handlers.js';

const PUBLIC = fileURLToPath(new URL('./public/', import.meta.url));
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8', '.svg': 'image/svg+xml' };
const SECURITY_HEADERS = {
  'Content-Security-Policy': "default-src 'self'; img-src 'self' data:; frame-ancestors 'none'; base-uri 'none'",
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'no-referrer',
};
const PAGES = { '/': 'index.html', '/eval': 'eval.html' };

function badRequest(res) {
  res.writeHead(400, { 'Content-Type': 'text/plain', ...SECURITY_HEADERS }).end('Bad request');
}

// The request line is untrusted input: an unparseable URL or percent escape must end in a 400, never an exception.
function pathnameOf(req) {
  try { return new URL(req.url, 'http://x').pathname; } catch { return null; }
}

async function serveStatic(pathname, res) {
  let decoded;
  try { decoded = decodeURIComponent(pathname); } catch { return badRequest(res); }
  const rel = PAGES[pathname] ?? normalize(decoded).replace(/^([/\\])+/, '');
  const file = join(PUBLIC, rel);
  if (!file.startsWith(PUBLIC)) { res.writeHead(403).end('Forbidden'); return; }
  try {
    const data = await readFile(file);
    res.writeHead(200, { 'Content-Type': TYPES[extname(file)] ?? 'application/octet-stream', 'Cache-Control': 'no-cache', ...SECURITY_HEADERS });
    res.end(data);
  } catch {
    res.writeHead(404, { 'Content-Type': 'text/plain' }).end('Not found');
  }
}

async function route(req, res) {
  const pathname = pathnameOf(req);
  if (pathname === null) return badRequest(res);
  if (pathname === '/api/run') return handleRun(req, res);
  if (pathname === '/api/health') return handleHealth(req, res);
  if (pathname === '/api/ask') return handleAsk(req, res);
  if (pathname === '/api/fulltext') return handleFullText(req, res);
  return serveStatic(pathname, res);
}

const server = createServer((req, res) => {
  route(req, res).catch((err) => {
    console.error(`request failed: ${err?.name ?? 'Error'}`);
    if (!res.headersSent) res.writeHead(500, { 'Content-Type': 'text/plain' });
    res.end('Server error');
  });
});

// Last-resort guards: log the message only (never request data or environment) and keep serving.
process.on('uncaughtException', (err) => console.error(`uncaught exception: ${err?.name ?? 'Error'}: ${String(err?.message ?? '').slice(0, 200)}`));
process.on('unhandledRejection', (reason) => console.error(`unhandled rejection: ${reason?.name ?? 'Error'}: ${String(reason?.message ?? '').slice(0, 200)}`));

const port = Number(process.env.PORT) || 8787;
server.listen(port, () => console.log(`Proofline listening on http://localhost:${port}`));
