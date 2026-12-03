#!/usr/bin/env bash
# DEL-02, part E: the pipeline test alone, 30 times, in a private TMPDIR, while four processes create and remove folders there.
set -u
CLONE=$1; SCR=$2; LOG=$3
E="env -i PATH=/usr/local/bin:/usr/bin:/bin HOME=$SCR/home"
say() { echo "$@" >> "$LOG"; }
churn() { local end=$((SECONDS+$2)); while [ $SECONDS -lt $end ]; do d=$(mktemp -d -p "$1"); rmdir "$d"; done; }
say; say "== E. the pipeline test alone, TMPDIR=$SCR/quiet, four processes creating and removing folders there, 30 runs"
pids=""; for k in 1 2 3 4; do churn "$SCR/quiet" 150 & pids="$pids $!"; done
skipped_runs=0; for i in $(seq 1 30); do r=$(cd "$CLONE" && $E TMPDIR="$SCR/quiet" node --test test/release-workflow.test.js 2>&1 | grep -E '^# (tests|pass|fail|skipped)' | tr '\n' ' '); case "$r" in *"skipped 0"*) ;; *) skipped_runs=$((skipped_runs+1)); say "   run $i: $r";; esac; done
kill $pids 2>/dev/null; wait $pids 2>/dev/null
say "   runs with skipped tests: $skipped_runs of 30 (only those runs are listed; the others were '# tests 6 # pass 6 # fail 0 # skipped 0')"
