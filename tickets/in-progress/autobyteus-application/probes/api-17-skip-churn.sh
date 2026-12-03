#!/bin/bash
# API-17 (autobyteus-50, API/E2E round 2, delivery DR-001): why test/release-workflow.test.js skipped its four step-running tests now and then, and that the fix does not.
# The old file's probe archived os.tmpdir() (tar ... -cf /dev/null -C <tmpdir> --no-recursion .); GNU tar exits 1 with "file changed as we read it" when that shared
# folder changes while it reads, and any non-zero exit skipped the tests while npm test still exited 0.
#   usage: api-17-skip-churn.sh <repo> <old-commit> <fixed test file> <scratch dir> [runs-per-side, default 40]
# (A) deterministic: a tar stand-in that fails exactly the way the old probe is asked (an archive of the shared TMPDIR itself), the old file and the fixed file
# (B) real churn: four processes create and remove folders in the test's TMPDIR while each file runs <runs> times
# (D) CI=true with sha256sum missing: the fixed file fails, it does not skip silently   (E) a tar that is not GNU tar: the fixed file skips with its reason and exits 0
set -u
repo=$1; old=$2; fixed=$3; scratch=$4; runs=${5:-40}
rm -rf "$scratch"; mkdir -p "$scratch/home" "$scratch/shim" "$scratch/shared" "$scratch/bin"
echo "# command: probes/api-17-skip-churn.sh $repo $old $fixed <scratch> $runs"
echo "# commit: old file at $(git -C "$repo" rev-parse --short "$old"); fixed file = $fixed   environment: $(uname -sm), node $(node --version), $(tar --version | head -1), $(nproc) CPUs   date: $(date -u +%FT%TZ)   case: API-17"
git clone --quiet --no-local "$repo" "$scratch/old" && git -C "$scratch/old" checkout --quiet "$old" || exit 2
git clone --quiet --no-local "$repo" "$scratch/new" && git -C "$scratch/new" checkout --quiet "$old" && cp "$fixed" "$scratch/new/test/release-workflow.test.js" || exit 2
BASE=/usr/local/bin:/usr/bin:/bin
counts() { grep -E '^# (tests|pass|fail|skipped)' | tr '\n' ' ' | sed 's/# //g'; }
runfile() { # <clone> <extra env words...>  -> sets $c (the counts line), $rc and $out; not called in a subshell
  local clone=$1; shift
  out=$(cd "$clone" && env -i HOME="$scratch/home" "$@" node --test test/release-workflow.test.js 2>&1); rc=$?
  c=$(printf '%s' "$out" | counts)
}
bad=0
echo
echo "== A. deterministic: tar fails like GNU tar on a folder that changes, only when asked to archive the shared TMPDIR itself ($scratch/shared)"
cat > "$scratch/shim/tar" <<EOS
#!/bin/bash
for a in "\$@"; do [ "\$a" = "$scratch/shared" ] && { echo "tar: .: file changed as we read it" >&2; exit 1; }; done
exec /usr/bin/tar "\$@"
EOS
chmod +x "$scratch/shim/tar"
for side in old new; do
  runfile "$scratch/$side" PATH="$scratch/shim:$BASE" TMPDIR="$scratch/shared"; echo "   $side file: $c (exit $rc)"
  eval "A_$side=\"\$c\"; A_${side}_rc=$rc"
