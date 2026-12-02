// Renders eval-results.json. Every value goes through textContent.
const $ = (id) => document.getElementById(id);
const el = (tag, props = {}, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids.filter((k) => k !== null && k !== undefined && k !== false)); return n; };
const pct = (x) => `${(x * 100).toFixed(0)}%`;
const sec = (ms) => `${(ms / 1000).toFixed(1)} s`;
const usd = (x) => (x == null ? 'n/a' : `$${x.toFixed(2)}`);

const split = (label) => { const [name, setting] = label.split(' · '); return [name, setting ?? '']; };

function row(m, highlight) {
  const [name, setting] = split(m.label);
  const tag = highlight[m.key];
  const bar = el('div', { className: 'bar2' }, el('div', { className: 'ci', style: `left:${m.accuracyCi95[0] * 100}%;width:${(m.accuracyCi95[1] - m.accuracyCi95[0]) * 100}%` }), el('div', { className: 'pt', style: `left:${m.accuracy * 100}%` }));
  return el('tr', { className: tag ? 'hl' : '' },
    el('td', {}, el('b', {}, name, tag ? el('span', { className: 'tag', textContent: tag }) : null, m.open ? null : el('span', { className: 'tag closed', textContent: 'closed baseline' })), el('small', { textContent: setting || (m.open ? 'open weights, default reasoning' : '') })),
    el('td', { className: 'acc' }, el('div', { className: 'accrow' }, bar, el('b', { textContent: pct(m.accuracy) }), el('small', { textContent: `${pct(m.accuracyCi95[0])}–${pct(m.accuracyCi95[1])}` }))),
    el('td', { textContent: pct(m.quoteVerifiedRate) }),
    el('td', { textContent: usd(m.costPer1000Usd) }),
    el('td', { textContent: `${sec(m.medianMs)} · ${sec(m.p90Ms)}` }),
    el('td', { textContent: m.failures ? String(m.failures) : '0' }));
}

function take(big, title, text, plain) {
  return el('div', { className: `take${plain ? ' plain' : ''}` }, el('b', { textContent: big }), el('strong', { textContent: title }), el('span', { textContent: text }));
}

async function main() {
  const res = await fetch('/eval-results.json');
  if (!res.ok) { $('intro').textContent = 'No evaluation results have been published yet.'; return; }
  const r = await res.json();
  $('intro').textContent = `${r.n} expert-labeled biomedical questions (${r.dataset.split(' (')[0]}), the same prompt for every model: answer yes, no or maybe and quote the sentence that supports it. Each quote is checked against the abstract.`;
  $('table-sub').textContent = `Sorted by accuracy. Accuracy is exact match with the expert label; always answering “${r.majorityLabel}” would score ${pct(r.majorityBaseline)}.`;

  const best = r.models.find((m) => m.key === 'nemotron-super-think');
  const closed = r.models.find((m) => m.open === false);
  if (best && closed) {
    const ratio = closed.costPer1000Usd / best.costPer1000Usd;
    const overlap = best.accuracyCi95[0] <= closed.accuracyCi95[1] && closed.accuracyCi95[0] <= best.accuracyCi95[1];
    $('takeaways').replaceChildren(
      take(`${ratio.toFixed(1)}× cheaper`, 'Nemotron 3 Super vs Claude Opus 5.5', `${usd(best.costPer1000Usd)} vs ${usd(closed.costPer1000Usd)} per 1,000 answers, live per-token prices.`),
      take(`${pct(best.accuracy)} vs ${pct(closed.accuracy)}`, 'Accuracy against expert labels', overlap ? 'Statistically tied at n=100: the 95% intervals overlap.' : `Intervals: ${pct(best.accuracyCi95[0])}–${pct(best.accuracyCi95[1])} vs ${pct(closed.accuracyCi95[0])}–${pct(closed.accuracyCi95[1])}.`),
      take(`${sec(best.medianMs)} vs ${sec(closed.medianMs)}`, 'Median time per answer', best.medianMs > closed.medianMs ? 'The closed model is faster here; we report it anyway.' : 'Nemotron is also faster per answer.', true));
  }

  $('table').tBodies[0].replaceChildren(...[...r.models].sort((a, b) => b.accuracy - a.accuracy).map((m) => row(m, { 'nemotron-super-think': 'Proofline plans with this', 'nemotron-super': 'Proofline writes with this' })));
  $('notes').textContent = r.closedBaselineNote ?? '';
  $('method').replaceChildren(...[
    `Sample: ${r.n} questions drawn with a fixed seed (${r.seed}), keeping the label mix (${Object.entries(r.labelDistribution).map(([k, v]) => `${v} ${k}`).join(', ')}).`,
    'Same system and user prompt for every model, temperature 0 where the model accepts it. The prompt is stored in the results file.',
    'Quotes found in source: the model’s quote occurs in the abstract after normalising case, punctuation and whitespace. This is the same check Proofline runs on every dossier claim.',
    'Cost: tokens used × per-token prices on the run date (Token Factory prices read live; the closed model’s from its published price page). Latency: wall-clock per answer with five requests in flight.',
    'Reasoning matters: Nemotron 3 Super at default reasoning scores 13 points above its low-effort setting. Proofline lets Nemotron reason while it plans the research and uses low effort only to copy quotes into the dossier, where full reasoning used the whole token budget on our test and returned nothing.',
    'Some answers were lost to token caps (the “Failed” column); a first Ultra run with a 3,000-token cap lost 8 and was rerun with 8,000.',
    'Limits: PubMedQA is public and may be in every model’s training data; 100 questions give wide intervals, so gaps of a few points are not significant. The closed baseline is used only for this comparison; the app itself calls only open Nemotron on Token Factory.',
  ].map((t) => el('li', { textContent: t })));
}
async function dossiers() {
  const res = await fetch('/eval-dossiers.json');
  if (!res.ok) return;
  const d = await res.json();
  const u = d.summary;
  $('dossier-sub').textContent = `The real agent (Nemotron 3 Super, four databases) run on ${d.runs} drug targets: ${u.verified} of ${u.claims} claims (${pct(u.verifiedShare)}) quote text that was found in the fetched source; median time ${sec(u.medianLatencyMs)}, slowest ${sec(u.maxLatencyMs)}, average cost $${u.meanCostUsd.toFixed(4)} per dossier. ${u.runsWithAllSixSections} of ${d.completed} dossiers filled all six sections; ${u.runsAtLeast80PctVerified} of ${d.completed} had at least 80% of claims verified.`;
  $('dossier-table').tBodies[0].replaceChildren(...d.rows.map((r) => (r.ok
    ? el('tr', {}, el('td', {}, el('b', { textContent: r.target }), el('small', { textContent: r.disease ?? 'no disease given' })), el('td', { textContent: `${r.verified} of ${r.claims} · ${pct(r.verifiedShare)}` }), el('td', { textContent: `${r.sources} from ${r.sourceFamilies} databases` }), el('td', { textContent: String(r.toolCalls) }), el('td', { textContent: sec(r.latencyMs) }), el('td', { textContent: `$${r.costUsd.toFixed(4)}` }))
    : el('tr', {}, el('td', {}, el('b', { textContent: r.target })), el('td', { colSpan: 5, textContent: `Run failed: ${r.error}` })))));
  $('dossier-card').hidden = false;
}
dossiers().catch(() => {});
main().catch(() => { $('intro').textContent = 'Results could not be loaded.'; });
