// Temporary preload: logs the cf-connecting-ip header and socket address of each /api/run request (this host's own egress IP; not a secret).
import http from 'node:http';
import { syncBuiltinESMExports } from 'node:module';
import { appendFileSync } from 'node:fs';
const orig = http.createServer;
http.createServer = (...args) => {
  const s = orig(...args);
  s.on('request', (req) => {
    if (req.url.startsWith('/api/run')) appendFileSync(process.env.IP_LOG, `${new Date().toISOString()} ${req.method} cf-connecting-ip=${req.headers['cf-connecting-ip'] ?? '(none)'} socket=${req.socket.remoteAddress}\n`);
  });
  return s;
};
syncBuiltinESMExports();
