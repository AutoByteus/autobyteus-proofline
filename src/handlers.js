// Request owner for the live run: validation, limits, NDJSON streaming. Used by server.js.
import { mkdirSync, writeFileSync } from 'node:fs';
import { randomUUID } from 'node:crypto';
import { config } from './config.js';
import { runAgent } from './agent.js';
import { checkAndReserve, checkAndReserveAsk, clientIp } from './limits.js';
import { ASK_LIMITS, runAsk, validateAsk } from './ask.js';
import { readFullText, MAX_PAPERS } from './fulltext/index.js';
import { validateInput } from './input.js';

export { validateInput };

async function readBody(req, maxBytes = 4096) {
  if (req.body !== undefined && req.body !== null) return typeof req.body === 'string' ? JSON.parse(req.body || '{}') : req.body;
  let raw = '';
  for await (const chunk of req) {
    raw += chunk;
    if (raw.length > maxBytes) throw new Error('Request too large.');
  }
  return JSON.parse(raw || '{}');
}

const sendJson = (res, status, payload) => {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(JSON.stringify(payload));
};

export async function handleRun(req, res) {
  if (req.method !== 'POST') return sendJson(res, 405, { error: 'Use POST.' });
  let body;
  try { body = await readBody(req); } catch { return sendJson(res, 400, { error: 'Send a JSON body with a target.' }); }
  const checked = validateInput(body);
  if (checked.error) return sendJson(res, 400, { error: checked.error });
  const slot = checkAndReserve(clientIp(req));
  if (!slot.ok) return sendJson(res, 429, { error: slot.message });

  res.writeHead(200, { 'Content-Type': 'application/x-ndjson; charset=utf-8', 'Cache-Control': 'no-store', 'X-Accel-Buffering': 'no' });
  const events = [];
  const emit = (event) => { events.push(event); if (!res.writableEnded) res.write(`${JSON.stringify(event)}\n`); };
  const controller = new AbortController();
  res.on('close', () => controller.abort());
  const timer = setTimeout(() => controller.abort(), config.runBudgetMs + 20_000);
  const runId = randomUUID().slice(0, 8);
  try {
    emit({ type: 'start', runId, input: checked.input, model: config.model });
    const record = await runAgent(checked.input, emit, controller.signal);
    emit({ type: 'done' });
    saveRun(runId, record, events);
  } catch (err) {
    console.error(`run ${runId} failed: ${String(err.message ?? err).slice(0, 200)}`);
    emit({ type: 'error', message: controller.signal.aborted ? 'The run took too long and was stopped. Please try again.' : String(err.message ?? 'The run failed.').slice(0, 200) });
  } finally {
    clearTimeout(timer);
    slot.release();
    res.end();
  }
}

function saveRun(runId, record, events) {
  try {
    mkdirSync('runs', { recursive: true });
    writeFileSync(`runs/${runId}.json`, JSON.stringify({ runId, savedAt: new Date().toISOString(), ...record, steps: events.filter((e) => e.type === 'step') }, null, 1));
  } catch (err) {
    console.error(`could not save run ${runId}: ${err.code ?? 'error'}`);
  }
}

export function handleHealth(_req, res) {
  sendJson(res, 200, { ok: true, model: config.model, configured: Boolean(config.apiKey()), ask: config.askEnabled, fulltext: config.askEnabled && config.fulltextEnabled, limits: { perIpPerHour: config.ratePerIpHour, globalPerDay: config.globalPerDay } });
}

// REQ-11: with TD_ASK off the route does not exist (404), exactly as before the feature.
export async function handleAsk(req, res) {
  if (!config.askEnabled) return sendJson(res, 404, { error: 'Not found.' });
  if (req.method !== 'POST') return sendJson(res, 405, { error: 'Use POST.' });
  let body;
  try { body = await readBody(req, ASK_LIMITS.bodyMaxBytes); } catch { return sendJson(res, 400, { error: 'Send a JSON body with a question and the dossier sources (at most 150 KB).' }); }
  const checked = validateAsk(body);
  if (checked.error) return sendJson(res, 400, { error: checked.error });
  const slot = checkAndReserveAsk(clientIp(req));
  if (!slot.ok) return sendJson(res, 429, { error: slot.message });
  const controller = new AbortController();
  res.on('close', () => controller.abort());
  try {
    sendJson(res, 200, await runAsk(checked.input, controller.signal));
  } catch (err) {
    console.error(`ask failed: ${String(err.message ?? err).slice(0, 200)}`);
    if (!res.writableEnded) sendJson(res, 502, { error: controller.signal.aborted ? 'The question took too long. Please try again.' : String(err.message ?? 'The question failed.').slice(0, 200) });
  } finally {
    slot.release();
  }
}

// REQ-12: open-access full text for the PubMed papers of a dossier. Off (404) unless TD_ASK=1 and TD_FULLTEXT=1; counted under the ask limits.
export async function handleFullText(req, res) {
  if (!(config.askEnabled && config.fulltextEnabled)) return sendJson(res, 404, { error: 'Not found.' });
  if (req.method !== 'POST') return sendJson(res, 405, { error: 'Use POST.' });
  let body;
  try { body = await readBody(req, 64 * 1024); } catch { return sendJson(res, 400, { error: 'Send a JSON body with the dossier sources.' }); }
  const sources = body?.sources;
  if (!Array.isArray(sources) || !sources.length || sources.length > ASK_LIMITS.maxSources || sources.some((s) => typeof s?.url !== 'string' || s.url.length > 400)) return sendJson(res, 400, { error: 'Send the dossier sources (at most 40, each with its URL).' });
  const cited = new Set(Array.isArray(body.cited) ? body.cited.filter((c) => typeof c === 'string') : []);
  const ordered = [...sources.filter((s) => cited.has(s.id)), ...sources.filter((s) => !cited.has(s.id))];
  const pmids = [...new Set(ordered.map((s) => s.url.match(/^https:\/\/pubmed\.ncbi\.nlm\.nih\.gov\/(\d{1,9})\/?$/)?.[1]).filter(Boolean))].slice(0, MAX_PAPERS * 3);
  if (!pmids.length) return sendJson(res, 200, { papers: [], passages: 0, partial: false, ms: 0, tokens: 0 });
  const slot = checkAndReserveAsk(clientIp(req));
  if (!slot.ok) return sendJson(res, 429, { error: slot.message });
  const controller = new AbortController();
  res.on('close', () => controller.abort());
  try {
    sendJson(res, 200, await readFullText(pmids, { signal: controller.signal }));
  } catch (err) {
    console.error(`fulltext failed: ${String(err.message ?? err).slice(0, 200)}`);
    if (!res.writableEnded) sendJson(res, 502, { error: 'Reading the full papers failed.' });
  } finally {
    slot.release();
  }
}
