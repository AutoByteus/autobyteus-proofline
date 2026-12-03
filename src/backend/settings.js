// Proofline's configuration (C1): the model id, and the two keys. The platform keeps the keys in its vault; they are resolved here at the
// moment of use and handed on to the one function that needs them. This is the only place that reads `context.configuration`.
import { ProoflineError } from './errors.js';

export const TOKEN_FACTORY_URL = 'https://api.tokenfactory.nebius.com/v1';
export const DEFAULT_MODEL = 'nvidia/nemotron-3-super-120b-a12b';

// How a status text names the model that runs: the default keeps the name the page shipped with, another model is named by its id
// without the vendor prefix. src/page/model-name.js says the same on the page (test/model-name.test.js keeps the two equal).
export const modelName = (model) => (model === DEFAULT_MODEL ? 'Nemotron' : String(model).split('/').filter(Boolean).pop() || String(model));

const isNotSet = (err) => err?.name === 'ApplicationConfigurationError' && err.code === 'NOT_SET';

async function resolveSecret(configuration, fieldKey) {
  try {
    return (await configuration.resolveSecret(fieldKey)).reveal();
  } catch (err) {
    throw new ProoflineError(isNotSet(err) ? 'KEY_NOT_SET' : 'KEY_UNAVAILABLE');
  }
}

// -> { model, keyState: 'SET' | 'NOT_SET' | 'UNAVAILABLE', ncbiKeySet, resolveKey(), resolveNcbiKey() }
// resolveKey throws ProoflineError KEY_NOT_SET or KEY_UNAVAILABLE. resolveNcbiKey is optional by nature: it gives null when the key is not usable.
export async function readSettings(context) {
  let snapshot;
  try {
    snapshot = await context.configuration.read();
  } catch {
    throw new ProoflineError('KEY_UNAVAILABLE');
  }
  const configured = snapshot.values?.model;
  return {
    model: typeof configured === 'string' && configured ? configured : DEFAULT_MODEL,
    keyState: snapshot.secrets?.nebiusApiKey ?? 'NOT_SET',
    ncbiKeySet: snapshot.secrets?.ncbiApiKey === 'SET',
    resolveKey: () => resolveSecret(context.configuration, 'nebiusApiKey'),
    resolveNcbiKey: () => resolveSecret(context.configuration, 'ncbiApiKey').catch(() => null),
  };
}
