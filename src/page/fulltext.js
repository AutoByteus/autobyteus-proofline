// Open-access full text for the chat (C4): started once per dossier; a failure just leaves the chat on the abstracts.
// A refusal that is about the key says so (the backend's message) and brings the setup note up to date; any other failure has one fixed text.
import { $, el } from './dom.js';
import { fullTextFine, statusLine } from './fulltext-summary.js';
import { sourceTitle, urlLine } from './links.js';
import { isKeyRefusal, refreshSetupStatus } from './setup-status.js';
import { state } from './state.js';

const UNREADABLE = 'Full text could not be read right now; answers use the abstracts and records.';

export const MAX_ASK_SOURCES = 40;

export function setFine() {
  const v = state.view;
  const n = Math.min(v.sources.length, MAX_ASK_SOURCES);
  $('ask-fine').textContent = fullTextFine(v.ft?.papers)
    ?? `Answers come only from the ${n === v.sources.length ? n : `first ${n} of ${v.sources.length}`} sources above (abstracts and records, not full papers). Research aid, not medical advice.`;
}

export function ensureFulltext() {
  const v = state.view;
  if (!v?.ready) return Promise.resolve(null);
  if (v.ftPromise) return v.ftPromise;
  $('ft').hidden = false;
  $('ft').classList.add('is-reading');
  $('ft-papers').hidden = true;
  $('ft-status').textContent = 'Reading up to 6 full papers…';
  const unread = (text) => {
    if (state.view === v) { $('ft').classList.remove('is-reading'); $('ft-status').textContent = text; }
    return null;
  };
  v.ftPromise = state.backend.command('readFullText', { sources: v.sources.slice(0, MAX_ASK_SOURCES).map(({ id, url }) => ({ id, url })), cited: v.cited })
    .then((d) => {
      if (!d?.ok) {
        const key = isKeyRefusal(d?.code);
        if (key) refreshSetupStatus();
        return unread(key && d.message ? d.message : UNREADABLE);
      }
      v.ft = d;
      if (state.view !== v) return d;
      $('ft').classList.remove('is-reading');
      $('ft-status').textContent = statusLine(d.papers, d.of);
      $('ft-list').replaceChildren(...d.papers.map((p) => el('li', {}, sourceTitle(p.url, `${p.id} · ${p.title}`), el('small', { textContent: `Licence: ${p.licence}` }), urlLine(p.url))));
      $('ft-papers').hidden = !d.papers.length;
      setFine();
      return d;
    })
    .catch(() => unread(UNREADABLE));
  return v.ftPromise;
}

// The backend lost the papers (a restart, or newer papers took their place): read them again, so the next question has the passages.
export function reloadFulltext() {
  if (state.view) state.view.ftPromise = null;
  return ensureFulltext();
}
