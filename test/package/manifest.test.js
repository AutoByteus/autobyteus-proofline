// C1 and the composition: the manifest declares what the backend reads, the backend exposes what the page calls, and the notices are kept.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import app from '../../src/backend/index.js';
import { DEFAULT_MODEL } from '../../src/shared/model-name.js';

const manifest = JSON.parse(readFileSync(new URL('../../application.json', import.meta.url), 'utf8'));
const pkg = JSON.parse(readFileSync(new URL('../../package.json', import.meta.url), 'utf8'));
const field = (key) => manifest.configurationFields.find((f) => f.key === key);

test('C1: the three configuration fields, with the key required and secret, the model defaulted, and the NCBI key optional', () => {
  assert.deepEqual(manifest.configurationFields.map((f) => f.key), ['nebiusApiKey', 'model', 'ncbiApiKey']);
  assert.deepEqual([field('nebiusApiKey').kind, field('nebiusApiKey').required, 'default' in field('nebiusApiKey')], ['secret', true, false], 'a secret has no default');
  assert.equal(field('model').kind, 'text');
  assert.equal(field('model').default, DEFAULT_MODEL);
  assert.equal(field('model').maxLength, 120);
  assert.ok(new RegExp(`^(?:${field('model').pattern})$`).test(DEFAULT_MODEL), 'the default matches its own pattern');
  assert.equal(new RegExp(`^(?:${field('model').pattern})$`).test('bad model; id'), false);
  assert.deepEqual([field('ncbiApiKey').kind, Boolean(field('ncbiApiKey').required)], ['secret', false]);
  assert.match(field('ncbiApiKey').description, /10 papers per second instead of 3/);
});

test('the manifest and the backend agree: id, ids of commands and query, one WebSocket route, definition contract 7', () => {
  assert.equal(manifest.id, 'proofline');
  assert.equal(manifest.manifestVersion, '5');
  assert.match(manifest.description, /A research aid, not medical advice\./);
  assert.equal(manifest.ui.frontendSdkContractVersion, '7');
  assert.equal(app.definitionContractVersion, '7');
  assert.deepEqual(Object.keys(app.queries), ['status']);
  assert.deepEqual(Object.keys(app.commands).sort(), ['ask', 'readFullText']);
  assert.deepEqual(app.webSocketRoutes.map((r) => r.path), ['/dossier']);
  assert.equal(typeof app.webSocketRoutes[0].open, 'function');
});

test('the package: version 0.3.1, Apache-2.0, only the SDKs as runtime dependencies, the devkit as a dev dependency', () => {
  assert.equal(pkg.version, '0.3.1');
  assert.equal(pkg.license, 'Apache-2.0');
  assert.deepEqual(Object.keys(pkg.dependencies).sort(), ['@autobyteus/application-backend-sdk', '@autobyteus/application-frontend-sdk']);
  assert.deepEqual(Object.keys(pkg.devDependencies), ['@autobyteus/application-devkit']);
  assert.ok(pkg.engines.node.includes('22'));
});
