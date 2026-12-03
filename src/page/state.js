// The page's shared state: the backend transport and the dossier on show.
export const state = {
  backend: null, // applicationClient.backend, set once by main.js
  view: null, // the dossier on show: { input, sources, ready, thread, asked, cited, example, ft, ftPromise }
  steps: new Map(),
  note: null,
};
