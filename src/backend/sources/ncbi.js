// The one door to NCBI E-utilities. NCBI limits requests per IP address (3 per second) or per key (10 per second), so every call of every
// run in this worker goes through ONE queue with a gap. A rate-limit answer (HTTP 429) is retried with backoff inside the queue.
// The key is sent as `api_key` and is never part of a message: errors name the host and the status only.
import { USER_AGENT } from './http.js';

const EUTILS = 'https://eutils.ncbi.nlm.nih.gov/entrez/eutils';
const HOST = 'eutils.ncbi.nlm.nih.gov';
const GAP_MS = { withKey: 110, withoutKey: 380 };
const RETRY_MS = [1000, 2000];

let queue = Promise.resolve(); // worker-lived: the pacing spans all runs
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const serialized = (fn, gap) => { const run = queue.then(fn); queue = run.then(() => wait(gap), () => wait(gap)); return run; };

// endpoint: 'esearch.fcgi' ...; params: object or array of [name, value] pairs; as: 'json' | 'text'.
export function ncbiRequest(endpoint, params, { signal, ncbiKey = null, as = 'json' } = {}) {
  const query = new URLSearchParams(Array.isArray(params) ? params : Object.entries(params));
  if (ncbiKey) query.set('api_key', ncbiKey);
  const url = `${EUTILS}/${endpoint}?${query}`;
  return serialized(async () => {
    for (let attempt = 0; ; attempt += 1) {
      signal?.throwIfAborted();
      const timeout = AbortSignal.timeout(15_000);
      const res = await fetch(url, { headers: { Accept: as === 'json' ? 'application/json' : 'application/xml', 'User-Agent': USER_AGENT }, signal: signal ? AbortSignal.any([signal, timeout]) : timeout });
      if (res.ok) return as === 'json' ? res.json() : res.text();
      if (res.status !== 429 || attempt >= RETRY_MS.length) throw new Error(`HTTP ${res.status} from ${HOST}`);
      await wait(RETRY_MS[attempt]);
    }
  }, ncbiKey ? GAP_MS.withKey : GAP_MS.withoutKey);
}
