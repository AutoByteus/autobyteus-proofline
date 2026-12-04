#!/usr/bin/env python3
"""API-05 helper pass (autobyteus-59, API/E2E; copied from autobyteus-50 api-19-helper-mutations.py with H16 and H17 added for the two lines this ticket changed): mutation check of the durable test test/browser-helper.test.js.
Each mutation removes one thing the browser helper (test/helpers/browser.js) must keep: killing a failed start, capturing stderr, the retry, the early exit,
the exit hook, the report of a recovered retry, the profile removal, the process-group kill, the bounds, the SIGKILL fallback. The test file must then FAIL (or hang until the limit: a hang is a failure).
A first H11 (SIGTERM then at once SIGKILL, never waiting for the grace) survived and was dropped as an equivalent mutant: it changes only the grace, and every observable result (dead browser, profile removed) is the same; the H11 below changes the contract.
Whatever a mutant leaves running (a stand-in browser, a real browser) is found by its folder, killed and counted.
usage: api-19-helper-mutations.py <repo> <commit> <scratch dir (short)> [limit seconds per mutant, default 120]"""
import os, re, shutil, signal, subprocess, sys, time

repo, commit, scratch = sys.argv[1:4]
limit = int(sys.argv[4]) if len(sys.argv) > 4 else 120
shutil.rmtree(scratch, ignore_errors=True)
os.makedirs(os.path.join(scratch, 'tmp'))
clone = os.path.join(scratch, 'clone')
subprocess.run(['git', 'clone', '--quiet', '--no-local', repo, clone], check=True)
subprocess.run(['git', '-C', clone, 'checkout', '--quiet', commit], check=True)
print(f"# command: probes/api-59-helper-mutations.py {repo} {commit} <scratch> {limit}")
print(f"# commit: {commit}   environment: {os.uname().sysname} {os.uname().machine}, node {subprocess.run(['node','--version'],capture_output=True,text=True).stdout.strip()}, {subprocess.run(['chromium','--version'],capture_output=True,text=True).stdout.strip()[:24]}   date: {time.strftime('%Y-%m-%dT%H:%M:%SZ', time.gmtime())}   case: API-19")

H = 'test/helpers/browser.js'
env = {'PATH': '/usr/local/bin:/usr/bin:/bin', 'HOME': scratch, 'TMPDIR': os.path.join(scratch, 'tmp')}

def kill_strays():
    """kill, and return, every live process that runs in or names the scratch folder: the stand-in and real browsers a mutant left behind
    (the helper starts them with detached: true, which makes them their own session, so they are found by folder, not by session)"""
    found = []
    for name in os.listdir('/proc'):
        if not name.isdigit() or int(name) in (os.getpid(), os.getppid()): continue
        try:
            cwd = os.readlink(f'/proc/{name}/cwd')
            cmd = open(f'/proc/{name}/cmdline', 'rb').read().replace(b'\0', b' ').decode(errors='replace')
            if re.match(r'^\d+ \(.*\) [ZX]', open(f'/proc/{name}/stat').read()): continue
        except OSError: continue
        if cwd.startswith(scratch) or scratch in cmd: found.append(int(name))
    for pid in found:
        try: os.kill(pid, signal.SIGKILL)
        except OSError: pass
    return found

def run_test():
    p = subprocess.Popen(['node', '--test', 'test/browser-helper.test.js'], cwd=clone, env=env, stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True, start_new_session=True)
    try:
        out, _ = p.communicate(timeout=limit)
        hung = False
    except subprocess.TimeoutExpired:
        os.killpg(p.pid, signal.SIGKILL)
        out, _ = p.communicate()
        hung = True
    left = len(kill_strays())
    failing = re.findall(r'^not ok \d+ - (.+?)(?: #.*)?$', out, re.M)
    summary = {k: (re.search(rf'^# {k} (\d+)', out, re.M) or [None, '?'])[1] for k in ('tests', 'pass', 'fail', 'skipped')}
    return p.returncode, failing, summary, hung, int(left or 0)

def read(): return open(os.path.join(clone, H)).read()
def write(s): open(os.path.join(clone, H), 'w').write(s)
original = read()

