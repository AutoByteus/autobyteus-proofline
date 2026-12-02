# Handoff — target-dossier (Architecture Design Complete, direct route)

Package: target-dossier · SR-001 · 2026-12-02 11:30 CET · From: Solution Designer (run solution_designer_9cfa408099124b4bac1a12a8f4d15142)
Task: `accel-ai-innovate-berlin-hackathon-2`, Project `project_34099ed1-99cd-42ca-8f1a-75a136105971`; requested by `/project_task_manager`. Direction owner: Ryan.

## Original request (summary)
Accel AI Innovate Berlin hackathon entry, today. Build a working AI product on public biomedical data with a Token Factory reasoning model (Nemotron central, for the NVIDIA bounty), hosted at a public URL that opens on the stage computer, with a measurable model advantage against a reasonable baseline. Submissions close 15:00 CET; feature-complete 13:30; evidence and drafts 14:15. Full Task text: read with get_project_task; event facts: /home/autobyteus/workspace/accel-ai-innovate-berlin-hackathon/event-details.md.

## Documents
- Requirements (Approved): /home/autobyteus/workspace/accel-ai-innovate-berlin-hackathon/biomed-agent/tickets/target-dossier/requirements-doc.md
- Investigation: .../tickets/target-dossier/investigation-notes.md (feasibility probes EV-1..11)
- Design: .../tickets/target-dossier/design-spec.md · project DESIGN.md at repo root
- Revision record: .../tickets/target-dossier/solution-revision-record.md
- Probes: .../probes/model-probe.mjs, tool-probe.mjs (how to load the key from a file without printing it)

## Classification
task_size Medium, architectural_risk Low (see design-spec Classification) → `/implementation_engineer` directly.

## Constraints for implementation
- Work only in `/home/autobyteus/workspace/accel-ai-innovate-berlin-hackathon/biomed-agent` (git repo `main`). New code written today; commit often with clear messages (dated history is evidence of new work).
- Keys: `LEAD_RADAR`-era file `/home/autobyteus/workspace/aibuilders-hackday-berlin-2026-11-20/lead-radar/.env` holds NEBIUS_API_KEY (and TAVILY, not needed). Read it via an env-file path setting (e.g. `TD_ENV_FILE`); never print, copy into the repo, log or send key values. Do not edit that repo.
- Spend: Ryan's Nebius balance ~$116; keep dev runs small; eval budget < $3 total.
- Order of work (cut from the bottom if late): (1) agent run end-to-end locally with streaming page (AC-1..4, AC-7, AC-10); (2) eval script on open models + `/eval` page (AC-8) — start the eval running in the background as soon as it works; (3) limits + key-leak check (AC-6); (4) 3 example dossiers (AC-5); (5) Vercel adapter (`api/`, `vercel.json`) ready for deploy; (6) polish.
- Pending Ryan (Solution Designer will forward answers): Q1 closed baseline key file path for `eval/baseline.js`; Q2 Vercel deploy (Ryan logs in, sets a dedicated Nebius key in Vercel env) — fallback: this host + Cloudflare quick tunnel; Q3 public GitHub repo. Build so that each plugs in without code changes.
- Report progress / blockers to the Solution Designer by 12:30 CET (local run working?) and at feature-complete (13:30).

## Expected output
Implementation handoff per your skill, then the normal route (code review/API-E2E as your rules say), with time awareness: the hard cutoff is 15:00 CET.
