// The WebSocket route /dossier (C2): one run per connection. It owns the session's lifecycle: the first-frame rule, the run's signal
// (page closed, or the hard stop), and the event and error contract. The pipeline itself is `runAgent`.
import { randomUUID } from 'node:crypto';
import { HARD_STOP_MS, runAgent } from './agent.js';
import { createEventSender } from './event-sender.js';
import { ProoflineError, toProoflineError } from './errors.js';
import { validateInput } from './input.js';
import { createModelClient } from './model-client.js';
import { readSettings, TOKEN_FACTORY_URL } from './settings.js';

const BAD_FRAME = 'Send one text frame: {"type":"run","target":"KRAS","disease":"pancreatic cancer"}.';

// The first frame is the run request. Anything else is INVALID_INPUT.
function parseRunFrame(frame) {
  let body;
  try { body = frame?.kind === 'text' ? JSON.parse(frame.text) : null; } catch { body = null; }
  if (body?.type !== 'run') throw new ProoflineError('INVALID_INPUT', BAD_FRAME);
  const checked = validateInput(body);
  if (checked.error) throw new ProoflineError('INVALID_INPUT', checked.error);
  return checked.input;
}

// Never rejects: every failure ends in an `error` event (or in nothing, when the page is gone), then the connection closes.
export async function runSession(frame, session, context, hardStopMs = HARD_STOP_MS) {
  const hardStop = AbortSignal.timeout(hardStopMs); // REQ-009, AR-002: the one hard-stop owner; TIMEOUT is derived from this signal only
  const signal = AbortSignal.any([session.signal, hardStop]);
  const events = createEventSender(session);
  try {
    const input = parseRunFrame(frame);
    const settings = await readSettings(context);
    const client = createModelClient({ apiKey: await settings.resolveKey(), baseUrl: TOKEN_FACTORY_URL, model: settings.model });
    events.emit({ type: 'start', runId: randomUUID().slice(0, 8), input, model: client.model });
    await runAgent(input, { client, emit: events.emit, signal });
    events.emit({ type: 'done' });
  } catch (err) {
    const failure = toProoflineError(err, { deadline: hardStop, pageClosed: session.signal.aborted || events.closed, action: 'run' });
    if (failure) events.emit({ type: 'error', ...failure }); // nothing when the page is gone: nobody is listening
  } finally {
    await events.flush();
    try { await session.close(1000, 'done'); } catch { /* the page closed it already */ }
  }
}

export const dossierRoute = {
  path: '/dossier',
  open: (_request, session, context) => {
    let started = false;
    return {
      onMessage: (frame) => {
        if (started) return; // later frames, text or binary, are ignored (AR-003)
        started = true;
        runSession(frame, session, context).catch(() => {}); // not awaited: the inbound chain stays free. runSession does not reject; this is the last guard
      },
    };
  },
};
