// The page: mounts its markup into the application's root element, wires the controls and shows the first view.
// It talks to its backend only through the application client it is given (the SDK transport); it opens no other connection.
import { $ } from './dom.js';
import { wireChat } from './chat.js';
import { loadExamples } from './examples.js';
import { loadEval } from './eval-view.js';
import { copyButton } from './links.js';
import { runLive } from './live-run.js';
import { DEFAULT_MODEL, modelName } from '../shared/model-name.js';
import { state } from './state.js';

let evalLoaded = false;

function showView(name) {
  const onEval = name === 'eval';
  $('view-app').hidden = onEval;
  $('foot-app').hidden = onEval;
  $('view-eval').hidden = !onEval;
  $('foot-eval').hidden = !onEval;
  document.body.classList.toggle('evalpage', onEval);
  $('nav-view').textContent = onEval ? '← Back to the app' : 'How we measure';
  $('nav-view').dataset.view = onEval ? 'app' : 'eval';
  $('nav-view').setAttribute('href', onEval ? '#' : '#eval');
  if (onEval && !evalLoaded) { evalLoaded = true; loadEval(); }
  window.scrollTo({ top: 0 });
}

// What the backend says about itself: with no key saved a live run cannot start (the saved examples work), and the page names the model
// that is set. The default model keeps the markup as shipped; another model replaces the two lines that state the running model.
async function showStatus() {
  try {
    const status = await state.backend.query('status');
    $('setup-note').hidden = status?.keyState === 'SET';
    if (typeof status?.model === 'string' && status.model && status.model !== DEFAULT_MODEL) {
      document.querySelectorAll('[data-model-line]').forEach((line) => { line.textContent = `${modelName(status.model)} on Nebius Token Factory`; });
    }
  } catch { /* no hint when the status cannot be read */ }
}

export function startPage({ applicationClient, rootElement }) {
  state.backend = applicationClient.backend;
  rootElement.replaceChildren(document.getElementById('page-template').content.cloneNode(true));

  document.querySelectorAll('a[data-copy]').forEach((a) => a.after(copyButton(a.getAttribute('href'))));
  document.querySelectorAll('[data-view]').forEach((a) => a.addEventListener('click', (ev) => { ev.preventDefault(); showView(a.dataset.view); }));
  $('form').addEventListener('submit', (ev) => {
    ev.preventDefault();
    runLive({ target: $('target').value.trim(), disease: $('disease').value.trim() });
  });
  $('pill').addEventListener('click', () => { $('hero').classList.add('expanded'); $('pill').setAttribute('aria-expanded', 'true'); $('target').focus(); });
  wireChat();

  if (location.hash === '#eval') showView('eval');
  loadExamples();
  showStatus();
}
