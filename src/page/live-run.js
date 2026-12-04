// A live run over the /dossier WebSocket route (C2): one connection per run. The backend sends one JSON event per text frame, then closes.
import { $ } from './dom.js';
import { updateAsk } from './chat.js';
import { renderDossier } from './dossier-view.js';
import { progressEvent, startProgress, stopProgress } from './progress.js';
import { renderMetrics, renderSources, setTitle, showError, showNote, showStep, startView } from './run-view.js';
import { isKeyRefusal, refreshSetupStatus } from './setup-status.js';
import { state } from './state.js';

const INTERRUPTED = 'The connection was interrupted. Please try again.';

export async function runLive(input) {
  $('go').disabled = true;
  $('go').textContent = 'Researching…';
  let begun = false;
  let finished = false;
  const fail = (message) => {
    finished = true;
    stopProgress();
    showError(message);
    if (!begun || !state.view?.ready) $('result').hidden = true;
  };
  const handle = (e) => {
    if (e.type === 'error') {
      fail(e.message);
      if (isKeyRefusal(e.code)) refreshSetupStatus(); // the key was removed or cannot be read: the setup note follows
      return;
    }
    if (!begun) { begun = true; startView(input); startProgress(); }
    progressEvent(e);
    if (e.type === 'start') setTitle(e.input);
    else if (e.type === 'step') showStep(e);
    else if (e.type === 'status') showNote(e.message);
    else if (e.type === 'sources') renderSources(e.sources);
    else if (e.type === 'dossier') { state.note?.remove(); renderDossier(e.dossier); updateAsk(); }
    else if (e.type === 'metrics') { renderMetrics(e.metrics); $('steps-box').open = false; stopProgress(); }
    else if (e.type === 'done') finished = true;
  };
  let ws;
  try {
    ws = state.backend.connectWebSocket('/dossier');
    const closed = new Promise((resolve) => { ws.onClose(resolve); ws.onError(resolve); });
    ws.onMessage((frame) => {
      if (frame.kind !== 'text') return;
      try { handle(JSON.parse(frame.text)); } catch { /* a frame that is not an event is skipped */ }
    });
    await ws.ready;
    await ws.send(JSON.stringify({ type: 'run', ...input }));
    await closed;
  } catch { /* reported below, with the other ways a run can end without `done` */ } finally {
    if (!finished) fail(INTERRUPTED);
    try { ws?.close(); } catch { /* already closed */ }
    $('go').disabled = false;
    $('go').textContent = 'Build dossier';
  }
}
