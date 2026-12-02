// Renders eval-results.json. Every value goes through textContent.
const $ = (id) => document.getElementById(id);
const el = (tag, props = {}, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids.filter((k) => k !== null && k !== undefined && k !== false)); return n; };
const pct = (x) => `${(x * 100).toFixed(0)}%`;
const sec = (ms) => `${(ms / 1000).toFixed(1)} s`;
const usd = (x) => (x == null ? 'n/a' : `$${x < 1 ? x.toFixed(2) : x.toFixed(2)}`);

async function main() {
  const res = await fetch('/eval-results.json');
  if (!res.ok) { $('intro').textContent = 'No evaluation results have been published yet.'; return; }
  const r = await res.json();
  $('intro').textContent = `${r.n} expert-labeled biomedical questions from ${r.dataset}, run through ${r.models.length} models with the identical prompt. Each model must answer yes, no or maybe and quote the supporting sentence; the quote is checked against the abstract. Run on ${r.generatedAt.slice(0, 10)}.`;

  const product = r.models.find((m) => m.key === 'nemotron-super');
  const closed = r.models.find((m) => m.open === false);
  const takes = [];
  if (product && closed) {
    takes.push([`${(closed.costPer1000Usd / product.costPer1000Usd).toFixed(0)}× cheaper`, `Nemotron 3 Super costs ${usd(product.costPer1000Usd)} per 1,000 answers vs ${usd(closed.costPer1000Usd)} for ${closed.label.split(' (')[0]}.`]);
    takes.push([`${(closed.medianMs / product.medianMs).toFixed(1)}× faster`, `Median answer in ${sec(product.medianMs)} vs ${sec(closed.medianMs)}.`]);
    takes.push([`${pct(product.accuracy)} vs ${pct(closed.accuracy)}`, `Accuracy against expert labels (n=${r.n}); intervals in the table show how much the gap is within noise.`]);
  } else if (product) {
    takes.push([pct(product.accuracy), `Nemotron 3 Super accuracy against expert labels (n=${r.n}).`]);
    takes.push([usd(product.costPer1000Usd), 'per 1,000 answers']);
  }
  $('takeaways').replaceChildren(...takes.map(([big, small]) => el('div', { className: 'take' }, el('b', { textContent: big }), el('span', { textContent: small }))));

  $('table').tBodies[0].replaceChildren(...r.models.map((m) => {
    const tr = el('tr', { className: m.key === 'nemotron-super' ? 'product' : m.open ? '' : 'closed' });
    const name = el('td', {}, m.label, m.key === 'nemotron-super' ? el('span', { className: 'tag', textContent: 'used in the app' }) : null);
    tr.append(name,
      el('td', { textContent: `${pct(m.accuracy)} (${pct(m.accuracyCi95[0])}–${pct(m.accuracyCi95[1])})` }),
      el('td', { textContent: pct(m.quoteVerifiedRate) }),
      el('td', { textContent: usd(m.costPer1000Usd) }),
      el('td', { textContent: `${sec(m.medianMs)} / ${sec(m.p90Ms)}` }),
      el('td', { textContent: String(m.failures) }));
    return tr;
  }));
  $('notes').textContent = `Always answering "${r.majorityLabel}" scores ${pct(r.majorityBaseline)}. ${r.closedBaselineNote ?? ''}`;
  $('method').replaceChildren(...[
    `Dataset: ${r.dataset}; stratified sample of ${r.n} questions (labels ${JSON.stringify(r.labelDistribution)}), fixed seed ${r.seed}.`,
    'Prompt (identical for all models): the question and the abstract, then “answer yes, no or maybe and give one verbatim quote of 5 to 40 words”. Temperature 0 where the model allows it.',
    'Accuracy: exact match with the expert label. Quotes verified: the quote occurs in the abstract after normalising case and punctuation.',
    'Cost: tokens used × the provider’s per-token prices on the run date. Latency: wall-clock time per answer, five requests in flight.',
    'Open models run on Nebius Token Factory. The closed baseline is disclosed above and used only for this comparison; the app itself uses only the open Nemotron model.',
    'Limitation: PubMedQA is public and may be in every model’s training data; a sample of 100 gives wide intervals, so small gaps are not significant.',
  ].map((t) => el('li', { textContent: t })));
}
main().catch(() => { $('intro').textContent = 'Results could not be loaded.'; });
