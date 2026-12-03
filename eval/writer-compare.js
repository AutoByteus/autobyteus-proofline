// Product-level closed comparison: the SAME gathered sources (saved by eval/dossiers.js), the SAME writer prompt and the SAME
// verification (src/verify.js); only the writer model differs. Writer-only cost and latency are measured here for both writers.
// Usage: node eval/writer-compare.js [--max-claude-usd 2.5] [--only APOE,BRAF] [--writers claude]   Nothing under src/frontend/ is written.
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { extractJson } from '../src/backend/model-client.js';
import { verifyDossier } from '../src/backend/verify.js';
import { evalClient, evalConfig as config } from './env.js';
import { baselineChat, CLOSED_MODEL, closedModels } from './baseline.js';

const client = evalClient();
const RUNS = fileURLToPath(new URL('./results/dossier-runs/', import.meta.url));
const OUT = fileURLToPath(new URL('./results/', import.meta.url));
const RAW = `${OUT}writer-compare-raw/`;
const CONCURRENCY = 3;
const MAX_TOKENS = 8000;
const argv = (name) => { const i = process.argv.indexOf(`--${name}`); return i > 0 ? process.argv[i + 1] : null; };
const ONLY = argv('only')?.split(',') ?? null;
const WRITERS = (argv('writers') ?? 'nemotron,claude').split(',');
const budgetArg = process.argv.indexOf('--max-claude-usd');
const CLAUDE_BUDGET_USD = budgetArg > 0 ? Number(process.argv[budgetArg + 1]) : 2.5;
if (!closedModels.length) { console.error('No baseline key file found: nothing to compare.'); process.exit(2); }

// ---- copied verbatim from src/agent.js (not exported there); checked against the source below so they cannot drift ----
const SECTIONS = ['Summary', 'Biology & function', 'Disease evidence', 'Therapeutic landscape', 'Recent literature', 'Risks and open questions'];

const WRITER_SYSTEM = `You write evidence dossiers for biotech analysts. Use ONLY the numbered sources given. Every claim must cite one source id and include a verbatim quote of 5 to 40 words copied exactly from that source's text. Never state anything you cannot quote. If something was not found, say so in the "Risks and open questions" section as a claim about what the sources lack, quoting the nearest relevant source text, or omit it. Reply with JSON only.`;

function writerPrompt({ target, disease }, sources) {
  const block = sources.map((s) => `[${s.id}] ${s.title}\nURL: ${s.url}\n${s.text}`).join('\n\n');
  return `Target: ${target}${disease ? `\nDisease: ${disease}` : ''}

SOURCES
${block || '(no sources were retrieved)'}

Write the dossier as JSON: {"sections":[{"title":"...","claims":[{"text":"one factual sentence","source":"S3","quote":"verbatim 5-40 words from S3"}]}]}
Use exactly these six section titles in this order: ${SECTIONS.map((s) => `"${s}"`).join(', ')}.
Aim for 3 to 5 claims per section, drawing on different sources and kinds of evidence (database entries, papers, trials); the Summary section holds the 3 most important claims. Do not repeat the same claim. Clinical-stage drugs must be described as investigational unless a source says approved.`;
}

function cleanDossier(json, byId) {
  const sections = SECTIONS.map((title) => {
    const found = (json?.sections ?? []).find((s) => String(s.title).toLowerCase().startsWith(title.toLowerCase().slice(0, 6)));
    return { title, claims: [] , raw: found?.claims ?? [] };
  });
  let dropped = 0;
  for (const s of sections) {
    for (const c of s.raw) {
      const source = byId.get(c?.source);
      if (!source || !c.text || !c.quote) { dropped += 1; continue; }
      s.claims.push({ text: String(c.text), source: source.id, url: source.url, sourceTitle: source.title, quote: String(c.quote) });
    }
    delete s.raw;
  }
  return { dossier: { sections }, dropped };
}
// ---- end of copied code ----

