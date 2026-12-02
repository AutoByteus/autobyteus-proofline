// Page logic: streams a live run (NDJSON) or renders a saved example. Every model-written string goes through textContent.
import { fullTextFine, statusLine } from '/fulltext-summary.js';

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

// ---- running state: a stage timeline with a live current step and the elapsed time, and a skeleton of the dossier ----
const TOOL_STAGE = { uniprot_lookup: 'uniprot', opentargets_target: 'opentargets', pubmed_search: 'pubmed', trials_search: 'trials' };
const STAGE_NAMES = ['plan', 'uniprot', 'opentargets', 'pubmed', 'trials', 'writing', 'check'];
const progress = { timer: null, counts: {} };
const stageEl = (name) => document.querySelector(`#stages [data-stage="${name}"]`);
function setStage(name, cls) {
  const li = stageEl(name);
  if (!li) return;
  li.classList.remove('is-active', 'is-done', 'is-failed', 'is-skipped');
  if (cls) li.classList.add(cls);
}
function nowText(text) { $('progress-now').textContent = text; }

function startProgress() {
  progress.counts = {};
  STAGE_NAMES.forEach((n) => setStage(n, null));
  $('progress').hidden = false;
  nowText('Planning the research…');
  const t0 = performance.now();
  $('progress-time').textContent = '0.0 s';
  clearInterval(progress.timer);
  progress.timer = setInterval(() => { $('progress-time').textContent = `${((performance.now() - t0) / 1000).toFixed(1)} s`; }, 100);
  $('sections').replaceChildren(...[0, 1, 2, 3].map(() => el('div', { className: 'sec skel', ariaHidden: 'true' }, el('div', { className: 'sk sk-h' }), el('div', { className: 'sk sk-l' }), el('div', { className: 'sk sk-l w80' }), el('div', { className: 'sk sk-l w60' }))));
}

function stopProgress() {
  clearInterval(progress.timer);
  $('progress').hidden = true;
}

function progressEvent(e) {
  if (e.type === 'start') { setStage('plan', 'is-active'); nowText('Nemotron is planning the research…'); }
  else if (e.type === 'step') {
    const stage = TOOL_STAGE[e.tool];
    if (!stage) return;
    setStage('plan', 'is-done');
    const c = (progress.counts[stage] ??= { running: 0, done: 0, failed: 0 });
    if (e.status === 'start') { c.running += 1; nowText(`Searching ${TOOLS[e.tool]}: ${stepQuery(e)}…`); }
    else if (e.status === 'done') { c.running = Math.max(0, c.running - 1); c.done += 1; }
    else { c.running = Math.max(0, c.running - 1); c.failed += 1; }
    setStage(stage, c.running ? 'is-active' : c.done ? 'is-done' : 'is-failed');
    if (e.status !== 'start' && !Object.values(progress.counts).some((x) => x.running)) nowText('Reading what the databases returned…');
  } else if (e.type === 'status') {
    setStage('plan', 'is-done');
    ['uniprot', 'opentargets', 'pubmed', 'trials'].forEach((n) => { if (!progress.counts[n]) setStage(n, 'is-skipped'); });
    setStage('writing', 'is-active');
    nowText(e.message);
  } else if (e.type === 'dossier') { setStage('writing', 'is-done'); setStage('check', 'is-done'); nowText('Done.'); }
}

