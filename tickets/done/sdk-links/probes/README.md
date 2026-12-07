# Probes of autobyteus-77 (ticket-owned automation, not product code)

What they prove is in `../api-e2e-execution-coverage-report.md` (cases API-01 … API-12). The scripts hold the paths of the run that used them (`/tmp/a77/…`); a later run sets up that layout or edits the paths.

Layout the journey probes expect:

- `engines/b14/squashfs-root/`: the AutoByteus AppImage of the engine under test, extracted (`resources/server` for the web probe, `autobyteus` for the desktop).
- `web-src/`: `autobyteus-web` and the workspace packages it needs, at the engine's tag, installed and built.
- a fresh clone of Lead Radar with its dependencies (the probes are run with its `vite-node` and import its `tests/e2e/support`).
- the built and the published release files of both apps.
- `own/`: a folder owned by an unprivileged UID (20392), with `bin/xdg-open` = `xdg-open-recorder.sh` (it must point at the recorder file it appends to), `in/` (the preloads, readable by that UID), `out/` and `home/`.

Run (one heavy run at a time, about eight minutes each):

- `run-web.sh <explore|all|proofline> <out>`: the web surface (`api-77-links-web.ts`).
- `run-desktop.sh <update|all> <out>` as root: the desktop surface (`api-77-desktop.ts`), which starts the instance through `session77.sh` and `api-77-desktop-instance.sh`.
- `run-api17-compare.sh`: API-17 of Lead Radar's real-node suite with the published and the built file (FU-005).

Safety: never port 8000 or 8001, never a person's display, data or login; fake keys; the system opener is only ever the recorder.

Delivery's probe (autobyteus-77, `AC-008`): `del-77-update-probe.ts` installs the old released files from a test listing, removes the override, updates from the real catalog and repeats the desktop link journey. It reads `A77_CATALOG` (the downloaded, signature-checked `applications-listing.json`) in place of the built files, and its scratch layout is `/tmp/ab77-del/` (`own/` for UID 20393, `bin/session.sh`): edit the paths at the top for a later run.
