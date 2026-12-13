#!/usr/bin/env bash
# Leaves what a check of the known videos wrote as a pull request of its own: the removal of
# videos that are gone, or the state of the live streams.
#
#   replace-pull-request.sh <file with the report the check printed>
#
# Unlike the import's, this pull request holds nothing a person corrects. Every run starts
# from main and asks YouTube again, so the branch is written anew each time, and the pull
# request is closed once main needs no change: a video that is public again is not removed.
#
# Reads BRANCH, TITLE (of the pull request, and the subject of its commit), INTRO (the first
# paragraph of the body) and GH_TOKEN. The working tree is main with the check's changes in it.
set -euo pipefail

# shellcheck source-path=SCRIPTDIR
source "$(dirname "$0")/github.sh"

report="$1"
api="repos/$GITHUB_REPOSITORY"
base="$GITHUB_REF_NAME"

pr="$(open_pull_request "$BRANCH")"
tip="$(branch_tip "$BRANCH")"

body="$RUNNER_TEMP/pull-request-body.md"

# The checks write season files and nothing else.
git add -A data
if git diff --cached --quiet; then
  echo "The check changed nothing."
  if [ -n "$pr" ]; then
    {
      printf 'Closed by the daily run: what this pull request proposed is no longer needed.\n\n'
      cat "$report"
    } > "$body"
    gh api -X PATCH "$api/pulls/$pr" -f state=closed -F "body=@$body" --jq .html_url
  fi
  if [ -n "$tip" ]; then
    gh api -X DELETE "$api/git/refs/heads/$BRANCH" --silent
  fi
  exit 0
fi

# The branch already says this when its one commit stands on this main with this tree. A new
# commit would only start CI again on a pull request that has not changed.
proposed=""
if [ -n "$tip" ]; then
  proposed="$(gh api "$api/git/commits/$tip" --jq '"\(.tree.sha) \(.parents[0].sha)"')"
fi
if [ "$proposed" = "$(git write-tree) $(git rev-parse HEAD)" ]; then
  echo "$BRANCH already proposes this."
else
  commit="$("$(dirname "$0")/commit.sh" "$TITLE")"
  if [ -z "$tip" ]; then
    gh api "$api/git/refs" -f "ref=refs/heads/$BRANCH" -f "sha=$commit" --silent
  elif ! gh api -X PATCH "$api/git/refs/heads/$BRANCH" -f "sha=$commit" -F force=true --silent; then
    # Not seen yet, but possible: main gained a change to a workflow file since the branch
    # was written, and the App, which may not write workflow files, is refused the move
    # across it. A branch made anew from main has no such commit to cross.
    echo "::error::$BRANCH could not be moved onto $base. Delete the branch (its pull request closes with it): the next run writes both again."
    exit 1
  fi
  echo "Committed to $BRANCH as $commit."
fi

{
  printf '%s\n\n' "$INTRO"
  printf 'The daily run writes this branch and this text again from %s every time, so nothing is corrected here. It closes the pull request once %s needs no change, and opens it again when a person closed it while the change is still to be made.\n\n' "$base" "$base"
  cat "$report"
} > "$body"

put_pull_request "$pr" "$BRANCH" "$TITLE" "$body"
