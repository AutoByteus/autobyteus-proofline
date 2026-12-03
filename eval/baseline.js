// Closed-model baseline client (Claude, official SDK), used only by the evaluation (eval-only dependency).
// The key is read from a file (BASELINE_ENV_FILE, default ../../.env.baseline) and never printed.
import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import Anthropic from '@anthropic-ai/sdk';
import { parseEnvFile } from './env.js';

const FILE = process.env.BASELINE_ENV_FILE || fileURLToPath(new URL('../../.env.baseline', import.meta.url));

// The file holds either `ANTHROPIC_API_KEY=...` or the bare key on one line.
function readKey() {
  if (!existsSync(FILE)) return process.env.ANTHROPIC_API_KEY || '';
  const named = parseEnvFile(FILE).ANTHROPIC_API_KEY;
  if (named) return named;
  const raw = readFileSync(FILE, 'utf8').trim();
  return /^\S+$/.test(raw) ? raw : '';
}
const key = readKey();
const client = key ? new Anthropic({ apiKey: key, maxRetries: 3, timeout: 120_000 }) : null;

// Closed baseline: Claude Opus 5.5. USD per 1M tokens from https://platform.claude.com/docs/en/models/overview (read 2026-12-02).
// This model takes no temperature/top_p/top_k and always thinks; the evaluation reports it at low, default (medium) and high effort,
// recorded in every row. CLOSED_MODEL.effort is the default for callers that pass none (low).
export const CLOSED_MODEL = { id: 'claude-opus-5-5', price: { input: 4, output: 20 }, effort: 'low' };
export const closedModels = client ? [CLOSED_MODEL] : [];

// Returns the same shape as src/backend/model-client.js chat(): { message: { content }, usage, ms }. A refusal returns empty content.
export async function baselineChat({ model, system, user, messages, maxTokens, effort = CLOSED_MODEL.effort }) {
  const started = Date.now();
  const res = await client.messages.create({ model, max_tokens: maxTokens, system, messages: messages ?? [{ role: 'user', content: user }], output_config: { effort } });
  const text = res.stop_reason === 'refusal' ? '' : res.content.filter((b) => b.type === 'text').map((b) => b.text).join('');
  return { message: { content: text }, usage: { prompt_tokens: res.usage.input_tokens, completion_tokens: res.usage.output_tokens }, ms: Date.now() - started, stopReason: res.stop_reason, stopDetails: res.stop_details ?? null };
}
