#!/bin/bash
# autobyteus-77 API/E2E: runs INSIDE the unprivileged session (session77.sh: UID 20392, own Xvnc :188, PATH starts with the recording xdg-open).
# Starts the isolated desktop instance only through the canonical launcher, signals readiness, and stops the instance when asked.
#   usage: session77.sh api-77-desktop-instance.sh <launcher cli.mjs> <app executable> <data root> <run folder>
CLI=$1; APP=$2; DATA=$3; RUN=$4
mkdir -p "$RUN"
node "$CLI" start --app "$APP" --data-root "$DATA" > "$RUN/instance.json" 2> "$RUN/instance.err"; rc=$?
echo "$rc" > "$RUN/instance.start-exit"
[ $rc -eq 0 ] && touch "$RUN/instance.ready"
while [ ! -f "$RUN/instance.stop" ]; do sleep 1; done
ID=$(node -e 'try{console.log(JSON.parse(require("fs").readFileSync(process.argv[1],"utf8")).result.instanceId)}catch{}' "$RUN/instance.json")
[ -n "$ID" ] && node "$CLI" stop "$ID" > "$RUN/instance.stop.json" 2>&1
touch "$RUN/instance.stopped"
