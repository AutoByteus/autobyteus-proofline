// Page logic: streams a live run (NDJSON) or renders a saved example. Every model-written string goes through textContent.
const $ = (id) => document.getElementById(id);
const el = (tag, props = {}, ...kids) => {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...kids.filter((k) => k !== null && k !== undefined && k !== false));
  return node;
};
const safeHref = (u) => (/^https:\/\//.test(u) ? u : '#');

const TOOLS = {
  uniprot_lookup: 'UniProt',
  opentargets_target: 'Open Targets',
  pubmed_search: 'PubMed',
  trials_search: 'ClinicalTrials.gov',
};
const FAMILIES = { 'www.uniprot.org': 'UniProt', 'platform.opentargets.org': 'Open Targets', 'pubmed.ncbi.nlm.nih.gov': 'PubMed', 'clinicaltrials.gov': 'ClinicalTrials.gov' };

const state = { steps: new Map(), note: null };

function startView(input) {
  state.steps.clear();
  state.note = null;
  $('error').hidden = true;
  $('hero').classList.add('compact');
  $('r-title').textContent = `${input.target}${input.disease ? ` · ${input.disease}` : ''}`;
  $('r-score').className = 'score busy';
  $('r-score').textContent = 'Researching…';
  $('metrics').replaceChildren();
  $('steps').replaceChildren();
  $('steps-box').open = true;
  $('steps-title').textContent = 'Agent steps';
  $('sections').replaceChildren();
  $('sources').hidden = true;
  $('source-list').replaceChildren();
  $('result').hidden = false;
}

function stepQuery(e) {
  const a = e.args ?? {};
  const main = a.query ?? a.gene ?? a.symbol ?? a.term ?? '';
  const extra = a.condition ?? a.disease ?? '';
  return [main, extra && `in ${extra}`, a.recent && '(recent)'].filter(Boolean).join(' ');
}

function showStep(e) {
  const key = `${e.tool}|${JSON.stringify(e.args)}`;
  let li = state.steps.get(key);
  if (!li) { li = el('li'); state.steps.set(key, li); $('steps').append(li); }
  const icon = e.status === 'start' ? el('span', { className: 'ico run' }) : e.status === 'done' ? el('span', { className: 'ico done', textContent: '✓' }) : el('span', { className: 'ico fail', textContent: '!' });
  const count = e.status === 'start' ? '' : e.status === 'done' ? `${e.count} result${e.count === 1 ? '' : 's'}` : (e.error ?? 'failed');
  li.replaceChildren(icon, el('span', { className: 's-name', textContent: TOOLS[e.tool] ?? e.tool }), el('span', { className: 's-q', textContent: stepQuery(e) }), el('span', { className: 's-n', textContent: count }));
  state.note?.remove();
  state.note = null;
}

function showNote(message) {
  state.note?.remove();
  state.note = el('li', { className: 'note' }, el('span', { className: 'ico note run' }), el('span', { textContent: message }));
  $('steps').append(state.note);
}

function family(source) {
  try { return FAMILIES[new URL(source.url).host] ?? new URL(source.url).host; } catch { return 'Source'; }
}
function shortTitle(title) {
  const t = String(title).replace(/^PubMed \d+ \([^)]*\):\s*/, '').replace(/^UniProt \S+ \([^)]*\):\s*/, '').replace(/^ClinicalTrials\.gov (NCT\d+) \(([^)]*)\)/, '$1 · $2').replace(/^Open Targets \S+( \([^)]*\))?:\s*/, '');
  return t.charAt(0).toUpperCase() + t.slice(1);
}

function renderClaim(c) {
  const mark = el('span', { className: 'mark', textContent: c.verified ? '✓' : '!', title: c.verified ? 'The quote was found in the source text' : 'The quote was not found in the source text' });
  const body = el('div', {},
    el('p', { className: 'text', textContent: c.text }),
    el('blockquote', { textContent: `“${c.quote}”` }),
    el('div', { className: 'src' }, el('span', { className: 'fam', textContent: family(c) }), el('a', { href: safeHref(c.url), target: '_blank', rel: 'noopener noreferrer', textContent: shortTitle(c.sourceTitle), title: c.sourceTitle })),
    c.verified ? null : el('div', { className: 'flag', textContent: 'Unverified: this quote was not found in the source text. Treat the claim with care.' }));
  return el('div', { className: `claim${c.verified ? '' : ' unverified'}` }, mark, body);
}

