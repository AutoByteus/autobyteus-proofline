// Product-level evaluation: run the real agent on a fixed list of targets and record how well it grounds its claims.
// Usage: node eval/dossiers.js   (needs NEBIUS_API_KEY like the app). Writes eval/results/dossiers-<stamp>.json and public/eval-dossiers.json,
// and the full run records to eval/results/dossier-runs/.
import { mkdirSync, writeFileSync, copyFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { runAgent } from '../src/agent.js';

const TARGETS = [
  ['KRAS', 'pancreatic cancer'], ['EGFR', 'non-small cell lung cancer'], ['PCSK9', 'hypercholesterolemia'], ['BRAF', 'melanoma'],
  ['LRRK2', 'Parkinson disease'], ['ERBB2', 'breast cancer'], ['BTK', 'chronic lymphocytic leukemia'], ['JAK2', 'myelofibrosis'],
  ['APOE', 'Alzheimer disease'], ['IDH1', 'glioma'], ['CD274', 'lung cancer'], ['TREM2', undefined],
];
const CONCURRENCY = 3;
const dir = fileURLToPath(new URL('./results/', import.meta.url));
mkdirSync(`${dir}dossier-runs/`, { recursive: true });

const FAMILIES = (sources) => new Set(sources.map((s) => new URL(s.url).host)).size;
const median = (xs) => { const s = [...xs].sort((a, b) => a - b); return s[Math.floor((s.length - 1) / 2)]; };

async function one([target, disease]) {
  const steps = [];
  try {
    const rec = await runAgent({ target, disease }, (e) => { if (e.type === 'step' && e.status !== 'start') steps.push(e); });
    const m = rec.metrics;
    writeFileSync(`${dir}dossier-runs/${target}.json`, JSON.stringify({ savedAt: new Date().toISOString(), ...rec, steps }));
    return { target, disease: disease ?? null, ok: true, claims: m.claims, verified: m.verified, verifiedShare: m.claims ? m.verified / m.claims : 0, sections: rec.dossier.sections.filter((s) => s.claims.length).length, sources: m.sources, sourceFamilies: FAMILIES(rec.sources), toolCalls: m.toolCalls, latencyMs: m.latencyMs, costUsd: m.costUsd, promptTokens: m.promptTokens, completionTokens: m.completionTokens };
  } catch (err) {
    return { target, disease: disease ?? null, ok: false, error: String(err.message).slice(0, 100) };
  }
}

const results = new Array(TARGETS.length);
let next = 0;
await Promise.all(Array.from({ length: CONCURRENCY }, async () => { for (;;) { const i = next++; if (i >= TARGETS.length) return; results[i] = await one(TARGETS[i]); console.log(`${results[i].target}: ${results[i].ok ? `${results[i].verified}/${results[i].claims} verified, ${(results[i].latencyMs / 1000).toFixed(1)} s, $${results[i].costUsd.toFixed(4)}` : `FAILED ${results[i].error}`}`); } }));

const okRows = results.filter((r) => r.ok);
const totals = okRows.reduce((t, r) => ({ claims: t.claims + r.claims, verified: t.verified + r.verified }), { claims: 0, verified: 0 });
const report = {
  generatedAt: new Date().toISOString(), model: 'nvidia/nemotron-3-super-120b-a12b', runs: results.length, completed: okRows.length,
  summary: {
    claims: totals.claims, verified: totals.verified, verifiedShare: totals.verified / totals.claims,
    runsAtLeast80PctVerified: okRows.filter((r) => r.verifiedShare >= 0.8).length,
    medianLatencyMs: median(okRows.map((r) => r.latencyMs)), maxLatencyMs: Math.max(...okRows.map((r) => r.latencyMs)),
    meanCostUsd: okRows.reduce((t, r) => t + r.costUsd, 0) / okRows.length,
    runsWithAllSixSections: okRows.filter((r) => r.sections === 6).length, runsWithAtLeast3SourceFamilies: okRows.filter((r) => r.sourceFamilies >= 3).length,
  },
  rows: results,
};
const stamp = report.generatedAt.replace(/[:.]/g, '-');
writeFileSync(`${dir}dossiers-${stamp}.json`, JSON.stringify(report, null, 1));
copyFileSync(`${dir}dossiers-${stamp}.json`, fileURLToPath(new URL('../public/eval-dossiers.json', import.meta.url)));
console.log(JSON.stringify(report.summary));
