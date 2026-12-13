#!/usr/bin/env bash
# Runs one of the scripts that ask YouTube, and keeps what it printed for the pull request.
#
#   report.sh <file to write the report to> <pnpm script> [<argument>...]
#
# The report also goes to the log and to the summary of the job. The script is asked, with
# --fail-if-waiting, to end with the status 3 when it did its work and left something only a
# person can settle (scripts/exit-status.ts). The report is whole then, so the job goes on,
# and `waits=true` in GITHUB_OUTPUT lets its last step fail it. Any other status fails here.
# A script that never has anything to wait for, as the removal check, reads no arguments and
# is not troubled by the flag.
#
# Reads YOUTUBE_API_KEY.
set -euo pipefail

report="$1"
shift
mkdir -p "$(dirname "$report")"

status=0
pnpm run --silent "$@" --fail-if-waiting > "$report" || status=$?
cat "$report"
cat "$report" >> "$GITHUB_STEP_SUMMARY"

case "$status" in
  0) ;;
  3) echo "waits=true" >> "$GITHUB_OUTPUT" ;;
  *) exit "$status" ;;
esac