mutations = [
  ('H1 a failed start leaves its browser running', lambda s: s.replace("reasons.push(`attempt ${attempt} of ${attempts}: ${e.message}`); await stopBrowser(b); }", "reasons.push(`attempt ${attempt} of ${attempts}: ${e.message}`); }")),
  ('H2 the browser\'s stderr is not kept', lambda s: s.replace("b.stderr += d; if (b.stderr.length > 4000)", "if (b.stderr.length > 4000)")),
  ('H3 no retry', lambda s: s.replace("attempt <= attempts && !ws", "attempt <= 1 && !ws")),
  ('H4 a browser that exited is not noticed (the launch waits out its limit)', lambda s: re.sub(r"    if \(b\.exited\) throw new Error\(explain\(b, `the browser stopped before[^\n]*\n", "", s)),
  ('H5 no exit hook: a browser left open outlives its process', lambda s: s.replace("process.on('exit', () => {", "process.on('never-emitted', () => {")),
  ('H6 the profile is kept after a failed start or close()', lambda s: s.replace("  running.delete(b);\n  rmSync(b.profile, { recursive: true, force: true });\n", "  running.delete(b);\n")),
  ('H7 only the main process is killed, not its group', lambda s: s.replace("process.kill(-b.chrome.pid, signal)", "b.chrome.kill(signal)")),
  ('H8 the setup calls are not bounded by answerTimeoutMs', lambda s: s.replace("await call(method, params, answerTimeoutMs)", "await call(method, params)")),
  ('H9 the launch limit is ignored', lambda s: s.replace("ws = await connect(b, startTimeoutMs)", "ws = await connect(b, 60000)")),
  ('H10 no SIGKILL after SIGTERM', lambda s: s.replace("if (!(await within(b.gone, 3000, false))) { killGroup(b, 'SIGKILL'); await within(b.gone, 3000, false); }", "await within(b.gone, 3000, false);").replace("  killGroup(b, 'SIGKILL'); // whatever the main process left behind\n", "")),
  ('H11 close() returns without waiting for the browser to be gone', lambda s: s.replace("const close = async () => { try { ws.close(); } catch { /* closed */ } await stopBrowser(b); };", "const close = async () => { try { ws.close(); } catch { /* closed */ } stopBrowser(b); };")),
  ('H12 a browser that cannot be started is not reported as that', lambda s: s.replace("b.exited = `could not be started (${e.message})`;", "")),
  ('H13 only the last failed start is stopped: an earlier failed browser keeps running', lambda s: s.replace("catch (e) { reasons.push(`attempt ${attempt} of ${attempts}: ${e.message}`); await stopBrowser(b); }", "catch (e) { reasons.push(`attempt ${attempt} of ${attempts}: ${e.message}`); if (attempt === attempts) await stopBrowser(b); }")),
  ('H14 a retry that recovers is not reported in the run\'s output', lambda s: s.replace("  if (reasons.length) process.stderr.write(", "  if (false) process.stderr.write(")),
  ('H15 the reasons of a recovered retry are not on the returned object', lambda s: s.replace("retriedAfter: reasons,", "retriedAfter: [],")),
  ('H16 the browser does not get the rest of the environment (only the D-Bus switch)', lambda s: s.replace("env: { ...process.env, DBUS_SESSION_BUS_ADDRESS: 'disabled:' }", "env: { DBUS_SESSION_BUS_ADDRESS: 'disabled:' }")),
  ('H17 the browser starts with D-Bus again (the switch is removed)', lambda s: s.replace(", env: { ...process.env, DBUS_SESSION_BUS_ADDRESS: 'disabled:' }", "")),
]

# the unchanged file first: it must pass, with nothing left running
rc, failing, summary, hung, left = run_test()
print(f"baseline (the fixed helper): exit {rc}, tests {summary['tests']}, pass {summary['pass']}, fail {summary['fail']}, skipped {summary['skipped']}, left running {left}")
ok = rc == 0 and summary['fail'] == '0' and summary['skipped'] == '0' and not hung and left == 0
survived = []
for name, fn in mutations:
    mutated = fn(original)
    if mutated == original:
        print(f"  {name}: NOT APPLIED (the text to mutate was not found)"); ok = False; continue
    write(mutated)
    rc, failing, summary, hung, left = run_test()
    caught = hung or rc != 0
    detail = 'hung until the limit' if hung else f"exit {rc}; failing tests: {len(failing)}"
    print(f"  {name}: {'caught' if caught else 'SURVIVED'} ({detail}){('; ' + failing[0][:90]) if failing else ''}; left running afterwards (killed): {left}")
    if not caught: survived.append(name); ok = False
    write(original)
rc, failing, summary, hung, left = run_test()
print(f"restored: exit {rc}, pass {summary['pass']}, fail {summary['fail']}, left running {left}; tree clean: {subprocess.run(['git','-C',clone,'status','--short'],capture_output=True,text=True).stdout.strip() == ''}")
ok = ok and rc == 0
print(f"RESULT {'Pass' if ok else 'Fail'}: {len(mutations) - len(survived)} of {len(mutations)} mutations caught" + (f"; survived: {survived}" if survived else ''))
sys.exit(0 if ok else 1)
