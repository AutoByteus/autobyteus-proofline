#!/usr/bin/env python3
"""API-05 (autobyteus-59, API/E2E): mutation check of the NEW durable tests, beyond the implementation's own IMP-02 (M1..M17).
Each mutation changes one line of production code in a scratch clone of the commit under test; the named test file must then FAIL. A mutation whose text is not found the expected number of times (once, unless it says otherwise)
is reported as `pattern not found` (never as a pass), so a mutant that changed nothing cannot look "caught". A mutant that survives is judged afterwards: equivalent, not
worth a durable test, or a gap in the tests.
Aimed at what IMP-02 did not do: the trap the designer measured (`location.origin` is NOT "null" in the node's frame), the focus and the scroll of a citation, full-text papers, the sources
list, a wrong action name, a label that does not return, the refresh on non-key failures, and the node notice's text.
usage: api-59-mutations.py <repo> <commit> <scratch dir (short)> [--dry] [--only B1,B7] [limit seconds per mutant, default 240]"""
import os, re, shutil, signal, subprocess, sys, time

args = [a for a in sys.argv[1:] if not a.startswith('--')]
dry = '--dry' in sys.argv
only = next((a.split('=', 1)[1].split(',') for a in sys.argv if a.startswith('--only=')), None)
repo, commit, scratch = args[:3]
limit = int(args[3]) if len(args) > 3 else 240
shutil.rmtree(scratch, ignore_errors=True)
os.makedirs(os.path.join(scratch, 'tmp'))
clone = os.path.join(scratch, 'clone')
subprocess.run(['git', 'clone', '--quiet', '--no-local', repo, clone], check=True)
subprocess.run(['git', '-C', clone, 'checkout', '--quiet', commit], check=True)
env = {'PATH': '/usr/local/bin:/usr/bin:/bin', 'HOME': scratch, 'TMPDIR': os.path.join(scratch, 'tmp'), 'NPM_CONFIG_UPDATE_NOTIFIER': 'false'}
subprocess.run(['npm', 'ci', '--include=dev'], cwd=clone, env=env, check=True, capture_output=True)
ver = lambda c: subprocess.run(c, capture_output=True, text=True).stdout.strip()
print(f"# command: probes/api-59-mutations.py {repo} {commit} <scratch> {limit}{' --dry' if dry else ''}")
print(f"# commit: {commit}   environment: {os.uname().sysname} {os.uname().machine}, node {ver(['node', '--version'])}, {ver(['chromium', '--version'])[:24]}   date: {time.strftime('%Y-%m-%dT%H:%M:%SZ', time.gmtime())}   case: API-05")

