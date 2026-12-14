// The full-text status line and the fine print must take every number from ONE list: the papers the "Papers read" list shows.
import test from 'node:test';
import assert from 'node:assert/strict';
import { fullTextFine, statusLine, summarize } from '../../src/page/fulltext-summary.js';

const paper = (id, passages) => ({ id, url: `https://pmc.ncbi.nlm.nih.gov/articles/${id}/`, title: `Paper ${id}`, licence: 'CC BY 4.0', passages });
const SIX = [paper('PMC1', 28), paper('PMC2', 52), paper('PMC3', 149), paper('PMC4', 32), paper('PMC5', 63), paper('PMC6', 83)];

test('the status line and the fine print count the same papers, and the passages are the sum over those papers', () => {
  assert.deepEqual(summarize(SIX), { papers: 6, passages: 407 });
  assert.equal(statusLine(SIX), 'Read 6 full papers (407 passages) · licence shown per paper');
  assert.equal(fullTextFine(SIX), 'Answers come from the retrieved abstracts, records and 6 open-access full papers. Research aid, not medical advice.');
});

test('a separate total that disagrees with the list is never shown: two papers cannot come with 407 passages', () => {
  const response = { papers: SIX.slice(0, 2), passages: 407 }; // an inconsistent response
  assert.equal(statusLine(response.papers), 'Read 2 full papers (80 passages) · licence shown per paper');
  assert.match(fullTextFine(response.papers), /and 2 open-access full papers/);
  assert.doesNotMatch(statusLine(response.papers), /407/);
});

test('one paper is singular; nothing found and malformed input say so without numbers', () => {
  assert.equal(statusLine([paper('PMC9', 1)]), 'Read 1 full paper (1 passages) · licence shown per paper');
  assert.match(fullTextFine([paper('PMC9', 12)]), /and 1 open-access full paper\./);
  for (const none of [[], undefined, null, 'x']) {
    assert.match(statusLine(none), /^No open-access full text found/);
    assert.equal(fullTextFine(none), null);
  }
  assert.deepEqual(summarize([{ id: 'PMC1' }, { id: 'PMC2', passages: 'n/a' }, null]), { papers: 3, passages: 0 });
});
