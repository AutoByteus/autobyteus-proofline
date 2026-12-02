// Spend and abuse limits: per-IP hourly, global daily and concurrent-run caps (in memory; per instance on Vercel).
import { config } from './config.js';

const HOUR = 3_600_000;
const DAY = 86_400_000;
const byIp = new Map();
let globalRuns = [];
let active = 0;

const recent = (list, windowMs, now) => list.filter((t) => now - t < windowMs);

export function checkAndReserve(ip, now = Date.now()) {
  globalRuns = recent(globalRuns, DAY, now);
  const mine = recent(byIp.get(ip) ?? [], HOUR, now);
  if (mine.length >= config.ratePerIpHour) return { ok: false, message: `Live-run limit reached (${config.ratePerIpHour} per hour per visitor). The example dossiers below are always available.` };
  if (globalRuns.length >= config.globalPerDay) return { ok: false, message: 'The daily live-run budget of this demo is used up. The example dossiers below are always available.' };
  if (active >= config.maxConcurrentRuns) return { ok: false, message: 'The demo is busy right now. Please try again in a minute, or open an example dossier.' };
  mine.push(now);
  byIp.set(ip, mine);
  globalRuns.push(now);
  active += 1;
  return { ok: true, release: () => { active -= 1; } };
}

export function clientIp(req) {
  if (config.trustProxy) {
    const h = req.headers;
    const forwarded = h['cf-connecting-ip'] || h['x-real-ip'] || String(h['x-forwarded-for'] ?? '').split(',')[0].trim();
    if (forwarded) return forwarded;
  }
  return req.socket?.remoteAddress ?? 'unknown';
}