// ---- section navigation in the left margin (wide screens) ----
let tocObserver = null;
function buildToc(dossier) {
  const items = dossier.sections.map((s, i) => ({ id: `sec-${i}`, title: s.title }));
  $('toc-list').replaceChildren(...items.map((it) => el('li', {}, el('a', { href: `#${it.id}`, textContent: it.title, onclick: (ev) => { ev.preventDefault(); document.getElementById(it.id)?.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' }); } }))));
  $('toc').hidden = false;
  tocObserver?.disconnect();
  tocObserver = new IntersectionObserver((entries) => {
    for (const en of entries) if (en.isIntersecting) { document.querySelectorAll('#toc-list a').forEach((a) => a.classList.toggle('active', a.getAttribute('href') === `#${en.target.id}`)); }
  }, { rootMargin: '-15% 0px -75% 0px' });
  items.forEach((it) => { const node = document.getElementById(it.id); if (node) tocObserver.observe(node); });
}

function startView(input) {
  state.view = { input, sources: [], ready: false, thread: [], asked: 0, cited: [], example: false, ft: null, ftPromise: null };
  hideAsk();
  state.steps.clear();
  state.note = null;
  $('error').hidden = true;
  $('hero').classList.add('compact');
  $('hero').classList.remove('expanded');
  $('pill').setAttribute('aria-expanded', 'false');
  $('pill-text').textContent = `${input.target}${input.disease ? ` · ${input.disease}` : ''}`;
  $('r-title').textContent = `${input.target}${input.disease ? ` · ${input.disease}` : ''}`;
  $('r-score').className = 'score busy';
  $('r-score').textContent = 'Researching…';
  $('metrics').replaceChildren();
  $('steps').replaceChildren();
  $('steps-box').open = false;
  setStepsTitle('Agent steps', 'Agent steps');
  $('sections').replaceChildren();
  $('sources').hidden = true;
  $('source-list').replaceChildren();
  $('legend').hidden = true;
  $('toc').hidden = true;
  tocObserver?.disconnect();
  stopProgress();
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

function renderClaim(c, n) {
  const mark = el('span', { className: 'mark', textContent: c.verified ? '✓' : '!', title: c.verified ? 'The quote was found in the source text' : 'The quote was not found in the source text' });
  const body = el('div', {},
    el('p', { className: 'text', textContent: c.text }),
    el('blockquote', { textContent: `“${c.quote}”` }),
    el('div', { className: 'src' }, n ? el('span', { className: 'cite-n', textContent: String(n) }) : null, el('span', { className: 'fam', textContent: family(c) }), el('a', { href: safeHref(c.url), target: '_blank', rel: 'noopener noreferrer', textContent: shortTitle(c.sourceTitle), title: c.sourceTitle })),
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
    $('sections').replaceChildren(el('div', { className: 'nodata' }, el('b', { textContent: 'No data found' }), el('p', { textContent: dossier.noData }), el('p', { className: 'nodata-hint', textContent: 'Try a gene symbol such as KRAS, or open one of the examples above.' })));
    return;
  }
  const share = claims.length ? verified / claims.length : 0;
  $('r-score').className = `score${share < 0.8 ? ' low' : ''}`;
  $('r-score').textContent = `${share < 0.8 ? '!' : '✓'} ${verified} of ${claims.length} claims verified`;
  $('legend').hidden = false;
  $('sections').replaceChildren(...dossier.sections.map((s, i) => el('section', { className: `sec${i === 0 ? ' lead' : ''}`, id: `sec-${i}` },
    el('h3', {}, s.title, s.claims.length ? el('small', { textContent: `${s.claims.length} claim${s.claims.length === 1 ? '' : 's'}` }) : null),
    ...(s.claims.length ? s.claims.map((c) => renderClaim(c)) : [el('p', { className: 'empty', textContent: 'Nothing found in the retrieved sources.' })]))));
  buildToc(dossier);
}

function setStepsTitle(full, short) {
  $('steps-title').replaceChildren(el('span', { className: 'st-full', textContent: full }), el('span', { className: 'st-short', textContent: short }));
}

function renderMetrics(m) {
  const sep = () => el('i', { textContent: '/' });
  const parts = [el('b', { textContent: m.model.split('/').pop() }), `${(m.latencyMs / 1000).toFixed(1)} s`, m.costUsd == null ? null : `$${m.costUsd.toFixed(4)}`,
    `${m.promptTokens.toLocaleString()} in · ${m.completionTokens.toLocaleString()} out tokens`, `${m.toolCalls} tool calls`, `${m.sources} sources`].filter(Boolean);
  // the full line on laptops and desktops, one short line on phones (same figures, fewer of them)
  const short = [`${(m.latencyMs / 1000).toFixed(1)} s`, m.costUsd == null ? null : `$${m.costUsd.toFixed(3)}`, `${m.sources} sources`].filter(Boolean).join(' · ');
  $('metrics').replaceChildren(
    el('span', { className: 'meta-full' }, ...parts.map((p) => (typeof p === 'string' ? el('span', { textContent: p }) : p)).flatMap((p, i) => (i ? [sep(), p] : [p]))),
    el('span', { className: 'meta-short', textContent: short }));
  setStepsTitle(`Agent steps (${m.toolCalls} tool calls)`, `Agent steps · ${m.toolCalls} tool calls`);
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
    startProgress();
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
        progressEvent(e);
        if (e.type === 'start') $('r-title').textContent = `${e.input.target}${e.input.disease ? ` · ${e.input.disease}` : ''}`;
        else if (e.type === 'step') showStep(e);
        else if (e.type === 'status') showNote(e.message);
        else if (e.type === 'sources') renderSources(e.sources);
        else if (e.type === 'dossier') { state.note?.remove(); renderDossier(e.dossier); updateAsk(); }
        else if (e.type === 'metrics') { renderMetrics(e.metrics); $('steps-box').open = false; stopProgress(); }
        else if (e.type === 'error') { stopProgress(); showError(e.message); if (!state.view?.ready) $('result').hidden = true; }
      }
    }
  } catch { stopProgress(); showError('The connection was interrupted. Please try again.'); if (started && !state.view?.ready) $('result').hidden = true; } finally {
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
  setStepsTitle(`Agent steps (${rec.metrics.toolCalls} tool calls, saved run from ${rec.savedAt?.slice(0, 10) ?? ''})`, `Agent steps · ${rec.metrics.toolCalls} tool calls`);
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
  $('ask-fine').textContent = fullTextFine(v.ft?.papers)
    ?? `Answers come only from the ${n === v.sources.length ? n : `first ${n} of ${v.sources.length}`} sources above (abstracts and records, not full papers). Research aid, not medical advice.`;
}

// Open-access full text (REQ-12): only when /api/health says fulltext:true. Started once per dossier; a failure just leaves the chat on abstracts.
function ensureFulltext() {
  const v = state.view;
  if (!state.fulltextEnabled || !v?.ready) return Promise.resolve(null);
  if (v.ftPromise) return v.ftPromise;
  $('ft').hidden = false;
  $('ft').classList.add('is-reading');
  $('ft-papers').hidden = true;
  $('ft-status').textContent = 'Reading up to 6 full papers…';
  const mine = v;
  v.ftPromise = fetch('/api/fulltext', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ sources: v.sources.slice(0, MAX_ASK_SOURCES).map(({ id, url }) => ({ id, url })), cited: v.cited }) })
    .then((r) => (r.ok ? r.json() : Promise.reject(new Error('unavailable'))))
    .then((d) => {
      mine.ft = d;
      if (state.view !== mine) return d;
      $('ft').classList.remove('is-reading');
      const n = d.papers.length;
      $('ft-status').textContent = statusLine(d.papers);
      $('ft-list').replaceChildren(...d.papers.map((p) => el('li', {}, el('a', { href: safeHref(p.url), target: '_blank', rel: 'noopener noreferrer', textContent: `${p.id} · ${p.title}` }), el('small', { textContent: `Licence: ${p.licence}` }))));
      $('ft-papers').hidden = !n;
      setFine();
      return d;
    })
    .catch(() => { if (state.view === mine) { $('ft').classList.remove('is-reading'); $('ft-status').textContent = 'Full text could not be read right now; answers use the abstracts and records.'; } return null; });
  return v.ftPromise;
}

// Suggested questions that fit what this dossier actually holds.
function suggestions() {
  const sources = state.view?.sources ?? [];
  const has = (re) => sources.some((x) => re.test(`${x.url} ${x.title}`));
  const out = [];
  if (has(/drugs and clinical candidates/i)) out.push('Which drugs are approved?');
  if (has(/clinicaltrials\.gov/i)) out.push('Which trials are recruiting?');
  out.push('What are the main risks?');
  return out.slice(0, 3);
}

function showEmpty() {
  $('ask-out').replaceChildren(el('div', { className: 'chat-empty', id: 'ask-empty' },
    el('p', { className: 'chat-empty-title', textContent: 'Try a question' }),
    el('p', { textContent: 'Answers come from this dossier’s sources, with every quote checked.' }),
    el('div', { className: 'chat-chips' }, ...suggestions().map((q) => el('button', { type: 'button', className: 'chat-chip', textContent: q, onclick: () => { if (!$('ask-go').disabled) ask(q); } })))));
}

const chatNote = (kind, text) => el('div', { className: `chat-note ${kind}`, role: kind === 'limit' ? 'status' : 'alert' }, el('span', { className: 'chat-note-ico', ariaHidden: 'true', textContent: kind === 'limit' ? '⏳' : '!' }), el('span', { textContent: text }));

function setChatOpen(open) {
  const was = document.body.classList.contains('chat-open');
  document.body.classList.toggle('chat-open', open);
  $('ask-backdrop').hidden = !open;
  if (open) $('ask-q').focus({ preventScroll: true });
  else if (was) $('ask-open').focus({ preventScroll: true });
}

function hideAsk() {
  $('ask').hidden = true;
  $('ask-bar').hidden = true;
  document.body.classList.remove('has-chat', 'chat-open');
  $('ask-backdrop').hidden = true;
  $('ft').hidden = true;
  $('ft').classList.remove('is-reading');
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
  const thinkText = el('span', { className: 'think-text', textContent: state.fulltextEnabled && !v.ft ? 'Reading full papers…' : 'Reading the sources…' });
  const think = el('div', { className: 'thinking', role: 'status' }, el('span', { className: 'dots', ariaHidden: 'true' }, el('i'), el('i'), el('i')), thinkText);
  const body = el('div', { className: 'turn-a' }, think);
  const turn = el('div', { className: 'turn' }, el('p', { className: 'turn-q', textContent: question }), body);
  $('ask-out').append(turn);
  const thread = $('ask-out');
  const toEnd = () => thread.scrollTo({ top: thread.scrollHeight, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  toEnd();
  const say = (kind, message) => body.replaceChildren(chatNote(kind, message));
  let phase;
  try {
    await ensureFulltext();
    const papers = v.ft?.papers?.length ?? 0;
    thinkText.textContent = papers ? `Finding passages in ${papers} papers…` : 'Reading the sources…';
    phase = setTimeout(() => { thinkText.textContent = 'Writing the answer and checking quotes…'; }, 2200);
    const sources = v.sources.slice(0, MAX_ASK_SOURCES).map(({ id, url, title, text }) => ({ id, url, title, text }));
    const history = v.thread.slice(-HISTORY_PAIRS);
    const res = await fetch('/api/ask', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ question, target: v.input.target, disease: v.input.disease ?? '', sources, history, fulltext: (v.ft?.papers ?? []).map((p) => p.id) }) });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) { say(res.status === 429 ? 'limit' : 'error', data.error ?? `The server answered with HTTP ${res.status}.`); return; }
    if (data.notFound) { v.thread.push({ question, answer: 'Not in the retrieved sources.' }); body.replaceChildren(el('div', { className: 'chat-note neutral' }, el('span', { className: 'chat-note-ico', ariaHidden: 'true', textContent: '∅' }), el('span', { textContent: 'Not in the retrieved sources.' }))); return; }
    v.thread.push({ question, answer: data.answer });
    const m = data.metrics;
    const cites = data.claims.map((c, i) => el('a', { className: 'cite', href: safeHref(c.url), target: '_blank', rel: 'noopener noreferrer', title: c.sourceTitle, ariaLabel: `Source ${i + 1}: ${c.sourceTitle}`, textContent: String(i + 1) }));
    body.replaceChildren(
      el('div', { className: 'answer-card' },
        el('p', { className: 'ask-answer' }, data.answer, ' ', el('span', { className: 'cites' }, ...cites)),
        ...data.claims.map((c, i) => renderClaim(c, i + 1))),
      el('p', { className: 'ask-meta', textContent: `${data.claims.filter((c) => c.verified).length} of ${data.claims.length} claims verified · ${(m.ms / 1000).toFixed(1)} s · ${m.costUsd == null ? '' : `$${m.costUsd.toFixed(4)} · `}${m.tokens.toLocaleString()} tokens` }));
  } catch { say('error', 'The connection was interrupted. Please try again.'); } finally {
    clearTimeout(phase);
    toEnd();
    const done = v.asked >= MAX_QUESTIONS;
    $('ask-go').disabled = done;
    $('ask-q').disabled = done;
    $('ask-go').textContent = 'Ask';
    if (done) $('ask-out').append(chatNote('limit', `You have asked ${MAX_QUESTIONS} questions about this dossier. Open or build another dossier to ask more.`));
  }
}

$('pill').addEventListener('click', () => { $('hero').classList.add('expanded'); $('pill').setAttribute('aria-expanded', 'true'); $('target').focus(); });
$('ask-open').addEventListener('click', () => { setChatOpen(true); ensureFulltext(); });
$('ask-q').addEventListener('focus', () => ensureFulltext());
$('ask-close').addEventListener('click', () => setChatOpen(false));
$('ask-backdrop').addEventListener('click', () => setChatOpen(false));
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') setChatOpen(false); });
$('ask-form').addEventListener('submit', (ev) => {
  ev.preventDefault();
  const q = $('ask-q').value.trim();
  if (q.length >= 3) ask(q);
});

fetch('/api/health').then((r) => r.json()).then((h) => { state.askEnabled = h.ask === true; state.fulltextEnabled = h.ask === true && h.fulltext === true; updateAsk(); }).catch(() => {});