PAGE, ERR, CMD, ROUTE = 'test/page.test.js', 'test/errors.test.js', 'test/commands.test.js', 'test/dossier-route.test.js'
# (id, what the mutant breaks, file, old text, new text, test file that must fail, expected: 'caught' or a reason it may survive)
M = [
  ('B1', 'a page that reads location.origin instead of self.origin (the trap: it is the URL origin in the node frame)', 'src/page/links.js', "export const linksOpen = self.origin !== 'null';", "export const linksOpen = location.origin !== 'null';", PAGE, 'caught'),
  ('B2', 'KEY_NOT_SET is not a key refusal (no status read after it)', 'src/page/setup-status.js', "const KEY_REFUSALS = ['KEY_NOT_SET', 'KEY_UNAVAILABLE'];", "const KEY_REFUSALS = ['KEY_UNAVAILABLE'];", PAGE, 'caught'),
  ('B3', 'the setup note is never hidden after a status read', 'src/page/setup-status.js', "$('setup-note').hidden = status?.keyState === 'SET';", "$('setup-note').hidden = false;", PAGE, 'caught'),
  ('B4', 'the setup note is never shown after a status read', 'src/page/setup-status.js', "$('setup-note').hidden = status?.keyState === 'SET';", "$('setup-note').hidden = true;", PAGE, 'caught'),
  ('B5', 'a citation click does not focus its claim card', 'src/page/chat.js', "  card.focus({ preventScroll: true });\n", "", PAGE, 'caught'),
  ('B6', 'a citation click does not scroll to its claim card', 'src/page/chat.js', "  card.scrollIntoView({ behavior: reducedMotion() ? 'auto' : 'smooth', block: 'nearest' });\n", "", PAGE, 'may survive: the card is already on screen in the test'),
  ('B7', 'a full-text paper is always a link, also inside a node', 'src/page/fulltext.js', "sourceTitle(p.url, `${p.id} · ${p.title}`)", "el('a', { href: p.url, target: '_blank', rel: 'noopener noreferrer', textContent: `${p.id} · ${p.title}` })", PAGE, 'caught'),
  ('B8', 'a full-text paper shows no URL text and no Copy link', 'src/page/fulltext.js', ", urlLine(p.url))));", ")));", PAGE, 'caught'),
  ('B9', 'an entry of the sources list shows no URL text and no Copy link', 'src/page/run-view.js', "sourceTitle(s.url, s.title), urlLine(s.url)", "sourceTitle(s.url, s.title)", PAGE, 'caught'),
  ('B10', 'the node notice is shown where links open and hidden in a node', 'src/page/main.js', "note.hidden = linksOpen;", "note.hidden = !linksOpen;", PAGE, 'caught'),
  ('B11', 'the label does not return to "Copy link" after "Copied"', 'src/page/links.js', "    setTimeout(() => { button.textContent = COPY; }, 2200);\n", "", PAGE, 'may survive: no test waits 2.2 s for the label to return'),
  ('B12', 'a key message for an inherited property name (`in` instead of `Object.hasOwn`)', 'src/backend/errors.js', "Object.hasOwn(KEY_NOT_SET_FOR, action)", "action in KEY_NOT_SET_FOR", ERR, 'may survive: the action is always an internal literal'),
  ('B13', 'readFullText names the wrong action (ask)', 'src/backend/commands.js', "action: 'readFullText'", "action: 'ask'", CMD, 'caught'),
  ('B14', 'the run route names the wrong action (ask)', 'src/backend/dossier-route.js', "action: 'run'", "action: 'ask'", ROUTE, 'caught'),
  ('B15', 'the full-text area shows the backend message for any failure, not only a key refusal', 'src/page/fulltext.js', "return unread(key && d.message ? d.message : UNREADABLE);", "return unread(d.message ?? UNREADABLE);", PAGE, 'caught'),
  ('B16', 'a full-text failure that is not about the key also reads the status', 'src/page/fulltext.js', "        if (key) refreshSetupStatus();\n", "        refreshSetupStatus();\n", PAGE, 'caught'),
  ('B17', 'a question that fails for another reason also reads the status', 'src/page/chat.js', "      if (isKeyRefusal(data?.code)) refreshSetupStatus();\n", "      refreshSetupStatus();\n", PAGE, 'may survive: only the full-text path is tested for "no read on a non-key failure"'),
  ('B18', 'a run that fails for another reason also reads the status', 'src/page/live-run.js', "      if (isKeyRefusal(e.code)) refreshSetupStatus(); // the key was removed or cannot be read: the setup note follows\n", "      refreshSetupStatus(); // the key was removed or cannot be read: the setup note follows\n", PAGE, 'may survive: only the full-text path is tested for "no read on a non-key failure"'),
  ('B19', 'the page does not read the status when it starts', 'src/page/main.js', "  loadExamples();\n  refreshSetupStatus();\n", "  loadExamples();\n", PAGE, 'caught'),
  ('B20', 'a plain title keeps the arrow that promises a link', 'src/frontend/style.css', ".src:has(> .src-title)::after { content: none; }", "", PAGE, 'caught'),
  ('B21', 'the node notice says something else (both places)', 'src/frontend/index.html', "Links can't open from inside AutoByteus: use Copy link and paste it into your browser.", "Links cannot open from inside AutoByteus: use Copy link and paste it into your browser.", PAGE, 'caught', 2),
  ('B22', 'Copy link copies the URL with a trailing space', 'src/page/links.js', "await navigator.clipboard.writeText(text)", "await navigator.clipboard.writeText(text + ' ')", PAGE, 'caught'),
  ('B23', 'a claim card in an answer cannot take the focus', 'src/page/chat.js', "{ id: `ask-claim-${turn}-${i + 1}`, tabIndex: -1 }", "{ id: `ask-claim-${turn}-${i + 1}` }", PAGE, 'caught'),
  ('B24', 'the claim cards of an answer are not marked as its cited cards: the citation points one card too far', 'src/page/chat.js', "href: `#${cards[i].id}`", "href: `#${cards[(i + 1) % cards.length].id}`", PAGE, 'may survive: the scripted answer has one claim'),
  ('B25', 'the key message of a refused question is the run message', 'src/backend/commands.js', "action: 'ask' }", "action: 'run' }", CMD, 'caught'),
]
if only: M = [m for m in M if m[0] in only]

