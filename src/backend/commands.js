// The commands the page calls (C3 `ask`, C4 `readFullText`) and the C5 `status` query. A command never throws: it returns
// { ok: true, ...result } or { ok: false, code, message } (the same codes and messages as the dossier route).
import { DEFAULT_MODEL } from '../shared/model-name.js';
import { ASK_DEADLINE_MS, runAsk, validateAsk } from './ask.js';
import { ASK_TIMEOUT_MESSAGE, ProoflineError, toProoflineError } from './errors.js';
import { readFullText } from './fulltext/index.js';
import { parseFullTextRequest } from './fulltext/request.js';
import { createModelClient } from './model-client.js';
import { readSettings, TOKEN_FACTORY_URL } from './settings.js';

async function modelClient(settings) {
  return createModelClient({ apiKey: await settings.resolveKey(), baseUrl: TOKEN_FACTORY_URL, model: settings.model });
}

const failure = (err, options) => ({ ok: false, ...toProoflineError(err, options) });

// The platform gives a command no abort signal, so the question makes its own deadline and passes it down (AR-006).
export const createAskCommand = (deadlineMs) => async (rawInput, context) => {
  const deadline = AbortSignal.timeout(deadlineMs);
  try {
    const checked = validateAsk(rawInput);
    if (checked.error) throw new ProoflineError('INVALID_INPUT', checked.error);
    const client = await modelClient(await readSettings(context));
    return { ok: true, ...(await runAsk(checked.input, { client, signal: deadline })) };
  } catch (err) {
    return failure(err, { deadline, timeoutMessage: ASK_TIMEOUT_MESSAGE, action: 'ask' });
  }
};
export const askCommand = createAskCommand(ASK_DEADLINE_MS);

// Fills the full-text cache for the dossier's papers. Its own 20 s budget is the bound; running out of it gives a partial result, not an error.
export async function readFullTextCommand(rawInput, context) {
  try {
    const parsed = parseFullTextRequest(rawInput);
    if (parsed.error) throw new ProoflineError('INVALID_INPUT', parsed.error);
    if (!parsed.pmids.length) return { ok: true, papers: [], passages: 0, tokens: 0, partial: false, read: 0, of: 0, ms: 0 };
    const settings = await readSettings(context);
    const client = await modelClient(settings);
    return { ok: true, ...(await readFullText(parsed.pmids, { client, ncbiKey: await settings.resolveNcbiKey() })) };
  } catch (err) {
    return failure(err, { action: 'readFullText' });
  }
}

// What the page needs to know about the setup. Never a key value.
export async function statusQuery(_input, context) {
  try {
    const { model, keyState, ncbiKeySet } = await readSettings(context);
    return { model, keyState, ncbiKeySet };
  } catch {
    return { model: DEFAULT_MODEL, keyState: 'UNAVAILABLE', ncbiKeySet: false };
  }
}
