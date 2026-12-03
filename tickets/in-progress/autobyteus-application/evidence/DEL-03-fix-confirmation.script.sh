#!/usr/bin/env bash
# DEL-03 (autobyteus-50, DR-002): the reproduction of DEL-02 (the pipeline test's intermittent skip), repeated on the fixed head.
# usage: fix-confirmation.sh <fresh clone with node_modules, at the commit under test> <scratch dir for TMPDIR experiments> <log>
set -u
CLONE=$1; SCR=$2; LOG=$3
E="env -i PATH=/usr/local/bin:/usr/bin:/bin HOME=$SCR/home"
mkdir -p "$SCR/home" "$SCR/quiet"; : > "$LOG"; rm -f "$LOG.done"
say() { echo "$@" >> "$LOG"; }
summ() { grep -E '^# (tests|pass|fail|skipped)' | tr '\n' ' '; }
churn() { local end=$((SECONDS+$2)); while [ $SECONDS -lt $end ]; do d=$(mktemp -d -p "$1"); rmdir "$d"; done; }
say "# commit: $(git -C "$CLONE" rev-parse --short HEAD)   host: $(uname -sm), Node $(node --version), $(tar --version | head -1), $(nproc) CPUs   date: $(date -u +%FT%TZ)"
say "# the fixed test decides its skip from 'tar --version' (GNU tar) and 'sha256sum --version' and archives nothing (toolsProblem in test/release-workflow.test.js)"
say; say "== A. the whole suite (npm test) 8 times, env -i, os.tmpdir() = /tmp (shared with every process on this machine); DEL-02 part A on the old file: 3 of 8 runs skipped 4"
ok=0; for i in $(seq 1 8); do r=$(cd "$CLONE" && $E npm test 2>&1 | summ); say "   run $i: $r"; case "$r" in *"skipped 0"*"") ;; esac; done
say; say "== B. the pipeline test alone, TMPDIR=$SCR/quiet, four processes creating and removing folders there, 30 runs; DEL-02 part E on the old file: 3 of 30 runs skipped 4"
pids=""; for k in 1 2 3 4; do churn "$SCR/quiet" 150 & pids="$pids $!"; done
bad=0; for i in $(seq 1 30); do r=$(cd "$CLONE" && $E TMPDIR="$SCR/quiet" node --test test/release-workflow.test.js 2>&1 | summ); case "$r" in *"fail 0"*"skipped 0"*) ;; *) bad=$((bad+1)); say "   run $i: $r";; esac; done
kill $pids 2>/dev/null; wait $pids 2>/dev/null
say "   runs that did not end with fail 0 and skipped 0: $bad of 30 (only those runs are listed; the others were '# tests 10 # pass 10 # fail 0 # skipped 0')"
echo done > "$LOG.done"
