// Page logic: streams a live run (NDJSON) or renders a saved example; every model-written string goes through textContent.
const $ = (id) => document.getElementById(id);
const el = (tag, props = {}, ...kids) => {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...kids.filter((k) => k !== null && k !== undefined && k !== false));
  return node;
};
const safeHref = (u) => (/^https:\/\//.test(u) ? u : '#');
const link = (url, text) => el('a', { href: safeHref(url), target: '_blank', rel: 'noopener noreferrer', textContent: text });

const state = { steps: new Map(), status: null };

function reset() {
  state.steps.clear();
  state.status = null;
  $('steps').replaceChildren();
  $('error').hidden = true;
  $('result').hidden = true;
  $('progress').hidden = false;
  $('sections').replaceChildren(); $('metrics').replaceChildren(); $('header').replaceChildren(); $('source-list').replaceChildren();
}

function stepLabel(e) {
  const a = e.args ?? {};
  const q = a.query ?? a.gene ?? a.symbol ?? a.term ?? '';
  const extra = a.condition ?? a.disease ?? '';
  return [q, extra && `(${extra})`, a.recent && '[recent]'].filter(Boolean).join(' ');
}

function showStep(e) {
  const key = `${e.tool}|${JSON.stringify(e.args)}`;
  let li = state.steps.get(key);
  if (!li) { li = el('li'); state.steps.set(key, li); $('steps').append(li); }
  const status = e.status === 'start' ? '…' : e.status === 'done' ? `✓ ${e.count} result${e.count === 1 ? '' : 's'}` : `✗ ${e.error ?? 'failed'}`;
  li.replaceChildren(el('b', { textContent: e.tool }), ' ', el('span', { className: 'q', textContent: stepLabel(e) }), ' — ', status);
}

function showStatus(message) {
  state.status?.remove();
  state.status = el('li', { className: 'q', textContent: message });
  $('steps').append(state.status);
}

function renderClaim(c) {
  return el('div', { className: `claim${c.verified ? '' : ' unverified'}` },
    el('p', {}, el('span', { className: 'badge', textContent: c.verified ? '✓ verified' : '⚠ unverified' }), c.text),
    el('blockquote', { textContent: `“${c.quote}”` }),
    el('div', { className: 'src' }, `${c.source}: `, link(c.url, c.sourceTitle), c.verified ? '' : ' — the quote was not found in this source text; treat the claim with care.'));
}

function renderDossier(dossier, input) {
  const claims = dossier.sections.flatMap((s) => s.claims);
  const verified = claims.filter((c) => c.verified).length;
  const share = claims.length ? verified / claims.length : 0;
  $('header').replaceChildren(
    el('span', { className: 'title', textContent: `${input.target}${input.disease ? ` · ${input.disease}` : ''}` }),
    el('span', { className: `score${share < 0.8 ? ' low' : ''}`, textContent: `${verified} of ${claims.length} claims verified against source text` }));
  if (dossier.noData) {
    $('sections').replaceChildren(el('div', { className: 'card', textContent: dossier.noData }));
    $('result').hidden = false;
    return;
  }
  $('sections').replaceChildren(...dossier.sections.map((s) => el('div', { className: 'sec' }, el('h3', { textContent: s.title }),
    ...(s.claims.length ? s.claims.map(renderClaim) : [el('p', { className: 'src', textContent: 'Nothing found in the retrieved sources.' })]))));
  $('result').hidden = false;
}

function renderMetrics(m) {
  const items = [['Model', m.model.split('/').pop()], ['Latency', `${(m.latencyMs / 1000).toFixed(1)} s`], ['Cost', m.costUsd == null ? 'n/a' : `$${m.costUsd.toFixed(4)}`],
    ['Tokens', `${m.promptTokens.toLocaleString()} in / ${m.completionTokens.toLocaleString()} out`], ['Tool calls', String(m.toolCalls)], ['Sources', String(m.sources)]];
  $('metrics').replaceChildren(...items.map(([k, v]) => el('div', { className: 'metric' }, k, el('b', { textContent: v }))));
}

function renderSources(sources) {
  $('source-list').replaceChildren(...sources.map((s) => el('li', {}, `${s.id}: `, link(s.url, s.title))));
}

function showError(message) { $('error').textContent = message; $('error').hidden = false; }

async function runLive(input) {
  reset();
  $('go').disabled = true;
  let current = input;
  try {
    const res = await fetch('/api/run', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(input) });
    if (!res.ok) { $('progress').hidden = true; showError((await res.json().catch(() => ({}))).error ?? `The server answered with HTTP ${res.status}.`); return; }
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
        if (e.type === 'start') current = e.input;
        else if (e.type === 'step') showStep(e);
        else if (e.type === 'status') showStatus(e.message);
        else if (e.type === 'sources') renderSources(e.sources);
        else if (e.type === 'dossier') { state.status?.remove(); renderDossier(e.dossier, current); }
        else if (e.type === 'metrics') renderMetrics(e.metrics);
        else if (e.type === 'error') showError(e.message);
      }
    }
  } catch { showError('The connection was interrupted. Please try again.'); } finally { $('go').disabled = false; }
}

async function showExample(file) {
  reset();
  const rec = await (await fetch(`/examples/${file}`)).json();
  for (const s of rec.steps ?? []) showStep(s);
  renderSources(rec.sources);
  renderDossier(rec.dossier, rec.input);
  renderMetrics(rec.metrics);
  $('progress').querySelector('h2').textContent = `Agent steps (saved run, ${rec.savedAt?.slice(0, 10) ?? ''})`;
}

$('form').addEventListener('submit', (ev) => {
  ev.preventDefault();
  $('progress').querySelector('h2').textContent = 'Agent steps';
  runLive({ target: $('target').value.trim(), disease: $('disease').value.trim() });
});

fetch('/examples/index.json').then((r) => r.json()).then((list) => {
  $('examples').replaceChildren(...list.map((x) => el('button', { className: 'chip', type: 'button', textContent: x.title, onclick: () => showExample(x.file) })));
}).catch(() => {});