const agentSource = readFileSync(fileURLToPath(new URL('../src/backend/agent.js', import.meta.url)), 'utf8');
for (const [name, text] of [['SECTIONS', `const SECTIONS = ['Summary', 'Biology & function', 'Disease evidence', 'Therapeutic landscape', 'Recent literature', 'Risks and open questions'];`], ['WRITER_SYSTEM', `const WRITER_SYSTEM = \`${WRITER_SYSTEM}\`;`], ['writerPrompt', writerPrompt.toString()], ['cleanDossier', cleanDossier.toString()]]) {
  if (!agentSource.includes(text)) throw new Error(`${name} differs from src/backend/agent.js: update the copy in eval/writer-compare.js`);
}

const median = (xs) => { const s = [...xs].sort((a, b) => a - b); return s.length ? s[Math.floor((s.length - 1) / 2)] : null; };
const p90 = (xs) => { const s = [...xs].sort((a, b) => a - b); return s.length ? s[Math.min(s.length - 1, Math.ceil(s.length * 0.9) - 1)] : null; };

// Same shape as src/backend/model-client.js chatJson (one retry with a correction), for the Claude client.
async function claudeJson(system, user) {
  const base = [{ role: 'user', content: user }];
  let messages = base;
  const usage = { prompt: 0, completion: 0 };
  let ms = 0;
  for (let attempt = 0; attempt < 2; attempt += 1) {
    const res = await baselineChat({ model: CLOSED_MODEL.id, system, messages, maxTokens: MAX_TOKENS });
    usage.prompt += res.usage.prompt_tokens; usage.completion += res.usage.completion_tokens; ms += res.ms;
    if (res.stopReason === 'refusal') return { json: null, failure: 'refusal', stopReason: res.stopReason, stopDetails: res.stopDetails, usage, ms };
    const json = extractJson(res.message.content);
    if (json) return { json, usage, ms };
    messages = [...base, { role: 'assistant', content: res.message.content.slice(0, 2000) }, { role: 'user', content: 'That was not valid JSON. Reply again with the JSON object only.' }];
  }
  return { json: null, failure: 'unparseable JSON after one retry', usage, ms };
}

async function nemotronJson(system, user) {
  const r = await client.chatJson({ model: config.model, maxTokens: MAX_TOKENS, effort: 'low', timeoutMs: 90_000, messages: [{ role: 'system', content: system }, { role: 'user', content: user }] });
  const usage = r.usages.reduce((t, u) => ({ prompt: t.prompt + (u.prompt_tokens ?? 0), completion: t.completion + (u.completion_tokens ?? 0) }), { prompt: 0, completion: 0 });
  return { json: r.json, failure: r.json ? null : 'unparseable JSON after one retry', usage, ms: r.ms };
}

async function pool(items, worker) {
  const out = new Array(items.length);
  let next = 0;
  await Promise.all(Array.from({ length: CONCURRENCY }, async () => { for (;;) { const i = next++; if (i >= items.length) return; out[i] = await worker(items[i]); } }));
  return out;
}

const records = readdirSync(RUNS).filter((f) => f.endsWith('.json')).sort().map((f) => ({ file: f, rec: JSON.parse(readFileSync(`${RUNS}${f}`, 'utf8')) }));
if (ONLY) records.splice(0, records.length, ...records.filter((r) => ONLY.includes(r.rec.input.target)));
mkdirSync(RAW, { recursive: true });
const prices = await client.prices();
const nemotronPrice = prices.get(config.model);
let claudeSpent = 0;

