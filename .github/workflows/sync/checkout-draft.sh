#!/usr/bin/env bash
# Puts the working tree where the import adds to. That is main, as checked out, unless the
# import's pull request is still open: then it is the branch of that pull request, with main
# merged into it.
#
# A person corrects the draft on that branch, and the import only adds. A run on the branch
# therefore keeps the corrections and the IDs the games were given. A run that began again from
# main would draw every ID anew and drop what was corrected. The branch is refused when it
# changes anything but the data.
#
# Reads BRANCH and GH_TOKEN. Writes to GITHUB_OUTPUT `pull-request`, the number of the open
# pull request, empty when there is none, and `parent`, the commit that is checked out when
# the script ends: what the draft of this run stands on.
set -euo pipefail

# shellcheck source-path=SCRIPTDIR
source "$(dirname "$0")/github.sh"

api="repos/$GITHUB_REPOSITORY"
base="$GITHUB_REF_NAME"

# One commit of main for the whole run: what is merged into the branch here, and what the
# last job tells the draft against.
main="$(git rev-parse HEAD)"

pr="$(open_pull_request "$BRANCH")"
echo "pull-request=$pr" >> "$GITHUB_OUTPUT"

if [ -z "$pr" ]; then
  echo "No import pull request is open: the import starts from $base."
  echo "parent=$main" >> "$GITHUB_OUTPUT"
  exit 0
fi

# What main gained since the pull request was opened reaches the branch first: a title rule
# or an alias merged in the meantime reads the videos this run looks at, and the draft is told
# against the main it will be merged into. The answer is empty when the branch has it all.
if ! merge="$(gh api "$api/merges" -f "base=$BRANCH" -f "head=$main" \
  -f "commit_message=Merge branch '$base' into $BRANCH" \
  --jq '"\(.sha) \(.commit.verification.verified) \(.commit.verification.reason)"')"; then
  echo "::error::$base was not merged into $BRANCH: the two conflict, or $base changed a workflow file, which the App may not merge. Update the branch of pull request #$pr by hand."
  exit 1
fi
if [ -n "$merge" ]; then
  read -r commit verified reason <<< "$merge"
  echo "Merged $base into $BRANCH as $commit."
  if [ "$verified" != true ]; then
    echo "::warning::merge commit $commit is not verified ($reason); main takes signed commits only"
  fi
fi

git fetch --quiet --depth=1 origin "$BRANCH"

# The steps after this one run what the branch holds, with the keys of the environment. main
# changes only through a checked pull request, and nothing protects this branch, so it may
# differ from main in the data alone.
if ! git diff --quiet "$main" FETCH_HEAD -- . ':(exclude)data'; then
  echo "::error::$BRANCH differs from $base outside data/. Only the data is corrected on the branch of pull request #$pr: take the other changes to $base through a pull request of their own."
  exit 1
fi

git checkout --quiet --detach FETCH_HEAD
echo "parent=$(git rev-parse HEAD)" >> "$GITHUB_OUTPUT"
echo "The import adds to pull request #$pr, at $(git rev-parse HEAD)."
