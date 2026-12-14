import test from 'node:test';
import assert from 'node:assert/strict';
import { targetIsGrounded } from '../../src/backend/verify.js';
import { compact, compactAll } from '../../src/backend/sources/match.js';
import { createRegistry } from '../../src/backend/tools.js';

test('names are compared ignoring case, dashes, spaces and punctuation', () => {
  assert.equal(compact('PD-L1'), compact('pdl1'));
  assert.equal(compact('her2'), compact('HER 2'));
  assert.equal(compact('HLA-DRB1'), 'hladrb1');
  assert.deepEqual(compactAll(['ERBB2', 'HER-2', 'her2', '', undefined]), ['erbb2', 'her2']);
});

test('a target is grounded only when a retrieved UniProt/Open Targets record is known by that name', () => {
  const names = new Set(compactAll(['ERBB2', 'HER2', 'Receptor tyrosine-protein kinase erbB-2', 'NEU']));
  assert.equal(targetIsGrounded(names, 'HER2'), true);
  assert.equal(targetIsGrounded(names, 'her-2'), true);
  assert.equal(targetIsGrounded(names, 'erbb2'), true);
  for (const junk of ['test', 'hello', 'asdf', 'cancer', '12345', 'XYZZY1']) assert.equal(targetIsGrounded(names, junk), false, junk);
  assert.equal(targetIsGrounded(new Set(), 'KRAS'), false, 'no record retrieved at all');
});

test('the registry collects record names from sources but does not keep them on the sources', () => {
  const reg = createRegistry();
  const added = reg.add([{ url: 'https://www.uniprot.org/uniprotkb/P01116/entry', title: 'UniProt P01116: function', text: 'Ras.', aliases: ['kras', 'k-ras'.replace('-', '')] }]);
  assert.equal(reg.names.has('kras'), true);
  assert.equal('aliases' in added[0], false);
  assert.equal(targetIsGrounded(reg.names, 'KRAS'), true);
});
