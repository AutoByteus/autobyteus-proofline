// Feasibility probe (2026-12-02): list Nebius model ids + one evidence-grounded call per model.
// Usage: node probes/model-probe.mjs <envfile> [model ...]   (never prints key values)
import { readFileSync } from 'node:fs';

const envFile = process.argv[2];
const env = Object.fromEntries(readFileSync(envFile, 'utf8').split('\n').filter((l) => /^[A-Z_]+=/.test(l)).map((l) => { const i = l.indexOf('='); return [l.slice(0, i), l.slice(i + 1).trim().replace(/^"|"$/g, '')]; }));
const KEY = env.NEBIUS_API_KEY;
const BASE = 'https://api.tokenfactory.nebius.com/v1';
const H = { 'Content-Type': 'application/json', Authorization: `Bearer ${KEY}` };

const models = await (await fetch(`${BASE}/models?verbose=true`, { headers: H })).json();
const ids = (models.data || []).map((m) => `${m.id} ${m.pricing ? `${(m.pricing.prompt * 1e6).toFixed(2)}/${(m.pricing.completion * 1e6).toFixed(2)}` : ''}`);
console.log(ids.filter((s) => /nemotron|kimi|deepseek|glm|qwen|gpt-oss|llama/i.test(s)).join('\n'));

const evidence = `[S1] UniProt P01116 (KRAS_HUMAN) function: "Ras proteins bind GDP/GTP and possess intrinsic GTPase activity. Plays an important role in the regulation of cell proliferation."
[S2] ClinicalTrials.gov NCT03600883: "A Phase 1/2, Open-label Study Evaluating the Safety, Tolerability, PK, and Efficacy of AMG 510 in Subjects With Solid Tumors With a Specific KRAS Mutation"`;
const q = `Question: What does KRAS do, and is there a clinical-stage drug that targets a KRAS mutation?
Use ONLY the evidence. Return JSON only: {"answer":"...","claims":[{"text":"...","source":"S1","quote":"verbatim 5-25 words from that source"}]}`;

for (const model of process.argv.slice(3)) {
  const t = Date.now();
  const extra = /nemotron/i.test(model) ? {} : {};
  const r = await fetch(`${BASE}/chat/completions`, { method: 'POST', headers: H, body: JSON.stringify({ model, messages: [{ role: 'user', content: `${evidence}\n\n${q}` }], max_tokens: 3000, temperature: 0, ...extra }) });
  const d = await r.json();
  const msg = d.choices?.[0]?.message || {};
  console.log(JSON.stringify({ model, status: r.status, ms: Date.now() - t, usage: d.usage, reasoningChars: (msg.reasoning_content || '').length, content: (msg.content || JSON.stringify(d).slice(0, 300)).slice(0, 600) }, null, 1));
}