async function runWriter(kind, { file, rec }) {
  const target = rec.input.target;
  const byId = new Map(rec.sources.map((s) => [s.id, s]));
  const price = kind === 'claude' ? CLOSED_MODEL.price : nemotronPrice;
  if (kind === 'claude' && claudeSpent >= CLAUDE_BUDGET_USD) return { target, writer: kind, skipped: 'Claude budget reached' };
  try {
    const call = kind === 'claude' ? claudeJson : nemotronJson;
    const r = await call(WRITER_SYSTEM, writerPrompt(rec.input, rec.sources));
    const costUsd = (r.usage.prompt * price.input + r.usage.completion * price.output) / 1e6;
    if (kind === 'claude') claudeSpent += costUsd;
    if (!r.json) return { target, writer: kind, failure: r.failure, stopReason: r.stopReason ?? null, stopDetails: r.stopDetails ?? null, costUsd, latencyMs: r.ms, promptTokens: r.usage.prompt, completionTokens: r.usage.completion };
    const { dossier, dropped } = cleanDossier(r.json, byId);
    const counts = verifyDossier(dossier, byId);
    const row = { target, writer: kind, claims: counts.total, verified: counts.verified, sectionsFilled: dossier.sections.filter((s) => s.claims.length).length, droppedUnsourced: dropped, costUsd, latencyMs: r.ms, promptTokens: r.usage.prompt, completionTokens: r.usage.completion };
    writeFileSync(`${RAW}${kind}-${file}`, JSON.stringify({ ...row, dossier }, null, 1));
    return row;
  } catch (err) {
    return { target, writer: kind, failure: `error: ${String(err.message).slice(0, 100)}` };
  }
}

const results = { nemotron: [], claude: [] };
for (const kind of WRITERS) {
  const t = Date.now();
  results[kind] = await pool(records, (r) => runWriter(kind, r));
  console.log(`${kind}: ${results[kind].filter((r) => !r.failure && !r.skipped).length}/${records.length} ok in ${((Date.now() - t) / 1000).toFixed(0)} s${kind === 'claude' ? `, Claude spend $${claudeSpent.toFixed(3)}` : ''}`);
}

