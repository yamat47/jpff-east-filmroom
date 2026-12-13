#!/usr/bin/env bash
# Puts the draft this run opens its pull request from into data/: what Claude wrote, when a
# check without a model accepts it, and what the title rules drafted otherwise.
#
#   take-draft.sh <file to write Claude's report to, or the reason it is missing>
#
# Reads JUDGE, how Claude's job ended (success, failure, skipped). The working tree is what
# the draft stands on. $RUNNER_TEMP/handoff holds what the first job left (the rules' draft
# in data/, the videos they left unread, the IDs drawn for the run), $RUNNER_TEMP/judged
# Claude's draft when its job succeeded, and $RUNNER_TEMP/before/data the data the run
# started from, as git has it.
set -euo pipefail

judgement="$1"

take() {
  rm -r data
  cp -R "$1" data
}

take "$RUNNER_TEMP/handoff/data"
case "$JUDGE" in
  skipped)
    # Nothing was drafted and nothing left unread, so there was nothing to ask.
    : > "$judgement"
    ;;
  success)
    take "$RUNNER_TEMP/judged/data"
    if pnpm run --silent accept-draft \
      --before="$RUNNER_TEMP/before/data" --rules="$RUNNER_TEMP/handoff/data" \
      --unread="$RUNNER_TEMP/handoff/unread.json" --ids="$RUNNER_TEMP/handoff/ids.txt" \
      2> "$RUNNER_TEMP/refused.txt"; then
      cp "$RUNNER_TEMP/judged/report.md" "$judgement"
    else
      echo "::warning::What Claude wrote was refused, and the pull request is opened from the rules alone."
      cat "$RUNNER_TEMP/refused.txt"
      take "$RUNNER_TEMP/handoff/data"
      {
        printf '### What Claude decided\n\n'
        printf 'Nothing of it is in this pull request. What Claude wrote was refused, because it changes what a person has checked, adds what is not of this run, or leaves the data inconsistent:\n\n```\n'
        cat "$RUNNER_TEMP/refused.txt"
        printf '```\n'
      } > "$judgement"
    fi
    ;;
  *)
    printf '### What Claude decided\n\nNothing: its job did not finish, and this pull request holds what the title rules drafted alone.\n' > "$judgement"
    ;;
esac
