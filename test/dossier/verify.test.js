import test from 'node:test';
import assert from 'node:assert/strict';
import { isQuoteVerified, verifyDossier } from '../../src/backend/verify.js';

const SOURCE = 'Ras proteins bind GDP/GTP and possess intrinsic GTPase activity (PubMed:20949621). Signal transducer in the Ras-MAPK pathway.';

test('verbatim quote is verified, ignoring case, punctuation and whitespace', () => {
  assert.equal(isQuoteVerified('ras proteins bind GDP/GTP  and possess intrinsic GTPase activity', SOURCE), true);
  assert.equal(isQuoteVerified('“Signal transducer in the Ras-MAPK pathway.”', SOURCE), true);
});

test('paraphrase, wrong source text and empty quote are not verified', () => {
  assert.equal(isQuoteVerified('Ras proteins hydrolyse GTP very quickly in all cells', SOURCE), false);
  assert.equal(isQuoteVerified('Signal transducer in the Ras-MAPK pathway', 'something else entirely about trials'), false);
  assert.equal(isQuoteVerified('', SOURCE), false);
  assert.equal(isQuoteVerified('too short', SOURCE), false);
});

test('an ellipsis joins fragments that each occur in the source', () => {
  assert.equal(isQuoteVerified('Ras proteins bind GDP/GTP ... Signal transducer in the Ras-MAPK pathway', SOURCE), true);
  assert.equal(isQuoteVerified('Ras proteins bind GDP/GTP ... invented words that are absent', SOURCE), false);
});

test('verifyDossier flags each claim and counts them', () => {
  const dossier = { sections: [{ title: 'A', claims: [{ source: 'S1', quote: 'Ras proteins bind GDP/GTP and possess intrinsic GTPase activity' }, { source: 'S1', quote: 'made up claim text that is not in the source' }, { source: 'S9', quote: 'Signal transducer in the Ras-MAPK pathway' }] }] };
  const counts = verifyDossier(dossier, new Map([['S1', { text: SOURCE }]]));
  assert.deepEqual(counts, { total: 3, verified: 1 });
  assert.deepEqual(dossier.sections[0].claims.map((c) => c.verified), [true, false, false]);
});
