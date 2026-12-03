# Follow-ups — autobyteus-50 (Proofline as an AutoByteus application)

Found during this ticket, outside its scope. Sent by the Solution Designer when the ticket leaves the team.

| ID | Found | Owner area | Follow-up | Urgency | Informs | Sent |
| --- | --- | --- | --- | --- | --- | --- |
| FU-001 | Design probe, 2026-12-03 | Devkit docs | On a machine with `NODE_ENV=production` (or npm `omit=dev`), `npm install` in a fresh starter skips devDependencies, so the `autobyteus-app` bin is missing. The starter README and docs should say `npm install --include=dev`, or the starter should not need devDependencies to build | Normal | Devkit docs (published by autobyteus-45); the Project Task Manager matches it to an open framework Task | |
| FU-002 | Design, 2026-12-03 | Application pages | An isolated page cannot open external links: the iframe sandbox has no `allow-popups` (docs l.433-437). Proofline shows source URLs as copyable text. A platform way to open an external link (for example a host-confirmed open) is needed by any research app | Normal | The Project Task Manager matches it among the framework Tasks the Task names (autobyteus-36, -46, -48, -49) | |
| FU-003 | Design, 2026-12-03 | Test vault | The test vault cannot hold an application's configuration secret (only provider and test-only fixed IDs; app secrets are `app-config.<uuid>`). An application's gated live tests have no standard way to get their key; a test-only app secret, or a standalone configuration that reads the test vault, would close it | Normal | autobyteus-39 (standalone configuration) | |
