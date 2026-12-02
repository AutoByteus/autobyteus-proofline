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
const FAMILIES = { 'www.uniprot.org': 'UniProt', 'platform.opentargets.org': 'Open Targets', 'pubmed.ncbi.nlm.nih.gov': 'PubMed', 'clinicaltrials.gov': 'ClinicalTrials.gov', 'pmc.ncbi.nlm.nih.gov': 'PMC full text' };

const state = { steps: new Map(), note: null, askEnabled: false, fulltextEnabled: false, view: null };

function startView(input) {
  state.view = { input, sources: [], ready: false, thread: [], asked: 0, cited: [], example: false, ft: null, ftPromise: null };
  hideAsk();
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
  if (state.view) { state.view.ready = !dossier.noData; state.view.cited = [...new Set(claims.map((c) => c.source))]; }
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
  if (state.view) state.view.sources = sources;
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
        else if (e.type === 'dossier') { state.note?.remove(); renderDossier(e.dossier); updateAsk(); }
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
  state.view.example = true;
  for (const s of rec.steps ?? []) showStep(s);
  renderSources(rec.sources);
  renderDossier(rec.dossier);
  updateAsk();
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

// ---- "Ask about this dossier" (REQ-11): a chat thread under the dossier; shown only when /api/health says ask:true and the sources carry their texts ----
const MAX_ASK_SOURCES = 40;
const MAX_QUESTIONS = 10; // per dossier per page view
const HISTORY_PAIRS = 4;
function setFine() {
  const v = state.view;
  const n = Math.min(v.sources.length, MAX_ASK_SOURCES);
  const papers = v.ft?.papers?.length ?? 0;
  $('ask-fine').textContent = papers
    ? `Answers come from the retrieved abstracts, records and ${papers} open-access full ${papers === 1 ? 'paper' : 'papers'}. Research aid, not medical advice.`
    : `Answers come only from the ${n === v.sources.length ? n : `first ${n} of ${v.sources.length}`} sources above (abstracts and records, not full papers). Research aid, not medical advice.`;
}

// Open-access full text (REQ-12): only when /api/health says fulltext:true. Started once per dossier; a failure just leaves the chat on abstracts.
function ensureFulltext() {
  const v = state.view;
  if (!state.fulltextEnabled || !v?.ready) return Promise.resolve(null);
  if (v.ftPromise) return v.ftPromise;
  $('ft').hidden = false;
  $('ft-papers').hidden = true;
  $('ft-status').textContent = 'Reading up to 6 full papers…';
  const mine = v;
  v.ftPromise = fetch('/api/fulltext', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ sources: v.sources.slice(0, MAX_ASK_SOURCES).map(({ id, url }) => ({ id, url })), cited: v.cited }) })
    .then((r) => (r.ok ? r.json() : Promise.reject(new Error('unavailable'))))
    .then((d) => {
      mine.ft = d;
      if (state.view !== mine) return d;
      const n = d.papers.length;
      $('ft-status').textContent = n ? `Read ${n} full ${n === 1 ? 'paper' : 'papers'} (${d.passages} passages) · licence shown per paper` : 'No open-access full text found for these papers; answers use the abstracts and records.';
      $('ft-list').replaceChildren(...d.papers.map((p) => el('li', {}, el('a', { href: safeHref(p.url), target: '_blank', rel: 'noopener noreferrer', textContent: `${p.id} · ${p.title}` }), el('small', { textContent: `Licence: ${p.licence}` }))));
      $('ft-papers').hidden = !n;
      setFine();
      return d;
    })
    .catch(() => { if (state.view === mine) $('ft-status').textContent = 'Full text could not be read right now; answers use the abstracts and records.'; return null; });
  return v.ftPromise;
}

const SUGGESTIONS = ['Which drugs are approved?', 'Which trials are recruiting?', 'What are the main risks?'];
function showEmpty() {
  $('ask-out').replaceChildren(el('div', { className: 'chat-empty', id: 'ask-empty' },
    el('p', { textContent: 'Ask a question about this dossier. Answers come from its sources, with checked quotes.' }),
    el('div', { className: 'chat-chips' }, ...SUGGESTIONS.map((q) => el('button', { type: 'button', className: 'chat-chip', textContent: q, onclick: () => { if (!$('ask-go').disabled) ask(q); } })))));
}

