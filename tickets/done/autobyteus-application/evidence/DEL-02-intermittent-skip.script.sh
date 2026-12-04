#!/usr/bin/env bash
# DEL-02 (autobyteus-50, DR-001): why `npm test` sometimes skips the four pipeline tests of test/release-workflow.test.js.
# usage: intermittent-skip.sh <fresh clone with node_modules> <scratch dir for TMPDIR experiments> <log>
set -u
CLONE=$1; SCR=$2; LOG=$3
E="env -i PATH=/usr/local/bin:/usr/bin:/bin HOME=$SCR/home"
mkdir -p "$SCR/home"; : > "$LOG"; rm -f "$LOG.done"
say() { echo "$@" >> "$LOG"; }
summ() { grep -E '^# (tests|pass|fail|skipped)' | tr '\n' ' '; }
say "# commit: $(git -C "$CLONE" rev-parse --short HEAD)   host: $(uname -sm), Node $(node --version), $(tar --version | head -1), $(nproc) CPUs   date: $(date -u +%FT%TZ)"
say "# the skip probe in the test: spawnSync('tar', ['--sort=name','--owner=0','--group=0','--numeric-owner','-cf','/dev/null','-C', os.tmpdir(), '--no-recursion','.']); the tests skip unless it exits 0"
say; say "== A. the whole suite (npm test) 8 times, env -i, os.tmpdir() = /tmp (shared with every process on this machine)"
for i in $(seq 1 8); do r=$(cd "$CLONE" && $E npm test 2>&1 | summ); say "   run $i: $r"; done
say; say "== B. the pipeline test alone, TMPDIR=$SCR/quiet (a folder nothing else touches), 10 times"
mkdir -p "$SCR/quiet"; for i in $(seq 1 10); do r=$(cd "$CLONE" && $E TMPDIR="$SCR/quiet" node --test test/release-workflow.test.js 2>&1 | summ); say "   run $i: $r"; done
say; say "== C. the same, while another process creates and removes folders in that TMPDIR (what the other test files do in /tmp), 10 times"
churn() { local end=$((SECONDS+$2)); while [ $SECONDS -lt $end ]; do d=$(mktemp -d -p "$1"); rmdir "$d"; done; }
churn "$SCR/quiet" 60 & CP=$!
for i in $(seq 1 10); do r=$(cd "$CLONE" && $E TMPDIR="$SCR/quiet" node --test test/release-workflow.test.js 2>&1 | summ); say "   run $i: $r"; done
kill $CP 2>/dev/null; wait $CP 2>/dev/null
say; say "== D. the probe command alone, 200 times each"
bad=0; for i in $(seq 1 200); do tar --sort=name --owner=0 --group=0 --numeric-owner -cf /dev/null -C "$SCR/quiet" --no-recursion . 2>/dev/null || bad=$((bad+1)); done; say "   folder not touched by anyone: $bad of 200 exit non-zero"
churn "$SCR/quiet" 15 & CP=$!
bad=0; err=""; for i in $(seq 1 200); do out=$(tar --sort=name --owner=0 --group=0 --numeric-owner -cf /dev/null -C "$SCR/quiet" --no-recursion . 2>&1) || { bad=$((bad+1)); err="$out"; }; done
kill $CP 2>/dev/null; wait $CP 2>/dev/null
say "   folder changing while tar reads it: $bad of 200 exit non-zero; tar says: $err"
say; say "== CAUSE: GNU tar exits 1 with 'tar: .: file changed as we read it' when the directory it archives changes during the read. The probe archives os.tmpdir() itself, which the other test files (and every other process on the machine) create folders in, so the probe fails now and then; any non-zero exit makes the four tests that need GNU tar skip, silently, with exit 0."
echo done > "$LOG.done"
