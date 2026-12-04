#!/bin/bash
# API-14 (autobyteus-50, API/E2E): the clean cut. The design removes server.js, handlers.js, config.js, limits.js, the local /api/* routes, the NDJSON
# stream and process.env reads in the product. Search the committed tree for what must be gone, and print what is found so a reader can judge each hit.
#   usage: api-14-legacy-removal.sh <repo> <commit>
set -u
repo=$1; commit=$2
cd "$repo" || exit 2
echo "# command: probes/api-14-legacy-removal.sh $repo $commit"
echo "# commit: $(git rev-parse --short "$commit")   environment: $(uname -sm), git $(git --version | cut -d' ' -f3)   date: $(date -u +%FT%TZ)   case: API-14"
bad=0
echo "== 1. no tracked file named server.js, handlers.js, config.js or limits.js (any folder)"
hits=$(git ls-tree -r --name-only "$commit" | grep -E '(^|/)(server|handlers|config|limits)\.js$'); echo "${hits:-(none)}"; [ -n "$hits" ] && bad=1
echo "== 2. no import or require of those modules in src, test, scripts"
hits=$(git grep -n -E "(from|require\()\s*['\"]\.{1,2}/([a-z/]*/)?(server|handlers|config|limits)(\.js)?['\"]" "$commit" -- src test scripts); echo "${hits:-(none)}"; [ -n "$hits" ] && bad=1
echo "== 3. /api/ in the product, scripts, workflows and README (only the two public source URLs are allowed)"
git grep -n -E "/api/" "$commit" -- src test scripts .github README.md application.json package.json autobyteus-app.config.mjs | sed "s/^$(git rev-parse "$commit")://" | cut -c1-200 | tee /tmp/api14-api.$$
n=$(grep -c . /tmp/api14-api.$$); allowed=$(grep -c -E "api.platform.opentargets.org/api/v4/graphql|clinicaltrials.gov/api/v2/studies" /tmp/api14-api.$$); rm -f /tmp/api14-api.$$
echo "   hits: $n, of which the public sources' own URLs: $allowed"; [ "$n" != "$allowed" ] && bad=1
echo "== 4. no NDJSON anywhere in the product, tests, scripts, workflows or README (case-insensitive)"
hits=$(git grep -n -i "ndjson" "$commit" -- src test scripts .github README.md application.json package.json); echo "${hits:-(none)}"; [ -n "$hits" ] && bad=1
echo "== 5. process.env reads: none in src and scripts (the key and the model come from context.configuration)"
hits=$(git grep -n "process\.env" "$commit" -- src scripts); echo "${hits:-(none)}"; [ -n "$hits" ] && bad=1
echo "   process.env in test (allowed: the test helper's browser path and the gated suite's own gate):"
git grep -n "process\.env" "$commit" -- test | sed "s/^$(git rev-parse "$commit")://" | cut -c1-160
echo "== 6. the page calls only the application's own commands, no fetch to a local /api route"
hits=$(git grep -n -E "fetch\(['\"\`]/(api)?" "$commit" -- src/page); echo "${hits:-(none)}"; [ -n "$hits" ] && bad=1
echo "== 7. the removed pieces' tests are gone too: no test file imports a removed module (2.), and the test folder lists"
git ls-tree -r --name-only "$commit" -- test | sed 's/^/   /'
[ "$bad" = 0 ] && echo "RESULT Pass: no legacy piece remains" || echo "RESULT Fail: see the hits above"
exit $bad
