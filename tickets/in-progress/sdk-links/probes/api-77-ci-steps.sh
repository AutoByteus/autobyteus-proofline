#!/bin/bash
# API-01 (autobyteus-77, API/E2E; copied from autobyteus-59 api-59-ci-steps.sh; the repository path, the engine label and the case ID differ): the `verify` job of .github/workflows/ci.yml, every `run:` block with the real tools, in a FRESH clone.
# Ticket-owned automation, not product code. Nothing is pushed; nothing touches GitHub except read-only `gh release view`.
#   usage: api-59-ci-steps.sh <commit> <scratch-root> <engine-appimage>
# The runner's actions are emulated: checkout = a fresh `git clone --no-local` at <commit> with no build output; setup-node = the host's Node 22.
# The only stand-in is `gh`: its `release download` hands out the AppImage that was downloaded from the SAME release (v1.5.15-beta.14) for this host's
# architecture (arm64), because the workflow asks for linux-x64, which this host cannot run. The extract and validate lines of the step are not changed.
set -u
COMMIT=$1; ROOT=$2; APPIMAGE=$3
HERE=$(cd "$(dirname "$0")" && pwd)
REPO=${REPO:-/home/autobyteus/workspace/.codex/worktrees/proofline-sdk-links}
rm -rf "$ROOT"; mkdir -p "$ROOT"/{runner-temp,stub-bin,home,steps,npm-cache}
GH_LOG=$ROOT/gh-calls.log; : > "$GH_LOG"
cat > "$ROOT/stub-bin/gh" <<STUB
#!/bin/bash
echo "gh \$*" >> "$GH_LOG"
if [ "\$1 \$2" = "release download" ]; then
  dir=""; while [ \$# -gt 0 ]; do [ "\$1" = "--dir" ] && dir=\$2; shift; done
  mkdir -p "\$dir" && cp "$APPIMAGE" "\$dir/" && exit 0
fi
echo "stub gh: unexpected call" >&2; exit 64
STUB
chmod +x "$ROOT/stub-bin/gh"

echo "# command: api-77-ci-steps.sh $COMMIT $ROOT <beta.14 arm64 AppImage>   (workflow: .github/workflows/ci.yml, job verify)"
echo "# commit: $COMMIT   host: $(uname -sm), Node $(node --version), npm $(npm --version)   engine: AutoByteus v1.5.15-beta.14 linux-arm64 (sha256 $(sha256sum "$APPIMAGE" | cut -c1-16)...)"
echo "# date: $(date -u +%FT%TZ)   case: API-01   (the steps run under env -i: no NODE_ENV, no npm config of this host)"
echo "== SKIP (action, emulated): actions/checkout@v4 -> fresh git clone --no-local at $COMMIT"
git clone --quiet --no-local "$REPO" "$ROOT/work" && git -C "$ROOT/work" checkout --quiet "$COMMIT" || { echo "clone failed"; exit 2; }
echo "clone head: $(git -C "$ROOT/work" log --oneline -1); untracked or ignored build output present: $(git -C "$ROOT/work" status --short --ignored | wc -l) entries"
echo "== SKIP (action, emulated): actions/setup-node@v4 (Node $(node --version), npm cache not restored)"
python3 "$HERE/workflow-steps.py" "$ROOT/work/.github/workflows/ci.yml" verify "$ROOT/steps" > "$ROOT/steps.json"
RELEASE=$(python3 -c "import json;print(json.load(open('$ROOT/steps.json'))['env']['AUTOBYTEUS_RELEASE'])")
echo "workflow env AUTOBYTEUS_RELEASE=$RELEASE"
N=$(python3 -c "import json;print(len(json.load(open('$ROOT/steps.json'))['steps']))")
for i in $(seq 0 $((N-1))); do
  read -r NAME FILE ENVS < <(python3 - "$ROOT/steps.json" "$i" <<'PY'
import json, sys
s = json.load(open(sys.argv[1]))["steps"][int(sys.argv[2])]
env = " ".join(f"{k}={str(v).replace('${{ github.token }}', 'fake-github-token')}" for k, v in s["env"].items())
print((s["name"] or "").replace(" ", "_"), s["file"] or "-", env or "-")
PY
)
  [ "$FILE" = "-" ] && continue
  echo "== STEP $i: ${NAME//_/ }"
  echo "-- run block:"; sed 's/^/   | /' "$FILE"
  EXTRA=(); [ "$ENVS" != "-" ] && EXTRA=($ENVS)
  start=$(date +%s)
  ( cd "$ROOT/work" && env -i PATH="$ROOT/stub-bin:/usr/local/bin:/usr/bin:/bin" HOME="$ROOT/home" CI=true GITHUB_ACTIONS=true \
      RUNNER_TEMP="$ROOT/runner-temp" GITHUB_WORKSPACE="$ROOT/work" AUTOBYTEUS_RELEASE="$RELEASE" \
      NPM_CONFIG_CACHE="$ROOT/npm-cache" NPM_CONFIG_UPDATE_NOTIFIER=false NPM_CONFIG_FUND=false "${EXTRA[@]}" \
      timeout 1200 bash -e "$FILE" ) 2>&1
  rc=$?
  echo "== STEP $i exit=$rc after $(( $(date +%s) - start )) s"
  [ $rc -ne 0 ] && { echo "STEP FAILED: ${NAME//_/ } (the job stops here, as on the runner)"; exit $rc; }
done
echo "== AFTER THE STEPS (read-only checks)"
cd "$ROOT/work"
CLEAN="env -i PATH=/usr/local/bin:/usr/bin:/bin HOME=$ROOT/home NPM_CONFIG_CACHE=$ROOT/npm-cache"   # the parent shell may export NODE_ENV=production, which hides dev packages from npm ls
echo "-- npm ls, run in a clean environment (parent NODE_ENV=[${NODE_ENV:-}] is not passed on); only registry packages, UNMET OPTIONAL lines are other platforms' esbuild binaries:"
$CLEAN npm ls --all --include=dev 2>&1 | grep -v "UNMET OPTIONAL" | head -40
echo "-- lockfile: resolved hosts:"; grep -o '"resolved": "[^"]*"' package-lock.json | sed -E 's#"resolved": "(https?://[^/]+)/.*#\1#' | sort | uniq -c
echo "-- lockfile: workspace:/file:/link: sources: $(grep -c '"resolved": "\(file\|link\|workspace\):' package-lock.json)"
echo "-- gh calls the workflow made:"; cat "$GH_LOG"
echo "-- the asset pattern against the release's real asset names (read-only gh release view):"
gh release view "$RELEASE" --repo AutoByteus/autobyteus-workspace --json assets --jq '.assets[].name' 2>&1 | grep -c 'linux-x64.*\.AppImage$' | sed 's/^/   assets matching *linux-x64*.AppImage: /'
gh release view "$RELEASE" --repo AutoByteus/autobyteus-workspace --json assets --jq '.assets[].name' 2>&1 | grep 'linux-x64' | sed 's/^/   /'
echo "ALL_CI_STEPS_PASSED"
