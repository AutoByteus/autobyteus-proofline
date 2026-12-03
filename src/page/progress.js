// The running state of a live run: a stage timeline with the current step, the elapsed time, and a skeleton of the dossier.
import { $, el } from './dom.js';
import { modelName } from '../shared/model-name.js';

export const TOOLS = { uniprot_lookup: 'UniProt', opentargets_target: 'Open Targets', pubmed_search: 'PubMed', trials_search: 'ClinicalTrials.gov' };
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
const nowText = (text) => { $('progress-now').textContent = text; };

export function stepQuery(e) {
  const a = e.args ?? {};
  const main = a.query ?? a.gene ?? a.symbol ?? a.term ?? '';
  const extra = a.condition ?? a.disease ?? '';
  return [main, extra && `in ${extra}`, a.recent && '(recent)'].filter(Boolean).join(' ');
}

export function startProgress() {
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

export function stopProgress() {
  clearInterval(progress.timer);
  $('progress').hidden = true;
}

export function progressEvent(e) {
  if (e.type === 'start') { setStage('plan', 'is-active'); nowText(`${e.model ? modelName(e.model) : 'The model'} is planning the research…`); }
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
