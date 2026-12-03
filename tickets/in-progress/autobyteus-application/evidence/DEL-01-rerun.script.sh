#!/usr/bin/env bash
# DEL-01 (autobyteus-50, DR-001): the release's own checks on the exact commit that will be merged, from fresh clones.
# usage: rerun.sh <commit> <scratch-root> <log-dir> <AppImage>
set -u
COMMIT=$1; ROOT=$2; LOGS=$3; APPIMAGE=$4
REPO=/home/autobyteus/workspace/autobyteus-proofline
PROBES=$REPO/tickets/in-progress/autobyteus-application/probes
export PATH=/root/.local/bin:$PATH
mkdir -p "$ROOT" "$LOGS"; rm -f "$LOGS/done"
step() { local n=$1; shift; echo "=== STEP $n ($(date -u +%T)): $*" >> "$LOGS/summary.log"; "$@" > "$LOGS/$n.log" 2>&1; local rc=$?; echo "=== STEP $n exit=$rc ($(date -u +%T))" >> "$LOGS/summary.log"; return 0; }
echo "# DEL-01 rerun on $COMMIT, $(date -u +%FT%TZ)" > "$LOGS/summary.log"
step 01-ci-steps    bash "$PROBES/api-01-ci-steps.sh" "$COMMIT" "$ROOT/ci" "$APPIMAGE"
step 02-release-steps bash "$PROBES/api-02-release-steps.sh" "$COMMIT" "$ROOT/rel" "$ROOT/artifact"
# 03: file-name checks (RELEASE.md) and gitleaks over what will be pushed, on a fresh clone
rm -rf "$ROOT/names"; git clone --quiet --no-local "$REPO" "$ROOT/names" && git -C "$ROOT/names" checkout --quiet "$COMMIT"
step 03a-filenames-bad bash -c "cd '$ROOT/names' && git ls-files | grep -Ei '[<>:\"|?*\\\\]|[ .]\$|(^|/)(con|prn|aux|nul|com[1-9]|lpt[1-9])(\\.|/|\$)'; echo \"matches: \$(git ls-files | grep -Eic '[<>:\"|?*\\\\]|[ .]\$|(^|/)(con|prn|aux|nul|com[1-9]|lpt[1-9])(\\.|/|\$)')\""
step 03b-filenames-case bash -c "cd '$ROOT/names' && git ls-files | tr 'A-Z' 'a-z' | sort | uniq -d; echo \"case-duplicates: \$(git ls-files | tr 'A-Z' 'a-z' | sort | uniq -d | wc -l)\"; echo \"tracked files: \$(git ls-files | wc -l); longest path: \$(git ls-files | awk '{ if (length(\$0)>m) m=length(\$0) } END {print m}')\""
step 03c-tree-scan  bash -c "cd '$ROOT/names' && node scripts/check-secrets.mjs --tree"
step 03d-gitleaks-branch bash -c "cd '$ROOT/names' && git fetch -q origin main 2>/dev/null; gitleaks git --redact --no-banner --log-opts='origin/main..HEAD' --report-format json --report-path '$LOGS/gitleaks-branch.json' . ; echo exit=\$?"
step 04-history     bash "$PROBES/api-13-history.sh" "$REPO" "$COMMIT"
echo done > "$LOGS/done"
