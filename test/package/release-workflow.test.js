// The release pipeline's own steps, run for real (REQ-002, REQ-011, AC-002): the tag check, the package file and its checksum, the entry check and the
// publish flags, taken from the very `run:` blocks of .github/workflows/release.yml, on a small fake package in a temporary folder. No network: `gh` is a
// recording stand-in. When a step is renamed or edited so that it no longer does this, the test says which. The four tests that run the steps skip only where
// the tools are not the release runner's: `tar --version` does not say GNU tar, or there is no `sha256sum` (the reason is printed). Where they are there the tests
// run, and a tar that rejects the options fails a test; on CI (the `CI` variable) a skip is itself a failure.
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { chmodSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const workflow = (name) => readFileSync(new URL(`../../.github/workflows/${name}`, import.meta.url), 'utf8');
const release = workflow('release.yml');
const ci = workflow('ci.yml');

const TAG_STEP = 'The tag must equal the package version';
const PACKAGE_STEP = 'Make the package file and its checksum';
const PUBLISH_STEP = 'Publish the GitHub release';

// Why the step-running tests cannot run here, or false. It reads each tool's identity (`--version`) and archives nothing: an archive of a shared folder, the
// system's temporary folder for one, exits 1 with "file changed as we read it" whenever another process writes there, and a check that turned the tests off on
// that exit skipped them now and then while `npm test` still exited 0. `run` is injectable, so the decision is tested without the tools.
function toolsProblem(run = (cmd, args) => spawnSync(cmd, args, { encoding: 'utf8' })) {
  const tar = run('tar', ['--version']);
  if (tar.error || tar.status !== 0) return 'tar was not found';
  const tarName = String(tar.stdout).split('\n')[0];
  if (!/GNU tar/.test(tarName)) return `tar is not GNU tar (${tarName})`;
  const sum = run('sha256sum', ['--version']);
  if (sum.error || sum.status !== 0) return 'sha256sum was not found';
  return false;
}
const problem = toolsProblem();
const skip = problem ? `needs GNU tar and sha256sum, as on the release runner: ${problem}` : false;

// The `run:` block of the step with this name: the lines under `run: |`, de-indented.
function stepRun(text, name) {
  const lines = text.split('\n');
  const at = lines.findIndex((l) => l.trim() === `- name: ${name}`);
  assert.ok(at >= 0, `the workflow has no step named "${name}"`);
  const next = lines.findIndex((l, i) => i > at && /^\s*- (name|uses|run):/.test(l));
  const run = lines.findIndex((l, i) => i > at && (next < 0 || i < next) && /^\s*run: \|\s*$/.test(l));
  assert.ok(run >= 0, `the step "${name}" has no run block`);
  const indent = lines[run].match(/^\s*/)[0].length;
  const body = [];
  for (let i = run + 1; i < lines.length; i += 1) {
    if (lines[i].trim() && lines[i].match(/^\s*/)[0].length <= indent) break;
    body.push(lines[i].slice(indent + 2));
  }
  return body.join('\n');
}

// A folder shaped like the checkout after `npm run build`: package.json, dist/importable-package, and a `gh` that records its arguments.
function checkout({ version = '0.2.0', extra = [], readme = true, manifest = true } = {}) {
  const dir = mkdtempSync(join(tmpdir(), 'proofline-release-'));
  writeFileSync(join(dir, 'package.json'), JSON.stringify({ name: 'proofline', version }));
  const pkg = join(dir, 'dist/importable-package');
  mkdirSync(join(pkg, 'applications/proofline'), { recursive: true });
  if (manifest) writeFileSync(join(pkg, 'applications/proofline/application.json'), '{}');
  if (readme) writeFileSync(join(pkg, 'README.md'), '# package\n');
  for (const name of extra) writeFileSync(join(pkg, name), 'x');
  const bin = join(dir, 'bin');
  mkdirSync(bin);
  writeFileSync(join(bin, 'gh'), '#!/bin/sh\necho "$@" >> "$GH_LOG"\n');
  chmodSync(join(bin, 'gh'), 0o755);
  return { dir, bin, log: join(dir, 'gh.log'), env: join(dir, 'github-env') };
}
const run = (script, w, env = {}) => spawnSync('bash', ['-e', '-c', script], {
  cwd: w.dir, encoding: 'utf8', env: { PATH: `${w.bin}:${process.env.PATH}`, HOME: w.dir, GITHUB_ENV: w.env, GH_LOG: w.log, GH_TOKEN: 'not-a-token', ...env },
});
const withCheckout = (options, fn) => {
  const w = checkout(options);
  writeFileSync(w.env, '');
  writeFileSync(w.log, '');
  try { return fn(w); } finally { rmSync(w.dir, { recursive: true, force: true }); }
};

test('a tag v* starts the release; its job needs the verify job, which is ci.yml called as a workflow; the steps run in order', () => {
  assert.match(release, /^on:\n  push:\n    tags: \['v\*'\]/m);
  assert.match(release, /^permissions:\n  contents: read/m, 'the workflow reads only; the release job alone may write');
  assert.match(release, /^  verify:\n    uses: \.\/\.github\/workflows\/ci\.yml/m);
  assert.match(release, /^  release:\n    needs: verify\n    runs-on: ubuntu-latest\n    permissions:\n      contents: write/m);
  assert.match(ci, /^  workflow_call:/m, 'ci.yml can be called by release.yml');
  const order = [TAG_STEP, '- run: npm run build', PACKAGE_STEP, PUBLISH_STEP].map((s) => release.indexOf(s));
  assert.ok(order.every((i, k) => i >= 0 && (k === 0 || i > order[k - 1])), `the release steps are not in the order tag check, build, package, publish: ${order}`);
});

test('ci.yml: install with the dev dependencies, test, scan, build, validate with the engine of the named release', () => {
  const steps = ['npm ci --include=dev', 'npm test', 'node scripts/check-secrets.mjs --tree', 'npm run build', 'npx autobyteus-app validate --package-root dist/importable-package --autobyteus'].map((s) => ci.indexOf(s));
  assert.ok(steps.every((i, k) => i >= 0 && (k === 0 || i > steps[k - 1])), `ci.yml does not run install, tests, key scan, build and validate in that order: ${steps}`);
  assert.match(ci, /^  AUTOBYTEUS_RELEASE: v\d+\.\d+\.\d+(-beta\.\d+)?$/m);
  assert.match(ci, /gh release download "\$\{AUTOBYTEUS_RELEASE\}" --repo AutoByteus\/autobyteus-workspace --pattern '\*linux-x64\*\.AppImage'/);
});

test('ci.yml: a hung check ends as a failed job in minutes: the job and its Tests step have a time limit', () => {
  const job = Number(/^    timeout-minutes: (\d+)$/m.exec(ci)?.[1]);
  const tests = Number(/^      - name: Tests[^\n]*\n(?:        [^\n]*\n)*?        timeout-minutes: (\d+)\n/m.exec(ci)?.[1]);
  assert.ok(job >= 1 && job <= 30, `the verify job needs timeout-minutes of at most 30 (the default is 360): ${job}`);
  assert.ok(tests >= 1 && tests < job, `the Tests step needs a timeout-minutes below the job's (${job}): ${tests}`);
});

test('the tools check reads each tool\'s identity and archives nothing, so a busy folder cannot turn the step-running tests off', () => {
  const calls = [];
  const busy = (cmd, args) => {
    calls.push([cmd, ...args]);
    if (args.join(' ') !== '--version') return { status: 1, stdout: '', stderr: 'tar: .: file changed as we read it' };
    return { status: 0, stdout: cmd === 'tar' ? 'tar (GNU tar) 1.35\nCopyright (C) 2023 Free Software Foundation, Inc.\n' : 'sha256sum (GNU coreutils) 9.4\n' };
  };
  assert.equal(toolsProblem(busy), false);
  assert.deepEqual(calls, [['tar', '--version'], ['sha256sum', '--version']]);
});

test('the tools check names what is missing: no tar, a tar that is not GNU (macOS), no sha256sum', () => {
  const gnu = (cmd) => ({ status: 0, stdout: cmd === 'tar' ? 'tar (GNU tar) 1.35\n' : 'sha256sum (GNU coreutils) 9.4\n' });
  assert.match(toolsProblem(() => ({ error: new Error('spawn tar ENOENT'), status: null })), /^tar was not found$/);
  assert.match(toolsProblem((cmd) => (cmd === 'tar' ? { status: 0, stdout: 'bsdtar 3.5.3 - libarchive 3.5.3\n' } : gnu(cmd))), /^tar is not GNU tar \(bsdtar 3\.5\.3/);
  assert.match(toolsProblem((cmd) => (cmd === 'sha256sum' ? { error: new Error('spawn sha256sum ENOENT'), status: null } : gnu(cmd))), /^sha256sum was not found$/);
});

test('on CI the step-running tests cannot be skipped: a missing tool fails here', () => {
  if (process.env.CI) assert.equal(skip, false, `the step-running tests would be skipped on CI: ${skip}`);
});

test('the GNU tar here accepts the options the package step uses (a failure is loud, never a skip)', { skip }, () => {
  const dir = mkdtempSync(join(tmpdir(), 'proofline-tar-'));
  try {
    const r = spawnSync('tar', ['--sort=name', '--owner=0', '--group=0', '--numeric-owner', '-cf', '/dev/null', '-C', dir, '--no-recursion', '.'], { encoding: 'utf8' });
    assert.equal(r.status, 0, `tar rejects the package step's options: ${r.stderr}`);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('the tag check passes for the package version and records it; any other tag fails with a message and records nothing', { skip }, () => {
  withCheckout({}, (w) => {
    const script = stepRun(release, TAG_STEP);
    const ok = run(script, w, { GITHUB_REF_NAME: 'v0.2.0' });
    assert.equal(ok.status, 0, ok.stderr);
    assert.equal(readFileSync(w.env, 'utf8'), 'VERSION=0.2.0\n');
    writeFileSync(w.env, '');
    const bad = run(script, w, { GITHUB_REF_NAME: 'v0.2.1' });
    assert.notEqual(bad.status, 0);
    assert.match(bad.stderr, /The tag v0\.2\.1 is not package\.json's version v0\.2\.0\./);
    assert.equal(readFileSync(w.env, 'utf8'), '');
  });
});

test('the package step makes proofline-<version>.tar.gz with only the application and the README, owned by 0/0, and a checksum that verifies', { skip }, () => {
  withCheckout({}, (w) => {
    const r = run(stepRun(release, PACKAGE_STEP), w, { VERSION: '0.2.0' });
    assert.equal(r.status, 0, r.stderr);
    const sum = spawnSync('sha256sum', ['-c', 'proofline-0.2.0.tar.gz.sha256'], { cwd: w.dir, encoding: 'utf8' });
    assert.match(sum.stdout, /^proofline-0\.2\.0\.tar\.gz: OK$/m);
    const names = spawnSync('tar', ['-tzf', join(w.dir, 'proofline-0.2.0.tar.gz')], { encoding: 'utf8' }).stdout.split('\n').filter((e) => e && !e.endsWith('/'));
    assert.deepEqual(names.sort(), ['./README.md', './applications/proofline/application.json']);
    const owners = spawnSync('tar', ['-tvzf', join(w.dir, 'proofline-0.2.0.tar.gz')], { encoding: 'utf8' }).stdout.split('\n').filter(Boolean).map((l) => l.split(/\s+/)[1]);
    assert.deepEqual([...new Set(owners)], ['0/0']);
  });
});

test('the package step refuses a package that is not exactly the application and the README: a stray file, no README, no manifest', { skip }, () => {
  const refuse = (options, expected) => withCheckout(options, (w) => {
    const r = run(stepRun(release, PACKAGE_STEP), w, { VERSION: '0.2.0' });
    assert.notEqual(r.status, 0, `the step accepted ${JSON.stringify(options)}`);
    if (expected) assert.match(r.stderr, expected);
  });
  refuse({ extra: ['stray.txt'] }, /Unexpected package content: README\.md applications stray\.txt/);
  refuse({ readme: false }, /Unexpected package content: applications/);
  refuse({ manifest: false }, undefined);
});

test('the publish step creates the release for the tag with both assets, and marks a hyphenated version a pre-release', { skip }, () => {
  for (const [version, prerelease] of [['0.2.0', false], ['0.3.0-beta.1', true]]) {
    withCheckout({ version }, (w) => {
      const r = run(stepRun(release, PUBLISH_STEP), w, { VERSION: version, GITHUB_REF_NAME: `v${version}` });
      assert.equal(r.status, 0, r.stderr);
      const call = readFileSync(w.log, 'utf8').trim();
      assert.ok(call.startsWith(`release create v${version} proofline-${version}.tar.gz proofline-${version}.tar.gz.sha256 --title Proofline ${version} --generate-notes`), call);
      assert.equal(call.includes('--prerelease'), prerelease, call);
    });
  }
});