def kill_strays():
    """kill every live process that runs in or names the scratch folder (a browser a mutant left behind) and return how many"""
    found = []
    for name in os.listdir('/proc'):
        if not name.isdigit() or int(name) in (os.getpid(), os.getppid()): continue
        try:
            cwd = os.readlink(f'/proc/{name}/cwd'); cmd = open(f'/proc/{name}/cmdline', 'rb').read().replace(b'\0', b' ').decode(errors='replace')
            if re.match(r'^\d+ \(.*\) [ZX]', open(f'/proc/{name}/stat').read()): continue
        except OSError: continue
        if cwd.startswith(scratch) or scratch in cmd: found.append(int(name))
    for pid in found:
        try: os.kill(pid, signal.SIGKILL)
        except OSError: pass
    return len(found)

def run_test(test):
    p = subprocess.Popen(['node', '--test', test], cwd=clone, env=env, stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True, start_new_session=True)
    try: out, _ = p.communicate(timeout=limit); hung = False
    except subprocess.TimeoutExpired: os.killpg(p.pid, signal.SIGKILL); out, _ = p.communicate(); hung = True
    left = kill_strays()
    failing = re.findall(r'^\s*not ok \d+ - (.+?)(?: #.*)?$', out, re.M)
    summary = {k: (re.search(rf'^# {k} (\d+)', out, re.M) or [None, '?'])[1] for k in ('tests', 'pass', 'fail', 'skipped')}
    return p.returncode, failing, summary, hung, left

def git_diff_clean():
    return subprocess.run(['git', '-C', clone, 'diff', '--quiet'], capture_output=True).returncode == 0

# the unchanged commit first: each test file must pass
for test in sorted({m[5] for m in M}):
    if dry: break
    rc, failing, summary, hung, left = run_test(test)
    print(f"baseline {test}: exit {rc}, tests {summary['tests']}, pass {summary['pass']}, fail {summary['fail']}, skipped {summary['skipped']}, left running {left}")
    if rc != 0 or summary['skipped'] != '0': print('BASELINE NOT GREEN: stop'); sys.exit(2)

results = []
for mid, what, path, old, new, test, expect, *times in M:
    full = os.path.join(clone, path)
    src = open(full).read()
    n = src.count(old)
    want = times[0] if times else 1
    if n != want:
        print(f"{mid} | {what} | {path} | pattern found {n} time(s), expected {want}: NOT RUN"); results.append((mid, 'not run')); continue
    if dry: print(f"{mid} | pattern found {n} time(s) as expected | {path}"); continue
    open(full, 'w').write(src.replace(old, new))
    rc, failing, summary, hung, left = run_test(test)
    open(full, 'w').write(src)
    restored = git_diff_clean()
    verdict = 'caught' if (rc != 0 or hung) else 'NOT CAUGHT'
    print(f"{mid} | {what} | {path} | {test} | exit={rc}{' (hung: ended at the limit)' if hung else ''} ({verdict}) | restored={'yes' if restored else 'NO'} | left running {left}")
    print(f"      tests {summary['tests']} pass {summary['pass']} fail {summary['fail']}; failing: {'; '.join(f[:110] for f in failing[:3]) or '-'}")
    if verdict == 'NOT CAUGHT': print(f"      expected beforehand: {expect}")
    results.append((mid, verdict))
if not dry:
    c = sum(1 for _, v in results if v == 'caught'); s = [m for m, v in results if v == 'NOT CAUGHT']; nr = [m for m, v in results if v == 'not run']
    print(f"== {c} of {len(M)} mutations are caught; survivors: {s or 'none'}; not run: {nr or 'none'}")
