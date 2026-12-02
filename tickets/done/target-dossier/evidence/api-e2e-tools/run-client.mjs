// API/E2E temporary client: POST /api/run, record every NDJSON event with arrival time, and independently check the result.
// usage: node run-client.mjs <baseUrl> <target> [disease] [--ip <ip>] [--out <file>] [--ua <ua>] [--abort-after-ms <n>] [--runsdir <dir>]
import { writeFileSync, readFileSync, existsSync } from 'node:fs';

const args = process.argv.slice(2);
const flag = (n) => { const i = args.indexOf(`--${n}`); if (i < 0) return undefined; const v = args[i + 1]; args.splice(i, 2); return v; };
const ip = flag('ip'); const out = flag('out'); const ua = flag('ua') ?? 'Mozilla/5.0 (api-e2e client)'; const abortAfter = Number(flag('abort-after-ms') ?? 0); const runsdir = flag('runsdir');
const [base, target, disease] = args;
const SECTIONS = ['Summary', 'Biology & function', 'Disease evidence', 'Therapeutic landscape', 'Recent literature', 'Risks and open questions'];

// Independent normalization (written separately from src/verify.js on purpose).
const norm = (t) => String(t ?? '').normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
const quoteInSource = (q, s) => { const frags = String(q).split(/\.{3}|…/).map(norm).filter((f) => f.split(' ').length >= 3); return frags.length > 0 && frags.every((f) => norm(s).includes(f)); };

const t0 = Date.now();
const lines = [];
const events = [];
const headers = { 'Content-Type': 'application/json', 'User-Agent': ua, ...(ip ? { 'CF-Connecting-IP': ip } : {}) };
const ctl = new AbortController();
if (abortAfter) setTimeout(() => ctl.abort(), abortAfter);
let status = 0; let ctype = ''; let bodyText = '';
try {
  const res = await fetch(`${base}/api/run`, { method: 'POST', headers, body: JSON.stringify({ target, ...(disease ? { disease } : {}) }), signal: ctl.signal });
  status = res.status; ctype = res.headers.get('content-type') ?? '';
  if (!ctype.includes('ndjson')) { bodyText = await res.text(); }
  else {
    const dec = new TextDecoder(); let buf = '';
    for await (const chunk of res.body) {
      buf += dec.decode(chunk, { stream: true });
      const parts = buf.split('\n'); buf = parts.pop();
      for (const p of parts.filter(Boolean)) { const ev = JSON.parse(p); events.push({ at: Date.now() - t0, ev }); lines.push(`+${String(Date.now() - t0).padStart(6)}ms ${p}`); }
    }
  }
} catch (err) { lines.push(`+${Date.now() - t0}ms CLIENT ${err.name}: ${err.message}`); }
const wall = Date.now() - t0;

const types = events.map((e) => e.ev.type);
const summary = { target, disease: disease ?? null, http: status, contentType: ctype, wallMs: wall, eventOrder: types.filter((t, i) => t !== types[i - 1]).join(' > ') };
if (bodyText) summary.body = bodyText.slice(0, 300);
const find = (t) => events.find((e) => e.ev.type === t)?.ev;
const dossier = find('dossier')?.dossier; const metrics = find('metrics')?.metrics; const sources = find('sources')?.sources ?? [];
const firstStepAt = events.find((e) => e.ev.type === 'step')?.at; const lastStepAt = [...events].reverse().find((e) => e.ev.type === 'step')?.at;
summary.stepTimes = events.filter((e) => e.ev.type === 'step').map((e) => `${e.at}ms:${e.ev.tool}:${e.ev.status}`).join(' ');
summary.firstEventMs = events[0]?.at; summary.firstStepMs = firstStepAt; summary.lastStepMs = lastStepAt;
summary.dossierEventMs = events.find((e) => e.ev.type === 'dossier')?.at; summary.doneMs = events.find((e) => e.ev.type === 'done')?.at;
summary.terminal = types.at(-1);
if (types.includes('error')) summary.error = events.find((e) => e.ev.type === 'error').ev.message;
if (dossier) {
  summary.noData = dossier.noData ?? null;
  summary.sectionTitles = dossier.sections.map((s) => s.title);
  summary.sixSectionsInOrder = JSON.stringify(dossier.sections.map((s) => s.title)) === JSON.stringify(SECTIONS);
  summary.claimsPerSection = dossier.sections.map((s) => s.claims.length);
  const claims = dossier.sections.flatMap((s) => s.claims);
  const byId = new Map(sources.map((s) => [s.id, s]));
  const hosts = (s) => { try { return new URL(s.url).host; } catch { return '?'; } };
  summary.sourceFamiliesInSources = [...new Set(sources.map(hosts))];
  summary.sourceFamiliesCited = [...new Set(claims.map((c) => hosts(c)))];
  summary.claims = claims.length; summary.flaggedVerified = claims.filter((c) => c.verified).length;
  const mine = claims.map((c) => ({ id: c.source, mine: quoteInSource(c.quote, byId.get(c.source)?.text), flag: c.verified, words: c.quote.split(/\s+/).length }));
  summary.independentVerified = mine.filter((m) => m.mine).length;
  summary.flagDisagreements = mine.filter((m) => m.mine !== m.flag).length;
  summary.claimsWithUnknownSource = claims.filter((c) => !byId.has(c.source)).length;
  summary.claimsWithoutUrl = claims.filter((c) => !/^https:\/\//.test(c.url ?? '')).length;
  summary.quoteWordCounts = { min: Math.min(...mine.map((m) => m.words)), max: Math.max(...mine.map((m) => m.words)) };
}
if (metrics) {
  summary.metrics = { model: metrics.model, latencyMs: metrics.latencyMs, costUsd: metrics.costUsd, promptTokens: metrics.promptTokens, completionTokens: metrics.completionTokens, toolCalls: metrics.toolCalls, sources: metrics.sources, claims: metrics.claims, verified: metrics.verified, usedFallbackGather: metrics.usedFallbackGather, calls: metrics.calls };
  summary.metricsMatchDossier = metrics.claims === summary.claims && metrics.verified === summary.flaggedVerified;
  summary.sourcesEventCountMatchesMetrics = metrics.sources === sources.length;
  summary.stepToolCalls = events.filter((e) => e.ev.type === 'step' && e.ev.status === 'start' && !e.ev.fallback).length;
  const runId = find('start')?.runId;
  summary.runId = runId;
  const rec = runsdir && runId && existsSync(`${runsdir}/${runId}.json`) ? JSON.parse(readFileSync(`${runsdir}/${runId}.json`, 'utf8')) : null;
  if (rec) { const m = rec.metrics; summary.recordMatchesStream = JSON.stringify(m) === JSON.stringify(metrics); summary.recordSources = rec.sources?.length; }
}
const header = `# ${target}${disease ? ` + ${disease}` : ''} via ${base}${ip ? ` as CF-Connecting-IP ${ip}` : ''}; ${new Date(t0).toISOString()}; client run-client.mjs (kept in evidence); +ms = arrival time of each NDJSON line at the client`;
if (out) writeFileSync(out, `${header}\n# SUMMARY ${JSON.stringify(summary, null, 1).replace(/\n/g, '\n# ')}\n${lines.join('\n')}\n${bodyText ? `# BODY ${bodyText}\n` : ''}`);
const compact = { ...summary }; delete compact.stepTimes;
console.log(JSON.stringify(compact));
