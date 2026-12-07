#!/bin/bash
# Recording stand-in for xdg-open (autobyteus-77, DEC-009): appends one JSON line per call to the owned file and opens NOTHING.
printf '{"time":"%s","pid":%s,"ppid":%s,"argv":%s}\n' "$(date -u +%FT%T.%3NZ)" "$$" "$PPID" "$(python3 -c 'import json,sys;print(json.dumps(sys.argv[1:]))' "$@")" >> /tmp/a77/own/out/xdg-open-calls.jsonl
exit 0
