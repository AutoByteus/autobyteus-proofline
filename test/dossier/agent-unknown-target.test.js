// Regression for AC-10 (API/E2E finding #2): an unknown symbol must end in "no data", even when PubMed returns unrelated abstracts for
// "<symbol> cancer therapy". FU-001: when both gene databases cannot be reached, that is an outage, not "no data". The network is
// stubbed: a fake key, no model spend.
import test from 'node:test';
import assert from 'node:assert/strict';
import { runAgent } from '../../src/backend/agent.js';
import { createModelClient } from '../../src/backend/model-client.js';
import { ProoflineError } from '../../src/backend/errors.js';
import { BASE_URL, FAKE_KEY, installFetch, pipelineNetwork, uniprotEntry } from '../helpers/fetch.js';

const client = () => createModelClient({ apiKey: FAKE_KEY, baseUrl: BASE_URL, model: 'nvidia/nemotron-3-super-120b-a12b' });
const OT_BRCA2 = { hits: [{ id: 'ENSG00000139618', name: 'BRCA2', object: { approvedSymbol: 'BRCA2', approvedName: 'BRCA2 DNA repair associated', symbolSynonyms: [{ label: 'FANCD1' }], nameSynonyms: [] } }], target: { approvedSymbol: 'BRCA2', approvedName: 'BRCA2 DNA repair associated', associatedDiseases: { rows: [] }, drugAndClinicalCandidates: { rows: [] } } };

async function run(input, network) {
  const { seen, handler } = pipelineNetwork(network);
  const fetchStub = installFetch(handler);
  const events = [];
  try {
    const record = await runAgent(input, { client: client(), emit: (e) => events.push(e) });
    return { record, events, seen };
  } finally { fetchStub.restore(); }
}

test('unknown symbol plus unrelated PubMed hits ends in "no data" and never calls the writer', async () => {
  const { record, events, seen } = await run({ target: 'XYZZY1' });
  assert.match(record.dossier.noData, /No data found for "XYZZY1"/);
  assert.equal(record.metrics.claims, 0);
  assert.deepEqual(events.find((e) => e.type === 'sources').sources, [], 'unrelated sources are not shown');
  assert.equal(seen.writerCalls, 0, 'no dossier is written from unrelated papers');
  assert.ok(events.some((e) => e.type === 'step' && e.fallback), 'the deterministic database lookup ran before giving up');
});

test('a junk word that both databases still answer with a closest hit ("cancer") ends in "no data"', async () => {
  const { record, events, seen } = await run({ target: 'cancer' }, { uniprot: uniprotEntry('ABC1', ['XYZ'], 'Some unrelated protein'), openTargets: OT_BRCA2 });
  assert.match(record.dossier.noData, /No data found for "cancer"/);
  assert.equal(seen.writerCalls, 0, 'nothing is written from a gene the user did not ask for');
  assert.deepEqual(events.find((e) => e.type === 'sources').sources, []);
});

test('an alias still works: HER2 resolves through the UniProt entry for ERBB2 and a dossier is written', async () => {
  // the stubbed planner's PubMed call is S1, so the writer looks up the id the UniProt source was given
  const writer = (body) => JSON.stringify({ sections: [{ title: 'Summary', claims: [{ text: 'It is a tyrosine kinase.', source: body.messages.at(-1).content.match(/\[(S\d+)\] UniProt/)[1], quote: 'Protein tyrosine kinase involved in growth signalling.' }] }] });
  const { record, seen } = await run({ target: 'her-2' }, { uniprot: uniprotEntry('ERBB2', ['HER2', 'NEU'], 'Receptor tyrosine-protein kinase erbB-2'), writer });
  assert.equal(record.dossier.noData, undefined);
  assert.equal(seen.writerCalls, 1);
  assert.equal(record.metrics.verified, 1);
});

test('FU-001: when UniProt and Open Targets both cannot be reached, the run fails with SOURCES_UNREACHABLE, not "no data"', async () => {
  const { seen, handler } = pipelineNetwork({ fail: ['uniprot', 'opentargets'] });
  const fetchStub = installFetch(handler);
  const events = [];
  try {
    await assert.rejects(runAgent({ target: 'KRAS' }, { client: client(), emit: (e) => events.push(e) }), (err) => err instanceof ProoflineError && err.code === 'SOURCES_UNREACHABLE' && /could not be reached/.test(err.message));
    assert.equal(seen.writerCalls, 0);
    assert.equal(events.some((e) => e.type === 'dossier' || e.type === 'sources'), false, 'no dossier and no "no data" text is emitted');
  } finally { fetchStub.restore(); }
});

test('FU-001: one gene database answering is enough to say "no data" for an unknown name', async () => {
  const { record } = await run({ target: 'XYZZY1' }, { fail: ['uniprot'], openTargets: { hits: [], target: null } });
  assert.match(record.dossier.noData, /No data found for "XYZZY1"/);
});

test('a stopped run is not reported as an outage: the signal is rethrown', async () => {
  const { handler } = pipelineNetwork({ fail: ['uniprot', 'opentargets'] });
  const fetchStub = installFetch(handler);
  const controller = new AbortController();
  controller.abort(new Error('page closed'));
  try {
    await assert.rejects(runAgent({ target: 'KRAS' }, { client: client(), emit: () => {}, signal: controller.signal }), (err) => !(err instanceof ProoflineError));
  } finally { fetchStub.restore(); }
});