done
echo "$A_old" | grep -q "skipped 4" && echo "   -> the old file skips its four step-running tests while exiting $A_old_rc: the defect reproduced from a fresh start" || { echo "   FAIL: the old file did not skip 4"; bad=1; }
echo "$A_new" | grep -q "skipped 0" && echo "$A_new" | grep -q "fail 0" && [ "$A_new_rc" = 0 ] && echo "   -> the fixed file runs all its tests (skipped 0, fail 0)" || { echo "   FAIL: the fixed file skipped or failed"; bad=1; }
echo
echo "== B. real churn: four processes (nice 19) create and remove folders in the test's TMPDIR ($scratch/shared) while each file runs $runs times"
flag="$scratch/churn.on"; touch "$flag"
churn() { while [ -e "$flag" ]; do d=$(mktemp -d -p "$scratch/shared"); rmdir "$d"; done; }
pids=""; for k in 1 2 3 4; do nice -n 19 bash -c "$(declare -f churn); flag=$flag; scratch=$scratch; churn" & pids="$pids $!"; done
for side in old new; do
  skipped_runs=0; failed_runs=0; listed=""
  for i in $(seq 1 "$runs"); do
    runfile "$scratch/$side" PATH="$BASE" TMPDIR="$scratch/shared"
    echo "$c" | grep -q "skipped 0" || { skipped_runs=$((skipped_runs+1)); listed="$listed run $i: $c;"; }
    [ "$rc" = 0 ] || failed_runs=$((failed_runs+1))
  done
  echo "   $side file: runs with skipped tests: $skipped_runs of $runs; runs that exited non-zero: $failed_runs ${listed:+($listed)}"
  eval "B_$side=$skipped_runs; B_${side}_fail=$failed_runs"
done
rm -f "$flag"; kill $pids 2>/dev/null; wait $pids 2>/dev/null
[ "$B_old" -ge 1 ] && echo "   -> the old file skipped in $B_old of $runs runs (it still exited 0): reproduced under real churn" || echo "   (the old file did not skip in this sample: the cause stays proven by A and by delivery's DEL-02; rate is about 10%)"
[ "$B_new" = 0 ] && [ "$B_new_fail" = 0 ] && echo "   -> the fixed file: 0 of $runs runs skipped, 0 failed" || { echo "   FAIL: the fixed file skipped or failed under churn"; bad=1; }
echo
echo "== D. CI=true and sha256sum missing (a PATH with node and tar only): the fixed file must fail, not skip silently"
for t in node tar; do ln -sf "$(command -v $t)" "$scratch/bin/$t"; done
runfile "$scratch/new" PATH="$scratch/bin" CI=true; echo "   fixed file, CI=true: $c (exit $rc)"
echo "$out" | grep -E "would be skipped on CI|sha256sum was not found" | head -2 | sed 's/^/   /'
[ "$rc" != 0 ] && echo "$c" | grep -q "fail [1-9]" && echo "   -> exit $rc: on CI a missing tool fails the run" || { echo "   FAIL: a missing tool on CI did not fail"; bad=1; }
runfile "$scratch/new" PATH="$scratch/bin"; echo "   fixed file, no CI variable: $c (exit $rc)"
echo "$out" | grep -E "# SKIP" | head -1 | sed 's/^ *//; s/^/   /'
[ "$rc" = 0 ] && echo "$c" | grep -q "skipped 5" && echo "   -> off CI the tests skip with the reason naming sha256sum, exit 0" || { echo "   FAIL: unexpected result off CI"; bad=1; }
echo
echo "== E. a tar that is not GNU tar (a bsdtar-like stand-in, as on macOS): skipped with its reason, exit 0"
cat > "$scratch/shim/bsdtar-tar" <<'EOS'
#!/bin/bash
[ "$1" = "--version" ] && { echo "bsdtar 3.5.3 - libarchive 3.5.3 zlib/1.2.12"; exit 0; }
exec /usr/bin/tar "$@"
EOS
mkdir -p "$scratch/bsd"; cp "$scratch/shim/bsdtar-tar" "$scratch/bsd/tar"; chmod +x "$scratch/bsd/tar"
runfile "$scratch/new" PATH="$scratch/bsd:$BASE"; echo "   fixed file: $c (exit $rc)"
echo "$out" | grep -E "# SKIP" | head -1 | sed 's/^ *//; s/^/   /'
[ "$rc" = 0 ] && echo "$out" | grep -q "tar is not GNU tar (bsdtar" && echo "   -> skipped with the reason, exit 0" || { echo "   FAIL: bsdtar case"; bad=1; }
echo
[ "$bad" = 0 ] && echo "RESULT Pass" || echo "RESULT Fail"
exit $bad
