// Evaluation harness: PubMedQA-L (yes/no/maybe vs expert labels) through several models with identical prompts.
// Usage: node eval/pubmedqa.js [--n 100] [--seed 7] [--models id1,id2] [--fresh]
// Writes eval/results/<stamp>.json + .md and copies the JSON to src/frontend/eval-results.json (the page's evaluation view) unless --no-publish.
import { existsSync, mkdirSync, readFileSync, writeFileSync, copyFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { extractJson } from '../src/backend/model-client.js';
import { isQuoteVerified } from '../src/backend/verify.js';
import { evalClient } from './env.js';
import { baselineChat, closedModels, CLOSED_MODEL } from './baseline.js';
import { loadAll, stratifiedSample } from './dataset.js';

const client = evalClient();
const arg = (name, fallback) => { const i = process.argv.indexOf(`--${name}`); return i > 0 ? process.argv[i + 1] : fallback; };
const N = Number(arg('n', 100));
const SEED = Number(arg('seed', 7));
const CONCURRENCY = 5;
const PROMPT_VERSION = 'v1';

const MODELS = [
  { key: 'nemotron-super', id: 'nvidia/nemotron-3-super-120b-a12b', label: 'Nemotron 3 Super 120B · low reasoning', effort: 'low', maxTokens: 3000, open: true },
  { key: 'nemotron-super-think', id: 'nvidia/nemotron-3-super-120b-a12b', label: 'Nemotron 3 Super 120B · default reasoning', maxTokens: 8000, open: true },
  { key: 'nemotron-35-super-vl', id: 'nvidia/Nemotron-3.5-Super-VL', label: 'Nemotron 3.5 Super VL (Nebius-recommended) · default reasoning', maxTokens: 8000, open: true },
  { key: 'nemotron-ultra', id: 'nvidia/Nemotron-3-Ultra-550b-a55b', label: 'Nemotron 3 Ultra 550B · low reasoning', effort: 'low', maxTokens: 8000, open: true },
  { key: 'nemotron-nano', id: 'nvidia/NVIDIA-Nemotron-3-Nano-30B-A3B', label: 'Nemotron 3 Nano 30B · low reasoning', effort: 'low', maxTokens: 3000, open: true },
  { key: 'deepseek-flash', id: 'deepseek-ai/DeepSeek-V4.1-Flash-1017', label: 'DeepSeek V4.1 Flash', maxTokens: 6000, open: true },
  { key: 'kimi-pro', id: 'moonshotai/Kimi-K3.1-Pro', label: 'Kimi K3.1 Pro (premium open model)', maxTokens: 8000, open: true },
];
for (const m of closedModels) MODELS.push({ key: m.id, id: m.id, label: 'Claude Opus 5.5 (closed baseline) · low effort', maxTokens: 4000, open: false, closed: true, price: m.price, effort: m.effort });
// The same model at its API-default effort (medium, sent explicitly) and at high effort; more output budget so thinking is not truncated.
for (const m of closedModels) {
  MODELS.push({ key: `${m.id}-medium`, id: m.id, label: 'Claude Opus 5.5 (closed baseline) · default effort (medium)', maxTokens: 16000, open: false, closed: true, price: m.price, effort: 'medium' });
  MODELS.push({ key: `${m.id}-high`, id: m.id, label: 'Claude Opus 5.5 (closed baseline) · high effort', maxTokens: 16000, open: false, closed: true, price: m.price, effort: 'high' });
}
const wanted = arg('models', '');
const selected = wanted ? MODELS.filter((m) => wanted.split(',').includes(m.key)) : MODELS;

const SYSTEM = 'You are a careful biomedical literature expert. Answer using only the provided abstract.';
const userPrompt = (item) => `Question: ${item.question}\n\nAbstract:\n${item.contexts.map((c, i) => `${item.labels[i] ? `${item.labels[i]}: ` : ''}${c}`).join('\n')}\n\nAnswer the question with "yes", "no" or "maybe", and give one verbatim quote of 5 to 40 words copied exactly from the abstract that best supports your answer. Reply with JSON only: {"answer":"yes|no|maybe","quote":"..."}`;

const median = (xs) => { const s = [...xs].sort((a, b) => a - b); return s.length ? s[Math.floor((s.length - 1) / 2)] : null; };
const p90 = (xs) => { const s = [...xs].sort((a, b) => a - b); return s.length ? s[Math.min(s.length - 1, Math.ceil(s.length * 0.9) - 1)] : null; };
function wilson(k, n) { if (!n) return [0, 0]; const z = 1.96; const p = k / n; const d = 1 + (z * z) / n; const c = p + (z * z) / (2 * n); const m = z * Math.sqrt((p * (1 - p)) / n + (z * z) / (4 * n * n)); return [(c - m) / d, (c + m) / d]; }

async function ask(model, item) {
  const user = userPrompt(item);
  try {
    const res = model.closed
      ? await baselineChat({ model: model.id, system: SYSTEM, user, maxTokens: model.maxTokens, effort: model.effort })
      : await client.chat({ model: model.id, messages: [{ role: 'system', content: SYSTEM }, { role: 'user', content: user }], maxTokens: model.maxTokens, effort: model.effort, timeoutMs: 120_000 });
    if (model.closed && res.stopReason === 'refusal') return { id: item.id, label: item.label, answer: null, failed: true, error: 'refusal', quoteVerified: false, promptTokens: res.usage.prompt_tokens, completionTokens: res.usage.completion_tokens, ms: res.ms };
    const json = extractJson(res.message.content);
    const answer = String(json?.answer ?? '').trim().toLowerCase();
    const valid = ['yes', 'no', 'maybe'].includes(answer);
    return { id: item.id, label: item.label, answer: valid ? answer : null, failed: !valid, error: valid ? null : (res.message.content ? 'unparseable answer' : 'empty answer'), quoteVerified: valid && isQuoteVerified(json.quote, item.contexts.join(' ')), promptTokens: res.usage.prompt_tokens ?? 0, completionTokens: res.usage.completion_tokens ?? 0, ms: res.ms };
  } catch (err) {
    return { id: item.id, label: item.label, answer: null, failed: true, error: String(err.message).slice(0, 100), quoteVerified: false, promptTokens: 0, completionTokens: 0, ms: 0 };
  }
}

async function pool(items, worker) {
  const out = new Array(items.length);
  let next = 0;
  await Promise.all(Array.from({ length: CONCURRENCY }, async () => { for (;;) { const i = next++; if (i >= items.length) return; out[i] = await worker(items[i]); } }));
  return out;
}

function summarize(model, rows, price) {
  const correct = rows.filter((r) => r.answer === r.label).length;
  const ok = rows.filter((r) => !r.failed);
  const cost = price ? rows.reduce((t, r) => t + (r.promptTokens * price.input + r.completionTokens * price.output) / 1e6, 0) : null;
  const [lo, hi] = wilson(correct, rows.length);
  const confusion = {};
  for (const r of rows) { const k = `${r.label}->${r.answer ?? 'none'}`; confusion[k] = (confusion[k] ?? 0) + 1; }
  return { key: model.key, id: model.id, label: model.label, open: model.open, maxTokens: model.maxTokens, reasoningEffort: model.effort ?? 'provider default', n: rows.length, correct, accuracy: correct / rows.length, accuracyCi95: [lo, hi], quoteVerifiedRate: ok.length ? ok.filter((r) => r.quoteVerified).length / ok.length : 0, failures: rows.length - ok.length,
    costPer1000Usd: cost == null ? null : (cost / rows.length) * 1000, medianMs: median(ok.map((r) => r.ms)), p90Ms: p90(ok.map((r) => r.ms)), avgPromptTokens: Math.round(rows.reduce((t, r) => t + r.promptTokens, 0) / rows.length), avgCompletionTokens: Math.round(rows.reduce((t, r) => t + r.completionTokens, 0) / rows.length), priceUsdPer1M: price ?? null, confusion };
}

function markdown(report) {
  const head = `# PubMedQA-L evaluation (${report.generatedAt.slice(0, 10)})\n\n${report.n} questions, stratified by expert label (seed ${report.seed}); labels: ${JSON.stringify(report.labelDistribution)}; always answering "${report.majorityLabel}" scores ${(report.majorityBaseline * 100).toFixed(0)}%. Identical prompt for every model, temperature 0.\n\n`;
  const rows = report.models.map((m) => `| ${m.label} | ${(m.accuracy * 100).toFixed(0)}% (${(m.accuracyCi95[0] * 100).toFixed(0)}–${(m.accuracyCi95[1] * 100).toFixed(0)}) | ${(m.quoteVerifiedRate * 100).toFixed(0)}% | ${m.costPer1000Usd == null ? 'n/a' : `$${m.costPer1000Usd.toFixed(2)}`} | ${(m.medianMs / 1000).toFixed(1)} s / ${(m.p90Ms / 1000).toFixed(1)} s | ${m.failures} |`);
  return `${head}| Model | Accuracy (95% CI) | Quotes verified | $ / 1,000 answers | Latency median / p90 | Failures |\n| --- | --- | --- | --- | --- | --- |\n${rows.join('\n')}\n`;
}

const all = await loadAll();
const sample = stratifiedSample(all, N, SEED);
const labelDistribution = sample.reduce((d, r) => ({ ...d, [r.label]: (d[r.label] ?? 0) + 1 }), {});
const [majorityLabel, majorityCount] = Object.entries(labelDistribution).sort((a, b) => b[1] - a[1])[0];
const prices = await client.prices();
const root = fileURLToPath(new URL('./results/', import.meta.url));
mkdirSync(root, { recursive: true });

const summaries = [];
for (const model of selected) {
  const cacheFile = `${root}raw-${model.key}-n${sample.length}-s${SEED}-${PROMPT_VERSION}.json`;
  let rows;
  if (!arg('fresh') && existsSync(cacheFile)) rows = JSON.parse(readFileSync(cacheFile, 'utf8'));
  else {
    const t = Date.now();
    rows = await pool(sample, (item) => ask(model, item));
    writeFileSync(cacheFile, JSON.stringify(rows));
    console.log(`${model.key}: ${rows.length} answers in ${((Date.now() - t) / 1000).toFixed(0)} s`);
  }
  const price = model.closed ? model.price : prices.get(model.id);
  const s = summarize(model, rows, price);
  summaries.push(s);
  console.log(`${model.key}: accuracy ${(s.accuracy * 100).toFixed(0)}%, quotes ${(s.quoteVerifiedRate * 100).toFixed(0)}%, failures ${s.failures}, $${s.costPer1000Usd?.toFixed(2)}/1k, median ${(s.medianMs / 1000).toFixed(1)} s`);
}

const report = { generatedAt: new Date().toISOString(), dataset: 'PubMedQA-L (qiaojin/PubMedQA, pqa_labeled, expert labels)', n: sample.length, seed: SEED, promptVersion: PROMPT_VERSION, labelDistribution, majorityLabel, majorityBaseline: majorityCount / sample.length, systemPrompt: SYSTEM, userPromptTemplate: userPrompt({ question: '<question>', contexts: ['<abstract>'], labels: [''] }), models: summaries, closedBaselineNote: closedModels.length ? `Closed baseline: ${CLOSED_MODEL.id} through the Anthropic API at three effort settings (low, default medium, high; each row says which), no temperature (not accepted by this model), max_tokens 4,000 at low and 16,000 at medium and high, prices $${CLOSED_MODEL.price.input}/$${CLOSED_MODEL.price.output} per 1M input/output tokens from the provider's price page.` : 'No closed baseline in this run.' };
const stamp = report.generatedAt.replace(/[:.]/g, '-');
writeFileSync(`${root}${stamp}.json`, JSON.stringify(report, null, 1));
writeFileSync(`${root}${stamp}.md`, markdown(report));
if (!process.argv.includes('--no-publish')) copyFileSync(`${root}${stamp}.json`, fileURLToPath(new URL('../src/frontend/eval-results.json', import.meta.url)));
console.log(markdown(report));
