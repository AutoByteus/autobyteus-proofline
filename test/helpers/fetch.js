// Test doubles for the network: a fake `fetch`, the public-database and model responses of one pipeline run, a fake session and a fake
// application context. Tests use fake keys only (FAKE_KEY) and assert that the value never appears in an event, result or log line.
export const FAKE_KEY = 'test-key-not-real';
export const FAKE_NCBI_KEY = 'test-ncbi-key-not-real';
export const BASE_URL = 'https://api.tokenfactory.nebius.com/v1';

export const json = (body, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });

// A request that never answers until its signal aborts (a stalled server). AbortSignal timers do not keep a process alive, so it does.
export const stall = (init) => new Promise((_, reject) => {
  const keepAlive = setInterval(() => {}, 1000);
  const stop = (reason) => { clearInterval(keepAlive); reject(reason); };
  const { signal } = init;
  if (!signal) return;
  if (signal.aborted) { stop(signal.reason); return; }
  signal.addEventListener('abort', () => stop(signal.reason), { once: true });
});

// handler(url, init) -> Response | Promise<Response> | undefined (undefined = a request the test did not expect: it fails loudly)
export function installFetch(handler) {
  const real = globalThis.fetch;
  const calls = [];
  globalThis.fetch = async (url, init = {}) => {
    const u = String(url);
    calls.push({ url: u, init });
    const answer = await handler(u, init);
    if (answer === undefined) throw new Error(`unexpected request in test: ${new URL(u).host}`);
    return answer;
  };
  return { calls, restore: () => { globalThis.fetch = real; } };
}

const NOISE_XML = '<PubmedArticleSet><PubmedArticle><MedlineCitation><PMID>1</PMID><Article><Journal><JournalIssue><PubDate><Year>2024</Year></PubDate></JournalIssue><Title>Oncology</Title></Journal><ArticleTitle>Bacteria-based cancer therapy</ArticleTitle><Abstract><AbstractText>Engineered bacteria colonise tumours and deliver therapy.</AbstractText></Abstract></Article></MedlineCitation></PubmedArticle></PubmedArticleSet>';

export const uniprotEntry = (symbol, synonyms, protein) => ({ results: [{ primaryAccession: 'P99999', genes: [{ geneName: { value: symbol }, synonyms: synonyms.map((value) => ({ value })) }], proteinDescription: { recommendedName: { fullName: { value: protein } } }, comments: [{ commentType: 'FUNCTION', texts: [{ value: 'Protein tyrosine kinase involved in growth signalling.' }] }] }] });

// The whole pipeline's network: the planner makes one PubMed call and then says DONE; the writer answers `writer` (a string or a function of the request body).
// fail: hosts that answer HTTP 503 ('uniprot', 'opentargets'); model: 'ok' | 'unreachable' | 'http401' | 'stall'; stallSearch: the PubMed search never answers (a tool call in flight).
export function pipelineNetwork({ uniprot = { results: [] }, openTargets = { hits: [], target: null }, writer = '{"sections":[]}', fail = [], model = 'ok', stallSearch = false } = {}) {
  const seen = { writerCalls: 0, plannerCalls: 0, authorization: new Set() };
  const handler = (u, init) => {
    if (u.includes('/chat/completions')) {
      seen.authorization.add(init.headers?.Authorization);
      if (model === 'unreachable') throw new TypeError('fetch failed');
      if (model === 'http401') return json({ error: 'nope' }, 401);
      if (model === 'stall') return stall(init);
      const body = JSON.parse(init.body);
      if (!body.tools) { seen.writerCalls += 1; return json({ choices: [{ message: { content: typeof writer === 'function' ? writer(body) : writer }, finish_reason: 'stop' }], usage: { prompt_tokens: 100, completion_tokens: 20 } }); }
      seen.plannerCalls += 1;
      const message = seen.plannerCalls === 1
        ? { content: '', tool_calls: [{ id: 'c1', type: 'function', function: { name: 'pubmed_search', arguments: JSON.stringify({ query: 'XYZZY1 cancer therapy' }) } }] }
        : { content: 'DONE' };
      return json({ choices: [{ message, finish_reason: 'stop' }], usage: { prompt_tokens: 10, completion_tokens: 5 } });
    }
    if (u.includes('/models')) return json({ data: [] });
    if (u.includes('esearch.fcgi')) return stallSearch ? stall(init) : json({ esearchresult: { idlist: ['1'] } });
    if (u.includes('efetch.fcgi')) return new Response(NOISE_XML, { status: 200 });
    if (u.includes('rest.uniprot.org')) return fail.includes('uniprot') ? json({}, 503) : json(uniprot);
    if (u.includes('opentargets')) return fail.includes('opentargets') ? json({}, 503) : json({ data: JSON.parse(init.body).query.includes('search(') ? { search: { hits: openTargets.hits } } : { target: openTargets.target } });
    if (u.includes('clinicaltrials.gov')) return json({ studies: [] });
    return undefined;
  };
  return { seen, handler };
}

// The session of the /dossier route as the SDK describes it: { sessionId, signal, send, close }. `send` fails once the page has closed.
export function fakeSession() {
  const controller = new AbortController();
  const sent = [];
  const state = { closed: null };
  const session = {
    sessionId: 'session-1',
    signal: controller.signal,
    send: async (text) => { if (controller.signal.aborted) throw new Error('socket closed'); sent.push(text); },
    close: async (code, reason) => { state.closed = { code, reason }; controller.abort(); },
  };
  return { session, sent, state, events: () => sent.map((t) => JSON.parse(t)), pageCloses: () => controller.abort() };
}

// The application context: `secrets` maps a configuration field to its value (absent = NOT_SET); `values` are the non-secret fields.
export function fakeContext({ values = { model: 'nvidia/nemotron-3-super-120b-a12b' }, secrets = { nebiusApiKey: FAKE_KEY }, readFails = false, vaultDown = false } = {}) {
  return {
    configuration: {
      read: async () => {
        if (readFails) throw new Error('bridge down');
        return { values, secrets: Object.fromEntries(['nebiusApiKey', 'ncbiApiKey'].map((k) => [k, vaultDown ? 'UNAVAILABLE' : secrets[k] ? 'SET' : 'NOT_SET'])) };
      },
      resolveSecret: async (key) => {
        if (vaultDown) throw Object.assign(new Error('vault unavailable'), { name: 'ApplicationConfigurationError', code: 'VAULT_UNAVAILABLE' });
        if (!secrets[key]) throw Object.assign(new Error('not set'), { name: 'ApplicationConfigurationError', code: 'NOT_SET' });
        return { reveal: () => secrets[key], toString: () => '<redacted-secret>', toJSON: () => '<redacted-secret>' };
      },
    },
  };
}

// Fails the test if a secret value appears anywhere in `value` (an event list, a result, a log).
export function assertNoSecret(assert, value, ...secrets) {
  const text = typeof value === 'string' ? value : JSON.stringify(value);
  for (const secret of secrets) assert.equal(text.includes(secret), false, 'a secret value leaked');
}
