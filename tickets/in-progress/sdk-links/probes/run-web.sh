#!/bin/bash
# usage: run-web.sh <stage: explore|all> <out-dir>
STAGE=${1:-explore}; OUT=${2:-/tmp/a77/out/web-$STAGE}
T=/home/autobyteus/workspace/.codex/worktrees/proofline-sdk-links/tickets/in-progress/sdk-links
mkdir -p "$OUT" /tmp/a77/web-home /tmp/a77/web-tmp
cd /tmp/a77/api03/run/work || exit 90
env -i PATH=/usr/local/bin:/usr/bin:/bin HOME=/tmp/a77/web-home TMPDIR=/tmp/a77/web-tmp COREPACK_HOME=/tmp/a77/corepack COREPACK_ENABLE_DOWNLOAD_PROMPT=0 CI=true \
  A77_SERVER_DIR=/tmp/a77/engines/b14/squashfs-root/resources/server A77_WEB_DIR=/tmp/a77/web-src/autobyteus-web \
  A77_LEAD_RADAR_FILE=/tmp/a77/api03/artifact/lead-radar-1.0.1.tar.gz A77_PROOFLINE_FILE=/tmp/a77/api01/artifact/proofline-0.2.2.tar.gz \
  A77_PROOFLINE_STAND_IN=/home/autobyteus/workspace/.codex/worktrees/proofline-sdk-links/tickets/done/autobyteus-application/probes/token-factory-stand-in.mjs \
  A77_PROOFLINE_PRELOAD=/home/autobyteus/workspace/.codex/worktrees/proofline-sdk-links/tickets/done/autobyteus-application/probes/redirect-preload.mjs \
  A77_OUT="$OUT" A77_STAGE="$STAGE" \
  node_modules/.bin/vite-node $T/probes/api-77-links-web.ts > "$OUT/run.log" 2>&1
echo "exit=$?" >> "$OUT/run.log"
echo done > "$OUT/done"
