#!/usr/bin/env node
// A loopback stand-in for the Nebius Token Factory API (OpenAI-compatible), for autobyteus-50 API/E2E (ticket-owned automation, not product code).
// DEC-010: this is this round's evidence for the model-dependent paths. It is NOT a model and proves nothing about real Token Factory behavior.
//
// It answers what Proofline's model client asks:
//   GET  /v1/models?verbose=true     prices for two model ids
//   POST /v1/chat/completions        the planner (tools offered): first turn four tool calls, then a plain stop;
//                                    the dossier writer (system "You write evidence dossiers…"): claims whose quotes are copied verbatim from the numbered
//                                    sources of the prompt, plus ONE invented quote, so the verifier must flag exactly one claim;
//                                    the answer writer (system "You answer one question…"): one claim from the source closest to the question, verbatim;
//                                    a question containing UNANSWERABLE gets notFound
//   POST /v1/embeddings              hashed bag-of-words vectors
//   POST /__control                  {"fail":{"status":500,"times":2,"kind":"writer"}} | {"hold":"writer"} | {"release":true} | {"reset":true}
//   GET  /health, GET /__records     liveness; the records so far
// Records (JSON lines in --records): path, kind, model, and booleans about where the expected fake key appeared. Never a body, never a header value.
//   usage: node token-factory-stand-in.mjs --port=<port> --records=<file> [--key=test-key-not-real]
import http from 'node:http';
import fs from 'node:fs';

const arg = (name, fallback) => process.argv.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3) ?? fallback;
const PORT = Number(arg('port', '0'));
const RECORDS = arg('records', '/tmp/stand-in-records.jsonl');
const KEY = arg('key', 'test-key-not-real'); // a fake: the only value ever expected here
const SECTIONS = ['Summary', 'Biology & function', 'Disease evidence', 'Therapeutic landscape', 'Recent literature', 'Risks and open questions'];
const INVENTED = 'the stand-in invented this sentence and it appears in no source at all';
const PRICES = { 'nvidia/nemotron-3-super-120b-a12b': { prompt: '0.0000001', completion: '0.0000005' }, 'stand-in/other-model': { prompt: '0.0000002', completion: '0.0000008' } };

const control = { fail: null, hold: null, held: [] };
let sequence = 0;

const words = (s) => String(s).split(/\s+/).filter(Boolean);
const tokens = (s) => Math.ceil(String(s).length / 4);

// "[S1] title\nURL: url\ntext" blocks of a prompt (S… for sources, F… for full-text passages).
function parseSources(userText) {
  const start = userText.indexOf('SOURCES\n');
  if (start < 0) return [];
  const end = [...userText.matchAll(/\n\n(Write the dossier as JSON|CONVERSATION SO FAR|Question: )/g)].map((m) => m.index).find((i) => i > start) ?? userText.length;
  const block = userText.slice(start + 8, end);
  const out = [];
  const re = /(?:^|\n\n)\[([SF]\d+)\] ([^\n]*)\nURL: ([^\n]*)\n/g;
  const marks = [...block.matchAll(re)];
  marks.forEach((m, i) => {
    const textStart = m.index + m[0].length;
    const textEnd = i + 1 < marks.length ? marks[i + 1].index : block.length;
    out.push({ id: m[1], title: m[2], url: m[3], text: block.slice(textStart, textEnd).trim() });
  });
  return out;
}

// A verbatim run of `count` words from the source text, starting at word `from` (wrapping to the start when the text is short).
function quoteOf(source, from, count = 12) {
  const w = words(source.text);
  if (w.length < 5) return w.join(' ');
  const begin = from + count <= w.length ? from : 0;
  return w.slice(begin, begin + count).join(' ');
}

function plannerReply(body) {
  const user = body.messages.find((m) => m.role === 'user')?.content ?? '';
  const already = body.messages.some((m) => m.role === 'tool');
  if (already) return { content: 'The sources are enough.', tool_calls: undefined };
  const m = /target (\S+?)(?: in (.+?))?\. Start by calling tools/.exec(user);
  const target = m?.[1] ?? 'KRAS';
  const disease = m?.[2] ?? '';
  const call = (i, name, args) => ({ id: `call_${i}`, type: 'function', function: { name, arguments: JSON.stringify(args) } });
  return {
    content: '',
    tool_calls: [
      call(1, 'uniprot_lookup', { gene: target }),
      call(2, 'opentargets_target', { symbol: target, disease }),
      call(3, 'pubmed_search', { query: `${target} ${disease}`.trim() }),
      call(4, 'trials_search', { term: target, condition: disease }),
    ],
  };
}

