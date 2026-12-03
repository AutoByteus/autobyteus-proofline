// "Ask about this dossier" (REQ-11): one Nemotron call that answers a question ONLY from the sources of a finished dossier.
// No database calls. Every claim carries a verbatim quote that is checked against its source text.
import { createMeter } from './cost.js';
import { isQuoteVerified } from './verify.js';
import { validateInput } from './input.js';
import { passageSources } from './fulltext/index.js';

export const ASK_LIMITS = { questionMin: 3, questionMax: 300, maxSources: 40, sourceTextMax: 2400, bodyMaxBytes: 150 * 1024, maxHistoryPairs: 4, historyTurnMax: 600 };
// Commands get no abort signal from the platform, so a question makes its own deadline (AR-006): it stops the passage embedding and the model call.
export const ASK_DEADLINE_MS = 75_000;

export function validateAsk(body) {
  if (JSON.stringify(body ?? null).length > ASK_LIMITS.bodyMaxBytes) return { error: 'The question and its sources are too large.' };
  const question = String(body?.question ?? '').trim();
  if (question.length < ASK_LIMITS.questionMin || question.length > ASK_LIMITS.questionMax) return { error: `Ask a question of ${ASK_LIMITS.questionMin} to ${ASK_LIMITS.questionMax} characters.` };
  const checked = validateInput(body);
  if (checked.error) return { error: checked.error };
  const raw = body?.sources;
  if (!Array.isArray(raw) || !raw.length) return { error: 'There are no sources to answer from.' };
  if (raw.length > ASK_LIMITS.maxSources) return { error: `At most ${ASK_LIMITS.maxSources} sources can be used.` };
  const sources = [];
  for (const s of raw) {
    const ok = s && typeof s.id === 'string' && /^S\d{1,3}$/.test(s.id) && typeof s.url === 'string' && s.url.length <= 400 && /^https:\/\//.test(s.url)
      && typeof s.title === 'string' && s.title.length <= 400 && typeof s.text === 'string' && s.text.trim();
    if (!ok) return { error: 'Each source needs an id like S3, an https URL, a title and its text.' };
    sources.push({ id: s.id, url: s.url, title: s.title, text: s.text.slice(0, ASK_LIMITS.sourceTextMax) });
  }
  if (new Set(sources.map((s) => s.id)).size !== sources.length) return { error: 'Source ids must be unique.' };
  // Earlier turns of the conversation: context for a follow-up question, never evidence.
  const rawHistory = body?.history ?? [];
  if (!Array.isArray(rawHistory) || rawHistory.length > ASK_LIMITS.maxHistoryPairs) return { error: `At most ${ASK_LIMITS.maxHistoryPairs} earlier question and answer pairs can be sent.` };
  const history = [];
  for (const h of rawHistory) {
    if (typeof h?.question !== 'string' || typeof h?.answer !== 'string') return { error: 'Each earlier turn needs a question and an answer as text.' };
    history.push({ question: h.question.trim().slice(0, ASK_LIMITS.historyTurnMax), answer: h.answer.trim().slice(0, ASK_LIMITS.historyTurnMax) });
  }
  // Open-access papers read earlier by readFullText: ids that refer into the backend's full-text cache (not content); their best passages become extra sources.
  const rawPapers = body?.paperIds ?? [];
  if (!Array.isArray(rawPapers) || rawPapers.length > 6 || rawPapers.some((p) => typeof p !== 'string' || !/^PMC\d{1,9}$/.test(p))) return { error: 'The full-text paper list is not valid.' };
  return { input: { question, ...checked.input, sources, history, paperIds: [...new Set(rawPapers)] } };
}

const SYSTEM = `You answer one question about a drug-target dossier. Use ONLY the numbered sources given and no outside knowledge. Reply with JSON only: {"answer":"one or two sentences that restate only what your claims say","claims":[{"text":"one factual sentence","source":"S3","quote":"verbatim 5 to 40 words copied exactly from that source's text"}],"notFound":false}. Every statement must be backed by a claim. A follow-up question may refer to earlier turns of the conversation: use them only to understand what the question refers to; they are not evidence, so every claim still needs a quote from the sources. If the sources do not contain the answer, reply {"notFound":true} and nothing else. Clinical-stage drugs are investigational unless a source says approved.`;

function prompt({ question, target, disease, sources, history = [] }) {
  const block = sources.map((s) => `[${s.id}] ${s.title}\nURL: ${s.url}\n${s.text}`).join('\n\n');
  const earlier = history.length ? `\n\nCONVERSATION SO FAR (context only, not evidence)\n${history.map((h, i) => `Q${i + 1}: ${h.question}\nA${i + 1}: ${h.answer}`).join('\n')}` : '';
  return `Target: ${target}${disease ? `\nDisease: ${disease}` : ''}\n\nSOURCES\n${block}${earlier}\n\nQuestion: ${question}`;
}

// client: the model client; signal: the question's own deadline. Returns the answer, plus `fullText: { requested, found }`: how many of the
// asked-for papers the backend still had (an evicted paper, or a restarted worker, is skipped and the answer then comes from the abstracts).
export async function runAsk(input, { client, signal }) {
  const started = Date.now();
  const meter = createMeter(client.model);
  const prices = await client.prices();
  // Full text (REQ-12): the passages of the open-access papers that are closest to the question (and to the question before it, for a follow-up).
  let passages = []; let embedTokens = 0; let found = 0;
  if (input.paperIds?.length) {
    try { ({ sources: passages, tokens: embedTokens, found } = await passageSources([...(input.history ?? []).slice(-1).map((h) => h.question), input.question].join(' '), input.paperIds, { client, signal })); } catch { passages = []; }
  }
  const all = { ...input, sources: [...input.sources, ...passages] };
  const r = await client.chatJson({ maxTokens: 3000, effort: 'low', signal, timeoutMs: 60_000, messages: [{ role: 'system', content: SYSTEM }, { role: 'user', content: prompt(all) }] });
  r.usages.forEach((u) => meter.add(u));
  if (!r.json) throw new Error('The model did not return a usable answer. Please try again.');

  const byId = new Map(all.sources.map((s) => [s.id, s]));
  const claims = (Array.isArray(r.json.claims) ? r.json.claims : []).flatMap((c) => {
    const source = byId.get(c?.source);
    if (!source || !c.text || !c.quote) return []; // unknown source id: dropped, as in the dossier writer
    return [{ text: String(c.text), source: source.id, url: source.url, sourceTitle: source.title, quote: String(c.quote), verified: isQuoteVerified(c.quote, source.text) }];
  });
  const notFound = r.json.notFound === true || !claims.length;
  const snap = meter.snapshot(prices.get(client.model));
  return {
    answer: notFound ? '' : String(r.json.answer ?? '').slice(0, 600),
    claims: notFound ? [] : claims,
    notFound,
    fullText: { requested: input.paperIds?.length ?? 0, found },
    metrics: { model: snap.model, fulltextPassages: passages.length, embedTokens, tokens: snap.promptTokens + snap.completionTokens, promptTokens: snap.promptTokens, completionTokens: snap.completionTokens, costUsd: snap.costUsd, ms: Date.now() - started },
  };
}
