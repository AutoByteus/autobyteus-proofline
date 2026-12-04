#!/bin/bash
# API-02 (autobyteus-59, API/E2E): how long does the REAL browser take to start through the test helper, with and without load, with the base's helper (no D-Bus switch, 30 s bound)
# and the helper under test (D-Bus off, 45 s bound)? Pinned to CPUs 2,3 with BURNERS busy loops on the same CPUs (a runner has two CPUs). Every start is timed from the call to the
# end of the helper's setup calls (the page is then usable) and the browser is closed. The time is the helper's own: `launchBrowser()` returns when DevTools answers.
#   usage: api-59-start-times.sh <tree with test/helpers/browser.js and node_modules> <n> <label>
set -u
dir=$1; n=$2; label=$3
BURNERS=${BURNERS:-0}
tmp=$(mktemp -d /tmp/a59/st.XXXX)
echo "# command: probes/api-59-start-times.sh <tree> $n $label   (BURNERS=$BURNERS busy loops pinned to CPUs 2,3 with the run)"
echo "# tree: $label ($(cd "$dir" && git log --oneline -1 2>/dev/null | cut -c1-60))   helper: $(grep -c 'DBUS_SESSION_BUS_ADDRESS' "$dir/test/helpers/browser.js") D-Bus line(s), start bound $(grep -o 'startTimeoutMs = [0-9]*' "$dir/test/helpers/browser.js" | head -1)   env: $(uname -sm), node $(node --version), $(chromium --version 2>/dev/null | cut -c1-24)   date: $(date -u +%FT%TZ)"
pids=""; for k in $(seq 1 "$BURNERS"); do taskset -c 2,3 bash -c 'while :; do :; done' & pids="$pids $!"; done
cat > "$tmp/t.mjs" <<JS
import { launchBrowser } from '$dir/test/helpers/browser.js';
const times = [];
for (let i = 0; i < $n; i += 1) {
  const t0 = Date.now();
  const b = await launchBrowser();
  times.push(Date.now() - t0);
  await b.close();
}
times.sort((a, b) => a - b);
console.log(\`starts \${times.length}: min \${times[0]} ms, median \${times[Math.floor(times.length / 2)]} ms, max \${times.at(-1)} ms; all: \${times.join(' ')}\`);
JS
TMPDIR=$tmp taskset -c 2,3 timeout 900 node "$tmp/t.mjs" 2>&1 | cut -c1-300
echo "browsers left of this run: $(ps -eo args | grep -c "user-data-dir=$tmp/proofline-browse[r]-")"
kill $pids 2>/dev/null; wait $pids 2>/dev/null; rm -rf "$tmp"
