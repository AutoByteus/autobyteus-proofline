// Closed-model baseline client (Anthropic Messages API), used only by the evaluation.
// The key is read from a file (BASELINE_ENV_FILE, default ../../.env.baseline relative to this folder) and never printed.
import { fileURLToPath } from 'node:url';
import { parseEnvFile } from '../src/config.js';

const DEFAULT_FILE = fileURLToPath(new URL('../../.env.baseline', import.meta.url));
const env = parseEnvFile(process.env.BASELINE_ENV_FILE || DEFAULT_FILE);
const key = env.ANTHROPIC_API_KEY || process.env.ANTHROPIC_API_KEY || '';

export const baselineConfig = {
  available: Boolean(key),
  model: process.env.BASELINE_MODEL || env.BASELINE_MODEL || '',
  // USD per 1M tokens, copied from the provider's published price page and recorded in the results.
  price: { input: Number(process.env.BASELINE_PRICE_IN || env.BASELINE_PRICE_IN || 0), output: Number(process.env.BASELINE_PRICE_OUT || env.BASELINE_PRICE_OUT || 0) },
};

async function post(body) {
  return fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-api-key': key, 'anthropic-version': '2023-06-01' },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(90_000),
  });
}

// Returns the same shape as src/nebius.js chat(): { message: { content }, usage: { prompt_tokens, completion_tokens }, ms }.
export async function baselineChat({ model, system, user, maxTokens }) {
  const started = Date.now();
  let body = { model, max_tokens: maxTokens, temperature: 0, system, messages: [{ role: 'user', content: user }] };
  let res;
  for (let attempt = 0; attempt < 3; attempt += 1) {
    res = await post(body);
    if (res.status === 400 && 'temperature' in body) { delete body.temperature; body = { ...body }; continue; }
    if (res.status === 429 || res.status >= 500) { await new Promise((r) => setTimeout(r, 1500 * (attempt + 1))); continue; }
    break;
  }
  if (!res.ok) throw new Error(`Baseline service returned HTTP ${res.status}.`);
  const data = await res.json();
  return {
    message: { content: (data.content ?? []).filter((b) => b.type === 'text').map((b) => b.text).join('') },
    usage: { prompt_tokens: data.usage?.input_tokens ?? 0, completion_tokens: data.usage?.output_tokens ?? 0 },
    ms: Date.now() - started,
  };
}
