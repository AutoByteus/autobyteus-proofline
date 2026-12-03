#!/bin/bash
# API-13 (autobyteus-50, API/E2E), AC-011 / REQ-014: the hackathon history is kept. Read-only: git ls-remote and local git objects; nothing is fetched, pushed or changed.
#   usage: api-13-history.sh <repo> <commit>
set -u
repo=$1; commit=$2
cd "$repo" || exit 2
echo "# command: probes/api-13-history.sh $repo $commit"
echo "# commit: $(git rev-parse --short "$commit")   environment: $(uname -sm), git $(git --version | cut -d' ' -f3)   date: $(date -u +%FT%TZ)   case: API-13 (read-only)"
bad=0
orig_hackathon=$(git remote get-url hackathon); orig_origin=$(git remote get-url origin)
echo "== remotes: hackathon = $orig_hackathon, origin = $orig_origin"
echo "== 1. both tags: the commit each names in the hackathon repository (ls-remote), in the AutoByteus repository (ls-remote) and here"
for tag in live-pre-ui-polish live-at-cutoff; do
  h=$(timeout 60 git ls-remote --tags hackathon "refs/tags/$tag" | cut -f1)
  o=$(timeout 60 git ls-remote --tags origin "refs/tags/$tag" | cut -f1)
  l=$(git rev-parse "refs/tags/$tag^{commit}")
  echo "   $tag: hackathon ${h:-MISSING}  origin ${o:-MISSING}  local $l"
  [ -n "$h" ] && [ "$h" = "$o" ] && [ "$h" = "$l" ] || { echo "   FAIL: $tag differs"; bad=1; }
  git merge-base --is-ancestor "$h" "$commit" && echo "   $tag's commit is an ancestor of $(git rev-parse --short "$commit")" || { echo "   FAIL: $tag's commit is not an ancestor"; bad=1; }
done
echo "== 2. the hackathon repository's main (ls-remote) and every commit on it is an ancestor of the commit under test"
hm=$(timeout 60 git ls-remote --heads hackathon refs/heads/main | cut -f1); echo "   hackathon main: $hm; local remote-tracking hackathon/main: $(git rev-parse hackathon/main)"
[ "$hm" = "$(git rev-parse hackathon/main)" ] || { echo "   FAIL: the local copy of hackathon/main is not current"; bad=1; }
git merge-base --is-ancestor "$hm" "$commit" && echo "   hackathon main is an ancestor of $(git rev-parse --short "$commit")" || { echo "   FAIL"; bad=1; }
n=$(git rev-list --count "$hm" "^$commit"); total=$(git rev-list --count "$hm"); echo "   commits on hackathon main not in the history of the commit under test: $n of $total"; [ "$n" = 0 ] || bad=1
echo "== 3. nothing rewritten: the same root commit, and (section 2) no commit of hackathon main is missing from this branch"
echo "   roots hackathon main: $(git rev-list --max-parents=0 "$hm" | tr '\n' ' ')  roots under test: $(git rev-list --max-parents=0 "$commit" | tr '\n' ' ')"
[ "$(git rev-list --max-parents=0 "$hm")" = "$(git rev-list --max-parents=0 "$commit")" ] || bad=1
echo "== 4. the slides PDF and eval/results/* at the same paths with the same contents as the hackathon repository's main"
pdfs=$(git ls-tree -r --name-only "$hm" | grep -E '\.pdf$'); echo "   PDF(s) on hackathon main: $pdfs"
files=$(git ls-tree -r --name-only "$hm" -- eval/results | wc -l); echo "   files under eval/results on hackathon main: $files; under the commit under test: $(git ls-tree -r --name-only "$commit" -- eval/results | wc -l)"
if git diff --quiet "$hm" "$commit" -- eval/results $pdfs; then echo "   git diff hackathon-main..$(git rev-parse --short "$commit") over those paths: empty (same names, same blobs)"; else echo "   FAIL: differences"; git diff --stat "$hm" "$commit" -- eval/results $pdfs | tail -5; bad=1; fi
for f in $pdfs; do echo "   $f blob: hackathon $(git rev-parse "$hm:$f")  under test $(git rev-parse "$commit:$f")"; done
echo "== 5. nothing of this ticket is pushed to the hackathon repository (its main is where it was). The AutoByteus repository (origin) already lists this branch at the commit under test: pushed before this round, not by it"
echo "   ls-remote hackathon heads: $(timeout 60 git ls-remote --heads hackathon | tr '\n\t' '; ')"
echo "   ls-remote origin heads: $(timeout 60 git ls-remote --heads origin | tr '\n\t' '; ')"
echo "   push url of the hackathon remote: $(git remote get-url --push hackathon)"
[ "$bad" = 0 ] && echo "RESULT Pass: the history is kept" || echo "RESULT Fail: see above"
exit $bad