function renderDossier(dossier) {
  const claims = dossier.sections.flatMap((s) => s.claims);
  const verified = claims.filter((c) => c.verified).length;
  if (dossier.noData) {
    $('r-score').className = 'score low';
    $('r-score').textContent = 'No data found';
    $('sections').replaceChildren(el('p', { className: 'empty', textContent: dossier.noData }));
    return;
  }
  const share = claims.length ? verified / claims.length : 0;
  $('r-score').className = `score${share < 0.8 ? ' low' : ''}`;
  $('r-score').textContent = `${share < 0.8 ? '!' : '✓'} ${verified} of ${claims.length} claims verified`;
  $('sections').replaceChildren(...dossier.sections.map((s, i) => el('section', { className: `sec${i === 0 ? ' lead' : ''}` },
    el('h3', {}, s.title, s.claims.length ? el('small', { textContent: `${s.claims.length} claim${s.claims.length === 1 ? '' : 's'}` }) : null),
    ...(s.claims.length ? s.claims.map(renderClaim) : [el('p', { className: 'empty', textContent: 'Nothing found in the retrieved sources.' })]))));
}

function renderMetrics(m) {
  const sep = () => el('i', { textContent: '/' });
  const parts = [el('b', { textContent: m.model.split('/').pop() }), `${(m.latencyMs / 1000).toFixed(1)} s`, m.costUsd == null ? null : `$${m.costUsd.toFixed(4)}`,
    `${m.promptTokens.toLocaleString()} in · ${m.completionTokens.toLocaleString()} out tokens`, `${m.toolCalls} tool calls`, `${m.sources} sources`].filter(Boolean);
  $('metrics').replaceChildren(...parts.map((p) => (typeof p === 'string' ? el('span', { textContent: p }) : p)).flatMap((p, i) => (i ? [sep(), p] : [p])));
  $('steps-title').textContent = `Agent steps (${m.toolCalls} tool calls)`;
}

function renderSources(sources) {
  if (!sources.length) return;
  $('sources-title').textContent = `All ${sources.length} sources`;
  $('source-list').replaceChildren(...sources.map((s) => el('li', {}, el('b', { textContent: s.id }), el('a', { href: safeHref(s.url), target: '_blank', rel: 'noopener noreferrer', textContent: s.title }))));
  $('sources').hidden = false;
}

function showError(message) {
  $('error').textContent = message;
  $('error').hidden = false;
}

async function runLive(input) {
  $('go').disabled = true;
  $('go').textContent = 'Researching…';
  let started = false;
  try {
    const res = await fetch('/api/run', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(input) });
    if (!res.ok) { $('result').hidden = true; showError((await res.json().catch(() => ({}))).error ?? `The server answered with HTTP ${res.status}.`); return; }
    startView(input);
    started = true;
    const reader = res.body.getReader();
    const decoder = new TextDecoder();
    let buffer = '';
    for (;;) {
      const { value, done } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split('\n');
      buffer = lines.pop();
      for (const line of lines.filter(Boolean)) {
        const e = JSON.parse(line);
        if (e.type === 'start') $('r-title').textContent = `${e.input.target}${e.input.disease ? ` · ${e.input.disease}` : ''}`;
        else if (e.type === 'step') showStep(e);
        else if (e.type === 'status') showNote(e.message);
        else if (e.type === 'sources') renderSources(e.sources);
        else if (e.type === 'dossier') { state.note?.remove(); renderDossier(e.dossier); }
        else if (e.type === 'metrics') { renderMetrics(e.metrics); $('steps-box').open = false; }
        else if (e.type === 'error') { showError(e.message); if (!$('sections').children.length) $('result').hidden = true; }
      }
    }
  } catch { showError('The connection was interrupted. Please try again.'); if (started && !$('sections').children.length) $('result').hidden = true; } finally {
    $('go').disabled = false;
    $('go').textContent = 'Build dossier';
  }
}

async function showExample(file) {
  const rec = await (await fetch(`/examples/${file}`)).json();
  startView(rec.input);
  for (const s of rec.steps ?? []) showStep(s);
  renderSources(rec.sources);
  renderDossier(rec.dossier);
  renderMetrics(rec.metrics);
  $('steps-box').open = false;
  $('steps-title').textContent = `Agent steps (${rec.metrics.toolCalls} tool calls, saved run from ${rec.savedAt?.slice(0, 10) ?? ''})`;
  history.replaceState(null, '', `#${file.replace(/\.json$/, '')}`);
  window.scrollTo({ top: 0 });
}

$('form').addEventListener('submit', (ev) => {
  ev.preventDefault();
  runLive({ target: $('target').value.trim(), disease: $('disease').value.trim() });
});

fetch('/examples/index.json').then((r) => r.json()).then((list) => {
  $('examples').replaceChildren(...list.map((x) => el('button', { className: 'chip', type: 'button', textContent: x.title, onclick: () => showExample(x.file) })));
  const wanted = location.hash.slice(1);
  const hit = list.find((x) => x.file === `${wanted}.json`);
  if (hit) showExample(hit.file);
}).catch(() => {});
