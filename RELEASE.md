# Release Guide

How a verified change in this repository is finalized, released and rolled out.
Read it before pushing a ticket to `main`, restarting the public demo or
publishing anything. It holds what is specific to this repository; one
release's runs and results belong in the ticket's release/deployment report.

## Finalization Target

- Remote `origin` = `https://github.com/ryan-zheng-teki/proofline` (public), branch `main`. Work happens directly on `main` in the one checkout; there is no ticket branch, worktree or merge commit. Several agents commit in that checkout: stage explicit paths (`git add <paths>`), never `git add -A` or `git commit -a`, so another agent's uncommitted work is not committed or lost.
- Push with a plain `git push origin main`. Never force. Fetch first; when `origin/main` has moved, `git merge --ff-only` or rebase your own commits on top, then rerun the checks below.
- The ticket folder moves to `tickets/done/<ticket>/` (`git mv`) before the final commit of its delivery.
- The repository is public: before every push run the key scan (`node scripts/check-secrets.mjs --keys <key files>`; the key files are the host's `NEBIUS_API_KEY` env file and the Claude baseline key file; the scan prints file names only). A hit blocks the push. Never commit `.env*` (except `.env.example`), key files, `runs/`, `eval/data/` or `node_modules/` (all in `.gitignore`).
- Paths other documents cite stay where they are: `eval/results/*` (published evaluation results and raw answers), `public/examples/*.json`, `public/eval-*.json`. Rename or move them only with the document that cites them.
- File names must check out on Linux, macOS and Windows: no `< > : " | ? * \`, no trailing dot or space, no Windows device names (`con`, `prn`, `aux`, `nul`, `com1`–`com9`, `lpt1`–`lpt9`), no two paths that differ only in case. Check before the final commit:

  ```
  git ls-files | grep -Ei '[<>:"|?*\\]|[ .]$|(^|/)(con|prn|aux|nul|com[1-9]|lpt[1-9])(\.|/|$)'   # must print nothing
  git ls-files | tr 'A-Z' 'a-z' | sort | uniq -d                                                      # must print nothing
  ```

## Release Decision

- The project has no versions, tags, packages or pipelines (`package.json` is `private`, version `0.1.0`). "Releasing" is making the public demo run a new commit.
- Finalizing to `main` does not change what the demo serves: the demo host runs the checkout's files, and a commit that only touches documents needs no restart. Code or `public/` changes reach visitors only when the demo's node process is restarted.
- Restarting the demo is the Solution Designer's / host operator's decision, and the user's (Ryan's) when a pitch or submission is pending. A delivery finalizes and says that a restart is available; it does not restart on its own.
- Open decision (the user's): whether the project will ever carry versions or tags. None is used until decided.

## Checks Before Pushing

Everything a local machine can run is in `TESTING.md`. Before a push to `main`:

1. `npm test` (all tests must pass; no network, no cost).
2. The key scan above.
3. The file-name checks above.
4. For a change to `server.js`, `src/` or `public/` that will be deployed, the live checks `TESTING.md` names for that area, on a private instance, before the demo is restarted.

## Cutting The Release

No tag or artifact. To deploy a commit to the demo, see Deployment.

## Watching The Rollout

No pipelines. After a restart: `GET /api/health` answers `ok: true` and shows the limits in force; the landing page and `/eval` load; one saved example opens; one live run (costs about $0.01 and counts against the per-visitor and daily caps) completes with a verified count.

## Recovery

- A server that exits is restarted by the demo host's loop script (the loop sits outside this repository, in the workspace's `tools/run/`).
- A restart storm with `EADDRINUSE` in the server log means an older node process still holds the port: find it with `ps` and stop that one process by its PID.
- Never use `pkill -f "node server.js"` on a shared host: it also kills other instances, drops in-flight visitor runs and resets the in-memory limits.

## Rollback

`git checkout <previous commit>` in the demo's checkout (or `git revert` and push), then restart the demo's node process. Documents-only commits need no rollback. Nothing persists between runs (`runs/` is a write-only log), so there is no data to migrate back.

## Deployment

- The repository deploys no service by itself. The public demo is `node server.js` (port `PORT`, default 8787) on the host, behind a Cloudflare quick tunnel (`cloudflared tunnel --url http://localhost:8787`) that supplies the visitor address in `CF-Connecting-IP`. Its key comes from `TD_ENV_FILE` or the environment, never from a committed file.
- Limits default to 3 live runs per visitor per hour, 40 per day and 4 at a time. The host may override them with `TD_RATE_PER_IP_HOUR`, `TD_GLOBAL_PER_DAY` and `TD_MAX_CONCURRENT` (venue visitors may share one address); `/api/health` shows the values in force.
- A quick tunnel gets a new URL whenever `cloudflared` restarts, and the URL may already be in a form, a deck or a README. Restart only the node process to deploy; leave `cloudflared` alone unless the URL is allowed to change.
- Deploy: update the checkout, restart only the node process (the loop restarts it after its PID is stopped), then run Watching The Rollout. A restart drops runs in flight and resets the limits.
- Health check: `GET /api/health`.

## Workflow Reference

None: the repository has no CI.
