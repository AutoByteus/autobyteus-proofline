// Temporary preload for API-10: wraps global fetch so requests to FAULT_HOSTS fail like an outage. FAULT_MODE = 503 | throw | hang.
const real = globalThis.fetch;
const hosts = (process.env.FAULT_HOSTS || '').split(',').filter(Boolean);
const mode = process.env.FAULT_MODE || '503';
globalThis.fetch = async (input, init) => {
  const url = typeof input === 'string' ? input : (input.url ?? String(input));
  if (hosts.some((h) => url.includes(h))) {
    if (mode === '503') return new Response('service unavailable', { status: 503 });
    if (mode === 'throw') throw new TypeError('fetch failed');
    if (mode === 'hang') return new Promise((_, rej) => { const s = init?.signal; if (s) s.addEventListener('abort', () => rej(s.reason)); });
  }
  return real(input, init);
};
