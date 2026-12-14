// The catalog's check: every test file of this repository sits under exactly one folder line of TEST-CATALOG.md, and
// every line and group is well formed (the rules are the reader's, test-catalog.js). `npm test` runs it, so CI does.
// The other cases prove each refusal on a fixture tree, and the listing on a temporary tree.
import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { isTestFile, listTestFiles, parseCatalog, resolve, statIn } from './test-catalog.js';

const ROOT = fileURLToPath(new URL('../../', import.meta.url));
// Ignored output and data: a test file there is a copy or an input, not a test of this tree.
const SKIP = ['dist', 'eval/data'];

/** @param {import('./test-catalog.js').Problem[]} problems */
const describeProblems = (problems) => {
  /** @param {import('./test-catalog.js').Problem} p */
  const where = (p) => (p.line ? `TEST-CATALOG.md:${p.line}` : p.file ?? 'TEST-CATALOG.md');
  return [`TEST-CATALOG.md: ${problems.length} problem${problems.length === 1 ? '' : 's'}`, ...problems.map((p) => `  ${where(p)}: ${p.message}`)].join('\n');
};

test('the test catalog covers every test file of this repository with exactly one folder line; every line and group is well formed', () => {
  const catalog = parseCatalog(readFileSync(join(ROOT, 'TEST-CATALOG.md'), 'utf8'));
  const resolved = resolve(catalog.lines, listTestFiles(ROOT, SKIP), statIn(ROOT));
  const problems = [...catalog.problems, ...resolved.problems];
  if (problems.length) throw new Error(describeProblems(problems));
  assert.equal(catalog.groups.some((g) => g.id === 'others'), true);
});

const group = (id, folders, extra = '') => [
  `### \`${id}\`: The ${id} feature`,
  `- Proves: what ${id} does`,
  `- Needed when: ${id} changes`,
  `- Code: \`src/${id}/\``,
  extra,
  '- Folders:',
  ...folders.map((f) => `  - \`${f}\``),
  '',
].join('\n');
const fixtureCatalog = (...groups) => `# Test Catalog\n\n## How to use\n\nText.\n\n## Groups\n\n${groups.join('\n')}`;
// A fixture tree: folders and files as a stat function.
const tree = (paths) => {
  const dirs = new Set();
  const files = new Set(paths.filter((p) => !p.endsWith('/')));
  for (const p of paths) for (let d = p.replace(/\/?[^/]*\/?$/, ''); d; d = d.replace(/\/?[^/]*$/, '')) dirs.add(d);
  for (const p of paths.filter((x) => x.endsWith('/'))) dirs.add(p.replace(/\/$/, ''));
  return (p) => (files.has(p) ? 'file' : dirs.has(p) ? 'dir' : null);
};
const check = (text, files, extraPaths = []) => {
  const parsed = parseCatalog(text);
  const resolved = resolve(parsed.lines, files, tree([...files, ...extraPaths]));
  return { parsed, resolved, messages: [...parsed.problems, ...resolved.problems].map((p) => p.message) };
};

test('rule: isTestFile is the definition', () => {
  for (const yes of ['test/a/x.test.js', 'test/a/x.spec.js', 'a/x.test.tsx', 'a/x.spec.mjs', 'a/x.test.mts', 'a/x.test.ts', 'a/x.spec.jsx']) {
    assert.equal(isTestFile(yes), true, yes);
  }
  for (const no of ['a/x.js', 'a/x.test.json', 'a/x.test.cjs', 'tickets/done/x/a.test.js', 'a/tickets/x/a.test.js', 'node_modules/p/a.test.js', 'a/.cache/a.test.js']) {
    assert.equal(isTestFile(no), false, no);
  }
});

test('rule: a correct catalog: each file resolves to its one line, no problem', () => {
  const files = ['test/alpha/a.test.js', 'test/alpha/deep/b.test.js', 'test/beta/c.test.js'];
  const { parsed, resolved, messages } = check(fixtureCatalog(group('alpha', ['test/alpha/']), group('beta', ['test/beta/'])), files);
  assert.deepEqual(messages, []);
  assert.deepEqual(parsed.groups.map((g) => [g.id, g.title, g.proves, g.neededWhen, g.code]), [
    ['alpha', 'The alpha feature', 'what alpha does', 'alpha changes', '`src/alpha/`'],
    ['beta', 'The beta feature', 'what beta does', 'beta changes', '`src/beta/`'],
  ]);
  assert.deepEqual(files.map((f) => resolved.lineOf.get(f)?.group), ['alpha', 'alpha', 'beta']);
});

test("refusal: a test file in no line's folder, named in the report", () => {
  const { parsed, resolved, messages } = check(fixtureCatalog(group('alpha', ['test/alpha/'])), ['test/alpha/a.test.js', 'test/b.test.js']);
  assert.deepEqual(messages, ["test file `test/b.test.js` is in no folder line's folder; put it in its group's folder or add a line"]);
  assert.equal(
    describeProblems([...parsed.problems, ...resolved.problems]),
    "TEST-CATALOG.md: 1 problem\n  test/b.test.js: test file `test/b.test.js` is in no folder line's folder; put it in its group's folder or add a line",
  );
});

test('refusal: a line under no defined group (unknown group)', () => {
  const text = fixtureCatalog(group('alpha', ['test/a/'])) + '\n### alpha2 without backticks\n- Folders:\n  - `test/b/`\n';
  const { messages } = check(text, ['test/a/a.test.js', 'test/b/b.test.js']);
  assert.ok(messages.some((m) => /cannot read the group heading/.test(m)), messages.join('\n'));
  assert.ok(messages.includes('"- Folders:" belongs to no defined group'), messages.join('\n'));
  assert.ok(messages.includes('folder line `test/b/` belongs to no defined group'), messages.join('\n'));
});

