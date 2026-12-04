#!/bin/bash
# API-01 / API-02 (autobyteus-59, API/E2E): the whole `npm test` several times on a FRESH clone of the commit under test, installed as a runner installs it.
#   kind quiet : the run's own short TMPDIR, nothing else running (API-01)
#   kind load  : the run pinned to two CPUs (a runner has two) together with four busy loops pinned to the same two CPUs, and four processes creating and removing folders
#                in the run's TMPDIR: a slow runner's proxy (API-02)
# Every run must end with pass = tests, fail 0, skipped 0, and no browser of this run left. Every `# browser helper:` line is listed: the helper's own test prints exactly one (its
# stand-in's first start fails on purpose); any other one is a real start the retry recovered, and shows how slow the start was.
# Keep the scratch path short: Chromium aborts with "Socket path too long" when TMPDIR is long.
#   usage: api-59-suite-runs.sh <repo> <commit> <scratch dir (short)> <quiet runs> <loaded runs>
set -u
repo=$1; commit=$2; scratch=$3; quiet=${4:-5}; loaded=${5:-2}
rm -rf "$scratch"; mkdir -p "$scratch/home" "$scratch/npm-cache" "$scratch/tmp" "$scratch/c" "$scratch/logs"
echo "# command: probes/api-59-suite-runs.sh $repo $commit <scratch> $quiet $loaded"
echo "# commit: $(git -C "$repo" rev-parse --short "$commit")   environment: $(uname -sm), node $(node --version), npm $(npm --version), $(chromium --version 2>/dev/null | cut -c1-24), $(nproc) CPUs   date: $(date -u +%FT%TZ)   cases: API-01, API-02"
git clone --quiet --no-local "$repo" "$scratch/clone" && git -C "$scratch/clone" checkout --quiet "$commit" || exit 2
echo "clone head: $(git -C "$scratch/clone" log --oneline -1); build output present: $(git -C "$scratch/clone" status --short --ignored | wc -l) entries"
E="env -i PATH=/usr/local/bin:/usr/bin:/bin HOME=$scratch/home NPM_CONFIG_CACHE=$scratch/npm-cache NPM_CONFIG_UPDATE_NOTIFIER=false NPM_CONFIG_FUND=false"
( cd "$scratch/clone" && $E TMPDIR="$scratch/tmp" npm ci --include=dev > "$scratch/npm-ci.log" 2>&1 ) && echo "== npm ci --include=dev in the fresh clone: ok" || { echo "npm ci failed"; tail -5 "$scratch/npm-ci.log"; exit 2; }
counts() { grep -E '^# (tests|pass|fail|skipped|duration_ms)' | tr '\n' ' ' | sed 's/# //g'; }
left() { ps -eo args | grep -c "user-data-dir=$1/proofline-browse[r]-"; }  # only this run's browsers: other people's runs on the machine have their own TMPDIR
bad=0
check() { # <counts line> <the run's TMPDIR> : pass equals tests, fail 0, skipped 0, no browser of this run left
  local t p; t=$(echo "$1" | sed -n 's/.*tests \([0-9]*\).*/\1/p'); p=$(echo "$1" | sed -n 's/.*pass \([0-9]*\).*/\1/p')
  [ -n "$t" ] && [ "$t" = "$p" ] && echo "$1" | grep -q "fail 0" && echo "$1" | grep -q "skipped 0" && [ "$(left "$2")" = 0 ] || bad=1
}
one() { # <kind> <i> <TMPDIR> <prefix to run it with>
  local log="$scratch/logs/$1-$2.log" s; s=$(date +%s)
  ( cd "$scratch/clone" && $4 $E TMPDIR="$3" timeout 1200 npm test > "$log" 2>&1 )
  local rc=$?; local c; c=$(counts < "$log")
  echo "   run $2: exit $rc; $c; wall $(( $(date +%s) - s )) s; browser processes left: $(left "$3")"
  grep -E '^# browser helper:' "$log" | sed 's/^/        /' | cut -c1-260
  echo "        # browser helper lines in this run: $(grep -cE '^# browser helper:' "$log")"
  [ "$rc" = 0 ] || bad=1
  check "$c" "$3"
}
echo "== kind quiet: the run's own TMPDIR ($scratch/tmp), $quiet runs in a row"
for i in $(seq 1 "$quiet"); do one quiet "$i" "$scratch/tmp" ""; done
if [ "$loaded" -gt 0 ]; then
  echo "== kind load: pinned to CPUs 2,3 with four busy loops pinned to the same CPUs and four folder-churn processes in TMPDIR ($scratch/c), $loaded runs"
  flag="$scratch/churn.on"; touch "$flag"
  churn() { while [ -e "$flag" ]; do d=$(mktemp -d -p "$scratch/c"); rmdir "$d"; done; }
  pids=""
  for k in 1 2 3 4; do taskset -c 2,3 bash -c 'while :; do :; done' & pids="$pids $!"; done
  for k in 1 2 3 4; do nice -n 19 bash -c "$(declare -f churn); flag=$flag; scratch=$scratch; churn" & pids="$pids $!"; done
  for i in $(seq 1 "$loaded"); do one load "$i" "$scratch/c" "taskset -c 2,3"; done
  rm -f "$flag"; kill $pids 2>/dev/null; wait $pids 2>/dev/null
fi
echo "== all helper lines over every run (count by reason tail):"
grep -hE '^# browser helper:' "$scratch"/logs/*.log | sed -E 's/.*(stand-in browser: the first start fails).*/\1/' | sort | uniq -c | cut -c1-200
[ "$bad" = 0 ] && echo "RESULT Pass: every run ended with exit 0, pass = tests, fail 0, skipped 0, and no browser process left" || echo "RESULT Fail"
exit $bad
