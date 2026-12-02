// Token Factory embeddings (OpenAI-compatible /v1/embeddings) and the nearest-passage selection.
import { config } from '../config.js';

export const EMBEDDING_MODEL = 'Qwen/Qwen3-Embedding-8B';
const BATCH = 96;

async function embedBatch(inputs, signal) {
  const key = config.apiKey();
  if (!key) throw new Error('Model service is not configured on the server.');
  const timeout = AbortSignal.timeout(30_000);
  const res = await fetch(`${config.baseUrl}/embeddings`, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${key}` }, body: JSON.stringify({ model: EMBEDDING_MODEL, input: inputs }), signal: signal ? AbortSignal.any([signal, timeout]) : timeout });
  if (!res.ok) throw new Error(`Embedding service returned HTTP ${res.status}.`);
  const data = await res.json();
  return { vectors: (data.data ?? []).sort((a, b) => a.index - b.index).map((d) => d.embedding), tokens: data.usage?.total_tokens ?? 0 };
}

// Returns { vectors, tokens } in the order of `texts`.
export async function embedTexts(texts, signal) {
  const batches = [];
  for (let i = 0; i < texts.length; i += BATCH) batches.push(texts.slice(i, i + BATCH));
  const parts = await Promise.all(batches.map((b) => embedBatch(b, signal)));
  return { vectors: parts.flatMap((p) => p.vectors), tokens: parts.reduce((t, p) => t + p.tokens, 0) };
}

export function cosine(a, b) {
  let dot = 0; let na = 0; let nb = 0;
  for (let i = 0; i < a.length; i += 1) { dot += a[i] * b[i]; na += a[i] * a[i]; nb += b[i] * b[i]; }
  return na && nb ? dot / Math.sqrt(na * nb) : 0;
}

// items: [{ vector, ... }]; the k items most similar to `query`, best first.
export function topK(query, items, k = 8) {
  return items.map((item) => ({ item, score: cosine(query, item.vector) })).sort((x, y) => y.score - x.score).slice(0, k);
}
