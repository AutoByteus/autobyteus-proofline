// Shared helpers for the public-database callers.
export const MAX_TEXT = 2400;
export const clip = (text, max = MAX_TEXT) => {
  const t = String(text ?? '').replace(/\s+/g, ' ').trim();
  return t.length > max ? `${t.slice(0, max - 1)}…` : t;
};

export const USER_AGENT = 'proofline/0.2';

export async function getJson(url, { signal, init = {} } = {}) {
  const timeout = AbortSignal.timeout(15_000);
  const res = await fetch(url, { ...init, headers: { Accept: 'application/json', 'User-Agent': USER_AGENT, ...init.headers }, signal: signal ? AbortSignal.any([signal, timeout]) : timeout });
  if (!res.ok) throw new Error(`HTTP ${res.status} from ${new URL(url).host}`);
  return res.json();
}
