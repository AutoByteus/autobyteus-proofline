// What the backend says about the setup (C5 `status`), shown on the page: the setup note when no key is saved (a live run cannot start; the
// saved examples work), and the model that is set. Read at boot, and again after a refusal that is about the key, so the page follows
// a key that was set or removed while it was open.
import { $ } from './dom.js';
import { DEFAULT_MODEL, modelName } from '../shared/model-name.js';
import { state } from './state.js';

const KEY_REFUSALS = ['KEY_NOT_SET', 'KEY_UNAVAILABLE'];
export const isKeyRefusal = (code) => KEY_REFUSALS.includes(code);

// The default model keeps the markup as shipped; another model replaces the lines that state the running model.
export async function refreshSetupStatus() {
  try {
    const status = await state.backend.query('status');
    $('setup-note').hidden = status?.keyState === 'SET';
    if (typeof status?.model === 'string' && status.model && status.model !== DEFAULT_MODEL) {
      document.querySelectorAll('[data-model-line]').forEach((line) => { line.textContent = `${modelName(status.model)} on Nebius Token Factory`; });
    }
  } catch { /* no hint when the status cannot be read */ }
}
