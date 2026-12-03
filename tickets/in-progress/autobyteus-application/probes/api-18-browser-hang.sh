#!/bin/bash
# API-18 (autobyteus-50, API/E2E round 3, delivery DR-002): a browser that does not start must fail the page test with its reason, within a bound, and leave nothing running.
# The `ci` run of main (47191938938) hung for 15 minutes: test/helpers/browser.js gave up on a browser that never opened its DevTools port with a TypeError and never killed it,
# so the live child kept `npm test` running. Fresh clones of the old commit and the fixed commit, each with its own `npm ci --include=dev`, under `env -i`.
#   usage: api-18-browser-hang.sh <repo> <old-commit> <fixed-commit> <scratch dir (keep it short: Chromium aborts with "Socket path too long" when TMPDIR is long)> [limit seconds, default 100]
# (A) a stand-in browser that starts and never opens its port (delivery's DEL-05-fake-chrome.sh): CHROME_BIN=<stand-in> `node --test test/page.test.js`, under `timeout <limit>`
# (B) a stand-in that exits at once with status 3 and a stderr line
# (C) the real browser: the page test passes, and what is left running afterwards
# (E) the real browser with a 4 KB read-only /dev/shm in a private mount namespace (the classic cause of a Chrome that hangs on a CI runner): old and fixed page test
set -u
repo=$1; old=$2; new=$3; scratch=$4; limit=${5:-100}
rm -rf "$scratch"; mkdir -p "$scratch/home" "$scratch/npm-cache" "$scratch/standin" "$scratch/tmp-old" "$scratch/tmp-new"
echo "# command: probes/api-18-browser-hang.sh $repo $old $new <scratch> $limit"
echo "# commit: old $(git -C "$repo" rev-parse --short "$old"), fixed $(git -C "$repo" rev-parse --short "$new")   environment: $(uname -sm), node $(node --version), npm $(npm --version), $(chromium --version 2>/dev/null | cut -c1-24), $(nproc) CPUs   date: $(date -u +%FT%TZ)   case: API-18"
E() { local side=$1; shift; env -i PATH=/usr/local/bin:/usr/bin:/bin HOME="$scratch/home" TMPDIR="$scratch/tmp-$side" NPM_CONFIG_CACHE="$scratch/npm-cache" NPM_CONFIG_UPDATE_NOTIFIER=false NPM_CONFIG_FUND=false "$@"; }
for side in old new; do
  commit=$old; [ "$side" = new ] && commit=$new
  git clone --quiet --no-local "$repo" "$scratch/$side" && git -C "$scratch/$side" checkout --quiet "$commit" || exit 2
  ( cd "$scratch/$side" && E "$side" npm ci --include=dev > "$scratch/npm-ci-$side.log" 2>&1 ) || { echo "npm ci failed ($side)"; exit 2; }
done
echo "== npm ci --include=dev in both fresh clones: ok"
cat > "$scratch/standin/hang.sh" <<EOS
#!/bin/sh
echo \$\$ >> "\$STANDIN_PIDS"
echo "stand-in browser: started, will never open a DevTools port" >&2
exec sleep 300
EOS
cat > "$scratch/standin/crash.sh" <<EOS
#!/bin/sh
echo \$\$ >> "\$STANDIN_PIDS"
echo "stand-in browser: cannot open display" >&2
exit 3
EOS
chmod +x "$scratch"/standin/*.sh
alive() { # <pid> : running and not a zombie
  [ -r "/proc/$1/stat" ] && ! grep -qE '^[0-9]+ \(.*\) [ZX]' "/proc/$1/stat"
}
# runs the page test of <side> with the stand-in <name> in the background; waits for its `not ok 1`, gives it 5 s, and records whether the run is STILL RUNNING then and which stand-in
# browsers are still alive; then waits for the end. Sets: t (seconds in all), rc (the exit status, 124 = ended by the limit), firstnot, err (the error text), still (yes/no), left (alive stand-in pids)
standin_run() {
  local side=$1 name=$2 start end log rcf pids
  pids="$scratch/standin/$name-$side.pids"; log="$scratch/$name-$side.log"; rcf="$scratch/$name-$side.rc"; rm -f "$pids" "$rcf"
  start=$(date +%s)
  ( cd "$scratch/$side" && E "$side" STANDIN_PIDS="$pids" CHROME_BIN="$scratch/standin/$name.sh" setsid timeout "$limit" node --test test/page.test.js > "$log" 2>&1; echo $? > "$rcf" ) &
  local bg=$!
  while [ ! -e "$rcf" ] && ! grep -q '^not ok 1' "$log" 2>/dev/null; do sleep 1; done
  [ -e "$rcf" ] || sleep 5
  still=no; [ -e "$rcf" ] || still=yes
  left=""; for pid in $(cat "$pids" 2>/dev/null); do alive "$pid" && left="$left $pid"; done
  wait "$bg"; end=$(date +%s); t=$((end - start)); rc=$(cat "$rcf")
  firstnot=$(grep -m1 '^not ok' "$log" | cut -c1-80)
  err=$(grep -m1 -A3 '^  error:' "$log" | tr '\n' ' ' | sed 's/  */ /g; s/^ error: [|]- *//; s/^ error: //' | cut -c1-420)
  for pid in $left; do kill -9 "$pid" 2>/dev/null; done  # cleanup of what the old helper left alive (stopped by pid)
}
bad=0
echo
echo "== A. a browser that starts and never opens its DevTools port: CHROME_BIN=<stand-in> node --test test/page.test.js under 'timeout $limit' (old and fixed run side by side)"
for side in old new; do ( standin_run "$side" hang; printf "%s\x1f%s\x1f%s\x1f%s\x1f%s\x1f%s\n" "$t" "$rc" "$firstnot" "$err" "$left" "$still" > "$scratch/A-$side.res" ) & done; wait
for side in old new; do
  IFS=$'\x1f' read -r t rc firstnot err left still < "$scratch/A-$side.res"
  echo "   $side: exit $rc after ${t}s (124 = still running at the limit); $firstnot; 5 s after that line the run was still running: $still; stand-in browsers still alive then:${left:- none}"
  echo "          error: $err"
