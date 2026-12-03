// Nearest-passage selection over embedding vectors (the vectors come from the model client's `embed`).

export function cosine(a, b) {
  let dot = 0; let na = 0; let nb = 0;
  for (let i = 0; i < a.length; i += 1) { dot += a[i] * b[i]; na += a[i] * a[i]; nb += b[i] * b[i]; }
  return na && nb ? dot / Math.sqrt(na * nb) : 0;
}

// items: [{ vector, ... }]; the k items most similar to `query`, best first.
export function topK(query, items, k = 8) {
  return items.map((item) => ({ item, score: cosine(query, item.vector) })).sort((x, y) => y.score - x.score).slice(0, k);
}
