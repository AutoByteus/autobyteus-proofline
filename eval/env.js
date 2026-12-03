// Settings for the offline evaluation harness only (never the application): the key comes from the environment or an env file, as it did
// when Proofline was a demo server. The application takes its key from its configuration and has no such reader.
import { existsSync, readFileSync } from 'node:fs';
import { createModelClient } from '../src/backend/model-client.js';

export function parseEnvFile(path) {
  if (!path || !existsSync(path)) return {};
  const out = {};
  for (const line of readFileSync(path, 'utf8').split('\n')) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/);
    if (m) out[m[1]] = m[2].replace(/^(['"])(.*)\1$/, '$2');
  }
  return out;
}

const fileEnv = parseEnvFile(process.env.TD_ENV_FILE || new URL('../.env', import.meta.url).pathname);
const get = (name, fallback) => process.env[name] ?? fileEnv[name] ?? fallback;

export const evalConfig = {
  baseUrl: get('NEBIUS_BASE_URL', 'https://api.tokenfactory.nebius.com/v1'),
  model: get('TD_MODEL', 'nvidia/nemotron-3-super-120b-a12b'),
};

export function evalClient() {
  const apiKey = get('NEBIUS_API_KEY', '');
  if (!apiKey) throw new Error('Set NEBIUS_API_KEY (environment or the env file) to run the evaluation.');
  return createModelClient({ apiKey, baseUrl: evalConfig.baseUrl, model: evalConfig.model });
}
