// PubMedQA-L (expert-labeled, public): fetch via the Hugging Face datasets server, cache locally, draw a seeded stratified sample.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const CACHE = fileURLToPath(new URL('./data/pqa_labeled.json', import.meta.url));
const URL_BASE = 'https://datasets-server.huggingface.co/rows?dataset=qiaojin/PubMedQA&config=pqa_labeled&split=train';

export async function loadAll() {
  if (existsSync(CACHE)) return JSON.parse(readFileSync(CACHE, 'utf8'));
  const rows = [];
  for (let offset = 0; offset < 1000; offset += 100) {
    const res = await fetch(`${URL_BASE}&offset=${offset}&length=100`, { signal: AbortSignal.timeout(30_000) });
    if (!res.ok) throw new Error(`Dataset server returned HTTP ${res.status}`);
    for (const { row } of (await res.json()).rows) {
      rows.push({ id: String(row.pubid), question: row.question, labels: row.context.labels, contexts: row.context.contexts, label: row.final_decision });
    }
  }
  mkdirSync(fileURLToPath(new URL('./data/', import.meta.url)), { recursive: true });
  writeFileSync(CACHE, JSON.stringify(rows));
  return rows;
}

function mulberry32(seed) {
  let a = seed;
  return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

// Proportional stratified sample: each label keeps its share of the full set (about 55% yes, 34% no, 11% maybe).
export function stratifiedSample(rows, n, seed) {
  const rand = mulberry32(seed);
  const byLabel = new Map();
  for (const r of rows) byLabel.set(r.label, [...(byLabel.get(r.label) ?? []), r]);
  const picked = [];
  for (const [label, list] of [...byLabel].sort()) {
    const shuffled = [...list].sort(() => rand() - 0.5);
    picked.push(...shuffled.slice(0, Math.round((list.length / rows.length) * n)));
  }
  return picked.slice(0, n);
}
