// The only Token Factory caller (OpenAI-compatible): chat completions with tools, JSON extraction with one retry, live prices, embeddings.
// Made per request from { apiKey, baseUrl, model }: the key lives in this closure and goes nowhere but the Authorization header.
import { ProoflineError } from './errors.js';

const RETRY_STATUS = new Set([429, 500, 502, 503, 504, 529]); // 529: provider overloaded (seen on 2026-12-02)
const EMBEDDING_MODEL = 'Qwen/Qwen3-Embedding-8B';
const EMBED_BATCH = 96;
const PRICE_TTL_MS = 3_600_000;

// Prices only (no key), shared by every request of this worker: one /models call per base URL and hour.
const priceTables = new Map(); // baseUrl -> { at, map }

export function extractJson(text) {
  const clean = String(text ?? '').replace(/```(?:json)?/gi, '');
  const start = clean.indexOf('{');
  const end = clean.lastIndexOf('}');
  if (start < 0 || end <= start) return null;
  try { return JSON.parse(clean.slice(start, end + 1)); } catch { return null; }
}

export function createModelClient({ apiKey, baseUrl, model }) {
  const headers = { 'Content-Type': 'application/json', Authorization: `Bearer ${apiKey}` };

  // One exchange. A failure of the exchange itself (network, per-request timeout) is MODEL_UNREACHABLE; the caller's own signal
  // (page closed, hard stop, question deadline) is rethrown untouched, because only its owner knows what it means.
  async function exchange(path, init, { signal, timeoutMs }) {
    const timeout = AbortSignal.timeout(timeoutMs);
    try {
      const res = await fetch(`${baseUrl}${path}`, { ...init, headers, signal: signal ? AbortSignal.any([signal, timeout]) : timeout });
      return res.ok ? { status: res.status, data: await res.json() } : { status: res.status };
    } catch (err) {
      if (signal?.aborted) throw err;
      throw new ProoflineError('MODEL_UNREACHABLE');
    }
  }

  async function request(path, init, { signal, timeoutMs = 80_000, attempts = 3, what = 'Model' } = {}) {
    let status = 0;
    for (let attempt = 0; attempt < attempts; attempt += 1) {
      const result = await exchange(path, init, { signal, timeoutMs });
      if (result.data) return result.data;
      status = result.status;
      if (!RETRY_STATUS.has(status) || attempt === attempts - 1) break;
      await new Promise((r) => setTimeout(r, 700 * (attempt + 1)));
    }
    throw new ProoflineError('MODEL_ERROR', `${what} service returned HTTP ${status}.`);
  }

  // Thinking control: Nemotron reasons by default and, on long verbatim-copy tasks, can spend the whole token budget
  // thinking and return empty content (measured 2026-12-02: 8000 of 8000 tokens). `effort: 'low'` keeps answers
  // complete (about 50 reasoning tokens). Reasoning tokens are billed as output, so max_tokens must leave room.
  async function chat({ model: useModel = model, messages, tools, maxTokens = 3000, temperature = 0, effort, signal, timeoutMs }) {
    const body = { model: useModel, messages, max_tokens: maxTokens, temperature };
    if (effort) body.reasoning_effort = effort;
    if (tools) { body.tools = tools; body.tool_choice = 'auto'; }
    const started = Date.now();
    const data = await request('/chat/completions', { method: 'POST', body: JSON.stringify(body) }, { signal, timeoutMs });
    const choice = data.choices?.[0];
    if (!choice) throw new ProoflineError('MODEL_ERROR', 'Model service returned no answer.');
    return { message: choice.message ?? {}, finishReason: choice.finish_reason, usage: data.usage ?? {}, ms: Date.now() - started };
  }

  // Ask for JSON; on unparseable output retry once with a correction. Returns { json, usages, ms, raw }.
  async function chatJson(params) {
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

  async function prices() {
    const known = priceTables.get(baseUrl);
    if (known && Date.now() - known.at < PRICE_TTL_MS) return known.map;
    try {
      const data = await request('/models?verbose=true', { method: 'GET' }, { timeoutMs: 15_000 });
      const map = new Map();
      for (const m of data.data ?? []) {
        if (m.pricing) map.set(m.id, { input: Number(m.pricing.prompt) * 1e6, output: Number(m.pricing.completion) * 1e6 });
      }
      priceTables.set(baseUrl, { at: Date.now(), map });
      return map;
    } catch {
      return known?.map ?? new Map();
    }
  }

  async function embedBatch(inputs, signal) {
    const data = await request('/embeddings', { method: 'POST', body: JSON.stringify({ model: EMBEDDING_MODEL, input: inputs }) }, { signal, timeoutMs: 30_000, attempts: 1, what: 'Embedding' });
    return { vectors: (data.data ?? []).sort((a, b) => a.index - b.index).map((d) => d.embedding), tokens: data.usage?.total_tokens ?? 0 };
  }

  // Returns { vectors, tokens } in the order of `texts`.
  async function embed(texts, signal) {
    const batches = [];
    for (let i = 0; i < texts.length; i += EMBED_BATCH) batches.push(texts.slice(i, i + EMBED_BATCH));
    const parts = await Promise.all(batches.map((b) => embedBatch(b, signal)));
    return { vectors: parts.flatMap((p) => p.vectors), tokens: parts.reduce((t, p) => t + p.tokens, 0) };
  }

  return { model, chat, chatJson, prices, embed };
}
