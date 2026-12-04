// The one mapping from thrown errors to the codes and messages that the dossier route (C2) and the commands (C3, C4) report.
// Messages carry an HTTP status at most: never a request header, a URL with a key, or a key.

// What the key is needed for, by the action that was refused: the one part of the KEY_NOT_SET message that varies.
const KEY_NOT_SET_FOR = { run: 'run a dossier', ask: 'ask a question', readFullText: 'read full papers' };
const keyNotSetMessage = (action) => `Enter your Nebius Token Factory API key in Proofline's settings (the setup page) to ${KEY_NOT_SET_FOR[action]}.`;

const MESSAGES = {
  INVALID_INPUT: 'The request is not valid.',
  KEY_NOT_SET: keyNotSetMessage('run'),
  KEY_UNAVAILABLE: "Proofline cannot read your key right now. Try again, or enter it again in the settings.",
  MODEL_UNREACHABLE: 'The model service could not be reached.',
  MODEL_ERROR: 'The model service returned an error.',
  SOURCES_UNREACHABLE: 'UniProt and Open Targets could not be reached. Please try again in a minute.',
  TIMEOUT: 'The run took too long and was stopped. Please try again.',
  FAILED: 'The request failed.',
};

export const ASK_TIMEOUT_MESSAGE = 'The question took too long. Please try again.';

export class ProoflineError extends Error {
  constructor(code, message = MESSAGES[code]) {
    super(message);
    this.name = 'ProoflineError';
    this.code = code;
  }
}

// -> { code, message }, or null when the page that would read it is gone.
// `deadline` is the named signal of a time limit (the run's hard stop, the question's deadline): TIMEOUT comes from it and from nothing else.
// `action` ('run', 'ask' or 'readFullText') names what was refused, so a missing key says what it is needed for. Its code is the same for all three.
export function toProoflineError(err, { deadline, timeoutMessage = MESSAGES.TIMEOUT, pageClosed = false, action } = {}) {
  if (pageClosed) return null;
  if (deadline?.aborted) return { code: 'TIMEOUT', message: timeoutMessage };
  if (err instanceof ProoflineError) return { code: err.code, message: err.code === 'KEY_NOT_SET' && Object.hasOwn(KEY_NOT_SET_FOR, action) ? keyNotSetMessage(action) : err.message };
  return { code: 'FAILED', message: String(err?.message ?? MESSAGES.FAILED).slice(0, 200) };
}