function writerReply(body) {
  const sources = parseSources(body.messages.at(-1).content);
  const sections = SECTIONS.map((title, s) => {
    const claims = [];
    for (let j = 0; j < Math.min(3, Math.max(1, sources.length)); j += 1) {
      const source = sources[(s * 2 + j) % Math.max(1, sources.length)];
      if (!source) continue;
      const quote = quoteOf(source, (s + j) * 12);
      claims.push({ text: `[stand-in] ${source.title.slice(0, 60)}: ${quote.split(' ').slice(0, 9).join(' ')}…`, source: source.id, quote });
    }
    if (title === 'Risks and open questions' && sources[0]) claims.push({ text: '[stand-in] a claim with an invented quote', source: sources[0].id, quote: INVENTED });
    return { title, claims };
  });
  return { content: JSON.stringify({ sections }), counts: { claims: sections.reduce((t, s) => t + s.claims.length, 0), invented: sources.length ? 1 : 0, sources: sources.length } };
}

function answerReply(body) {
  const user = body.messages.at(-1).content;
  const question = /\n\nQuestion: ([\s\S]*)$/.exec(user)?.[1] ?? '';
  if (/UNANSWERABLE/.test(question)) return { content: JSON.stringify({ answer: '', claims: [], notFound: true }), counts: { claims: 0, invented: 0, sources: parseSources(user).length } };
  const sources = parseSources(user);
  const q = new Set(words(question.toLowerCase().replace(/[^\p{L}\p{N} ]+/gu, ' ')).filter((x) => x.length > 3));
  const scored = sources.map((s) => ({ s, score: words(s.text.toLowerCase().replace(/[^\p{L}\p{N} ]+/gu, ' ')).filter((x) => q.has(x)).length }));
  scored.sort((a, b) => b.score - a.score);
  const best = scored[0]?.s;
  if (!best) return { content: JSON.stringify({ answer: '', claims: [], notFound: true }), counts: { claims: 0, invented: 0, sources: 0 } };
  const w = words(best.text);
  const hit = w.findIndex((x) => q.has(x.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '')));
  const quote = quoteOf(best, Math.max(0, hit - 3));
  return {
    content: JSON.stringify({ answer: `[stand-in] ${best.id} answers: ${quote.split(' ').slice(0, 10).join(' ')}…`, claims: [{ text: `[stand-in] ${best.title.slice(0, 60)}`, source: best.id, quote }] }),
    counts: { claims: 1, invented: 0, sources: sources.length, fullTextPassages: sources.filter((x) => x.id.startsWith('F')).length },
  };
}

function embeddingsReply(body) {
  const inputs = Array.isArray(body.input) ? body.input : [body.input];
  const data = inputs.map((text, index) => {
    const v = new Array(256).fill(0);
    for (const w of words(String(text).toLowerCase().replace(/[^\p{L}\p{N} ]+/gu, ' '))) {
      let h = 2166136261;
      for (const ch of w) h = Math.imul(h ^ ch.charCodeAt(0), 16777619) >>> 0;
      v[h % 256] += 1;
    }
    const norm = Math.sqrt(v.reduce((t, x) => t + x * x, 0)) || 1;
    return { object: 'embedding', index, embedding: v.map((x) => x / norm) };
  });
  return { data, usage: { total_tokens: inputs.reduce((t, x) => t + words(x).length, 0) } };
}

const record = (entry) => fs.appendFileSync(RECORDS, `${JSON.stringify({ n: ++sequence, at: new Date().toISOString(), ...entry })}\n`);

