// Merges the full writer comparison (12 targets, both writers) with the rerun of the refused Claude requests into one final report
// and writes the small summary the /eval page renders. Usage: node eval/writer-compare-final.js <full report.json> <rerun report.json>
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const [fullPath, rerunPath] = process.argv.slice(2);
const full = JSON.parse(readFileSync(fullPath, 'utf8'));
const rerun = JSON.parse(readFileSync(rerunPath, 'utf8'));
const OUT = fileURLToPath(new URL('./results/', import.meta.url));
const median = (xs) => { const s = [...xs].sort((a, b) => a - b); return s[Math.floor((s.length - 1) / 2)]; };
const p90 = (xs) => { const s = [...xs].sort((a, b) => a - b); return s[Math.min(s.length - 1, Math.ceil(s.length * 0.9) - 1)]; };

const rerunBy = new Map(rerun.rows.map((r) => [r.target, r.claude]));
const rows = full.rows.map((r) => {
  const again = rerunBy.get(r.target);
  return { target: r.target, nemotron: r.nemotron, claude: { ...r.claude, ...(r.claude.failure && again ? { refusalRepeated: again.failure === 'refusal', stopReason: again.stopReason, stopDetails: again.stopDetails, rerunCostUsd: again.costUsd } : {}) } };
});
const completedTargets = rows.filter((r) => !r.claude.failure).map((r) => r.target);
const refused = rows.filter((r) => r.claude.failure);

function stats(list, attempts = list) {
  const ok = list.filter((r) => !r.failure);
  const claims = ok.reduce((t, r) => t + r.claims, 0);
  const verified = ok.reduce((t, r) => t + r.verified, 0);
  return { attempted: attempts.length, completed: ok.length, claims, verified, verifiedShare: verified / claims, meanCostUsdAllAttempts: attempts.reduce((t, r) => t + r.costUsd, 0) / attempts.length, meanCostUsdCompleted: ok.reduce((t, r) => t + r.costUsd, 0) / ok.length, medianLatencyMs: median(ok.map((r) => r.latencyMs)), p90LatencyMs: p90(ok.map((r) => r.latencyMs)), allSixSections: ok.filter((r) => r.sectionsFilled === 6).length };
}
const nem = rows.map((r) => r.nemotron);
const nemAll = stats(nem);
const nemSame = stats(rows.filter((r) => completedTargets.includes(r.target)).map((r) => r.nemotron));
const claude = stats(rows.map((r) => r.claude));
const categories = [...new Set(refused.map((r) => r.claude.stopDetails?.category).filter(Boolean))];
const pct = (x) => `${(x * 100).toFixed(1)}%`;
const usd = (x) => `$${x.toFixed(4)}`;
const sec = (ms) => `${(ms / 1000).toFixed(1)} s`;