function summarize(rows) {
  if (!rows.length) return null;
  const done = rows.filter((r) => !r.skipped);
  const ok = done.filter((r) => !r.failure);
  const claims = ok.reduce((t, r) => t + r.claims, 0);
  const verified = ok.reduce((t, r) => t + r.verified, 0);
  return { attempted: done.length, skipped: rows.length - done.length, failures: done.length - ok.length, failureReasons: done.filter((r) => r.failure).map((r) => `${r.target}: ${r.failure}`), claims, verified, verifiedShare: claims ? verified / claims : null,
    runsAllSixSections: ok.filter((r) => r.sectionsFilled === 6).length, runsAtLeast80PctVerified: ok.filter((r) => r.verified / r.claims >= 0.8).length,
    meanCostUsd: done.reduce((t, r) => t + r.costUsd, 0) / done.length, totalCostUsd: done.reduce((t, r) => t + r.costUsd, 0), medianLatencyMs: median(ok.map((r) => r.latencyMs)), p90LatencyMs: p90(ok.map((r) => r.latencyMs)),
    meanPromptTokens: Math.round(done.reduce((t, r) => t + r.promptTokens, 0) / done.length), meanCompletionTokens: Math.round(done.reduce((t, r) => t + r.completionTokens, 0) / done.length) };
}
const published = records.map(({ rec }) => rec.metrics);
const report = {
  generatedAt: new Date().toISOString(), targets: records.map((r) => r.rec.input.target),
  setup: { sources: 'the saved sources of the published Nemotron 3 Super dossier runs (eval/results/dossier-runs); no new retrieval', prompt: 'the app writer prompt (src/agent.js), checked against the source at start', verification: 'src/verify.js', maxTokens: MAX_TOKENS, concurrency: CONCURRENCY,
    nemotron: { model: config.model, reasoningEffort: 'low', temperature: 0, price: nemotronPrice }, claude: { model: CLOSED_MODEL.id, effort: CLOSED_MODEL.effort, temperature: 'not sent (not accepted by this model)', price: CLOSED_MODEL.price, budgetUsd: CLAUDE_BUDGET_USD },
    latencyNote: 'writer call(s) only, including the one JSON retry when needed; retrieval and planning excluded; three requests in flight' },
  nemotron: summarize(results.nemotron), claude: summarize(results.claude),
  publishedNemotronFullRun: { note: 'full-run figures of the published dossier runs (planner calls, retrieval and writer together; writer-only is not separable in the saved records)', claims: published.reduce((t, m) => t + m.claims, 0), verified: published.reduce((t, m) => t + m.verified, 0), medianLatencyMs: median(published.map((m) => m.latencyMs)), meanCostUsd: published.reduce((t, m) => t + m.costUsd, 0) / published.length },
  rows: records.map(({ rec }, i) => ({ target: rec.input.target, nemotron: results.nemotron[i], claude: results.claude[i] })),
  partial: Boolean(ONLY),
};
const stamp = report.generatedAt.replace(/[:.]/g, '-');
writeFileSync(`${OUT}writer-compare-${stamp}.json`, JSON.stringify(report, null, 1));
const pct = (x) => (x == null ? 'n/a' : `${(x * 100).toFixed(1)}%`);
const f = (s, w) => !s ? '' : `| ${w} | ${s.verified} of ${s.claims} (${pct(s.verifiedShare)}) | ${s.runsAllSixSections} of ${s.attempted} | $${s.meanCostUsd.toFixed(4)} ($${s.totalCostUsd.toFixed(3)} total) | ${(s.medianLatencyMs / 1000).toFixed(1)} s / ${(s.p90LatencyMs / 1000).toFixed(1)} s | ${s.failures} |`;
const pf = report.publishedNemotronFullRun;
const md = `# Writer comparison on identical sources (${report.generatedAt.slice(0, 10)})${ONLY ? ` — PARTIAL: only ${records.map((r) => r.rec.input.target).join(', ')}, writers ${WRITERS.join(', ')}` : ''}

Same ${records.length} targets, the same saved sources, the same writer prompt and the same verification (\`src/backend/verify.js\`); only the writer model differs. No new retrieval. Nothing under src/frontend/ was changed.

| Writer | Claims verified | Dossiers with all six sections | Writer cost per dossier | Writer latency median / p90 | Failures |
| --- | --- | --- | --- | --- | --- |
${f(report.nemotron, `Nemotron 3 Super (reasoning effort low, as in the app)`)}
${f(report.claude, `Claude Opus 5.5 (effort low, no temperature; $${CLOSED_MODEL.price.input}/$${CLOSED_MODEL.price.output} per 1M tokens)`)}

Writer-only figures: the writer call(s) including the one JSON retry when needed; max_tokens ${MAX_TOKENS}; ${CONCURRENCY} requests in flight; prices: Nemotron live Token Factory prices, Claude list price. Mean tokens per dossier (in / out): ${[report.nemotron && `Nemotron ${report.nemotron.meanPromptTokens} / ${report.nemotron.meanCompletionTokens}`, report.claude && `Claude ${report.claude.meanPromptTokens} / ${report.claude.meanCompletionTokens}`].filter(Boolean).join('; ')}.
${[report.nemotron, report.claude].some((x) => x?.failures) ? `\nFailures: ${[...(report.nemotron?.failureReasons ?? []).map((x) => `Nemotron ${x}`), ...(report.claude?.failureReasons ?? []).map((x) => `Claude ${x}`)].join('; ')}.\n` : ''}${report.claude?.skipped ? `\nPARTIAL: ${report.claude.skipped} Claude runs were skipped because the budget of $${CLAUDE_BUDGET_USD} was reached.\n` : ''}
For reference, the published Nemotron 3 Super dossier runs (full run: planner calls, retrieval and writer together; writer-only is not separable in the saved records): ${pf.verified} of ${pf.claims} claims verified (${pct(pf.verified / pf.claims)}), median ${(pf.medianLatencyMs / 1000).toFixed(1)} s, mean $${pf.meanCostUsd.toFixed(4)} per dossier.

Per target (verified / claims, writer $, writer seconds):

| Target | Nemotron 3 Super | Claude Opus 5.5 |
| --- | --- | --- |
${report.rows.map((r) => { const c = (x) => (!x ? 'not run' : x.skipped ? 'skipped' : x.failure ? `FAILED (${x.failure})` : `${x.verified}/${x.claims}, $${x.costUsd.toFixed(4)}, ${(x.latencyMs / 1000).toFixed(1)} s`); return `| ${r.target} | ${c(r.nemotron)} | ${c(r.claude)} |`; }).join('\n')}
`;
writeFileSync(`${OUT}writer-compare-${stamp}.md`, md);
console.log(md);
