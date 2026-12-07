#!/bin/bash
# API-01 (autobyteus-77, API/E2E; copied from autobyteus-59 api-59-release-steps.sh, the tag and the file names follow the package version): the `release` job of .github/workflows/release.yml, every `run:` block with the real tools, in fresh clones.
# Ticket-owned automation, not product code. Nothing is pushed. `gh` is a recording stand-in (it never talks to GitHub); the `verify` job is
# the ci.yml `verify` job (release.yml calls ci.yml through `workflow_call`).
#   usage: api-59-release-steps.sh <commit> <scratch-root> <artifact-dir>
# Scenarios, each in its own fresh clone: S1 the real tag v0.2.2 (the artifact kept in <artifact-dir>); S2 a tag that is not the version;
# S3 a stray top-level file in the package; S4 the README missing from the package; S5 a pre-release version (0.3.0-beta.1).
set -u
COMMIT=$1; ROOT=$2; ARTIFACT=$3
HERE=$(cd "$(dirname "$0")" && pwd)
REPO=${REPO:-/home/autobyteus/workspace/.codex/worktrees/proofline-sdk-links}
rm -rf "$ROOT"; mkdir -p "$ROOT" "$ARTIFACT"
echo "# command: api-77-release-steps.sh $COMMIT $ROOT $ARTIFACT   (workflow: .github/workflows/release.yml, job release)"
echo "# commit: $COMMIT   host: $(uname -sm), Node $(node --version), npm $(npm --version), $(tar --version | head -1), $(sha256sum --version | head -1)"
echo "# date: $(date -u +%FT%TZ)   case: API-01   (steps run under env -i; gh is a recording stand-in)"
python3 - "$REPO/.github/workflows/release.yml" <<'PY'
import sys, yaml
wf = yaml.safe_load(open(sys.argv[1]))
print("structure: trigger tags", wf[True]["push"]["tags"], "| permissions", wf["permissions"], "| verify uses", wf["jobs"]["verify"]["uses"],
      "| release needs", wf["jobs"]["release"]["needs"], "| release permissions", wf["jobs"]["release"]["permissions"])
ci = yaml.safe_load(open(sys.argv[1].replace("release.yml", "ci.yml")))
print("ci.yml triggers:", sorted(ci[True].keys()), "(workflow_call present:", "workflow_call" in ci[True], ")")
PY

run_job() {   # label tag mutation
  local label=$1 tag=$2 mutation=$3 W=$ROOT/$1
  mkdir -p "$W"/{runner-temp,stub-bin,home}
  : > "$W/gh-calls.log"
  cat > "$W/stub-bin/gh" <<STUB
#!/bin/bash
echo "gh \$*" >> "$W/gh-calls.log"
[ "\$1 \$2" = "release create" ] && exit 0
echo "stub gh: unexpected call" >&2; exit 64
STUB
  chmod +x "$W/stub-bin/gh"
  git clone --quiet --no-local "$REPO" "$W/work" && git -C "$W/work" checkout --quiet "$COMMIT" || { echo "clone failed"; return 2; }
  if [ "$mutation" = "version" ]; then ( cd "$W/work" && env -i PATH=/usr/local/bin:/usr/bin:/bin HOME="$W/home" npm version --no-git-tag-version 0.3.0-beta.1 >/dev/null ); fi
  python3 "$HERE/workflow-steps.py" "$W/work/.github/workflows/release.yml" release "$W/steps" > "$W/steps.json"
  : > "$W/github-env"
  local N; N=$(python3 -c "import json;print(len(json.load(open('$W/steps.json'))['steps']))")
  echo; echo "######## $label: tag $tag, mutation: ${mutation:-none}"
  local rc=0
  for i in $(seq 0 $((N-1))); do
    read -r NAME FILE ENVS < <(python3 - "$W/steps.json" "$i" <<'PY'
import json, sys
s = json.load(open(sys.argv[1]))["steps"][int(sys.argv[2])]
env = " ".join(f"{k}={str(v).replace('${{ github.token }}', 'fake-github-token')}" for k, v in s["env"].items())
print((s["name"] or "").replace(" ", "_"), s["file"] or "-", env or "-")
PY
)
    [ "$FILE" = "-" ] && continue
    echo "== STEP $i: ${NAME//_/ }"
    local EXTRA=(); [ "$ENVS" != "-" ] && EXTRA=($ENVS)
    local FROM_ENV=(); while IFS= read -r line; do [ -n "$line" ] && FROM_ENV+=("$line"); done < "$W/github-env"   # what earlier steps wrote to GITHUB_ENV
    ( cd "$W/work" && env -i PATH="$W/stub-bin:/usr/local/bin:/usr/bin:/bin" HOME="$W/home" CI=true GITHUB_ACTIONS=true \
        RUNNER_TEMP="$W/runner-temp" GITHUB_WORKSPACE="$W/work" GITHUB_REF_NAME="$tag" GITHUB_REF="refs/tags/$tag" GITHUB_ENV="$W/github-env" \
        NPM_CONFIG_CACHE="$ROOT/npm-cache" NPM_CONFIG_UPDATE_NOTIFIER=false NPM_CONFIG_FUND=false "${FROM_ENV[@]}" "${EXTRA[@]}" \
        timeout 600 bash -e "$FILE" ) 2>&1 | grep -v '^$' | cut -c1-260
    rc=${PIPESTATUS[0]}
    echo "== STEP $i exit=$rc"
    if [ $rc -ne 0 ]; then echo "STEP FAILED: ${NAME//_/ } (the job stops here, as on the runner; later steps do not run)"; break; fi
    if [ "$mutation" = "stray" ] && [ "$FILE" != "-" ] && grep -q '^npm run build' "$FILE"; then touch "$W/work/dist/importable-package/stray.txt"; echo "(mutation after the build step: dist/importable-package/stray.txt added)"; fi
    if [ "$mutation" = "noreadme" ] && grep -q '^npm run build' "$FILE"; then rm -f "$W/work/dist/importable-package/README.md"; echo "(mutation after the build step: dist/importable-package/README.md removed)"; fi
  done
  echo "-- job result: $([ $rc -eq 0 ] && echo 'all steps passed' || echo "failed (exit $rc)"); gh calls recorded: $(wc -l < "$W/gh-calls.log")"
  cat "$W/gh-calls.log" | sed 's/^/   /'
  return $rc
}
mkdir -p "$ROOT/npm-cache"