done
IFS=$'\x1f' read -r t rc firstnot err left still < "$scratch/A-old.res"
{ [ "$rc" = 124 ] && [ "$still" = yes ] && echo "$err" | grep -q "TypeError\|Cannot read properties of undefined" && [ -n "$left" ]; } && echo "   -> old: the TypeError, the run still going 5 s after the failure and until the limit, the stand-in browser left alive: the hang reproduced from a fresh start" || { echo "   FAIL: the old helper did not hang the way delivery saw"; bad=1; }
IFS=$'\x1f' read -r t rc firstnot err left still < "$scratch/A-new.res"
{ [ "$rc" = 1 ] && [ "$still" = no ] && [ "$t" -lt "$limit" ] && echo "$err" | grep -q "Chromium did not start" && grep -q "no DevTools answer on port [0-9]* in 30 s" "$scratch/hang-new.log" && grep -q "stand-in browser: started, will never open a DevTools port" "$scratch/hang-new.log" && [ -z "$left" ]; } && echo "   -> fixed: a failed test (exit 1) after ${t}s with the reason (the port, the 30 s, the browser's own stderr) and no stand-in browser left" || { echo "   FAIL: the fixed helper did not fail cleanly"; bad=1; }
echo
echo "== B. a browser that exits at once with status 3 and a stderr line"
for side in old new; do ( standin_run "$side" crash; printf "%s\x1f%s\x1f%s\x1f%s\x1f%s\x1f%s\n" "$t" "$rc" "$firstnot" "$err" "$left" "$still" > "$scratch/B-$side.res" ) & done; wait
for side in old new; do
  IFS=$'\x1f' read -r t rc firstnot err left still < "$scratch/B-$side.res"
  echo "   $side: exit $rc after ${t}s; $firstnot; 5 s after that line the run was still running: $still"
  echo "          error: $err"
done
grep -q "exited with status 3" "$scratch/crash-new.log" && grep -q "stand-in browser: cannot open display" "$scratch/crash-new.log" && echo "   -> fixed: the Error names the exit status and the browser's own message" || { echo "   FAIL: the fixed Error does not name the status and the message"; bad=1; }
grep -q "exited with status 3" "$scratch/crash-old.log" && { echo "   FAIL: the old helper already named the status"; bad=1; } || echo "   -> old: neither the status nor the message is reported (a TypeError)"
IFS=$'\x1f' read -r t rc firstnot err left still < "$scratch/B-old.res"
[ "$still" = yes ] && echo "   -> old: even a browser that has already exited hung the run (exit $rc): the page test had not yet registered the cleanup of its own server, which stayed listening" || echo "   -> old: the run ended after the failure"
echo
echo "== C. the real browser: the page test, then what is still running (processes whose command line holds the run's own TMPDIR)"
for side in old new; do
  out=$(cd "$scratch/$side" && E "$side" node --test test/page.test.js 2>&1); counts=$(printf '%s' "$out" | grep -E '^# (tests|pass|fail|skipped)' | tr '\n' ' ' | sed 's/# //g')
  sleep 1; n=$(ps -eo args | grep -c "$scratch/tmp-$side/proofline-browser-" ); n=$((n > 0 ? n - 1 : 0))
  echo "   $side: $counts; browser processes still running afterwards: $n"
  eval "C_$side=$n"; for pid in $(ps -eo pid,args | grep "$scratch/tmp-$side/proofline-browser-" | grep -v grep | awk '{print $1}'); do kill -9 "$pid" 2>/dev/null; done
done
[ "$C_new" = 0 ] && echo "   -> fixed: the page test leaves no browser process" || { echo "   FAIL: the fixed helper left $C_new processes"; bad=1; }
echo
echo "== E. the real browser with a 4 KB read-only /dev/shm (private mount namespace): the page test of each"
for side in old new; do
  out=$(cd "$scratch/$side" && unshare -m bash -c "mount -t tmpfs -o size=4k,ro tmpfs /dev/shm && df -h /dev/shm | tail -1 | tr -s ' ' | cut -d' ' -f1-3 >&2; exec env -i PATH=/usr/local/bin:/usr/bin:/bin HOME=$scratch/home TMPDIR=$scratch/tmp-$side node --test test/page.test.js" 2>&1)
  echo "   $side: $(printf '%s' "$out" | grep -E '^# (tests|pass|fail|skipped)' | tr '\n' ' ' | sed 's/# //g')  (/dev/shm: $(printf '%s' "$out" | grep -m1 '^tmpfs'))"
done
echo "   -> a small /dev/shm does not stop the headless browser here: the cause on the runner is not shown by this; the fix captures the browser's stderr so the next failure says why"
for side in old new; do for pid in $(ps -eo pid,args | grep "$scratch/tmp-$side/proofline-browser-" | grep -v grep | awk '{print $1}'); do kill -9 "$pid" 2>/dev/null; done; done
echo
[ "$bad" = 0 ] && echo "RESULT Pass" || echo "RESULT Fail"
exit $bad
