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

// Questions about a dossier (REQ-11) have their own counters: they never use up a visitor's live runs, and vice versa.
const askByIp = new Map();
let askGlobal = [];
let askActive = 0;

export function checkAndReserveAsk(ip, now = Date.now()) {
  askGlobal = recent(askGlobal, DAY, now);
  const mine = recent(askByIp.get(ip) ?? [], HOUR, now);
  if (mine.length >= config.askRatePerIpHour) return { ok: false, message: `Question limit reached (${config.askRatePerIpHour} per hour per visitor). Please try again later.` };
  if (askGlobal.length >= config.askGlobalPerDay) return { ok: false, message: 'The daily question budget of this demo is used up.' };
  if (askActive >= config.askMaxConcurrent) return { ok: false, message: 'The demo is busy right now. Please try again in a minute.' };
  mine.push(now);
  askByIp.set(ip, mine);
  askGlobal.push(now);
  askActive += 1;
  return { ok: true, release: () => { askActive -= 1; } };
}

// The only public ingress is the Cloudflare tunnel, which sets CF-Connecting-IP; direct local use falls back to the socket.
export function clientIp(req) {
  return req.headers['cf-connecting-ip'] || req.socket?.remoteAddress || 'unknown';
}