run_job S1 v0.2.2 ""; S1=$?
W=$ROOT/S1/work
echo "-- S1 artifact checks (outside the workflow, read-only)"
( cd "$W" && ls -l proofline-0.2.2.tar.gz proofline-0.2.2.tar.gz.sha256 | awk '{print "   " $5 " bytes  " $9}'; echo "   sha256 file: $(cat proofline-0.2.2.tar.gz.sha256)"
  sha256sum -c proofline-0.2.2.tar.gz.sha256 | sed 's/^/   /'
  echo "   tar -tzf (first 12 entries of $(tar -tzf proofline-0.2.2.tar.gz | wc -l)):"; tar -tzf proofline-0.2.2.tar.gz | head -12 | sed 's/^/     /'
  echo "   entries other than ./applications/proofline/ and ./README.md: $(tar -tzf proofline-0.2.2.tar.gz | grep -v '^\./$\|^\./README.md$\|^\./applications/\?$\|^\./applications/proofline/' | wc -l)"
  echo "   owner of entries (numeric, should be 0/0 only): $(tar -tvzf proofline-0.2.2.tar.gz | awk '{print $2}' | sort -u | tr '\n' ' ')"
  cp proofline-0.2.2.tar.gz proofline-0.2.2.tar.gz.sha256 "$ARTIFACT/" && echo "   artifact kept in $ARTIFACT" )
run_job S2 v0.2.1 ""; S2=$?
run_job S3 v0.2.2 stray; S3=$?
run_job S4 v0.2.2 noreadme; S4=$?
run_job S5 v0.3.0-beta.1 version; S5=$?
echo
echo "== SUMMARY: S1 exit=$S1 (expect 0) | S2 exit=$S2 (expect nonzero, no gh call) | S3 exit=$S3 (expect nonzero, no gh call) | S4 exit=$S4 (expect nonzero, no gh call) | S5 exit=$S5 (expect 0, --prerelease)"
echo "-- S5 artifact: $(ls $ROOT/S5/work/proofline-0.3.0-beta.1.tar.gz 2>&1 | sed 's#.*/##')"
echo "-- gh calls: S1: $(wc -l < $ROOT/S1/gh-calls.log), S2: $(wc -l < $ROOT/S2/gh-calls.log), S3: $(wc -l < $ROOT/S3/gh-calls.log), S4: $(wc -l < $ROOT/S4/gh-calls.log), S5: $(wc -l < $ROOT/S5/gh-calls.log); --prerelease in S1: $(grep -c -- '--prerelease' $ROOT/S1/gh-calls.log), in S5: $(grep -c -- '--prerelease' $ROOT/S5/gh-calls.log)"
echo "ALL_RELEASE_SCENARIOS_DONE"
