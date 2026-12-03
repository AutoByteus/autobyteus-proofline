// The saved example dossiers (real runs, no model call): static files of the page.
import { $, el } from './dom.js';
import { updateAsk } from './chat.js';
import { renderDossier } from './dossier-view.js';
import { renderMetrics, renderSources, setStepsTitle, showStep, startView } from './run-view.js';
import { state } from './state.js';

export async function showExample(file) {
  const rec = await (await fetch(`./examples/${file}`)).json();
  startView(rec.input);
  state.view.example = true;
  for (const s of rec.steps ?? []) showStep(s);
  renderSources(rec.sources);
  renderDossier(rec.dossier);
  updateAsk();
  renderMetrics(rec.metrics);
  $('steps-box').open = false;
  setStepsTitle(`Agent steps (${rec.metrics.toolCalls} tool calls, saved run from ${rec.savedAt?.slice(0, 10) ?? ''})`, `Agent steps · ${rec.metrics.toolCalls} tool calls`);
  try { history.replaceState(null, '', `#${file.replace(/\.json$/, '')}`); } catch { /* the page's address cannot change here */ }
  window.scrollTo({ top: 0 });
}

export async function loadExamples() {
  try {
    const list = await (await fetch('./examples/index.json')).json();
    $('examples').replaceChildren(...list.map((x) => el('button', { className: 'chip', type: 'button', textContent: x.title, onclick: () => showExample(x.file) })));
    const hit = list.find((x) => x.file === `${location.hash.slice(1)}.json`);
    if (hit) await showExample(hit.file);
  } catch { /* without the examples the page still builds live dossiers */ }
}
