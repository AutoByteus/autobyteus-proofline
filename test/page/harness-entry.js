// The real page modules with a scripted application client: no node, no network, no key. The scenario comes from ?s=...
// It is bundled by test/page/page.test.js and driven in a headless browser.
// A test can change what the client answers while the page is open: `window.__keyState` is the key state that `status` reports, and
// `window.__refuse = { run | ask | readFullText: <code> }` makes that action refuse with the backend's own message for the code; `window.__claims` is the number of claims an answer has (default 1).
import { ProoflineError, toProoflineError } from '../../src/backend/errors.js';
import { startPage } from '../../src/page/main.js';

const scenario = new URLSearchParams(location.search).get('s') ?? 'ok';
window.__calls = [];
window.__refuse = {};
let asked = 0;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const claim = (text, quote, verified = true) => ({ text, source: 'S1', url: 'https://www.uniprot.org/uniprotkb/P01116/entry', sourceTitle: 'UniProt P01116 (GTPase KRas): function', quote, verified });
const TITLES = ['Summary', 'Biology & function', 'Disease evidence', 'Therapeutic landscape', 'Recent literature', 'Risks and open questions'];
const sections = TITLES.map((title, i) => ({ title, claims: i < 2 ? [claim(`${title}: KRAS is a signal transducer.`, 'Signal transducer in the Ras-MAPK signaling pathway.'), claim('An unchecked claim.', 'Not in the source text at all', false)] : [] }));
const SOURCES = [
  { id: 'S1', url: 'https://www.uniprot.org/uniprotkb/P01116/entry', title: 'UniProt P01116 (GTPase KRas): function', text: 'Signal transducer in the Ras-MAPK signaling pathway.' },
  { id: 'S2', url: 'https://pubmed.ncbi.nlm.nih.gov/12345/', title: 'PubMed 12345 (2024, J): KRAS paper', text: 'KRAS inhibitors are approved.' },
];
const input = { target: 'KRAS', disease: 'pancreatic cancer' };
// the message the real backend gives for this code and action (src/backend/errors.js)
function refusal(action, code) { return toProoflineError(new ProoflineError(code), { action }); }
const DEFAULT = 'nvidia/nemotron-3-super-120b-a12b';
const OTHER = 'meta-llama/Llama-3.3-70B-Instruct'; // scenario 'othermodel': set in the configuration, and the run is held after its start event
const stream = {
  ok: [['start', { runId: 'abcd1234', input, model: 'nvidia/nemotron-3-super-120b-a12b' }], ['step', { tool: 'uniprot_lookup', args: { gene: 'KRAS' }, status: 'start' }], ['step', { tool: 'pubmed_search', args: { query: 'KRAS therapy' }, status: 'start' }], ['step', { tool: 'uniprot_lookup', args: { gene: 'KRAS' }, status: 'done', count: 2 }], ['step', { tool: 'pubmed_search', args: { query: 'KRAS therapy' }, status: 'failed', error: 'HTTP 429 from eutils.ncbi.nlm.nih.gov' }], ['status', { message: 'Nemotron is writing the dossier from 2 sources, then each quote is checked against its source…' }], ['sources', { sources: SOURCES }], ['dossier', { dossier: { sections } }], ['metrics', { metrics: { model: 'nvidia/nemotron-3-super-120b-a12b', latencyMs: 21000, costUsd: 0.0081, promptTokens: 12000, completionTokens: 3000, toolCalls: 2, sources: 2 } }], ['done', {}]],
  key: [['error', refusal('run', 'KEY_NOT_SET')]],
  timeout: [['start', { runId: 'x', input, model: 'm' }], ['step', { tool: 'uniprot_lookup', args: { gene: 'KRAS' }, status: 'start' }], ['error', { code: 'TIMEOUT', message: 'The run took too long and was stopped. Please try again.' }]],
  drop: [['start', { runId: 'x', input, model: 'm' }], ['step', { tool: 'uniprot_lookup', args: { gene: 'KRAS' }, status: 'start' }]],
  othermodel: [['start', { runId: 'x', input, model: OTHER }]],
};
const papers = [{ id: 'PMC1', pmid: '12345', url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC1/', title: 'Sotorasib in KRAS cancer', licence: 'CC BY 4.0', provider: 'NCBI PMC', passages: 30 }];
const answer = (found) => ({ ok: true, answer: 'KRAS inhibitors are approved.', notFound: false, claims: Array.from({ length: window.__claims ?? 1 }, (_, i) => claim(i ? 'A second claim.' : 'KRAS inhibitors are approved.', 'Signal transducer in the Ras-MAPK signaling pathway.')), fullText: { requested: 1, found }, metrics: { ms: 1500, costUsd: 0.001, tokens: 900 } });

function connect(path) {
  const listeners = { message: [], error: [], close: [] };
  return {
    ready: Promise.resolve(),
    onMessage: (f) => listeners.message.push(f), onError: (f) => listeners.error.push(f), onClose: (f) => listeners.close.push(f),
    close: () => {},
    send: async (frame) => {
      window.__calls.push(['ws.send', path, typeof frame === 'string' ? frame : '[binary]']);
      (async () => {
        const events = window.__refuse.run ? [['error', refusal('run', window.__refuse.run)]] : (stream[scenario] ?? stream.ok);
        for (const [type, body] of events) { await sleep(60); listeners.message.forEach((f) => f({ kind: 'text', text: JSON.stringify({ type, ...body }) })); }
        if (scenario === 'othermodel') return; // held: the page keeps showing the run's first line
        await sleep(40);
        listeners.close.forEach((f) => f({ code: scenario === 'drop' ? 1006 : 1000, reason: '', wasClean: scenario !== 'drop' }));
      })();
    },
  };
}

const backend = {
  query: async (name) => { window.__calls.push(['query', name]); return { model: scenario === 'othermodel' ? OTHER : DEFAULT, keyState: window.__keyState ?? (scenario === 'key' ? 'NOT_SET' : 'SET'), ncbiKeySet: false }; },
  command: async (name, body) => {
    window.__calls.push(['command', name, JSON.stringify(body)]);
    await sleep(120);
    if (window.__refuse[name]) return { ok: false, ...refusal(name, window.__refuse[name]) };
    if (name === 'readFullText') return { ok: true, papers, passages: 30, tokens: 100, partial: true, read: 1, of: 3, ms: 900 };
    asked += 1;
    if (scenario === 'evicted' && asked === 1) return answer(0);
    if (scenario === 'asktimeout') return { ok: false, code: 'TIMEOUT', message: 'The question took too long. Please try again.' };
    return answer(1);
  },
  connectWebSocket: connect,
};
startPage({ applicationClient: { backend }, rootElement: document.getElementById('app-root') });
