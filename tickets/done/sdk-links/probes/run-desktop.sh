#!/bin/bash
# usage: run-desktop.sh <stage: update|all> <out-dir>   (runs as root, OUTSIDE the unprivileged session; the probe starts the session itself)
STAGE=${1:-update}; OUT=${2:-/tmp/a77/out/desktop-$STAGE}
T=/home/autobyteus/workspace/.codex/worktrees/proofline-sdk-links/tickets/in-progress/sdk-links
mkdir -p "$OUT" /tmp/a77/web-home /tmp/a77/web-tmp
cd /tmp/a77/api03/run/work || exit 90
env -i PATH=/usr/local/bin:/usr/bin:/bin HOME=/tmp/a77/web-home TMPDIR=/tmp/a77/web-tmp CI=true \
  A77_APP=/tmp/a77/engines/b14/squashfs-root/autobyteus A77_LAUNCHER=/tmp/a77/web-src/autobyteus-web/scripts/isolated-app/cli.mjs A77_WEB_DIR=/tmp/a77/web-src/autobyteus-web \
  A77_LR_OLD=/tmp/a77/published/lead-radar-1.0.0/lead-radar-1.0.0.tar.gz A77_PL_OLD=/tmp/a77/published/proofline-0.2.1/proofline-0.2.1.tar.gz \
  A77_LR_NEW=/tmp/a77/api03/artifact/lead-radar-1.0.1.tar.gz A77_PL_NEW=/tmp/a77/api01/artifact/proofline-0.2.2.tar.gz \
  A77_PROOFLINE_STAND_IN=/home/autobyteus/workspace/.codex/worktrees/proofline-sdk-links/tickets/done/autobyteus-application/probes/token-factory-stand-in.mjs \
  A77_OUT="$OUT" A77_STAGE="$STAGE" \
  node_modules/.bin/vite-node $T/probes/api-77-desktop.ts > "$OUT/run.log" 2>&1
echo "exit=$?" >> "$OUT/run.log"
echo done > "$OUT/done"
