#!/usr/bin/env bash
# Commits what is staged onto the commit that is checked out, without moving a branch, and
# prints the ID of the new commit.
#
#   commit.sh <subject of the commit>
#
# The commit is built through the Git Database API instead of `git commit` and `git push`:
# GitHub signs a commit a GitHub App creates there without an explicit author, and main takes
# signed commits only. The same steps as update-skills.yml of yamat47/github-toolkit.
#
# Reads GH_TOKEN.
set -euo pipefail

message="$1"
api="repos/$GITHUB_REPOSITORY"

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
# Object IDs are content hashes, so the tree on GitHub must equal the index. This is also the
# guard for a blob upload that failed inside the pipeline above.
staged="$(git write-tree)"
if [ "$tree" != "$staged" ]; then
  echo "::error::tree $tree created through the API does not match the staged tree $staged" >&2
  exit 1
fi

# No author and no committer: setting either stops GitHub from signing.
created="$(gh api "$api/git/commits" -f "message=$message" \
  -f "tree=$tree" -f "parents[]=$(git rev-parse HEAD)" \
  --jq '"\(.sha) \(.verification.verified) \(.verification.reason)"')"
read -r commit verified reason <<< "$created"
if [ "$verified" != true ]; then
  echo "::warning::commit $commit is not verified ($reason); main takes signed commits only" >&2
fi
echo "$commit"
