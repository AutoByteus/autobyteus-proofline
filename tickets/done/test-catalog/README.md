# Test catalog

Proofline takes the AutoByteus product's testing approach: a `TEST-CATALOG.md` that puts every test in one feature
group, each test in its group's folder (`test/<group>/`, `test/live/<group>/`), a check that `npm test` runs, and
TESTING.md's "Choosing The Path", "Using The Test Catalog", "Keeping The Catalog True" and "What Runs". Tests only
moved: no assertion changed and no test was removed.

## Changes

| Commit | What |
| --- | --- |
| `18a74c3` | 24 test files moved into their group folders, relative paths only; `package.json` `test` = `node --test "test/!(live)/**/*.test.js"`, `test:live` = `node --test "test/live/**/*.test.js"` |
| `51794da` | `TEST-CATALOG.md`; the reader `test/others/test-catalog.js` and the check `test/others/test-catalog.test.js` (the repository assertion and 14 rule cases) |
| `e1c9edb` | TESTING.md: the new sections, What Runs, the merge rule by picked group, moved paths |
| `b37b297` | DESIGN.md: the moved isolation test's path |

## Evidence

Each file starts with its command, commit and date. Local paths are written `<repo>`, `<home>` and `<temp>`. The
files name the commits as first made (`db0b4df`, `6df7712`, `53e8c98`, `3212643`); they were then recommitted with the
same trees as `18a74c3`, `51794da`, `e1c9edb` and `b37b297`, so each result holds for the commit in the table.

| Case | Result |
| --- | --- |
| IMP-09 before, `bed662f` | `npm test` exit 0: 23 files, 123 tests, 118 pass, 5 skipped (the GNU tar tests on macOS); `test:live` 1 test, skipped without `PROOFLINE_LIVE` |
| IMP-10, IMP-11 moves | 24 moves, every relative path rewritten, one template literal by hand, 2 comment lines; 0 problems |
| IMP-12 after, `b37b297` | `npm test` exit 0: 24 files, 138 tests, 133 pass, 5 skipped; `test:live` 1 test, skipped |
| IMP-13 names | every test name and status equal before and after; the only addition is the check's 15 tests |
| IMP-14 moved diff | 24 moved files, 54 changed lines, each a relative path only |
| IMP-15 refusals | in a scratch copy: a stray `test/stray.test.js` fails `npm test`, naming it; `test/page/` broken to `test/pages/` fails, naming `TEST-CATALOG.md:97`; restored, it passes |
| IMP-16 fresh start | a fresh clone under `env -i` with a temporary HOME and no browser: `npm ci --include=dev`, `npm test` (127 tests, 117 pass, 10 skipped with their reasons: GNU tar, no browser), the key scan and `npm run build` all exit 0; no workspace or file links; a clean tree |

The runs above used macOS and Node 22.23.1; the page tests ran with Chrome (`CHROME_BIN`) and the normal HOME.
Not run here: the engine check of `ci.yml` (it downloads the Linux AppImage) and the GNU tar tests. The branch's `ci`
run on GitHub is their Linux proof.
