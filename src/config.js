// Environment access. Keys come from process env or an env file (TD_ENV_FILE, else ./.env). Values are never logged.
import { readFileSync, existsSync } from 'node:fs';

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
const int = (name, fallback) => {
  const n = Number.parseInt(get(name, ''), 10);
  return Number.isFinite(n) && n > 0 ? n : fallback;
};

export const config = {
  apiKey: () => get('NEBIUS_API_KEY', ''),
  baseUrl: get('NEBIUS_BASE_URL', 'https://api.tokenfactory.nebius.com/v1'),
  model: get('TD_MODEL', 'nvidia/nemotron-3-super-120b-a12b'),
  ratePerIpHour: int('TD_RATE_PER_IP_HOUR', 3),
  globalPerDay: int('TD_GLOBAL_PER_DAY', 40),
  maxConcurrentRuns: int('TD_MAX_CONCURRENT', 4),
  runTokenCap: int('TD_RUN_TOKEN_CAP', 60000),
  maxToolCalls: 8,
  loopBudgetMs: 45_000,
  runBudgetMs: 90_000,
  trustProxy: Boolean(process.env.VERCEL) || get('TD_TRUST_PROXY', '') === '1',
  saveRuns: !process.env.VERCEL,
};
