// The only Token Factory caller: chat completions (with tools), JSON extraction with one retry, live prices.
import { config } from './config.js';

const RETRY_STATUS = new Set([429, 500, 502, 503, 504, 529]); // 529: provider overloaded (seen on 2026-12-02)

function headers() {
  const key = config.apiKey();
  if (!key) throw new Error('Model service is not configured on the server.');
  return { 'Content-Type': 'application/json', Authorization: `Bearer ${key}` };
}

async function request(path, init, { signal, timeoutMs = 80_000 } = {}) {
  let lastStatus = 0;
  for (let attempt = 0; attempt < 3; attempt += 1) {
    const timeout = AbortSignal.timeout(timeoutMs);
    const res = await fetch(`${config.baseUrl}${path}`, { ...init, headers: headers(), signal: signal ? AbortSignal.any([signal, timeout]) : timeout });
    if (res.ok) return res.json();
    lastStatus = res.status;
    if (!RETRY_STATUS.has(res.status) || attempt === 2) break;
    await new Promise((r) => setTimeout(r, 700 * (attempt + 1)));
  }
  throw new Error(`Model service returned HTTP ${lastStatus}.`);
}

// Thinking control: Nemotron reasons by default and, on long verbatim-copy tasks, can spend the whole token budget
// thinking and return empty content (measured 2026-12-02: 8000 of 8000 tokens). `effort: 'low'` keeps answers
// complete (about 50 reasoning tokens). Reasoning tokens are billed as output, so max_tokens must leave room.
export async function chat({ model, messages, tools, maxTokens = 3000, temperature = 0, effort, signal, timeoutMs }) {
  const body = { model, messages, max_tokens: maxTokens, temperature };
  if (effort) body.reasoning_effort = effort;
  if (tools) { body.tools = tools; body.tool_choice = 'auto'; }
  const started = Date.now();
  const data = await request('/chat/completions', { method: 'POST', body: JSON.stringify(body) }, { signal, timeoutMs });
  const choice = data.choices?.[0];
  if (!choice) throw new Error('Model service returned no answer.');
  return { message: choice.message ?? {}, finishReason: choice.finish_reason, usage: data.usage ?? {}, ms: Date.now() - started };
}

export function extractJson(text) {
  const clean = String(text ?? '').replace(/```(?:json)?/gi, '');
  const start = clean.indexOf('{');
  const end = clean.lastIndexOf('}');
  if (start < 0 || end <= start) return null;
  try { return JSON.parse(clean.slice(start, end + 1)); } catch { return null; }
}

// Ask for JSON; on unparseable output retry once with a correction. Returns { json, usages, ms, raw }.
export async function chatJson(params) {
  const usages = [];
  let ms = 0;
  let raw = '';
  let messages = params.messages;
  for (let attempt = 0; attempt < 2; attempt += 1) {
    const res = await chat({ ...params, messages });
    usages.push(res.usage);
    ms += res.ms;
    raw = res.message.content ?? '';
    const json = extractJson(raw);
    if (json) return { json, usages, ms, raw };
    messages = [...params.messages, { role: 'assistant', content: raw.slice(0, 2000) }, { role: 'user', content: 'That was not valid JSON. Reply again with the JSON object only.' }];
  }
  return { json: null, usages, ms, raw };
}

let priceCache = null;
export async function getPrices() {
  if (priceCache && Date.now() - priceCache.at < 3_600_000) return priceCache.map;
  try {
    const data = await request('/models?verbose=true', { method: 'GET' }, { timeoutMs: 15_000 });
    const map = new Map();
    for (const m of data.data ?? []) {
      if (m.pricing) map.set(m.id, { input: Number(m.pricing.prompt) * 1e6, output: Number(m.pricing.completion) * 1e6 });
    }
    priceCache = { at: Date.now(), map };
    return map;
  } catch {
    return priceCache?.map ?? new Map();
  }
}
