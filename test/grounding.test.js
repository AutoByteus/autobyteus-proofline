import test from 'node:test';
import assert from 'node:assert/strict';
import { targetIsGrounded } from '../src/verify.js';

const pubmed = (title, text) => ({ id: 'S1', url: 'https://pubmed.ncbi.nlm.nih.gov/1/', title, text });
const UNRELATED = [pubmed('PubMed 1 (2024, Oncology): Bacteria-based cancer therapy', 'Engineered bacteria can colonise tumours and deliver therapy.'), pubmed('PubMed 2 (2023, Weed Science): Herbicide resistance mechanisms', 'Resistance to herbicides evolves in weeds.')];

test('AC-10: PubMed noise that never mentions the target is not evidence about it', () => {
  assert.equal(targetIsGrounded(UNRELATED, 'XYZZY1'), false);
  assert.equal(targetIsGrounded([], 'XYZZY1'), false);
});

test('a UniProt or Open Targets source counts: both resolve aliases such as HER2 or p53 themselves', () => {
  const uniprot = { id: 'S1', url: 'https://www.uniprot.org/uniprotkb/P04626/entry', title: 'UniProt P04626 (Receptor tyrosine-protein kinase erbB-2): function', text: 'Protein tyrosine kinase.' };
  const ot = { id: 'S2', url: 'https://platform.opentargets.org/target/ENSG00000141510', title: 'Open Targets TP53: disease associations', text: 'associations' };
  assert.equal(targetIsGrounded([...UNRELATED, uniprot], 'HER2'), true);
  assert.equal(targetIsGrounded([...UNRELATED, ot], 'p53'), true);
});

test('a literature-only target counts when a text mentions it as a whole word', () => {
  assert.equal(targetIsGrounded([pubmed('PubMed 3 (2022): KRSA kinome analysis', 'The Kinome Random Sampling Analyzer (KRSA) infers kinase activity.')], 'KRSA'), true);
  assert.equal(targetIsGrounded([pubmed('PubMed 4: PD-L1 blockade', 'Anti PD-L1 therapy.')], 'PD-L1'), true);
  assert.equal(targetIsGrounded([pubmed('PubMed 5: XYZZY12 study', 'About XYZZY12 only.')], 'XYZZY1'), false);
});
