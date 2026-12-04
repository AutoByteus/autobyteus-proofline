#!/bin/bash
# API-03 (autobyteus-50, API/E2E), REQ-004, AC-007 static half, AC-009 notices: the key scans on a clean clone of the commit under test, with planted-key
# controls (the scan must be able to fail), the independent scanner gitleaks over the branch's own commits, and the notices.
# Every key here is a generated fake; nothing prints a value, only file names and counts.
#   usage: api-03-key-scan.sh <repo> <commit> <package.tar.gz> <scratch-dir>
set -u
repo=$1; commit=$2; pkg=$3; scratch=$4
export PATH="/root/.local/bin:$PATH"
rm -rf "$scratch"; mkdir -p "$scratch/pkg"
echo "# command: probes/api-03-key-scan.sh $repo $commit $pkg <scratch>"
echo "# commit: $(git -C "$repo" rev-parse --short "$commit")   environment: $(uname -sm), node $(node --version), gitleaks $(gitleaks version)   date: $(date -u +%FT%TZ)   case: API-03"
bad=0
fail() { echo "   FAIL: $*"; bad=1; }
git clone --quiet --no-local "$repo" "$scratch/clone" && git -C "$scratch/clone" checkout --quiet "$commit" || exit 2
cd "$scratch/clone" || exit 2
git config user.email scan@example.invalid; git config user.name scan
echo "== 1. node scripts/check-secrets.mjs --tree on the clean clone (what CI runs)"
out=$(node scripts/check-secrets.mjs --tree 2>&1); rc=$?; echo "$out" | sed 's/^/   /'; [ $rc = 0 ] || fail "exit $rc"
echo "== 2. positive control: a key-shaped value (a generated fake, 'v1.' + 60 characters) planted in an untracked file: --tree must fail and name the file, never print the value"
planted="v1.$(head -c 64 /dev/urandom | base64 | tr -dc 'A-Za-z0-9' | head -c 60)"
printf 'note=%s\n' "$planted" > planted-control.txt
out=$(node scripts/check-secrets.mjs --tree 2>&1); rc=$?; echo "$out" | sed 's/^/   /'
[ $rc != 0 ] && echo "$out" | grep -q "LEAK in: planted-control.txt" && ! echo "$out" | grep -qF "$planted" && echo "   -> exit $rc, file named, value not printed" || fail "the control did not fail as it must"
rm -f planted-control.txt
echo "== 3. --keys: a key file holding a fresh fake (never in this repository): clean tree, history and the unpacked package files give no hit"
fake="fake-$(head -c 48 /dev/urandom | base64 | tr -dc 'A-Za-z0-9' | head -c 40)"
printf 'NEBIUS_API_KEY=%s\n' "$fake" > "$scratch/keys.env"
tar -xzf "$pkg" -C "$scratch/pkg"
mapfile -t pkgfiles < <(find "$scratch/pkg" -type f)
also=$(IFS=,; echo "${pkgfiles[*]}")
out=$(node scripts/check-secrets.mjs --keys "$scratch/keys.env" --also "$also" 2>&1); rc=$?; echo "$out" | sed 's/^/   /'; echo "   (the package holds ${#pkgfiles[@]} files, all passed as --also targets)"; [ $rc = 0 ] || fail "exit $rc"
echo "== 4. controls for --keys: the fake planted (a) in a repository file, (b) in a commit that is then removed (git history), (c) in an extra target, (d) in one file of the unpacked package"
printf 'x=%s\n' "$fake" > planted-a.txt
out=$(node scripts/check-secrets.mjs --keys "$scratch/keys.env" 2>&1); rc=$?; echo "$out" | sed 's/^/   (a) /'; [ $rc != 0 ] && echo "$out" | grep -q "planted-a.txt" && ! echo "$out" | grep -qF "$fake" || fail "(a) not caught or value printed"
git add planted-a.txt && git commit -q -m "plant" && git rm -q planted-a.txt && git commit -q -m "remove"
out=$(node scripts/check-secrets.mjs --keys "$scratch/keys.env" 2>&1); rc=$?; echo "$out" | sed 's/^/   (b) /'; [ $rc != 0 ] && echo "$out" | grep -q "git history" && ! echo "$out" | grep -qF "$fake" || fail "(b) not caught or value printed"
git reset -q --hard "$commit"
printf 'log line %s\n' "$fake" > "$scratch/extra.log"
out=$(node scripts/check-secrets.mjs --keys "$scratch/keys.env" --also "$scratch/extra.log" 2>&1); rc=$?; echo "$out" | sed 's/^/   (c) /'; [ $rc != 0 ] && echo "$out" | grep -q "extra.log" && ! echo "$out" | grep -qF "$fake" || fail "(c) not caught or value printed"
victim="${pkgfiles[0]}"; cp "$victim" "$scratch/victim.bak"; printf '\n%s\n' "$fake" >> "$victim"
out=$(node scripts/check-secrets.mjs --keys "$scratch/keys.env" --also "$also" 2>&1); rc=$?; echo "$out" | sed 's/^/   (d) /' | sed "s#$scratch/pkg#<pkg>#g"; [ $rc != 0 ] && echo "$out" | grep -q "$(basename "$victim")" && ! echo "$out" | grep -qF "$fake" || fail "(d) not caught or value printed"
cp "$scratch/victim.bak" "$victim"
echo "== 5. gitleaks (an independent scanner, redacted) over the branch's own commits origin/main..HEAD, the whole history and the unpacked package. Each finding is listed (rule, file, line, commit) and its line read: a finding is accepted only when the line is one of the known model-name false positives, anything else fails"
triage() { # <label> <json report>
  python3 -I - "$1" "$2" "$scratch" <<'PY'
import json, re, subprocess, sys
label, report, scratch = sys.argv[1:4]
known = [re.compile(r'^\s*\[?"?[A-Za-z0-9.-]+-Instruct on Nebius Token Factory'), re.compile(r'Llama-3\.3-70B-Instruct on Nebius Token Factory'), re.compile(r'^\s*"key": "claude-[a-z0-9-]+",?\s*$')]
findings = json.load(open(report)); unexpected = 0
for r in findings:
    path = r['File'].replace(scratch + '/', '')
    commit = r.get('Commit') or ''
    if commit:
        line = subprocess.run(['git', '-C', scratch + '/clone', 'show', f"{commit}:{path}"], capture_output=True, text=True).stdout.splitlines()[r['StartLine'] - 1]
    else:
        line = open(r['File'], errors='replace').read().splitlines()[r['StartLine'] - 1]
    ok = r['RuleID'] == 'generic-api-key' and any(k.search(line) for k in known)
    unexpected += 0 if ok else 1
    shown = re.sub(r'[A-Za-z0-9_-]{30,}', '<long-run>', line.strip())[:110]
    print(f"   {label}: {r['RuleID']} {path} L{r['StartLine']} {commit[:7]}  line: {shown!r}  -> {'known false positive (a model name)' if ok else 'UNEXPECTED'}")
print(f"   {label}: {len(findings)} finding(s), {unexpected} unexpected")
sys.exit(1 if unexpected else 0)
PY
}
gitleaks git --no-banner --redact --log-opts="origin/main..$commit" --report-format json --report-path "$scratch/gl-branch.json" "$scratch/clone" > "$scratch/gl-branch.txt" 2>&1; grep -E "commits scanned" "$scratch/gl-branch.txt" | sed 's/\x1b\[[0-9;]*m//g; s/^/   branch: /'; triage "branch" "$scratch/gl-branch.json" || fail "gitleaks branch: unexpected finding"
gitleaks git --no-banner --redact --log-opts="$commit" --report-format json --report-path "$scratch/gl-all.json" "$scratch/clone" > "$scratch/gl-all.txt" 2>&1; grep -E "commits scanned" "$scratch/gl-all.txt" | sed 's/\x1b\[[0-9;]*m//g; s/^/   whole history: /'; triage "whole history" "$scratch/gl-all.json" || fail "gitleaks history: unexpected finding"
gitleaks dir --no-banner --redact --report-format json --report-path "$scratch/gl-pkg.json" "$scratch/pkg" > "$scratch/gl-pkg.txt" 2>&1; grep -E "scanned" "$scratch/gl-pkg.txt" | sed 's/\x1b\[[0-9;]*m//g; s/^/   package: /'; triage "package" "$scratch/gl-pkg.json" || fail "gitleaks package: unexpected finding"
echo "   control: gitleaks must flag a GitHub-token-shaped fake planted in a commit (the scanner can fail), with the value redacted"
tok="ghp_$(head -c 80 /dev/urandom | base64 | tr -dc 'A-Za-z0-9' | head -c 36)"
printf 'GITHUB_TOKEN=%s\n' "$tok" > planted-b.txt; git add planted-b.txt; git commit -q -m "plant"
gitleaks git --no-banner --redact --log-opts="$commit..HEAD" --exit-code 7 --report-format json --report-path "$scratch/gl-control.json" "$scratch/clone" > "$scratch/gl-control.txt" 2>&1; rc=$?
rules=$(python3 -I -c "import json,sys; print(','.join(r['RuleID'] for r in json.load(open(sys.argv[1]))))" "$scratch/gl-control.json")
grep -qF "$tok" "$scratch/gl-control.txt" "$scratch/gl-control.json" && fail "gitleaks printed the value"
[ $rc = 7 ] && echo "   control: exit 7, rule(s) $rules, value not in the output or report" || fail "the control did not fail (exit $rc)"
git reset -q --hard "$commit"
echo "== 6. notices (AC-009 / REQ-012): the README sections and the notices the user sees"
for h in "Install" "Set it up" "Use it" "Run it standalone" "Develop" "History"; do grep -q "^## $h" README.md && echo "   README has: ## $h" || fail "README lacks ## $h"; done
grep -q -i "not medical advice" README.md && echo "   README keeps the notice 'not medical advice'" || fail "README lacks the notice"
grep -c "not medical advice" src/frontend/index.html | sed 's/^/   page (src\/frontend\/index.html) carries the notice, occurrences: /'
grep -q "not medical advice" application.json && echo "   application.json description carries the notice" || fail "manifest lacks the notice"
for f in LICENSE DESIGN.md TESTING.md RELEASE.md; do [ -s "$f" ] && echo "   $f present ($(wc -l < "$f") lines)" || fail "$f missing"; done
grep -l -i -E "hackathon demo|demo host|Cloud Run|live-at-cutoff" DESIGN.md TESTING.md RELEASE.md | sed 's/^/   mentions the hackathon in: /' || true
[ "$bad" = 0 ] && echo "RESULT Pass" || echo "RESULT Fail"
exit $bad
