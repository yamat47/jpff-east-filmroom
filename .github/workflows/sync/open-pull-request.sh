#!/usr/bin/env bash
# Commits what the import wrote onto the branch, and opens the pull request, or rewrites the
# text of the open one.
#
#   open-pull-request.sh <file with the draft the import printed>
#
# Reads BRANCH, GH_TOKEN and PULL_REQUEST (the number of the open pull request, or empty). The
# working tree is the one checkout-draft.sh left, with the import's changes in it.
set -euo pipefail

draft="$1"
api="repos/$GITHUB_REPOSITORY"
base="$GITHUB_REF_NAME"

# The import writes season files and nothing else.
git add -A data
if git diff --cached --quiet; then
  echo "The import wrote nothing."
  # Without an open pull request there is nothing to open one with, and no text to rewrite.
  [ -n "$PULL_REQUEST" ] || exit 0
else
  # The commit is built through the Git Database API instead of `git commit` and `git push`:
  # GitHub signs a commit a GitHub App creates there without an explicit author, and main
  # takes signed commits only. The same steps as update-skills.yml of yamat47/github-toolkit.
  #
  # Each raw record is ":<old mode> <new mode> <old sha> <new sha> <status>\0<path>\0".
  tree="$(git diff --cached --raw --no-abbrev --no-renames -z \
    | while IFS= read -r -d '' meta && IFS= read -r -d '' path; do
        read -r _ mode old_sha sha status <<< "$meta"
        if [ "$status" != D ] && [ "$sha" != "$old_sha" ]; then
          git cat-file blob "$sha" | base64 -w0 \
            | jq -Rs '{content: ., encoding: "base64"}' \
            | gh api "$api/git/blobs" --input - --silent
        fi
        jq -cn --arg path "$path" --arg mode "$mode" --arg sha "$sha" --arg status "$status" \
          'if $status == "D" then {path: $path, mode: "100644", type: "blob", sha: null}
           else {path: $path, mode: $mode, type: "blob", sha: $sha} end'
      done \
    | jq -s --arg base "$(git rev-parse 'HEAD^{tree}')" '{base_tree: $base, tree: .}' \
    | gh api "$api/git/trees" --input - --jq .sha)"
  # Object IDs are content hashes, so the tree on GitHub must equal the index. This is also
  # the guard for a blob upload that failed inside the pipeline above.
  staged="$(git write-tree)"
  if [ "$tree" != "$staged" ]; then
    echo "::error::tree $tree created through the API does not match the staged tree $staged"
    exit 1
  fi

  # No author and no committer: setting either stops GitHub from signing.
  created="$(gh api "$api/git/commits" -f "message=feat(data): draft the games of new videos" \
    -f "tree=$tree" -f "parents[]=$(git rev-parse HEAD)" \
    --jq '"\(.sha) \(.verification.verified) \(.verification.reason)"')"
  read -r commit verified reason <<< "$created"
  if [ "$verified" != true ]; then
    echo "::warning::commit $commit is not verified ($reason); main takes signed commits only"
  fi

  if [ -n "$PULL_REQUEST" ]; then
    # Not forced: a push a person made since this run checked the branch out fails the run,
    # and the next run adds to what they pushed.
    gh api -X PATCH "$api/git/refs/heads/$BRANCH" -f "sha=$commit" --silent
  elif [ -n "$(gh api "$api/git/matching-refs/heads/$BRANCH" --jq ".[] | select(.ref == \"refs/heads/$BRANCH\") | .ref")" ]; then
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
Drafted by the daily import from the titles of the channel's new videos. Check each game against its videos, correct the files under `data/` on this branch, set `needsReview` to `false` in each game that is checked, and merge. A change to anything but the data goes to `main` in a pull request of its own.

While this pull request is open the import adds to it, and writes this text again on every run.

TEXT
  cat "$draft"
} > "$body"

if [ -z "$PULL_REQUEST" ]; then
  gh api "$api/pulls" -f "title=feat(data): add the games of new videos" \
    -f "head=$BRANCH" -f "base=$base" -F "body=@$body" --jq .html_url
else
  gh api -X PATCH "$api/pulls/$PULL_REQUEST" -F "body=@$body" --jq .html_url
fi
