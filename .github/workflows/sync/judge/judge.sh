#!/usr/bin/env bash
# Lets Claude Code complete the import's draft in the working directory, and keeps its report.
#
#   judge.sh <directory for the report> <directory for what the CLI answered>
#
# The working directory is a checkout of main with the draft's data/ in it, and .tmp/judge/
# holds what Claude is given to read. CLAUDE is the CLI to run, CLAUDE_MODEL the model, and
# CLAUDE_CODE_OAUTH_TOKEN signs it in. Writes report.md to the first directory and claude.json
# to the second.
#
# What Claude holds is what limits it, not what it is told. The job gives it no GitHub token and
# no YouTube key. --tools leaves it no shell, so there is no command to run and nothing to
# sandbox. --restricted keeps the settings of the checkout and of the runner's user out, so the
# rules of settings.json are all the rules there are: it may write under data/ alone and fetch
# from the listed hosts alone, and --permission-mode dontAsk denies every other call without a
# prompt. What it wrote is checked afterwards by a job without a model (scripts/accept.ts).
set -euo pipefail

out="$1"
log="$2"
here="$(cd "$(dirname "$0")" && pwd)"
mkdir -p "$out" "$log"

# Effort is pinned because the default follows the model and the version of the CLI, and
# Dependabot bumps the CLI.
status=0
"${CLAUDE:-claude}" -p "$(cat "$here/prompt.md")" \
  --restricted \
  --settings "$here/settings.json" \
  --model "$CLAUDE_MODEL" \
  --effort high \
  --permission-mode dontAsk \
  --tools "Read,Grep,Glob,Edit,Write,WebFetch" \
  --disallowedTools "mcp__*" \
  --max-turns 80 \
  --no-session-persistence \
  --output-format json > "$log/claude.json" || status=$?

# A turn that ends on an error of the API, an expired token for one, is still a result with
# the subtype "success": its text is the error, and is_error says so.
if [ "$status" != 0 ] || ! jq -e '.subtype == "success" and .is_error == false' "$log/claude.json" > /dev/null; then
  echo "::error::Claude did not finish (status $status: $(jq -r '[.subtype, .result] | map(select(. != null)) | join(": ")' "$log/claude.json" 2> /dev/null | head -c 300)). The pull request is opened from the rules alone."
  exit 1
fi
jq -r '.result // ""' "$log/claude.json" > "$out/report.md"
