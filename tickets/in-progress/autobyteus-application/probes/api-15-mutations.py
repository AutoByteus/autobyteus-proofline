#!/usr/bin/env python3
"""API-15 (autobyteus-50, API/E2E): mutation check of the durable test test/release-workflow.test.js.
Each mutation breaks one thing the pipeline must keep (a check, a flag, an order, a permission) in a scratch clone's workflow files;
the test file must then FAIL. A mutation the test does not catch is a gap, reported as SURVIVED.
usage: api-15-mutations.py <repo> <commit> <test file> <scratch dir>"""
import os, re, shutil, subprocess, sys, datetime

repo, commit, test_file, scratch = sys.argv[1:5]
shutil.rmtree(scratch, ignore_errors=True)
os.makedirs(scratch)
clone = os.path.join(scratch, 'clone')
subprocess.run(['git', 'clone', '--quiet', '--no-local', repo, clone], check=True)
subprocess.run(['git', '-C', clone, 'checkout', '--quiet', commit], check=True)
shutil.copy(test_file, os.path.join(clone, 'test', 'release-workflow.test.js'))
print(f"# command: probes/api-15-mutations.py {repo} {commit} {test_file} <scratch>")
print(f"# commit: {commit} (+ the uncommitted test file)   environment: {os.uname().sysname} {os.uname().machine}, node {subprocess.run(['node','--version'],capture_output=True,text=True).stdout.strip()}   date: {datetime.datetime.now(datetime.timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ')}   case: API-15")

def run_test():
    r = subprocess.run(['node', '--test', 'test/release-workflow.test.js'], cwd=clone, capture_output=True, text=True, env={'PATH': os.environ['PATH'], 'HOME': scratch})
    out = r.stdout + r.stderr
    failing = re.findall(r'^not ok \d+ - (.+?)(?: #.*)?$', out, re.M)
    summary = {k: (re.search(rf'^# {k} (\d+)', out, re.M) or [None, '?'])[1] for k in ('tests', 'pass', 'fail', 'skipped')}
    return r.returncode, failing, summary

def read(f): return open(os.path.join(clone, f)).read()
def write(f, s): open(os.path.join(clone, f), 'w').write(s)
def swap_steps(s):
    a = s.index('      - name: Make the package file and its checksum')
    b = s.index('      - name: Publish the GitHub release')
    return s[:a] + s[b:] + s[a:b]

def swap_blocks(s, first, second):
    """swap two adjacent step blocks that start with the given step-name lines (the second runs to the end of the file or to the next step)"""
    a = s.index(first); b = s.index(second)
    nxt = s.find('\n      - ', b + 1)
    end = len(s) if nxt < 0 else nxt + 1
    return s[:a] + s[b:end] + s[a:b] + s[end:]

R, C = '.github/workflows/release.yml', '.github/workflows/ci.yml'
mutations = [
  ('M1 the package-entry check is removed', R, lambda s: re.sub(r'          test "\$\{entries\}".*\n', '', s)),
  ('M2 a hyphenated version is no longer a pre-release', R, lambda s: s.replace('flags="--prerelease"', 'flags=""')),
  ('M3 the release job no longer needs verify', R, lambda s: s.replace('    needs: verify\n', '')),
  ('M4 the package step runs after the publish step', R, swap_steps),
  ('M5 the tag check lets a wrong tag through', R, lambda s: s.replace('if [ "v${version}" != "${GITHUB_REF_NAME}" ]', 'if [ "v${version}" = "${GITHUB_REF_NAME}x" ]')),
  ('M6 the tag check no longer records VERSION', R, lambda s: re.sub(r'          echo "VERSION=.*\n', '', s)),
  ('M7 the archive is no longer owned by 0/0', R, lambda s: s.replace(' --owner=0 --group=0 --numeric-owner', '')),
  ('M8 no checksum file is made', R, lambda s: re.sub(r'          sha256sum "\$\{file\}" > .*\n', '', s)),
  ('M9 the checksum is not attached to the release', R, lambda s: s.replace(' "proofline-${VERSION}.tar.gz.sha256"', '')),
  ('M10 --generate-notes is dropped from the publish call', R, lambda s: s.replace(' --generate-notes', '')),
  ('M11 the manifest-in-the-archive check is removed', R, lambda s: re.sub(r"          tar -tzf \"\$\{file\}\" \| grep -q '\^\./applications/proofline/application.json\$'\n", '', s)),
  ('M12 the workflow starts on a branch push instead of a tag', R, lambda s: s.replace("tags: ['v*']", "branches: ['main']")),
  ('M13 the whole workflow may write', R, lambda s: s.replace('permissions:\n  contents: read\n\njobs:', 'permissions:\n  contents: write\n\njobs:')),
  ('M14 the release is created for a fixed tag, not the pushed one', R, lambda s: s.replace('gh release create "${GITHUB_REF_NAME}"', 'gh release create "v0.2.0"')),
  ('M15 ci.yml no longer runs the key scan', C, lambda s: re.sub(r'.*check-secrets.mjs --tree.*\n', '', s)),
  ('M16 ci.yml installs without the dev dependencies', C, lambda s: s.replace('npm ci --include=dev', 'npm ci')),
  ('M17 ci.yml checks the package before it builds it', C, lambda s: swap_blocks(s, '      - name: Build the package', '      - name: Check the package with the AutoByteus engine')),
  ('M21 ci.yml scans for keys after the build', C, lambda s: swap_blocks(s, '      - name: Key scan', '      - name: Build the package')),
  ('M22 ci.yml no longer runs the tests', C, lambda s: s.replace('        run: npm test\n', '        run: echo skipped\n')),
  ('M23 ci.yml no longer checks the package with the engine', C, lambda s: re.sub(r'          npx autobyteus-app validate.*\n', '', s)),
  ('M18 ci.yml takes the latest release, not a named one', C, lambda s: re.sub(r'AUTOBYTEUS_RELEASE: v[\d.]+(-beta\.\d+)?', 'AUTOBYTEUS_RELEASE: latest', s)),
  ('M19 ci.yml cannot be called by release.yml', C, lambda s: s.replace('  workflow_call:\n', '')),
  ('M20 the engine asset is the wrong platform', C, lambda s: s.replace("'*linux-x64*.AppImage'", "'*darwin*.dmg'")),
]
code, failing, summary = run_test()
print(f"baseline (unchanged workflows): exit {code}, tests {summary['tests']}, pass {summary['pass']}, fail {summary['fail']}, skipped {summary['skipped']}")
ok = code == 0 and summary['skipped'] == '0'
survived = []
for label, f, fn in mutations:
    original = read(f)
    mutated = fn(original)
    if mutated == original:
        print(f"  {label}: NOT APPLIED (the text to change was not found)"); ok = False; continue
    write(f, mutated)
    code, failing, summary = run_test()
    write(f, original)
    caught = code != 0
    print(f"  {label}: {'caught' if caught else 'SURVIVED'} (exit {code}; failing tests: {len(failing)}) {'; '.join(t[:70] for t in failing[:3])}")
    if not caught: survived.append(label)
code, failing, summary = run_test()
print(f"restored: exit {code}, pass {summary['pass']}, fail {summary['fail']}; tree clean: {subprocess.run(['git','status','--short','--','.github'],cwd=clone,capture_output=True,text=True).stdout.strip() == ''}")
print(f"RESULT {'Pass' if ok and not survived and code == 0 else 'Fail'}: {len(mutations) - len(survived)} of {len(mutations)} mutations caught" + (f"; survived: {survived}" if survived else ''))
sys.exit(0 if ok and not survived and code == 0 else 1)
