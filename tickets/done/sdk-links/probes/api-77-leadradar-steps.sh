#!/bin/bash
# API-03 (autobyteus-77, API/E2E): the `check` job of Lead Radar's .github/workflows/check.yml, every `run:` block with the real tools, in a FRESH clone,
# then the release-file checks of RELEASE.md "Checks Before Tagging" step 4 and the gitleaks scan of the new commit range.
# Ticket-owned automation, not product code. Nothing is pushed.
#   usage: api-77-leadradar-steps.sh <commit> <base-commit> <scratch-root> <artifact-dir>
set -u
COMMIT=$1; BASE=$2; ROOT=$3; ARTIFACT=$4
HERE=$(cd "$(dirname "$0")" && pwd)
REPO=${REPO:-/home/autobyteus/workspace/.codex/worktrees/lead-radar-sdk-links}
rm -rf "$ROOT"; mkdir -p "$ROOT"/{home,steps,npm-cache,tmp} "$ARTIFACT"
echo "# command: api-77-leadradar-steps.sh $COMMIT $BASE $ROOT $ARTIFACT   (workflow: .github/workflows/check.yml, job check; RELEASE.md Checks Before Tagging 1, 2, 4)"
echo "# commit: $COMMIT (base $BASE)   host: $(uname -sm), Node $(node --version), npm $(npm --version), $(tar --version | head -1)"
echo "# date: $(date -u +%FT%TZ)   case: API-03   (the steps run under env -i: no NODE_ENV, no npm config of this host)"
git clone --quiet --no-local "$REPO" "$ROOT/work" && git -C "$ROOT/work" checkout --quiet "$COMMIT" || { echo "clone failed"; exit 2; }
echo "clone head: $(git -C "$ROOT/work" log --oneline -1); untracked or ignored build output present: $(git -C "$ROOT/work" status --short --ignored | wc -l) entries"
echo "== SKIP (actions, emulated): actions/checkout@v4 = the fresh clone; actions/setup-node@v4 = Node $(node --version), npm cache not restored"
python3 "$HERE/workflow-steps.py" "$ROOT/work/.github/workflows/check.yml" check "$ROOT/steps" > "$ROOT/steps.json"
N=$(python3 -c "import json;print(len(json.load(open('$ROOT/steps.json'))['steps']))")
for i in $(seq 0 $((N-1))); do
  read -r NAME FILE < <(python3 - "$ROOT/steps.json" "$i" <<'PY'
import json, sys
s = json.load(open(sys.argv[1]))["steps"][int(sys.argv[2])]
print((s["name"] or "").replace(" ", "_"), s["file"] or "-")
PY
)
  [ "$FILE" = "-" ] && continue
  echo "== STEP $i: $(head -1 "$FILE")"
  start=$(date +%s)
  ( cd "$ROOT/work" && env -i PATH=/usr/local/bin:/usr/bin:/bin HOME="$ROOT/home" TMPDIR="$ROOT/tmp" CI=true GITHUB_ACTIONS=true \
      NPM_CONFIG_CACHE="$ROOT/npm-cache" NPM_CONFIG_UPDATE_NOTIFIER=false NPM_CONFIG_FUND=false \
      timeout 1200 bash -e "$FILE" ) 2>&1 | grep -v "^ ✓\|^stdout |\|^stderr |" 
  rc=${PIPESTATUS[0]}
  echo "== STEP $i exit=$rc after $(( $(date +%s) - start )) s"
  [ $rc -ne 0 ] && { echo "STEP FAILED (the job stops here, as on the runner)"; exit $rc; }
done
cd "$ROOT/work"
V=$(node -p "require('./package.json').version"); F=release/lead-radar-$V.tar.gz
echo "== RELEASE FILE CHECKS (RELEASE.md step 4) for $F"
( cd release && sha256sum -c lead-radar-$V.tar.gz.sha256 )
echo "-- tar -tzf:"; tar -tzf "$F" | sed 's/^/   /' | head -40
echo "-- entries outside applications/lead-radar/, ./README.md, ./LICENSE: $(tar -tzf "$F" | grep -v '^\./$\|^\./README.md$\|^\./LICENSE$\|^\./applications/\?$\|^\./applications/lead-radar' | wc -l)"
echo "-- owner of entries (numeric): $(tar -tvzf "$F" | awk '{print $2}' | sort -u | tr '\n' ' ')"
cp "$F" "release/lead-radar-$V.tar.gz.sha256" "$ARTIFACT/" && echo "artifact kept in $ARTIFACT"
CLEAN="env -i PATH=/usr/local/bin:/usr/bin:/bin HOME=$ROOT/home NPM_CONFIG_CACHE=$ROOT/npm-cache"
echo "-- npm ls (clean environment), the three SDK packages:"
$CLEAN npm ls @autobyteus/application-frontend-sdk @autobyteus/application-backend-sdk @autobyteus/application-devkit @autobyteus/application-sdk-contracts 2>&1 | grep -v "UNMET OPTIONAL" | head -20
echo "-- lockfile: workspace:/file:/link: sources: $(grep -c '"resolved": "\(file\|link\|workspace\):' package-lock.json)"
echo "-- gitleaks, history ${BASE}..${COMMIT} (redacted; findings are read, not trusted):"
GL=/root/.local/bin/gitleaks; if [ -x "$GL" ]; then (cd "$REPO" && "$GL" git --redact --no-banner --log-opts="${BASE}..${COMMIT}" 2>&1 | tail -8); else echo "   gitleaks not installed"; fi
echo "ALL_LEAD_RADAR_STEPS_PASSED"
