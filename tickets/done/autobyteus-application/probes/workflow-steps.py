#!/usr/bin/env python3
"""autobyteus-50 API/E2E probe (ticket-owned, not product code).

Writes every `run:` block of one job of a GitHub workflow to its own file, so each block can be run with the real tools
exactly as the runner would (`bash -e <file>`), and prints the job's steps and the workflow's top-level env as JSON.
usage: workflow-steps.py <workflow.yml> <job> <out-dir>
"""
import json, pathlib, sys
import yaml

workflow = yaml.safe_load(open(sys.argv[1]))
job = workflow["jobs"][sys.argv[2]]
out = pathlib.Path(sys.argv[3])
out.mkdir(parents=True, exist_ok=True)
steps = []
for index, step in enumerate(job["steps"]):
    name = step.get("name") or step.get("uses") or f"step {index}"
    entry = {"index": index, "name": name, "uses": step.get("uses"), "env": step.get("env") or {}, "file": None}
    if "run" in step:
        path = out / f"{sys.argv[2]}-{index:02d}.sh"
        path.write_text(step["run"])
        entry["file"] = str(path)
    steps.append(entry)
print(json.dumps({"env": workflow.get("env") or {}, "steps": steps}, indent=2))
