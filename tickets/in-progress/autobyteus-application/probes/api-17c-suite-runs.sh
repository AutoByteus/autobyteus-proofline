#!/bin/bash
# API-17 part C (autobyteus-50, API/E2E round 2): the whole `npm test` several times on a fresh install of the fixed commit, with the default shared /tmp and then while
# four processes (nice 19) create and remove folders in the run's TMPDIR: each summary must say skipped 0 (the old probe skipped 4 in about one run in ten).
#   usage: api-17c-suite-runs.sh <repo> <commit> <fixed test file> <scratch dir> [runs per kind, default 8]
set -u
repo=$1; commit=$2; fixed=$3; scratch=$4; runs=${5:-8}
rm -rf "$scratch"; mkdir -p "$scratch/home" "$scratch/npm-cache" "$scratch/churn"
echo "# command: probes/api-17c-suite-runs.sh $repo $commit $fixed <scratch> $runs"
echo "# commit: $(git -C "$repo" rev-parse --short "$commit") + the fixed test file   environment: $(uname -sm), node $(node --version), npm $(npm --version), $(tar --version | head -1), Chromium $(chromium --version 2>/dev/null | cut -c1-20)   date: $(date -u +%FT%TZ)   case: API-17 (part C)"
git clone --quiet --no-local "$repo" "$scratch/clone" && git -C "$scratch/clone" checkout --quiet "$commit" && cp "$fixed" "$scratch/clone/test/release-workflow.test.js" || exit 2
E="env -i PATH=/usr/local/bin:/usr/bin:/bin HOME=$scratch/home NPM_CONFIG_CACHE=$scratch/npm-cache NPM_CONFIG_UPDATE_NOTIFIER=false NPM_CONFIG_FUND=false"
( cd "$scratch/clone" && $E npm ci --include=dev > "$scratch/npm-ci.log" 2>&1 ) && echo "== npm ci --include=dev in the fresh clone: ok" || { echo "npm ci failed"; exit 2; }
counts() { grep -E '^# (tests|pass|fail|skipped)' | tr '\n' ' ' | sed 's/# //g'; }
bad=0
echo "== kind 1: quiet (the shell's TMPDIR, the shared /tmp as in delivery's runs), $runs runs"
for i in $(seq 1 "$runs"); do c=$(cd "$scratch/clone" && $E npm test 2>&1 | counts); echo "   run $i: $c"; echo "$c" | grep -q "skipped 0" && echo "$c" | grep -q "fail 0" || bad=1; done
echo "== kind 2: while four processes (nice 19) create and remove folders in the run's TMPDIR ($scratch/churn), $runs runs"
flag="$scratch/churn.on"; touch "$flag"
churn() { while [ -e "$flag" ]; do d=$(mktemp -d -p "$scratch/churn"); rmdir "$d"; done; }
pids=""; for k in 1 2 3 4; do nice -n 19 bash -c "$(declare -f churn); flag=$flag; scratch=$scratch; churn" & pids="$pids $!"; done
for i in $(seq 1 "$runs"); do c=$(cd "$scratch/clone" && $E TMPDIR="$scratch/churn" npm test 2>&1 | counts); echo "   run $i: $c"; echo "$c" | grep -q "skipped 0" && echo "$c" | grep -q "fail 0" || bad=1; done
rm -f "$flag"; kill $pids 2>/dev/null; wait $pids 2>/dev/null
[ "$bad" = 0 ] && echo "RESULT Pass: every run ended with skipped 0 and fail 0" || echo "RESULT Fail"
exit $bad
