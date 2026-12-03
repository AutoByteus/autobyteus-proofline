#!/usr/bin/env bash
# DEL-06 (autobyteus-50, DR-003): the reproduction of DEL-05 (the page test's browser start-up hang), repeated on the fixed head.
# usage: fix-confirmation.sh <fresh clone with node_modules, at the commit under test> <scratch dir> <log>
set -u
CLONE=$1; SCR=$2; LOG=$3
E="env -i PATH=/usr/local/bin:/usr/bin:/bin HOME=$SCR/home"
mkdir -p "$SCR/home" "$SCR/tmp" "$SCR/standin"; : > "$LOG"; rm -f "$LOG.done"
say() { echo "$@" >> "$LOG"; }
summ() { grep -E '^# (tests|pass|fail|skipped)' | tr '\n' ' '; }
say "# commit: $(git -C "$CLONE" rev-parse --short HEAD)   host: $(uname -sm), Node $(node --version), $(nproc) CPUs   date: $(date -u +%FT%TZ)"
say
say "== A. DEL-05 part B on the fixed head: a browser that starts and never opens its DevTools port (stand-in: exec sleep 300), CHROME_BIN=<stand-in>, node --test test/page.test.js under 'timeout 150'; the old helper: exit 124 (still running), the TypeError, the stand-in left alive"
cat > "$SCR/standin/hang.sh" <<'EOS'
#!/bin/sh
echo "stand-in browser: started, will never open a DevTools port" >&2
exec sleep 300
EOS
chmod +x "$SCR/standin/hang.sh"
t0=$SECONDS
out=$(cd "$CLONE" && $E TMPDIR="$SCR/tmp" CHROME_BIN="$SCR/standin/hang.sh" timeout 150 node --test test/page.test.js 2>&1); rc=$?
say "   exit=$rc after $((SECONDS-t0)) s (124 = still running at the limit)"
say "$out" | grep -E '^not ok|error: |Chromium did not start|attempt [12] of 2' | cut -c1-330 | head -6 | sed 's/^/   /'
left=$(pgrep -f "$SCR/standin/hang.sh|sleep 300" | wc -l)
say "   stand-in browsers still running afterwards: $left"
[ "$left" -gt 0 ] && pkill -f "sleep 300"
say
say "== B. a browser that exits at once with status 3 (stand-in), same command"
cat > "$SCR/standin/crash.sh" <<'EOS'
#!/bin/sh
echo "stand-in browser: cannot open display" >&2
exit 3
EOS
chmod +x "$SCR/standin/crash.sh"
t0=$SECONDS
out=$(cd "$CLONE" && $E TMPDIR="$SCR/tmp" CHROME_BIN="$SCR/standin/crash.sh" timeout 150 node --test test/page.test.js 2>&1); rc=$?
say "   exit=$rc after $((SECONDS-t0)) s"
say "$out" | grep -E '^not ok|error: |exited with status' | cut -c1-330 | head -4 | sed 's/^/   /'
say
say "== C. the whole suite (npm test) 6 times with the real browser, env -i, os.tmpdir() = /tmp; DEL-05: the old helper left a hung run in 1 of 4 GitHub runs"
for i in $(seq 1 6); do
  r=$(cd "$CLONE" && $E timeout 300 npm test 2>&1 | grep -E '^# (tests|pass|fail|skipped)|browser helper' | tr '\n' ' ')
  say "   run $i: $r ; browser processes with the test profile name still running: $(pgrep -f "proofline-browser-" | wc -l)"
done
echo done > "$LOG.done"
