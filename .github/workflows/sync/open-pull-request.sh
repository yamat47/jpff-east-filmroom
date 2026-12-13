#!/usr/bin/env bash
# Commits what the import wrote onto the branch, and opens the pull request, or rewrites the
# text of the open one.
#
#   open-pull-request.sh <file with the draft the import printed> [<file with Claude's report>]
#
# Reads BRANCH, GH_TOKEN and PULL_REQUEST (the number of the open pull request, or empty). The
# working tree is the commit the draft stands on, with the draft in data/.
set -euo pipefail

# shellcheck source-path=SCRIPTDIR
source "$(dirname "$0")/github.sh"

draft="$1"
judgement="${2:-}"
api="repos/$GITHUB_REPOSITORY"

# A draft is the files under data/ and nothing else.
git add -A data
if git diff --cached --quiet; then
  echo "The import wrote nothing."
  # Without an open pull request there is nothing to open one with, and no text to rewrite.
  [ -n "$PULL_REQUEST" ] || exit 0
else
  commit="$("$(dirname "$0")/commit.sh" "feat(data): draft the games of new videos")"

  if [ -n "$PULL_REQUEST" ]; then
    # Not forced: a push a person made since this run checked the branch out fails the run,
    # and the next run adds to what they pushed.
    gh api -X PATCH "$api/git/refs/heads/$BRANCH" -f "sha=$commit" --silent
  elif [ -n "$(branch_tip "$BRANCH")" ]; then
    # A branch without an open pull request is what a closed one left behind. Its draft was
    # turned down, and this one starts from main.
    gh api -X PATCH "$api/git/refs/heads/$BRANCH" -f "sha=$commit" -F force=true --silent
  else
    gh api "$api/git/refs" -f "ref=refs/heads/$BRANCH" -f "sha=$commit" --silent
  fi
  echo "Committed the draft to $BRANCH as $commit."
fi

# The whole text is the import's, written again on every run: the draft is told against main,
# so it lists everything the pull request adds, as a person has corrected it since.
body="$RUNNER_TEMP/pull-request-body.md"
{
  cat <<'TEXT'
Drafted by the daily import from the titles of the channel's new videos. Check each game against its videos, and each team, alias and exclusion listed under the table, correct the files under `data/` on this branch, and merge. A game marked as needing review fails the check of the data until its `needsReview` is set to `false`; a new team, an alias and an exclusion carry no such mark. A change to anything but the data goes to `main` in a pull request of its own.

While this pull request is open the import adds to it, and writes this text again on every run.

TEXT
  cat "$draft"
  if [ -n "$judgement" ] && [ -s "$judgement" ]; then
    # A model wrote this text from pages nobody here wrote. A zero-width space after every `@`
    # before a letter or a digit keeps it from pinging anyone, whatever stands before the `@`
    # and whatever the locale counts as a letter. The cut keeps the body under the 65,536
    # characters GitHub takes.
    printf '\n'
    head -c 40000 "$judgement" | LC_ALL=C sed -E 's/@([[:alnum:]_])/@\xe2\x80\x8b\1/g'
  fi
} > "$body"

put_pull_request "$PULL_REQUEST" "$BRANCH" "feat(data): add the games of new videos" "$body"
