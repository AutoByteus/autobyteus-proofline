// FU-012 and AR-007: the shared NCBI queue (key, pacing, HTTP 429 retry) and the PubMed -> PMC link cache (hits, misses, and its bound).
import test from 'node:test';
import assert from 'node:assert/strict';
import { ncbiRequest } from '../../src/backend/sources/ncbi.js';
import { MAX_CACHED_LINKS, clearNcbiLinks, ncbiLinkCount, ncbiPmc } from '../../src/backend/fulltext/providers/ncbi-pmc.js';
import { FAKE_NCBI_KEY, installFetch, json } from '../helpers/fetch.js';

const elinkAnswer = (url) => {
  const ids = new URL(url).searchParams.getAll('id');
  return json({ linksets: ids.filter((id) => Number(id) % 2 === 1).map((id) => ({ dbfrom: 'pubmed', ids: [Number(id)], linksetdbs: [{ dbto: 'pmc', linkname: 'pubmed_pmc', links: [Number(id) + 1000] }] })).concat(ids.filter((id) => Number(id) % 2 === 0).map((id) => ({ dbfrom: 'pubmed', ids: [Number(id)] }))) });
};

test('the NCBI key is sent as api_key only when there is one, and an error never contains it', async () => {
  const stub = installFetch(() => json({ ok: true }));
  try {
    await ncbiRequest('esearch.fcgi', { db: 'pubmed', term: 'KRAS' });
    await ncbiRequest('esearch.fcgi', { db: 'pubmed', term: 'KRAS' }, { ncbiKey: FAKE_NCBI_KEY });
    assert.equal(new URL(stub.calls[0].url).searchParams.has('api_key'), false);
    assert.equal(new URL(stub.calls[1].url).searchParams.get('api_key'), FAKE_NCBI_KEY);
  } finally { stub.restore(); }
  const failing = installFetch(() => json({}, 500));
  try {
    await assert.rejects(ncbiRequest('esearch.fcgi', { db: 'pubmed' }, { ncbiKey: FAKE_NCBI_KEY }), (err) => err.message === 'HTTP 500 from eutils.ncbi.nlm.nih.gov' && !err.message.includes(FAKE_NCBI_KEY));
  } finally { failing.restore(); }
});

test('HTTP 429 is retried with backoff and then succeeds; any other status is not retried', async () => {
  let n = 0;
  const stub = installFetch(() => { n += 1; return n === 1 ? json({}, 429) : json({ ok: true }); });
  try {
    const started = Date.now();
    assert.deepEqual(await ncbiRequest('esearch.fcgi', { db: 'pubmed' }), { ok: true });
    assert.equal(stub.calls.length, 2);
    assert.ok(Date.now() - started >= 900, 'it waited before the second try');
  } finally { stub.restore(); }
  const gone = installFetch(() => json({}, 404));
  try {
    await assert.rejects(ncbiRequest('efetch.fcgi', { db: 'pmc' }), /HTTP 404/);
    assert.equal(gone.calls.length, 1);
  } finally { gone.restore(); }
});

test('calls from concurrent runs share one queue with a gap (faster with a key)', async () => {
  const times = [];
  const stub = installFetch(() => { times.push(Date.now()); return json({}); });
  try {
    await Promise.all([ncbiRequest('a.fcgi', {}), ncbiRequest('b.fcgi', {}), ncbiRequest('c.fcgi', {})]);
    assert.ok(times[1] - times[0] >= 340 && times[2] - times[1] >= 340, `gaps ${times[1] - times[0]}, ${times[2] - times[1]} ms without a key`);
    times.length = 0;
    await Promise.all([ncbiRequest('a.fcgi', {}, { ncbiKey: FAKE_NCBI_KEY }), ncbiRequest('b.fcgi', {}, { ncbiKey: FAKE_NCBI_KEY })]);
    assert.ok(times[1] - times[0] >= 90 && times[1] - times[0] < 300, `gap ${times[1] - times[0]} ms with a key`);
  } finally { stub.restore(); }
});

test('an aborted run makes no NCBI request', async () => {
  const stub = installFetch(() => json({}));
  try {
    await assert.rejects(ncbiRequest('a.fcgi', {}, { signal: AbortSignal.abort(new Error('stopped')) }), /stopped/);
    assert.equal(stub.calls.length, 0);
  } finally { stub.restore(); }
});

test('FU-012: the PubMed -> PMC link of a PMID is asked for once; misses are remembered too; only unknown PMIDs are sent', async () => {
  clearNcbiLinks();
  const stub = installFetch((url) => (url.includes('elink.fcgi') ? elinkAnswer(url) : undefined));
  try {
    const provider = ncbiPmc({ ncbiKey: FAKE_NCBI_KEY });
    const first = await provider.find(['1', '2', '3']);
    assert.deepEqual(first.map((p) => [p.pmid, p.id]), [['1', 'PMC1001'], ['3', 'PMC1003']], 'PMID 2 has no open-access copy');
    assert.equal(first[0].url, 'https://pmc.ncbi.nlm.nih.gov/articles/PMC1001/');
    assert.equal(stub.calls.length, 1);
    assert.equal(new URL(stub.calls[0].url).searchParams.get('api_key'), FAKE_NCBI_KEY);
    await provider.find(['1', '2', '3']);
    assert.equal(stub.calls.length, 1, 'asking again for the same papers costs no elink call');
    const mixed = await provider.find(['3', '5']);
    assert.deepEqual(mixed.map((p) => p.pmid), ['3', '5']);
    assert.equal(stub.calls.length, 2);
    assert.deepEqual(new URL(stub.calls[1].url).searchParams.getAll('id'), ['5'], 'only the unknown PMID is sent');
  } finally { stub.restore(); clearNcbiLinks(); }
});

test('AR-007: the link cache is bounded: the least recently used PMIDs go first, and a request larger than the bound is still answered whole', async () => {
  clearNcbiLinks();
  const stub = installFetch((url) => (url.includes('elink.fcgi') ? elinkAnswer(url) : undefined));
  try {
    const provider = ncbiPmc();
    const many = Array.from({ length: MAX_CACHED_LINKS + 10 }, (_, i) => String(i + 1));
    const found = await provider.find(many);
    assert.equal(found.length, many.filter((p) => Number(p) % 2 === 1).length, 'every PMID of the request is answered although the cache is smaller');
    assert.equal(ncbiLinkCount(), MAX_CACHED_LINKS, 'the cache stops at its bound');
    stub.calls.length = 0;
    await provider.find(['3010']); // the newest PMID: still cached
    assert.equal(stub.calls.length, 0);
    await provider.find(['1']); // the oldest PMID was evicted: asked for again
    assert.equal(stub.calls.length, 1);
    assert.ok(ncbiLinkCount() <= MAX_CACHED_LINKS);
  } finally { stub.restore(); clearNcbiLinks(); }
});