async function readBody(req) {
  const chunks = [];
  for await (const c of req) chunks.push(c);
  return Buffer.concat(chunks).toString('utf8');
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://127.0.0.1');
  const send = (status, json) => { res.writeHead(status, { 'content-type': 'application/json' }); res.end(JSON.stringify(json)); };
  if (url.pathname === '/health') return send(200, { ok: true });
  if (url.pathname === '/__records') return send(200, fs.readFileSync(RECORDS, 'utf8').trim().split('\n').filter(Boolean).map((l) => JSON.parse(l)));
  const raw = await readBody(req);
  if (url.pathname === '/__control') {
    const c = raw ? JSON.parse(raw) : {};
    if (c.reset) { control.fail = null; control.hold = null; control.held.splice(0).forEach((f) => f()); }
    if (c.fail) control.fail = { ...c.fail };
    if (c.hold) control.hold = c.hold;
    if (c.release) { control.hold = null; control.held.splice(0).forEach((f) => f()); }
    return send(200, { ok: true, fail: control.fail, hold: control.hold, held: control.held.length });
  }
  // Where did the expected key appear? Only booleans and header NAMES are kept.
  const auth = req.headers.authorization ?? '';
  const where = {
    authorizationPresent: Boolean(auth),
    authorizationIsExpectedKey: auth === `Bearer ${KEY}`,
    keyInOtherHeaderNames: Object.entries(req.headers).filter(([k, v]) => k !== 'authorization' && String(v).includes(KEY)).map(([k]) => k),
    keyInUrl: req.url.includes(KEY),
    keyInBody: raw.includes(KEY),
  };
  if (req.method === 'GET' && url.pathname === '/v1/models') {
    record({ path: url.pathname, kind: 'models', ...where });
    return send(200, { data: Object.entries(PRICES).map(([id, pricing]) => ({ id, pricing })) });
  }
  if (req.method === 'POST' && url.pathname === '/v1/embeddings') {
    const body = JSON.parse(raw);
    record({ path: url.pathname, kind: 'embeddings', model: body.model, inputs: Array.isArray(body.input) ? body.input.length : 1, ...where });
    return send(200, embeddingsReply(body));
  }
  if (req.method === 'POST' && url.pathname === '/v1/chat/completions') {
    const body = JSON.parse(raw);
    const system = body.messages.find((m) => m.role === 'system')?.content ?? '';
    const kind = body.tools ? 'planner' : /^You write evidence dossiers/.test(system) ? 'writer' : /^You answer one question/.test(system) ? 'answer' : 'other';
    const base = { path: url.pathname, kind, model: body.model, toolsOffered: body.tools?.length ?? 0, messages: body.messages.length, reasoningEffort: body.reasoning_effort ?? null, ...where };
    if (control.fail && (control.fail.kind === 'any' || control.fail.kind === kind) && control.fail.times > 0) {
      control.fail.times -= 1;
      record({ ...base, status: control.fail.status, injected: true });
      return send(control.fail.status, { error: { message: 'stand-in injected failure' } });
    }
    if (control.hold === kind) {
      record({ ...base, held: true });
      await new Promise((resolve) => { control.held.push(resolve); res.on('close', resolve); });
      if (res.destroyed || res.writableEnded) return undefined;
    }
    const reply = kind === 'planner' ? plannerReply(body) : kind === 'writer' ? writerReply(body) : kind === 'answer' ? answerReply(body) : { content: '{}' };
    const message = { role: 'assistant', content: reply.content, ...(reply.tool_calls ? { tool_calls: reply.tool_calls } : {}) };
    record({ ...base, status: 200, counts: reply.counts ?? null, toolCalls: reply.tool_calls?.map((c) => c.function.name) ?? [] });
    return send(200, {
      choices: [{ index: 0, message, finish_reason: reply.tool_calls ? 'tool_calls' : 'stop' }],
      usage: { prompt_tokens: tokens(JSON.stringify(body.messages)), completion_tokens: tokens(reply.content ?? ''), total_tokens: tokens(JSON.stringify(body.messages)) + tokens(reply.content ?? '') },
    });
  }
  record({ path: url.pathname, kind: 'unknown', ...where });
  return send(404, { error: { message: 'stand-in: unknown route' } });
});

server.listen(PORT, '127.0.0.1', () => {
  fs.writeFileSync(RECORDS, '', { flag: 'a' }); // created if absent, never truncated: the probe restarts the stand-in on purpose
  console.log(JSON.stringify({ listening: server.address().port, records: RECORDS }));
});
