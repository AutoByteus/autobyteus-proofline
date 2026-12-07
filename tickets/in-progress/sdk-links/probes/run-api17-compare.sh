#!/bin/bash
# autobyteus-77: does API-17 also fail on the beta.14 node with the PUBLISHED 1.0.0 Lead Radar file (same tests, same node)? 2 runs old, then 1 run new for a second sample.
cd /tmp/a77/api03/run/work || exit 90
declare -A FILE=( [new]=/tmp/a77/api03/artifact/lead-radar-1.0.1.tar.gz [old]=/tmp/a77/published/lead-radar-1.0.0/lead-radar-1.0.0.tar.gz )
for run in old-1 old-2 new-2; do
  v=${run%-*}; L=/tmp/a77/api07c/$run.log
  { echo "# case: API-07 / API-17 comparison: API-17 alone on the beta.14 node, release file=$v (${FILE[$v]##*/}), run ${run#*-}, start $(date -u +%FT%TZ)"
    echo "# command: env -i PATH HOME TMPDIR CI=true RUN_LEAD_RADAR_E2E=1 AUTOBYTEUS_SERVER_DIR=<beta.14 resources/server> LEAD_RADAR_RELEASE_FILE=<file> LEAD_RADAR_E2E_CODEX_AUTH=<synthetic> timeout 900 npx vitest run tests/e2e/lead-radar.e2e.test.ts -t API-17 --no-watch --reporter=verbose   (cwd: fresh clone at 246f0ca)"
    env -i PATH=/usr/local/bin:/usr/bin:/bin HOME=/tmp/a77/api07c/home TMPDIR=/tmp/a77/api07c/tmp CI=true \
      RUN_LEAD_RADAR_E2E=1 AUTOBYTEUS_SERVER_DIR=/tmp/a77/engines/b14/squashfs-root/resources/server \
      LEAD_RADAR_RELEASE_FILE=${FILE[$v]} LEAD_RADAR_E2E_CODEX_AUTH=/tmp/a77/api07/synthetic-codex-auth.json \
      timeout 900 npx vitest run tests/e2e/lead-radar.e2e.test.ts -t API-17 --no-watch --reporter=verbose 2>&1
    echo "exit=$? end $(date -u +%FT%TZ)"; } > $L 2>&1
  echo "$run: $(sed 's/\x1b\[[0-9;]*m//g' $L | grep -E '^ +Tests ' | tr -s ' ') | $(sed 's/\x1b\[[0-9;]*m//g' $L | grep -m1 -oE 'Timed out after [0-9]+ ms waiting for[^\n]{0,60}') | $(sed 's/\x1b\[[0-9;]*m//g' $L | grep -m1 -oE 'lead-radar.e2e.test.ts:[0-9]+:[0-9]+')"
done
echo ALL-DONE
