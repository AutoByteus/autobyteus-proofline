// The result area of a run (live or a saved example): the header, the agent steps, the metrics and the source list.
import { $, el } from './dom.js';
import { hideToc } from './dossier-view.js';
import { hideAsk } from './chat.js';
import { sourceTitle, urlLine } from './links.js';
import { stepQuery, stopProgress, TOOLS } from './progress.js';
import { state } from './state.js';

const titleOf = (input) => `${input.target}${input.disease ? ` · ${input.disease}` : ''}`;

export function setStepsTitle(full, short) {
  $('steps-title').replaceChildren(el('span', { className: 'st-full', textContent: full }), el('span', { className: 'st-short', textContent: short }));
}

export function startView(input) {
  state.view = { input, sources: [], ready: false, thread: [], asked: 0, cited: [], example: false, ft: null, ftPromise: null };
  hideAsk();
  state.steps.clear();
  state.note = null;
  $('error').hidden = true;
  $('hero').classList.add('compact');
  $('hero').classList.remove('expanded');
  $('pill').setAttribute('aria-expanded', 'false');
  $('pill-text').textContent = titleOf(input);
  $('r-title').textContent = titleOf(input);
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
  hideToc();
  stopProgress();
  $('result').hidden = false;
}

export const setTitle = (input) => { $('r-title').textContent = titleOf(input); };

export function showStep(e) {
  const key = `${e.tool}|${JSON.stringify(e.args)}`;
  let li = state.steps.get(key);
  if (!li) { li = el('li'); state.steps.set(key, li); $('steps').append(li); }
  const icon = e.status === 'start' ? el('span', { className: 'ico run' }) : e.status === 'done' ? el('span', { className: 'ico done', textContent: '✓' }) : el('span', { className: 'ico fail', textContent: '!' });
  const count = e.status === 'start' ? '' : e.status === 'done' ? `${e.count} result${e.count === 1 ? '' : 's'}` : (e.error ?? 'failed');
  li.replaceChildren(icon, el('span', { className: 's-name', textContent: TOOLS[e.tool] ?? e.tool }), el('span', { className: 's-q', textContent: stepQuery(e) }), el('span', { className: 's-n', textContent: count }));
  state.note?.remove();
  state.note = null;
}

export function showNote(message) {
  state.note?.remove();
  state.note = el('li', { className: 'note' }, el('span', { className: 'ico note run' }), el('span', { textContent: message }));
  $('steps').append(state.note);
}

export function renderMetrics(m) {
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

export function renderSources(sources) {
  if (state.view) state.view.sources = sources;
  if (!sources.length) return;
  $('sources-title').textContent = `All ${sources.length} sources`;
  $('source-list').replaceChildren(...sources.map((s) => el('li', {}, el('b', { textContent: s.id }), el('span', { className: 'src-item' }, sourceTitle(s.url, s.title), urlLine(s.url)))));
  $('sources').hidden = false;
}

export function showError(message) {
  $('error').textContent = message;
  $('error').hidden = false;
}