const summary = {
  title: 'Same sources, different writer',
  generatedAt: new Date().toISOString(),
  basis: `The same ${rows.length} targets, the same saved sources, the same writer prompt and the same quote check; only the writer model differs. Writer calls only (retrieval and planning excluded). Claude Opus 5.5 at low effort, no temperature; refusals count as failures.`,
  rows: [
    { writer: 'Nemotron 3 Super (low reasoning, as in the app)', completed: `${nemAll.completed} of ${nemAll.attempted}`, claims: `${nemAll.verified} of ${nemAll.claims} (${pct(nemAll.verifiedShare)})`, costPerDossierUsd: nemAll.meanCostUsdAllAttempts, medianLatencyMs: nemAll.medianLatencyMs, note: 'all 12 targets' },
    { writer: 'Nemotron 3 Super, only the targets Claude completed', completed: `${nemSame.completed} of ${nemSame.attempted}`, claims: `${nemSame.verified} of ${nemSame.claims} (${pct(nemSame.verifiedShare)})`, costPerDossierUsd: nemSame.meanCostUsdAllAttempts, medianLatencyMs: nemSame.medianLatencyMs, note: `${completedTargets.length} targets, like for like with Claude` },
    { writer: 'Claude Opus 5.5 (low effort)', completed: `${claude.completed} of ${claude.attempted}`, claims: `${claude.verified} of ${claude.claims} (${pct(claude.verifiedShare)})`, costPerDossierUsd: claude.meanCostUsdAllAttempts, costPerCompletedUsd: claude.meanCostUsdCompleted, medianLatencyMs: claude.medianLatencyMs, note: `${refused.length} of ${claude.attempted} requests refused by the API (category ${categories.join(', ') || 'unknown'}: ${refused.map((r) => r.target).join(', ')}); the refusals repeated when rerun; refused requests are billed and counted as failures` },
  ],
  ratios: { costVsNemotronAllAttempts: claude.meanCostUsdAllAttempts / nemAll.meanCostUsdAllAttempts, costVsNemotronSameTargets: claude.meanCostUsdCompleted / nemSame.meanCostUsdCompleted, latencyVsNemotronSameTargets: claude.medianLatencyMs / nemSame.medianLatencyMs },
  refused: refused.map((r) => ({ target: r.target, stopReason: r.claude.stopReason, category: r.claude.stopDetails?.category ?? null, repeatedOnRerun: r.claude.refusalRepeated ?? null })),
};
const report = { ...summary, setup: full.setup, details: { nemotronAll: nemAll, nemotronSameTargets: nemSame, claude }, rows: rows, sources: { fullRun: fullPath.split('/').pop(), rerun: rerunPath.split('/').pop(), note: 'stop_details of the first attempt were not captured; the three refused requests were rerun once with stop_details recorded and refused again with the categories listed in `refused`' } };
const stamp = summary.generatedAt.replace(/[:.]/g, '-');
writeFileSync(`${OUT}writer-compare-final-${stamp}.json`, JSON.stringify(report, null, 1));
writeFileSync(fileURLToPath(new URL('../src/frontend/eval-writers.json', import.meta.url)), JSON.stringify(summary, null, 1));
const md = `# Same sources, different writer (${summary.generatedAt.slice(0, 10)})

${summary.basis}

On the targets Claude completed, its quotes are better grounded: **${pct(claude.verifiedShare)}** of its ${claude.claims} claims verified against the source text, against **${pct(nemSame.verifiedShare)}** for Nemotron 3 Super on the same ${nemSame.completed} targets (${pct(nemAll.verifiedShare)} over all 12). That costs ${summary.ratios.costVsNemotronSameTargets.toFixed(1)}x more per completed dossier (${usd(claude.meanCostUsdCompleted)} vs ${usd(nemSame.meanCostUsdCompleted)}) and takes ${summary.ratios.latencyVsNemotronSameTargets.toFixed(1)}x as long (median ${sec(claude.medianLatencyMs)} vs ${sec(nemSame.medianLatencyMs)}), and the Anthropic API refused **${refused.length} of ${claude.attempted}** requests (${refused.map((r) => r.target).join(', ')}) with stop_reason \`refusal\`, category \`${categories.join(', ')}\`; all ${refused.length} refused again on a rerun. A refusal means no dossier, so it is counted as a failure; refused requests are still billed (all attempts: ${usd(claude.meanCostUsdAllAttempts)} per dossier, ${summary.ratios.costVsNemotronAllAttempts.toFixed(1)}x Nemotron).

| Writer | Dossiers completed | Claims verified | Writer cost per dossier | Writer latency median / p90 |
| --- | --- | --- | --- | --- |
| Nemotron 3 Super (low reasoning effort, as in the app), all 12 targets | ${nemAll.completed} of ${nemAll.attempted} | ${nemAll.verified} of ${nemAll.claims} (${pct(nemAll.verifiedShare)}) | ${usd(nemAll.meanCostUsdAllAttempts)} | ${sec(nemAll.medianLatencyMs)} / ${sec(nemAll.p90LatencyMs)} |
| Nemotron 3 Super, only the ${nemSame.completed} targets Claude completed | ${nemSame.completed} of ${nemSame.attempted} | ${nemSame.verified} of ${nemSame.claims} (${pct(nemSame.verifiedShare)}) | ${usd(nemSame.meanCostUsdAllAttempts)} | ${sec(nemSame.medianLatencyMs)} / ${sec(nemSame.p90LatencyMs)} |
| Claude Opus 5.5 (effort low, no temperature; $4 / $20 per 1M tokens) | ${claude.completed} of ${claude.attempted} | ${claude.verified} of ${claude.claims} (${pct(claude.verifiedShare)}) | ${usd(claude.meanCostUsdAllAttempts)} all attempts, ${usd(claude.meanCostUsdCompleted)} completed only | ${sec(claude.medianLatencyMs)} / ${sec(claude.p90LatencyMs)} |

Refusals (counted as failures): ${refused.map((r) => `${r.target}: stop_reason \`${r.claude.stopReason}\`, category \`${r.claude.stopDetails?.category}\`, repeated on rerun: ${r.claude.refusalRepeated}`).join('; ')}. The API's explanation text only suggests configuring a fallback model; none is configured here.

Setup: max_tokens ${full.setup.maxTokens}; ${full.setup.concurrency} requests in flight; prices: Nemotron live Token Factory prices, Claude list price. The first attempt did not record stop_details; the three refused requests were rerun once with stop_details recorded. Full per-target results: \`${fullPath.split('/').pop()}\` and \`${rerunPath.split('/').pop()}\`; the merged record is \`writer-compare-final-${stamp}.json\`. Not a claim about Claude in general: one prompt, one effort setting, 12 targets.
`;
writeFileSync(`${OUT}writer-compare-final-${stamp}.md`, md);
console.log(md);