function setChatOpen(open) {
  document.body.classList.toggle('chat-open', open);
  if (open) $('ask-q').focus({ preventScroll: true });
}

function hideAsk() {
  $('ask').hidden = true;
  $('ask-bar').hidden = true;
  document.body.classList.remove('has-chat', 'chat-open');
  $('ft').hidden = true;
  $('ft-papers').hidden = true;
  $('ask-out').replaceChildren();
  $('ask-q').value = '';
  if (state.view) { state.view.thread = []; state.view.asked = 0; }
  $('ask-q').disabled = false;
  $('ask-go').disabled = false;
}

function updateAsk() {
  const v = state.view;
  const usable = v?.ready && v.sources.length > 0 && v.sources.every((s) => typeof s.text === 'string' && s.text);
  const on = Boolean(state.askEnabled && usable);
  $('ask').hidden = !on;
  $('ask-bar').hidden = !on;
  document.body.classList.toggle('has-chat', on);
  if (!on) return;
  const n = Math.min(v.sources.length, MAX_ASK_SOURCES);
  setFine();
  if (!$('ask-out').children.length) showEmpty();
  if (!v.example) ensureFulltext(); // live runs: read the open-access papers right after the dossier appears; saved examples: on first use
}

async function ask(question) {
  const v = state.view;
  if (v.asked >= MAX_QUESTIONS) return;
  v.asked += 1;
  $('ask-empty')?.remove();
  $('ask-go').disabled = true;
  $('ask-go').textContent = 'Asking…';
  $('ask-q').value = '';
  const body = el('div', { className: 'turn-a' }, el('p', { className: 'empty', textContent: 'Reading the sources…' }));
  const turn = el('div', { className: 'turn' }, el('p', { className: 'turn-q', textContent: question }), body);
  $('ask-out').append(turn);
  const thread = $('ask-out');
  const toEnd = () => thread.scrollTo({ top: thread.scrollHeight, behavior: 'smooth' });
  toEnd();
  const say = (message) => body.replaceChildren(el('p', { className: 'empty', textContent: message }));
  try {
    await ensureFulltext();
    const sources = v.sources.slice(0, MAX_ASK_SOURCES).map(({ id, url, title, text }) => ({ id, url, title, text }));
    const history = v.thread.slice(-HISTORY_PAIRS);
    const res = await fetch('/api/ask', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ question, target: v.input.target, disease: v.input.disease ?? '', sources, history, fulltext: (v.ft?.papers ?? []).map((p) => p.id) }) });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) { say(data.error ?? `The server answered with HTTP ${res.status}.`); return; }
    if (data.notFound) { v.thread.push({ question, answer: 'Not in the retrieved sources.' }); say('Not in the retrieved sources.'); return; }
    v.thread.push({ question, answer: data.answer });
    const m = data.metrics;
    body.replaceChildren(
      el('p', { className: 'ask-answer', textContent: data.answer }),
      ...data.claims.map(renderClaim),
      el('p', { className: 'ask-meta', textContent: `${data.claims.filter((c) => c.verified).length} of ${data.claims.length} claims verified · ${(m.ms / 1000).toFixed(1)} s · ${m.costUsd == null ? '' : `$${m.costUsd.toFixed(4)} · `}${m.tokens.toLocaleString()} tokens` }));
  } catch { say('The connection was interrupted. Please try again.'); } finally {
    toEnd();
    const done = v.asked >= MAX_QUESTIONS;
    $('ask-go').disabled = done;
    $('ask-q').disabled = done;
    $('ask-go').textContent = 'Ask';
    if (done) $('ask-out').append(el('p', { className: 'ask-meta', textContent: `You have asked ${MAX_QUESTIONS} questions about this dossier. Open or build another dossier to ask more.` }));
  }
}

$('ask-open').addEventListener('click', () => { setChatOpen(true); ensureFulltext(); });
$('ask-q').addEventListener('focus', () => ensureFulltext());
$('ask-close').addEventListener('click', () => setChatOpen(false));
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') setChatOpen(false); });
$('ask-form').addEventListener('submit', (ev) => {
  ev.preventDefault();
  const q = $('ask-q').value.trim();
  if (q.length >= 3) ask(q);
});

fetch('/api/health').then((r) => r.json()).then((h) => { state.askEnabled = h.ask === true; state.fulltextEnabled = h.ask === true && h.fulltext === true; updateAsk(); }).catch(() => {});
