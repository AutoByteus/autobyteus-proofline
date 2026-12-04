#!/bin/bash
# API-02 follow-up (autobyteus-59, API/E2E): how often does ONE helper test fail when the machine is slow? The test named by <pattern> of test/browser-helper.test.js is run <n> times,
# pinned to CPUs 2,3 together with BURNERS busy loops (default four) pinned to the same CPUs (a runner has two CPUs), and the failing assertion of each failing run is printed.
#   usage: api-59-flake-under-load.sh <source dir with node_modules> <n> <test name pattern> [label]
set -u
dir=$1; n=$2; pattern=$3; label=${4:-run}
tmp=$(mktemp -d /tmp/a59/fl.XXXX)
echo "# command: probes/api-59-flake-under-load.sh <dir> $n '$pattern' $label"
echo "# tree: $(cd "$dir" && git log --oneline -1 2>/dev/null || echo "$dir")   environment: $(uname -sm), node $(node --version), $(nproc) CPUs   date: $(date -u +%FT%TZ)"
BURNERS=${BURNERS:-4}
pids=""; for k in $(seq 1 "$BURNERS"); do taskset -c 2,3 bash -c 'while :; do :; done' & pids="$pids $!"; done
fail=0
for i in $(seq 1 "$n"); do
  out=$( cd "$dir" && TMPDIR=$tmp taskset -c 2,3 timeout 300 node --test --test-name-pattern="$pattern" test/browser-helper.test.js 2>&1 )
  rc=$?
  if [ $rc -ne 0 ]; then
    fail=$((fail+1))
    echo "   run $i: FAIL (exit $rc): $(echo "$out" | grep -E '^not ok|^\s+not ok' | head -2 | tr '\n' ' ' | cut -c1-140)"
    echo "$out" | grep -E -A4 "^\s+error: \|-|^\s+\+ \[|^\s+\+\s+[0-9]+,?$" | head -8 | sed 's/^/        /'
    echo "$out" | grep -E "browser-helper.test.js:[0-9]+:[0-9]+" | head -2 | sed 's/^/        /'
  fi
done
kill $pids 2>/dev/null; wait $pids 2>/dev/null
rm -rf "$tmp"
echo "RESULT $label: $fail of $n runs failed"