test('refusal: a line that names a file', () => {
  const { messages } = check(fixtureCatalog(group('alpha', ['test/a/', 'test/b/x.test.js'])), ['test/a/a.test.js', 'test/b/x.test.js']);
  assert.ok(messages.includes('`test/b/x.test.js` names a file, not a folder'), messages.join('\n'));
});

test('refusal: a line that names a missing folder, named by its catalog line', () => {
  const { parsed, resolved, messages } = check(fixtureCatalog(group('alpha', ['test/a/', 'test/gone/'])), ['test/a/a.test.js']);
  assert.deepEqual(messages, ['`test/gone/` is not an existing folder']);
  assert.equal(describeProblems([...parsed.problems, ...resolved.problems]), 'TEST-CATALOG.md: 1 problem\n  TEST-CATALOG.md:16: `test/gone/` is not an existing folder');
});

test('refusal: a line that covers no test file (empty line)', () => {
  const { messages } = check(fixtureCatalog(group('alpha', ['test/a/', 'test/docs/'])), ['test/a/a.test.js'], ['test/docs/readme.md']);
  assert.deepEqual(messages, ['`test/docs/` covers no test file']);
});

test('refusal: a line without the trailing slash', () => {
  const { messages } = check(fixtureCatalog(group('alpha', ['test/a'])), ['test/a/a.test.js']);
  assert.deepEqual(messages, ['`test/a` must end with /']);
});

test('refusal: a repeated line', () => {
  const { messages } = check(fixtureCatalog(group('alpha', ['test/a/']), group('beta', ['test/a/', 'test/b/'])), ['test/a/a.test.js', 'test/b/b.test.js']);
  assert.ok(messages.some((m) => /^`test\/a\/` repeats line \d+$/.test(m)), messages.join('\n'));
});

test('refusal: a nested line', () => {
  const { messages } = check(fixtureCatalog(group('alpha', ['test/live/']), group('beta', ['test/live/page/'])), ['test/live/a.test.js', 'test/live/page/b.test.js']);
  assert.ok(messages.some((m) => /^`test\/live\/page\/` lies inside line \d+ \(`test\/live\/`\); lines never nest$/.test(m)), messages.join('\n'));
});

test('refusal: a group without a line', () => {
  const { messages } = check(fixtureCatalog(group('alpha', ['test/a/']), group('beta', [])), ['test/a/a.test.js']);
  assert.deepEqual(messages, ['group `beta` has no folder line']);
});

test('refusal: an unparsable catalog (no Groups section, a missing field, a bad item, a bad or repeated id, stray text)', () => {
  assert.deepEqual(parseCatalog('# Test Catalog\n').problems.map((p) => p.message), ['the catalog has no "## Groups" section']);
  const missing = fixtureCatalog(group('alpha', ['test/a/']).replace('- Proves: what alpha does\n', ''));
  assert.deepEqual(parseCatalog(missing).problems.map((p) => p.message), ['group `alpha` has no "- Proves:"']);
  const badItem = fixtureCatalog(group('alpha', ['test/a/']).replace('  - `test/a/`', '  - `test/a/`\n  - test/b/'));
  assert.deepEqual(parseCatalog(badItem).problems.map((p) => p.message), ['cannot read the folder line "  - test/b/"; expected   - `<folder>/`']);
  const badIds = fixtureCatalog(group('Alpha_1', ['test/a/']), group('beta', ['test/b/']), group('beta', ['test/c/']));
  assert.deepEqual(parseCatalog(badIds).problems.map((p) => p.message), ['group id `Alpha_1` may hold only a-z, 0-9 and -', 'group id `beta` is defined twice']);
  const stray = '# T\n\n## Groups\n\nloose text\n' + group('alpha', ['test/a/']);
  assert.deepEqual(parseCatalog(stray).problems.map((p) => p.message), ['cannot read "loose text"']);
});

test("rule: a group's other prose and the sections after Groups are not read as lines", () => {
  const text = fixtureCatalog(group('alpha', ['test/a/'], 'A continuation of the description.')) + '\n## Appendix\n\n  - `not/a/line/`\n';
  const { parsed, messages } = check(text, ['test/a/a.test.js']);
  assert.deepEqual(messages, []);
  assert.deepEqual(parsed.lines.map((l) => l.path), ['test/a/']);
});

test('rule: listTestFiles walks the tree: sorted, without dot-folders, node_modules, tickets, the skipped folders or links', () => {
  const root = mkdtempSync(join(tmpdir(), 'test-catalog-tree-'));
  try {
    const write = (path) => {
      mkdirSync(dirname(join(root, path)), { recursive: true });
      writeFileSync(join(root, path), '');
    };
    for (const path of ['test/b/two.test.js', 'test/a/one.test.js', 'test/a/helper.js', 'test/a/deep/three.spec.mjs', '.cache/x.test.js',
      'node_modules/p/x.test.js', 'test/node_modules/p/x.test.js', 'tickets/done/t/x.test.js', 'dist/x.test.js', 'eval/data/x.test.js']) {
      write(path);
    }
    symlinkSync(join(root, 'test', 'a'), join(root, 'test', 'linked'));
    assert.deepEqual(listTestFiles(root, ['dist', 'eval/data/']), ['test/a/deep/three.spec.mjs', 'test/a/one.test.js', 'test/b/two.test.js']);
    assert.ok(listTestFiles(root).includes('dist/x.test.js'));
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});
