# Release Guide

How a verified change in this repository is finalized and released. Read it before merging into `main`, tagging or publishing. It holds what is specific to this repository; one release's runs and results belong in the ticket's release report.

## Finalization Target

- Remote `origin` = `https://github.com/AutoByteus/autobyteus-proofline` (public), branch `main`. Work happens on a ticket branch (`codex/<ticket>`) and reaches `main` by a fast-forward or a merge that the delivery step makes; never force-push `main`, never rewrite its history.
- The remote `hackathon` (`ryan-zheng-teki/proofline`) keeps the hackathon entry as it was submitted. Its push is disabled in this checkout. The hackathon tags `live-at-cutoff` and `live-pre-ui-polish`, `eval/results/*` and `slides/` stay as they are.
- Stage explicit paths (`git add <paths>`), never `git add -A` or `git commit -a`. Commit messages end with the co-author line the working agent is given.
- The ticket folder moves to `tickets/done/<ticket>/` (`git mv`) before the final commit of its delivery.
- The repository is public: before every push run `node scripts/check-secrets.mjs --tree`, and on a machine that holds keys also `--keys <key files>`. A hit blocks the push. Never commit `.env*` (except `.env.example`), key files, `eval/data/`, `dist/`, `.autobyteus/` or `node_modules/` (all in `.gitignore`).
- File names must check out on Linux, macOS and Windows: no `< > : " | ? * \`, no trailing dot or space, no Windows device names (`con`, `prn`, `aux`, `nul`, `com1`–`com9`, `lpt1`–`lpt9`), no two paths that differ only in case:

  ```
  git ls-files | grep -Ei '[<>:"|?*\\]|[ .]$|(^|/)(con|prn|aux|nul|com[1-9]|lpt[1-9])(\.|/|$)'   # must print nothing
  git ls-files | tr 'A-Z' 'a-z' | sort | uniq -d                                                      # must print nothing
  ```

## Release Decision

- Releases carry **semantic versions**, set in `package.json` (the manifest has no version field). The first application release is `0.2.0`; the hackathon state was `0.1.0`. A version with a hyphen (`0.3.0-beta.1`) is published as a pre-release.
- A release is cut when the user (Ryan) or the Solution Designer decides, after the checks below pass on the commit to release. A change that only touches documents needs none.
- A release does not change what an installed application is until its owner installs the new file.

## Checks Before Merging

1. `npm test` (all pass; no network, no cost; the page test skips with its reason where there is no browser).
2. `node scripts/check-secrets.mjs --tree`.
3. `npm run build`, then `validate` against an AutoByteus engine (CI does this; see TESTING.md).
4. The file-name checks above.
5. For a change to `src/backend/` or `src/page/` that will be released: the live and node checks TESTING.md names for that area, with the key entered by the owner.

## Cutting The Release

1. On the commit to release (on `main`), set `version` in `package.json` and commit it (`npm version --no-git-tag-version <version>` edits the file and the lockfile without tagging).
2. Tag it: `git tag v<version>` and `git push origin v<version>`. The tag must equal `package.json`'s version.
3. `.github/workflows/release.yml` runs the same checks as `ci.yml` and, only if they pass, builds `proofline-<version>.tar.gz` (`tar -C dist/importable-package -czf …`, which holds `applications/proofline/` and the devkit's `README.md`, nothing else) with `proofline-<version>.tar.gz.sha256`, and publishes both on the GitHub release `v<version>`. A failing check releases nothing; a tag that does not equal the version fails the job.
4. Every release is followed by a pull request on `AutoByteus/autobyteus-applications` that sets the `autobyteus/proofline` entry's `version`, `packageUrl` (the release asset) and `sha256` (the published `.sha256` file's value; it is known only after step 3, because the workflow builds the file). Its check downloads each package, so it passes only once the release is out. The catalog offers the new version after the pull request is merged and the maintainers run "Release the listing"; the signing is theirs.

## Watching The Rollout

- The release page shows both assets; `sha256sum -c proofline-<version>.tar.gz.sha256` says OK; `tar -tzf` lists only `./applications/proofline/…` and `./README.md`.
- On a clean AutoByteus node: install the file (Settings → Applications → Install it yourself → From a file), open Proofline from the Applications list, check the setup page and the vault, run one dossier and one chat question (TESTING.md, "Node").

## Recovery And Rollback

- A failed release job leaves no release: fix the cause, delete the tag (`git push origin :refs/tags/v<version>` and `git tag -d v<version>`) only while no release exists, and tag again. A release that is out is not edited: publish the next version.
- Rollback for a user is installing the previous version's file over it. Nothing persists beyond the node's vault entries and the application's own storage, and Proofline writes no run log (D-09), so there is no data to migrate back.

## Workflow Reference

- `.github/workflows/ci.yml`: push, pull request and the release workflow: `npm ci --include=dev`, `npm test`, the key scan, `npm run build`, and `validate` with the engine of the AutoByteus release named in the workflow (`AUTOBYTEUS_RELEASE`). The job ends after 20 minutes and its `npm test` step after 10, so a hung check fails the run (and the release job that waits for it) instead of stalling it.
- `.github/workflows/release.yml`: tag `v*`: `ci.yml`, the tag check, the package file and its SHA-256, the GitHub release.
