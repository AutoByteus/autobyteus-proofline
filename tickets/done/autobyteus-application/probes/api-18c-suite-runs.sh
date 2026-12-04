#!/bin/bash
# API-18 part F (autobyteus-50, API/E2E round 3, delivery DR-002): the whole `npm test` several times on a fresh install of the fixed commit, with a quiet TMPDIR and then while four processes
# (nice 19) create and remove folders in the run's TMPDIR, and with the page tests starting a real Chromium each time: every summary must say pass = tests, fail 0, skipped 0, and no
# browser process may be left afterwards. Keep the scratch path short: Chromium aborts with "Socket path too long" when TMPDIR is long.
#   usage: api-18c-suite-runs.sh <repo> <commit> <scratch dir (short)> [runs per kind, default 8]
set -u
repo=$1; commit=$2; scratch=$3; runs=${4:-8}
rm -rf "$scratch"; mkdir -p "$scratch/home" "$scratch/npm-cache" "$scratch/tmp" "$scratch/c"
echo "# command: probes/api-18c-suite-runs.sh $repo $commit <scratch> $runs"
echo "# commit: $(git -C "$repo" rev-parse --short "$commit")   environment: $(uname -sm), node $(node --version), npm $(npm --version), Chromium $(chromium --version 2>/dev/null | cut -c1-24), $(nproc) CPUs   date: $(date -u +%FT%TZ)   case: API-18 (part F)"
git clone --quiet --no-local "$repo" "$scratch/clone" && git -C "$scratch/clone" checkout --quiet "$commit" || exit 2
E="env -i PATH=/usr/local/bin:/usr/bin:/bin HOME=$scratch/home NPM_CONFIG_CACHE=$scratch/npm-cache NPM_CONFIG_UPDATE_NOTIFIER=false NPM_CONFIG_FUND=false"
( cd "$scratch/clone" && $E TMPDIR="$scratch/tmp" npm ci --include=dev > "$scratch/npm-ci.log" 2>&1 ) && echo "== npm ci --include=dev in the fresh clone: ok" || { echo "npm ci failed"; exit 2; }
counts() { grep -E '^# (tests|pass|fail|skipped)' | tr '\n' ' ' | sed 's/# //g'; }
left() { ps -eo args | grep -c "user-data-dir=$1/proofline-browse[r]-"; }  # only this run's browsers: other people's runs on the machine have their own TMPDIR
bad=0
check() { # <counts line> <the run's TMPDIR> : pass equals tests, fail 0, skipped 0, no browser of this run left
  local t p; t=$(echo "$1" | sed -n 's/.*tests \([0-9]*\).*/\1/p'); p=$(echo "$1" | sed -n 's/.*pass \([0-9]*\).*/\1/p')
  [ -n "$t" ] && [ "$t" = "$p" ] && echo "$1" | grep -q "fail 0" && echo "$1" | grep -q "skipped 0" && [ "$(left "$2")" = 0 ] || bad=1
}
echo "== kind 1: quiet TMPDIR ($scratch/tmp), $runs runs"
for i in $(seq 1 "$runs"); do c=$(cd "$scratch/clone" && $E TMPDIR="$scratch/tmp" npm test 2>&1 | counts); echo "   run $i: $c; browser processes left: $(left "$scratch/tmp")"; check "$c" "$scratch/tmp"; done
echo "== kind 2: while four processes (nice 19) create and remove folders in the run's TMPDIR ($scratch/c), $runs runs"
flag="$scratch/churn.on"; touch "$flag"
churn() { while [ -e "$flag" ]; do d=$(mktemp -d -p "$scratch/c"); rmdir "$d"; done; }
pids=""; for k in 1 2 3 4; do nice -n 19 bash -c "$(declare -f churn); flag=$flag; scratch=$scratch; churn" & pids="$pids $!"; done
for i in $(seq 1 "$runs"); do c=$(cd "$scratch/clone" && $E TMPDIR="$scratch/c" npm test 2>&1 | counts); echo "   run $i: $c; browser processes left: $(left "$scratch/c")"; check "$c" "$scratch/c"; done
rm -f "$flag"; kill $pids 2>/dev/null; wait $pids 2>/dev/null
[ "$bad" = 0 ] && echo "RESULT Pass: every run ended with pass = tests, fail 0, skipped 0, and no browser process left" || echo "RESULT Fail"
exit $bad
